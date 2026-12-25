import test from 'node:test'
import assert from 'node:assert/strict'
import {prepareJob, taskGraph} from '../web/timing.mjs'
import {describeProgress} from '../web/progress.mjs'
import {imageModels} from '../web/recipes.mjs'

const image = {mode:'img2img', images:['workshop.png'], size:'832×480', prompt:'阳光透过木窗，照亮陶艺工坊', seed:'42'}
const scene = {...image, sheetMode:'scene'}
const build = draft => taskGraph(prepareJob(draft))
const samples = graph => Object.values(graph).filter(n=>n.class_type==='KSampler').map(n=>n.inputs)

test('old image drafts keep the original sampler, model, redraw strength and empty negative condition', () => {
  const g = build(image)
  const [s] = samples(g)
  assert.deepEqual([s.steps,s.cfg,s.sampler_name,s.scheduler,s.denoise],[8,1,'res_multistep','simple',0.65])
  assert.equal(g[s.model[0]].inputs.shift,3)
  assert.equal(g[10].inputs.unet_name,imageModels[0].unet)
  assert.equal(g[s.negative[0]].class_type,'ConditioningZeroOut')
})

test('sampling controls reach every branch of single images, character sheets and scene grids', () => {
  const tune = {imageSteps:'12', imageCfg:'1.75', imageShift:'2.5', imageSampler:'euler',
    imageScheduler:'normal', negative:'  水印，文字  ', imageModel:'bf16'}
  const model = imageModels.find(m=>m.id==='bf16')
  for (const [draft,count] of [[{...image,mode:'txt2img',images:[]},1],[image,1],[{...image,sheetMode:'on'},4],[scene,3]]) {
    const g = build({...draft,...tune})
    assert.equal(g[10].inputs.unet_name,model.unet)
    assert.equal(g[11].inputs.clip_name,model.encoder)
    assert.equal(samples(g).length,count)
    for (const s of samples(g)) {
      assert.deepEqual([s.steps,s.cfg,s.sampler_name,s.scheduler],[12,1.75,'euler','normal'])
      assert.equal(g[s.model[0]].inputs.shift,2.5)
      assert.equal(g[s.negative[0]].class_type,'CLIPTextEncode')
      assert.equal(g[s.negative[0]].inputs.text,'水印，文字')
    }
  }
})

test('scene grid saves one clockwise sheet with the scaled original at upper left', () => {
  const job = prepareJob({...scene,sheetActive:true,sheetSize:'8k'})
  assert.deepEqual([job.width,job.height],[1536,864])
  assert.ok(!job.params.sheetActive)
  const g = taskGraph(job)
  const [save] = Object.values(g).filter(n=>n.class_type==='SaveImage')
  assert.equal(Object.values(g).filter(n=>n.class_type==='SaveImage').length,1)
  const inputs = ref => g[ref[0]].inputs
  const grid = inputs(save.inputs.images)
  const top = inputs(grid.image1), bottom = inputs(grid.image2)
  assert.deepEqual([grid.direction,top.direction,bottom.direction],['down','right','right'])
  const front = inputs(top.image1)
  assert.deepEqual([front.width,front.height,inputs(front.image).image],[768,432,'workshop.png'])
  const angles = [top.image2,bottom.image2,bottom.image1].map(ref=>inputs(inputs(ref).samples))
  assert.deepEqual(angles.map(s=>[s.seed,s.denoise]),[[42,0.65],[43,0.75],[44,0.65]])
  assert.deepEqual(angles.map(s=>inputs(s.latent_image).pixels),[top.image1,top.image1,top.image1])
  for (const [i,label] of ['右侧','背面','左侧'].entries()) {
    const mix = inputs(angles[i].positive)
    assert.equal(mix.conditioning_to_strength,0.65)
    assert.ok(inputs(mix.conditioning_to).text.includes(label))
    assert.equal(inputs(mix.conditioning_from).text,scene.prompt)
  }
})

test('per-angle overrides, shared seed and crop/blur affect redraws only', () => {
  const g = build({...scene,viewRightStrength:'12',viewBackStrength:'34',viewLeftStrength:'56',
    viewSeedMode:'same',viewPromptWeight:'70',viewRight:'木门',viewCrop:'sides',viewBlur:'4'})
  assert.deepEqual(samples(g).map(s=>[s.seed,s.denoise]),[[42,0.12],[42,0.34],[42,0.56]])
  assert.equal(g[6].inputs.blur_radius,4)
  assert.deepEqual(g[60].inputs.image1,['5',0])
  assert.deepEqual(g[16].inputs.pixels,['6',0])
  assert.deepEqual(g[45].inputs.latent_image,['16',0])
  assert.deepEqual([g[30].inputs.x,g[50].inputs.x],[384,0])
  for (const {inputs:crop} of [g[30],g[50]]) {
    assert.deepEqual(crop.image,['6',0])
    assert.equal(crop.width/crop.height,16/9)
  }
  // With a short direction, the longer main prompt anchors the blend.
  const mix = g[g[35].inputs.positive[0]].inputs
  assert.equal(g[mix.conditioning_from[0]].inputs.text,'木门')
  assert.equal(g[mix.conditioning_to[0]].inputs.text,scene.prompt)
  assert.equal(mix.conditioning_to_strength,0.30)
  const mainOnly = build({...scene,viewPromptWeight:'0',viewRight:'木门'})
  for (const s of samples(mainOnly)) assert.equal(mainOnly[s.positive[0]].inputs.text,scene.prompt)
})

test('invalid sampling fields and scene inputs fail before a graph can be queued', () => {
  for (const bad of [{images:[]},{images:['one.png','two.png']},{imageSteps:'1.5'},{imageCfg:-1},
    {imageShift:' '},{imageSampler:'invalid name'},{imageScheduler:''},{viewRightStrength:0},
    {viewBackStrength:101},{viewLeftStrength:'5.5'},{viewBlur:32},{viewPromptWeight:101},
    {viewCrop:'unknown'},{viewSeedMode:'unknown'}]) {
    assert.throws(()=>build({...scene,...bad}),JSON.stringify(bad))
  }
})

test('scene progress counts out-of-order or cached views and reserves the final 4% for assembly and saving', () => {
  const g = build(scene)
  const progress = nodes => describeProgress(g,{},nodes)
  const finished = {state:'finished'}, running = {state:'running'}
  assert.equal(progress({}).value,null)
  const halfway = progress({56:finished,45:{...running,value:4,max:8}})
  assert.equal(halfway.value,48)
  assert.match(halfway.label,/背面/)
  assert.equal(progress({35:finished,45:finished,55:finished}).value,96)
  assert.equal(progress({62:running}).value,96)
  assert.equal(progress({19:running}).value,99)
  assert.equal(progress({19:finished}).value,100)
})
