import {after, before, test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync, readFileSync, readdirSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {teahouseExample} from '../web/examples.mjs'
import {resolveInputs} from '../web/flow.mjs'

const cli = fileURLToPath(new URL('../tools/demo.mjs',import.meta.url))
const files = ['01-warm-a','02-warm-b','03-cool-a','04-cool-b','05-grid-default',
  '06-grid-tuned','07-a3','08-b5','09-join'].map(name=>name+'.json')
let root, graphs
const run = (...args) => execFileSync(process.execPath,[cli,...args],{cwd:root,encoding:'utf8',stdio:'pipe'})
const read = dir => files.map(name=>readFileSync(join(root,dir,name),'utf8'))

before(()=>{
  root = mkdtempSync(join(tmpdir(),'teahouse-demo-'))
  run('first')
  graphs = read('first').map(text=>JSON.parse(text))
})
after(()=>{if(root) rmSync(root,{recursive:true})})

test('CLI exports only nine repeatable API graphs and never overwrites an existing directory',()=>{
  assert.match(run('--help'),/teahouse-a3\.mp4/)
  assert.match(run(),/teahouse-a\.png/)
  assert.deepEqual(readdirSync(root),['first'])
  assert.deepEqual(readdirSync(join(root,'first')).sort(),files)
  const initial = read('first')
  assert.throws(()=>run('first'),error=>error.status===1)
  assert.deepEqual(read('first'),initial)
  run('second')
  assert.deepEqual(read('second'),initial)
  for (const [i,graph] of graphs.entries()) {
    const prefix = 'InfiniteStudio/Teahouse/'+files[i].slice(0,-5)
    for (const {class_type:type,inputs} of Object.values(graph)) {
      assert.ok(type && inputs)
      for (const value of Object.values(inputs)) {
        if (Array.isArray(value)) assert.ok(Object.hasOwn(graph,value[0]),'missing link in '+files[i])
      }
      if (type==='SaveImage' || type==='SaveVideo') {
        assert.equal(inputs.filename_prefix,prefix+(type==='SaveImage' && graph[8]?'_tail':''))
      }
    }
  }
})

test('warm shots use the original Chinese template and only the lighting changes for the cool pair',()=>{
  const {items} = teahouseExample('zh')
  for (const i of [0,1]) {
    const warm = structuredClone(graphs[i])
    const cool = graphs[i+2]
    const text = resolveInputs(items[i+1],items).prompt
    assert.equal(warm[14].inputs.text,text)
    assert.match(text,/暖黄灯光/)
    assert.equal(warm[17].inputs.seed,428)
    assert.deepEqual([warm[16].inputs.width,warm[16].inputs.height],[1280,720])
    warm[14].inputs.text = text.replace('暖黄灯光','冷蓝天光')
    warm[19].inputs.filename_prefix = cool[19].inputs.filename_prefix
    assert.deepEqual(warm,cool)
  }
})

test('both grids use A and the same directions with different redraw strengths, blur and prompt weights',()=>{
  for (const [i,g] of graphs.slice(4,6).entries()) {
    assert.equal(g[4].inputs.image,'teahouse-a.png')
    assert.deepEqual([35,45,55].map(id=>g[id].inputs.seed),[428,429,430])
    assert.deepEqual([35,45,55].map(id=>g[id].inputs.denoise),i?[0.88,0.84,0.88]:[0.65,0.75,0.65])
    assert.equal(g[6]?.inputs.blur_radius??0,i?3:0)
    for (const base of [30,40,50]) {
      assert.equal(g[base+3].inputs.text,graphs[4][base+3].inputs.text)
      const blend = g[base+4].inputs
      const weight = blend.conditioning_to[0]==='14' ? 1-blend.conditioning_to_strength : blend.conditioning_to_strength
      assert.equal(weight,i?0.8:0.65)
    }
  }
})

test('the silent video graphs write 72 and 120 frames and the join keeps A before B',()=>{
  for (const [i,g] of graphs.slice(6,8).entries()) {
    assert.equal(g[4].inputs.image,i?'teahouse-b.png':'teahouse-a.png')
    assert.ok(g[29].inputs.prompt.includes(i?'“B”':'“A”'))
    assert.deepEqual([g[29].inputs.width,g[29].inputs.height],[1152,640])
    assert.equal(g[30].inputs.noise_seed,428+i)
    assert.equal(g[42].inputs.fps,24)
    assert.equal(g[42].inputs.audio,undefined)
    assert.equal(g[39].inputs.indexes.split(',').length,i?120:72)
  }
  const edit = graphs[8]
  assert.equal(edit[7].class_type,'ConcatenateVideo')
  const order = [0,1].map(i=>edit[edit[7].inputs['videos.video'+i][0]].inputs.file)
  assert.deepEqual(order,['teahouse-a3.mp4','teahouse-b5.mp4'])
})
