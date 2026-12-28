import test from 'node:test'
import assert from 'node:assert/strict'
import {buildPrompt, imageDefaultsFor, imageModels} from '../web/recipes.mjs'
import {connect, newFlow, resolveInputs} from '../web/flow.mjs'
import {prepareFlow, submitBatch} from '../web/batch-queue.mjs'
import {jobTitle, prepareJob, taskGraph} from '../web/timing.mjs'

const draft = {mode:'txt2img',prompt:'A blue robe',size:'1280×720',seed:'11',sheetMode:'off'}
const refs = Array.from({length:11},(_,i)=>({
  id:String(i),kind:'image',path:'ref-'+i+'.png',name:'角色'+i,type:'output'
}))
const build = d => taskGraph(prepareJob({...draft,...d}))
const samplers = g => Object.values(g).filter(n=>n.class_type==='KSampler').map(n=>n.inputs)

test('image menu resolves one compatible preset per family and preserves old boards',()=>{
  assert.deepEqual(imageModels.map(m=>m.id),['int8','bf16','qwen21','qwen21-bf16','anima11','tela-image'])
  assert.deepEqual(build({}),build({imageModel:'int8'}))
  assert.deepEqual(build({imageModel:'unknown'}),build({}))
  for(const [id,steps,cfg,sampler] of [['int8',8,1,'res_multistep'],['bf16',8,1,'res_multistep'],
    ['qwen21',25,1,'euler'],['qwen21-bf16',25,1,'euler'],['anima11',30,4,'er_sde']]){
    const preset=imageDefaultsFor(id)
    assert.deepEqual([+preset.imageSteps,+preset.imageCfg,preset.imageSampler],[steps,cfg,sampler])
    const model=imageModels.find(m=>m.id===id)
    for(const extra of [{},{mode:'img2img',images:['one.png']},{sheetMode:'on'},
      {mode:'img2img',images:['one.png'],sheetMode:'scene'}]){
      const job=prepareJob({...draft,imageModel:id,...extra})
      assert.ok(jobTitle(job).includes(model.short))
      const g=taskGraph(job)
      assert.deepEqual([g[10].inputs.unet_name,g[11].inputs.clip_name,g[12].inputs.vae_name],
        [model.unet,model.encoder,model.vae])
      const samples=samplers(g)
      assert.equal(samples.length,extra.sheetMode==='on'?4:extra.sheetMode==='scene'?3:1)
      for (const s of samples) {
        assert.deepEqual([s.steps,s.cfg,s.sampler_name,s.scheduler],[steps,cfg,sampler,'simple'])
        if (model.family==='qwen') {
          assert.equal(g[s.positive[0]].class_type,'TextEncodeQwenImage21')
          assert.deepEqual(s.negative,[s.positive[0],1])
          assert.equal(s.denoise,1)
        }
        if(id==='anima11')assert.deepEqual(s.model,['10',0])
      }
    }
  }
})

test('Anima uses its VAE for redraw, real negative conditions, and no AuraFlow shift',()=>{
  const opts={imageModel:'anima11',imageSteps:'32',negative:' watermark ',imageShift:''}
  const g=build(opts)
  assert.equal(g[11].inputs.type,'stable_diffusion')
  assert.equal(g[12].inputs.vae_name,'qwen_image_vae.safetensors')
  assert.equal(g[13],undefined)
  assert.equal(g[15].inputs.text,'watermark')
  assert.equal(g[16].class_type,'EmptyLatentImage')
  assert.equal(g[17].inputs.steps,32)
  const r=build({...opts,mode:'img2img',images:['a.png'],strength:'42'})
  assert.equal(r[16].class_type,'VAEEncode')
  assert.equal(r[17].inputs.denoise,0.42)
  assert.throws(()=>build({...opts,mode:'img2img',images:['a','b']}),/1 张/)
})

for (const imageModel of ['qwen21','qwen21-bf16']) test(imageModel+' uses ordered references and compiles @ aliases on submission',()=>{
  const f=newFlow('txt2img')
  Object.assign(f.draft,draft,{imageModel,prompt:'@角色9 stands behind @角色0',negative:'text'})
  const items=[f,...refs]
  for(const o of refs.slice(0,10))connect(f,o,items)
  assert.equal(f.draft.mode,'img2img')
  assert.throws(()=>connect(f,refs[10],items),/10 张/)
  const {prepared,graph:g}=prepareFlow(f,items)
  assert.equal(prepared.params.prompt,f.draft.prompt)
  assert.equal(g[14].inputs.prompt,'<image10> stands behind <image1>')
  assert.equal(g[14].inputs.negative_prompt,'text')
  assert.equal(g[11].inputs.type,'qwen_image')
  assert.deepEqual(g[14].inputs.vae,['12',0])
  assert.equal(g[13].class_type,'QwenImage21Cache')
  assert.equal(g[16].inputs.width,1280)
  for(let n=0;n<10;n++){
    const edge=g[14].inputs['images.image_'+(n+1)]
    assert.equal(g[edge[0]].inputs.image,refs[n].path+' [output]')
  }
  f.inputs.reverse()
  assert.equal(prepareFlow(f,items).graph[14].inputs.prompt,'<image1> stands behind <image10>')
  f.draft.sheetMode='scene'
  assert.throws(()=>resolveInputs(f,items),/1 张/)
  assert.throws(()=>buildPrompt({...draft,mode:'img2img',imageModel,images:refs.map(r=>r.path)}),/10 张/)
})

test('Qwen sheets use the generated front view as the identity reference for other angles',()=>{
  const g=build({mode:'img2img',imageModel:'qwen21',sheetMode:'on',images:['a','b']})
  assert.deepEqual(g[14].inputs['images.image_2'],['50',0])
  for (const id of [114,214,314]) {
    assert.deepEqual(g[id].inputs['images.image_1'],['18',0])
    assert.equal(g[id].inputs['images.image_2'],undefined)
  }
})

test('batch enqueue preserves each node’s selected model and sampler settings',async()=>{
  const items=imageModels.map(({id},i)=>{
    const f=newFlow('txt2img',String(i+1))
    Object.assign(f.draft,draft,{imageModel:id,imageSteps:String(21+i)})
    return f
  })
  const before=structuredClone(items),sent=[]
  const result=await submitBatch(items,'images',{active:()=>true,enqueue:async({graph})=>{
    sent.push([graph[10]?.inputs.unet_name??graph[17].inputs.model,graph[17].inputs.steps])
    return 'fake-'+sent.length
  },register:()=>{},progress:()=>{}})
  assert.deepEqual(result.issues,[])
  assert.deepEqual(sent,imageModels.map((m,i)=>m.engine==='tela'?[m.checkpoint,0]:[m.unet,21+i]))
  assert.deepEqual(items,before)
})
