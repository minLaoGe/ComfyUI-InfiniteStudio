import test from 'node:test'
import assert from 'node:assert/strict'
import {buildResources,filterResources,imageTagTarget} from '../web/resource-nav.mjs'
import {parseTags} from '../web/image-tags.mjs'

const ids=rows=>rows.map(row=>row.id).sort()

test('custom labels reuse spelling, remove duplicates and skip reserved filters',()=>{
  assert.deepEqual(parseTags('＃夜景，第一章 #ｖ１ V1、全部 未标记  夜景',['V1']),['夜景','第一章','V1'])
  assert.deepEqual(parseTags(' #   ,，、'),[])
})

test('canvas tag editing targets the selected card and offers tags from all images',()=>{
  const a={kind:'image',name:'茶杯',path:'cup.webp',id:'a',x:1,y:1,imageTags:['道具','清晨']}
  const b={...a,id:'b',x:5,imageTags:[]}
  const clip={kind:'video',id:'c',imageTags:['成片']}
  const items=[a,b,clip]
  const target=imageTagTarget(items,b)
  assert.equal(target.row.item,b)
  assert.equal(target.row.copy,'2/2')
  assert.deepEqual(target.row.tags,[])
  assert.deepEqual(target.known,['角色','道具','场景','清晨'])
  assert.equal(imageTagTarget(items,clip),null)
  assert.equal(imageTagTarget(items,{...b}),null)
  assert.deepEqual(imageTagTarget([b],b).known,['角色','道具','场景'])
})

test('duplicate names keep distinct targets and filenames remain searchable',()=>{
  const rows=buildResources([
    {id:'blue',kind:'image',name:'远山',path:'art/Ridge-Blue.png'},
    {id:'gold',kind:'image',name:'远山',path:'art/Ridge-Gold.png'},
    {id:'clip',kind:'video',name:'',path:'clips/Boat-07.mp4'}
  ])
  assert.deepEqual(ids(filterResources(rows,'远山','image')),['blue','gold'])
  assert.deepEqual(ids(filterResources(rows,'ＲＩＤＧＥ-blue.PNG')),['blue'])
  assert.match(rows.find(row=>row.id==='clip').title,/Boat-07/)
  assert.deepEqual(ids(filterResources(rows,'boat-07.MP4','video')),['clip'])
})

test('type filters separate nodes, audio and memos with their owner IDs',()=>{
  const rows=buildResources([
    {id:'shot',kind:'flow',name:'渡口',inputs:[],draft:{mode:'txt2video',prompt:'Misty river'}},
    {id:'sound',kind:'voice',name:'渡口录音',path:'river.wav'},
    {id:'memo',kind:'note',memoFor:['shot'],text:'渡口有雾'}
  ],new Map([['memo','shot']]))
  assert.deepEqual(ids(filterResources(rows,'渡口','node')),['shot'])
  assert.deepEqual(ids(filterResources(rows,'渡口','voice')),['sound'])
  const notes=filterResources(rows,'有雾','note')
  assert.deepEqual(ids(notes),['memo'])
  assert.equal(notes[0].owner,'shot')
})

test('changing boards replaces search results without modifying the original cards',()=>{
  const items=[
    {id:'b',kind:'image',name:'Maple',path:'b.png',x:30,y:80},
    {id:'a',kind:'image',name:'Birch',path:'a.png',x:10,y:20}
  ]
  const before=structuredClone(items)
  const first=buildResources(items)
  const next=buildResources([{id:'c',kind:'image',name:'Pine',path:'c.png'}])
  assert.deepEqual(filterResources(next,'maple'),[])
  assert.deepEqual(ids(filterResources(first,'MAPLE')),['b'])
  assert.deepEqual(items,before)
})

test('image tags belong to each placement and combine with names and other tags',()=>{
  const card={kind:'image',name:'陆川',path:'art/shared.png'}
  const rows=buildResources([
    {...card,id:'both',imageTags:['角色','道具']},
    {...card,id:'person',imageTags:['角色']},
    {...card,id:'other',name:'林风',imageTags:['角色','道具']},
    {id:'clip',kind:'video',name:'陆川 角色 道具'}
  ])
  assert.deepEqual(ids(filterResources(rows,'陆川','image','角色')),['both','person'])
  assert.deepEqual(ids(filterResources(rows,'陆川 道具','image')),['both'])
  assert.deepEqual(ids(filterResources(rows,'#角色 #道具 陆川')),['both'])
  assert.deepEqual(ids(filterResources(rows,'#角色 陆川','all','道具')),['both'])
})

test('custom hashtags match entire normalized tags while names allow substrings',()=>{
  const rows=buildResources([
    {id:'one',kind:'image',name:'陆川近景',imageTags:['角色','夜景','V1']},
    {id:'ten',kind:'image',name:'陆川远景',imageTags:['角色','夜景版','V10']},
    {id:'lake',kind:'image',name:'夜景 V1',imageTags:['场景','夜景']}
  ])
  assert.deepEqual(ids(filterResources(rows,'#夜景 #角色')),['one'])
  assert.deepEqual(ids(filterResources(rows,'#ｖ１')),['one'])
  assert.deepEqual(ids(filterResources(rows,'陆川 #角色')),['one','ten'])
})

test('manual tags and explicit clearing override inference without editing cards',()=>{
  const items=[
    {id:'flow',kind:'flow',name:'道具四视角',draft:{mode:'txt2img'}},
    {id:'prop',kind:'image',parent:'flow'},
    {id:'scene',kind:'image',params:{sheetMode:'scene'}},
    {id:'person',kind:'image',params:{sheetMode:'on'}},
    {id:'manual',kind:'image',parent:'flow',imageTags:['场景']},
    {id:'clear',kind:'image',name:'道具图',parent:'flow',imageTags:[]},
    {id:'loop',kind:'image',parent:'loop'}
  ]
  const before=structuredClone(items)
  const rows=buildResources(items)
  assert.deepEqual(ids(filterResources(rows,'#道具')),['prop'])
  assert.deepEqual(ids(filterResources(rows,'#角色')),['person'])
  assert.deepEqual(ids(filterResources(rows,'','image','场景')),['manual','scene'])
  assert.deepEqual(ids(filterResources(rows,'#未标记')),['clear','loop'])
  assert.deepEqual(ids(filterResources(rows,'道具图','all','未标记')),['clear'])
  assert.deepEqual(items,before)
})
