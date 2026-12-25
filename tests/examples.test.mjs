import test from 'node:test'
import assert from 'node:assert/strict'
import {teahouseExample} from '../web/examples.mjs'
import {resolveInputs} from '../web/flow.mjs'
import {prepareJob, taskGraph} from '../web/timing.mjs'

for (const language of ['zh', 'en']) {
  test('teahouse example shares its style across two independent shots ('+language+')', () => {
    const {items, title} = teahouseExample(language)
    assert.equal(title, language === 'zh' ? '雨巷茶馆' : 'Rainy Teahouse')
    const [style, a, b] = items
    assert.equal(style.kind, 'prefix')
    assert.equal(items.length, 3)
    assert.equal(new Set([...items, ...teahouseExample(language).items].map(x=>x.id)).size, 6)
    assert.notEqual(a.draft.prompt, b.draft.prompt)
    const first = prepareJob(resolveInputs(a,items))
    for (const shot of [a,b]) {
      assert.equal(shot.draft.mode, 'txt2img')
      assert.deepEqual(shot.inputs, [style.id])
      const graph = taskGraph(prepareJob(resolveInputs(shot,items)))
      assert.equal(graph[14].inputs.text, style.text+'\n'+shot.draft.prompt)
      assert.equal(graph[17].inputs.seed, 428)
      assert.equal(Object.values(graph).some(n=>n.class_type==='LoadImage'), false)
    }
    const original = style.text
    style.text = 'moonlight'
    assert.equal(resolveInputs(a,items).prompt, 'moonlight\n'+a.draft.prompt)
    assert.equal(resolveInputs(b,items).prompt, 'moonlight\n'+b.draft.prompt)
    b.inputs = []
    assert.equal(resolveInputs(b,items).prompt, b.draft.prompt)
    assert.equal(taskGraph(first)[14].inputs.text, original+'\n'+a.draft.prompt)
  })
}
