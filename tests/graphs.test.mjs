import test from 'node:test'
import assert from 'node:assert/strict'
import {composePrompt, sharedExample, resolveInputs} from '../web/flow.mjs'
import {prepareJob,taskGraph} from '../web/timing.mjs'
import {buildPrompt, buildJoin} from '../web/recipes.mjs'
import {resolveModels} from '../web/models.mjs'

function checkLinks(graph) {
  for (const {inputs} of Object.values(graph)) for (const value of Object.values(inputs)) {
    if (!Array.isArray(value)) continue
    assert.ok(Object.hasOwn(graph,value[0]), 'missing source '+value[0])
    assert.ok(Number.isInteger(value[1]) && value[1]>=0)
  }
}
const draft={mode:'txt2img',seed:'42',prompt:'蓝衣工匠',size:'832×480',strength:'65'}
test('template keeps four sources and seven connections',()=>{
  const items=sharedExample()
  assert.equal(items.length,6)
  assert.deepEqual(items.slice(4).map(x=>x.inputs.length),[4,3])
  assert.throws(()=>resolveInputs(items[4],items),/填入图片/)
  for (const item of items.slice(0,4)) Object.assign(item,{kind:'image',type:'input',path:item.name+'.png'})
  for (const flow of items.slice(4)) {
    Object.assign(flow.draft,{seed:'42',prompt:'镜头向前移动'})
    const args=resolveInputs(flow,items)
    assert.deepEqual(args.images,flow.inputs.map(id=>items.find(i=>i.id===id).path))
    checkLinks(taskGraph(prepareJob(args)))
  }
})
test('only real prefixes precede the shot text, never remarks',()=>{
  const {prompt, promptPrefix}=composePrompt([{kind:'note',text:'二'},{kind:'prefix',text:'一'}],'三')
  assert.equal(promptPrefix,'一')
  assert.equal(prompt,'一\n三')
})
test('four views use a single output, separate samplers and one seed',()=>{
  const graph=taskGraph(prepareJob({...draft,sheetMode:'on'}))
  checkLinks(graph)
  const nodes=Object.values(graph)
  assert.equal(nodes.filter(n=>n.class_type==='SaveImage').length,1)
  assert.deepEqual(nodes.filter(n=>n.class_type==='KSampler').map(n=>n.inputs.seed),[42,42,42,42])
  assert.equal(graph[400].inputs.width,3840)
})
test('60 fps, reference video, checkpoint and resume',()=>{
  const job=prepareJob({...draft,mode:'ref2video',images:['actor.png'],seconds:'18',fps:'60'})
  const graph=taskGraph(job)
  checkLinks(graph)
  assert.deepEqual(job.plan.parts,[900,180])
  assert.equal(graph[142].inputs.fps,60)
  assert.equal(graph[37].class_type,'FrameInterpolationModelLoader')
  assert.equal(graph[190].class_type,'InfiniteStudioSegment')
  assert.equal(graph[7].class_type,'ConcatenateVideo')
  job.plan.completed=1
  const resumed=taskGraph(job)
  checkLinks(resumed)
  assert.equal(resumed[190].class_type,'LoadVideo')
  assert.equal(resumed[142],undefined)
  assert.ok(resumed[91].inputs.image.endsWith('/01.png [output]'))
})
test('join validates video paths',()=>{
  checkLinks(buildJoin(['a.mp4','b.mp4 [output]'],'join'))
  assert.throws(()=>buildJoin(['a.mp4','../b.mp4'],'join'))
})
function fixture(names){
  const graph=buildPrompt(draft)
  const info={
    UNETLoader:{input:{required:{unet_name:[[graph[10].inputs.unet_name]]}}},
    CLIPLoader:{input:{required:{clip_name:[[graph[11].inputs.clip_name]]}}},
    VAELoader:{input:{required:{vae_name:['COMBO',{options:names}]}}},
  }
  return {graph,info}
}
test('unique basename in loader menu, Windows spelling preserved',()=>{
  const {graph,info}=fixture(['Z\\ae.safetensors'])
  resolveModels(graph,info)
  assert.equal(graph[12].inputs.vae_name,'Z\\ae.safetensors')
})
test('ambiguous matches fail without partial edits, explicit alias wins',()=>{
  const {graph,info}=fixture(['A/ae.safetensors','B/ae.safetensors'])
  const before=structuredClone(graph)
  assert.throws(()=>resolveModels(graph,info),/多个同名/)
  assert.deepEqual(graph,before)
  resolveModels(graph,info,{'ae.safetensors':'B/ae.safetensors'})
  assert.equal(graph[12].inputs.vae_name,'B/ae.safetensors')
})
test('missing or unsafe model values stop resolution',()=>{
  const {graph,info}=fixture(['other.safetensors'])
  assert.throws(()=>resolveModels(graph,info),/未找到/)
  for (const name of ['../weights','/root/file','C:\\file',null,'https://invalid']) {
    assert.throws(()=>resolveModels(graph,info,{'ae.safetensors':name}),/无效/)
  }
})
