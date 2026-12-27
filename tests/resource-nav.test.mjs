import test from 'node:test'
import assert from 'node:assert/strict'
import {buildResources,filterResources} from '../web/resource-nav.mjs'

const ids=rows=>rows.map(row=>row.id).sort()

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
