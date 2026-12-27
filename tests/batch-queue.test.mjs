import test from 'node:test'
import assert from 'node:assert/strict'
import {newFlow} from '../web/flow.mjs'
import {candidates,submitBatch} from '../web/batch-queue.mjs'

function flow(name, mode='txt2video', ...inputs) {
  const node=newFlow(mode,name)
  node.inputs=inputs.map(o=>o.id)
  Object.assign(node.draft,{seed:'42',prompt:'Morning mist'})
  return node
}

async function run(items,mode,{active=()=>true,send}={}) {
  const attempts=[],registered=[]
  const result=await submitBatch(items,mode,{
    active,progress(){},
    async enqueue(job) {
      attempts.push(job.name)
      send?.(job)
      return 'mock-'+job.name
    },
    register(job,id) {
      assert.equal(id,'mock-'+job.name)
      registered.push(job)
    }
  })
  assert.equal(result.added,registered.length)
  return {...result,attempts,registered}
}

test('batch selects by mode, sorts by shot then position and skips active jobs',()=>{
  const first=flow('06 · 01 Mist'),retry=flow('02','img2video'),busy=flow('03')
  const upper=flow('图2','img2img'),lower=flow('图2','txt2img'),last=flow('图10','txt2img')
  lower.y=100
  const items=[lower,busy,retry,upper,first,last,{kind:'join'},{kind:'tts'},
    {kind:'video',parent:first.id,path:'done.mp4'},{kind:'job',parent:busy.id},
    {kind:'job',parent:retry.id,error:'已中断'}]
  assert.deepEqual(candidates(items,'images').targets,[upper,lower,last])
  assert.deepEqual(candidates(items,'videos').targets,[first,retry])
  assert.deepEqual(candidates(items,'missing'),{targets:[retry],skipped:{done:1,busy:1}})
})

test('batch graphs resolve image aliases and voice inputs without changing drafts',async()=>{
  const image={id:'image',kind:'image',name:'Pilot',path:'pilot.png',type:'output'}
  const voice={id:'voice',kind:'voice',path:'sample.wav'}
  const redraw=flow('图1','img2img',image),shot=flow('01','ref2video',image,voice)
  redraw.draft.prompt=shot.draft.prompt='@Pilot smiles'
  shot.voiceTargets[voice.id]=image.id
  const items=[image,voice,redraw,shot],before=structuredClone(items)
  const picture=await run(items,'images')
  assert.equal(picture.registered[0].graph[14].inputs.text,'Pilot smiles')
  const video=await run(items,'missing')
  const {graph}=video.registered[0]
  assert.equal(graph[4].inputs.image,'pilot.png [output]')
  assert.equal(graph[60].inputs.audio,'sample.wav')
  assert.match(graph[29].inputs.prompt,/<Subject 1> smiles/)
  assert.equal(graph[8].class_type,'SaveVideo')
  assert.deepEqual(items,before)
})

test('changing boards stops the remaining submissions',async()=>{
  let here=true
  const result=await run([flow('10'),flow('2'),flow('1')],'videos',{active:()=>here,send(){here=false}})
  assert.deepEqual(result.attempts,['1'])
  assert.equal(result.stopped,2)
})

test('invalid nodes and rejected requests are isolated, ambiguous errors stop without retry',async()=>{
  for(const status of [400,500,undefined]){
    const items=[flow('1','img2video'),flow('2'),flow('3')]
    const result=await run(items,'videos',{send({name}){
      if(name==='2')throw Object.assign(Error('rejected'),{status})
    }})
    assert.equal(result.issues.length,2)
    assert.deepEqual(result.attempts,status===400?['2','3']:['2'])
    assert.equal(result.stopped,status===400?0:1)
    assert.equal(result.added,status===400?1:0)
  }
})
