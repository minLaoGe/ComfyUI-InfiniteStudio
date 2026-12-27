import test from 'node:test'
import assert from 'node:assert/strict'
import {createHistory} from '../web/fast-history.mjs'

test('unchanged rows are shared while nested edits and ordering are undoable', () => {
  const {snapshot, restore} = createHistory()
  const a = {id:'a',draft:{prompt:'First'}}
  const b = {id:'b',path:'image.png'}
  const before = snapshot([a,b])
  assert.equal(snapshot([a,b],before),before)
  a.draft.prompt = 'Second'
  const after = snapshot([b,a],before)
  assert.equal(after[0],before[1])
  assert.notEqual(after[1],before[0])
  assert.deepEqual(restore(after),[b,a])
  restore(before)[0].draft.prompt = 'Changed in a restored copy'
  assert.equal(restore(before)[0].draft.prompt,'First')
})

test('job completion replaces pending cards in both current and legacy history', () => {
  const {snapshot, restore, replaceJob} = createHistory()
  const source = {id:'source',kind:'flow'}
  const job = {id:'pending',kind:'job'}
  const results = [{id:'a',kind:'image'},{id:'b',kind:'image'}]
  const steps = [snapshot([source,job]),JSON.stringify([source,job])]
  for (const step of steps) {
    assert.equal(replaceJob(step,'other',results),step)
    assert.deepEqual(restore(replaceJob(step,job.id,results)),[source,...results])
    assert.deepEqual(restore(step),[source,job])
  }
})
