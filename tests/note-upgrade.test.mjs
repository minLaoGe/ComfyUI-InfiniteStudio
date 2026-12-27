import test from 'node:test'
import assert from 'node:assert/strict'
import {upgradeNotes} from '../web/note-upgrade.mjs'
import {resolveInputs} from '../web/flow.mjs'
import {memoIndex} from '../web/node-memos.mjs'

test('upgrading keeps ordered text, independent prefixes, image references and voices', () => {
  const flow = {
    id:'shot', kind:'flow', inputs:['last','a','voice','p','empty','first','b','q'],
    draft:{mode:'ref2video', prompt:'  End. ', mentions:[{id:'a',label:'Guest'}], seed:'17'},
    voiceTargets:{voice:'a'}
  }
  const items = [
    {kind:'note', id:'first', text:'A second line.\n'},
    {kind:'prefix', id:'q', text:'Overcast'},
    {kind:'image', id:'b', path:'background.png', name:'Street'},
    {kind:'note', id:'empty', text:' \n'},
    {kind:'note', id:'last', text:' @Guest turns.'},
    {kind:'prefix', id:'p', text:'Evening'},
    {kind:'voice', id:'voice', path:'line.wav'},
    {kind:'image', id:'a', path:'guest.png', name:'Guest'},
    flow
  ]
  const state = {boards:[{items}]}
  const original = structuredClone(items)
  assert.equal(upgradeNotes(state), true)
  assert.deepEqual(flow.inputs, ['a','voice','p','b','q'])
  assert.equal(flow.draft.prompt, ' @Guest turns.\nA second line.\n\n  End. ')
  const args = resolveInputs(flow, items)
  assert.equal(args.promptPrefix, 'Evening\nOvercast')
  assert.equal(args.prompt, 'Evening\nOvercast\n' + flow.draft.prompt)
  assert.equal(args.h3Prompt, args.prompt.replace('@Guest', '<Subject 1>'))
  assert.deepEqual(args.images, ['guest.png','background.png'])
  assert.deepEqual(args.voices, [{index:1,name:'Guest',path:'line.wav'}])
  for (const [i,o] of original.slice(0,-1).entries()) {
    assert.deepEqual(items[i], o.kind === 'note' ? {...o,memoFor:['shot']} : o)
  }
  const saved = structuredClone(state)
  assert.equal(upgradeNotes(state), false)
  assert.deepEqual(state, saved)
  items[0].text = 'Private remark'
  assert.deepEqual(resolveInputs(flow, items), args)
})

test('shared notes retain owners across flows while historical tasks stay intact', () => {
  const note = {id:'n',kind:'note',text:'晨光',parent:'n2',memoFor:['existing']}
  const twin = {id:'n2',kind:'note',text:'晨光',parent:'n'}
  const draft = {mode:'txt2img',prompt:''}
  const a = {id:'a',kind:'flow',inputs:['n','missing'],draft}
  const b = {id:'b',kind:'flow',inputs:['n2','n'],draft:{...draft,prompt:'树影'}}
  const job = {id:'j',kind:'job',inputs:['n'],parent:'a',params:draft}
  const history = {id:'done',title:'Prior shot',prompt:'Previous text'}
  const state = {
    revision:'r1', finished:[history], boards:[
      {items:[note,twin,a,b,job]},
      {items:[{kind:'note',id:'n',text:'Different board'},{id:'a',kind:'flow',draft,inputs:['n']}]}
    ]
  }
  const before = structuredClone(state)
  assert.equal(upgradeNotes(state), true)
  assert.equal(a.draft.prompt, '晨光')
  assert.deepEqual(a.inputs, ['missing'])
  assert.equal(b.draft.prompt, '晨光\n晨光\n树影')
  assert.deepEqual(note.memoFor, ['existing','a','b'])
  assert.deepEqual(twin.memoFor, ['b'])
  const {groups} = memoIndex(state.boards[0].items)
  assert.deepEqual(groups.get('a'), [note])
  assert.deepEqual(groups.get('b'), [note,twin])
  assert.equal(groups.has('existing'), false)
  assert.equal(groups.has('j'), false)
  assert.deepEqual(job, before.boards[0].items[4])
  assert.equal(state.boards[1].items[1].draft.prompt, 'Different board')
  assert.deepEqual(state.finished, before.finished)
  assert.equal(state.revision, 'r1')
  assert.equal(upgradeNotes(JSON.parse(JSON.stringify(state))), false)
})

test('opening a board containing only free or already attached remarks does not require a save', () => {
  const state = {boards:[{items:[
    {kind:'note',id:'free',text:'Independent'},
    {kind:'note',id:'attached',text:'中文释义',parent:'a',memoFor:['a']},
    {kind:'flow',id:'a',inputs:[],draft:{mode:'txt2img',prompt:'A quiet street'}}
  ]}]}
  const saved = structuredClone(state)
  assert.equal(upgradeNotes(state), false)
  assert.deepEqual(state, saved)
})
