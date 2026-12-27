import test from 'node:test'
import assert from 'node:assert/strict'
import {composePrompt,sourceOK} from '../web/flow.mjs'
import {memoIndex,cardOnly} from '../web/node-memos.mjs'
import {prepareFlow} from '../web/batch-queue.mjs'

const promptNote={kind:'note',id:'prompt',text:'Morning light'}
const memo={kind:'note',id:'memo',parent:'shot',memoFor:['shot'],text:'中文备注'}
const shot={kind:'flow',id:'shot',inputs:['prompt','memo'],
  draft:{mode:'txt2img',seed:'1',size:'832×480',prompt:'Over the lake'}}

test('both legacy notes and attached memos stay out of new generation requests',()=>{
  assert.equal(cardOnly(promptNote),false)
  assert.equal(sourceOK(promptNote),false)
  assert.equal(cardOnly(memo),false)
  assert.equal(sourceOK(memo),false)
  const items=[promptNote,shot,memo]
  assert.equal(composePrompt(items,shot.draft.prompt).prompt,'Over the lake')
  assert.equal(prepareFlow(shot,items).graph[14].inputs.text,'Over the lake')
  assert.deepEqual(memoIndex(items).groups.get('shot'),[promptNote,memo])
})

test('shared memos follow their owners and remain available after node removal',()=>{
  const image={kind:'image',id:'image'}
  const shared={...memo,id:'both',memoSummary:true,memoFor:['image','shot']}
  const inherited={kind:'note',id:'old',text:'Check lighting',parent:'image'}
  const {groups}=memoIndex([shot,image,memo,shared,inherited])
  assert.deepEqual(groups.get('shot'),[shared,memo])
  assert.deepEqual(groups.get('image'),[shared,inherited])
  assert.deepEqual(memoIndex([shared]).groups.get('__unbound__'),[shared])
})
