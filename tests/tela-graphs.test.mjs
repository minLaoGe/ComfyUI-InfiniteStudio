import test from 'node:test'
import assert from 'node:assert/strict'
import {fixtures,prepare,refs,voices,prefix,shot} from './tela-fixtures.mjs'
import {imageModelFor, videoModelFor} from '../web/recipes.mjs'
import {submitBatch} from '../web/batch-queue.mjs'
import {telaPreflight,telaErrorMessage} from '../web/tela-common.mjs'

const fixture=name=>fixtures().find(f=>f.name===name)
const build=name=>prepare(fixture(name)).graph
const ofType=(g,type)=>Object.values(g).filter(n=>n.class_type===type).map(n=>n.inputs)
const render=g=>Object.values(g).find(n=>n.class_type.endsWith('Render')).inputs
const path=o=>o.path+(o.type==='output'?' [output]':'')

function loaded(g,edge) {
  const source=g[edge[0]].inputs
  return source.image??source.audio
}

function references(g,r) {
  const out=[]
  for(let edge=r.refs;edge;){
    assert.ok(out.length < 16,'cyclic TelaRefs')
    const n=g[edge[0]]
    assert.equal(n.class_type,'TelaRefs')
    for(const source of [n.inputs.audio,n.inputs.image])if(source)out.unshift(loaded(g,source))
    edge=n.inputs.prev_refs
  }
  return out
}

test('native canvas drafts stay native and keep Qwen syntax',()=>{
  for(const name of ['native-z','native-qwen','native-anima','native-h3']){
    const g=build(name)
    assert.equal(ofType(g,'UNETLoader').length,1)
    assert.ok(Object.values(g).every(n=>!n.class_type.startsWith('Tela')))
  }
  assert.equal(ofType(build('native-qwen'),'TextEncodeQwenImage21')[0].prompt,'<image2> stands behind <image1>')
})

test('models select matching local NVFP4 checkpoints and preserve draft text',()=>{
  for(const f of fixtures().filter(f=>f.name.startsWith('tela-'))){
    const old=structuredClone(f)
    const {prepared,graph:g}=prepare(f)
    const id=prepared.params.imageModel||prepared.params.videoModel
    const model=prepared.params.imageModel?imageModelFor(id):videoModelFor(id)
    assert.equal(model.engine,'tela')
    assert.equal(model.checkpoint,'minimax-h3-'+id.slice(5)+'-nvfp4.safetensors')
    assert.equal(ofType(g,'UNETLoader').length,0)
    const r=render(g)
    assert.equal(r.model,model.checkpoint)
    assert.ok(['127.0.0.1','localhost','[::1]'].includes(new URL(r.server_url).hostname))
    assert.ok(!('api_key' in r))
    assert.ok(!('output_path' in r))
    assert.deepEqual(f,old)
    if(prepared.params.videoModel){
      assert.ok(r.decode_tensors)
      assert.equal(g[8].class_type,'SaveVideo')
      assert.equal(g[9].class_type,'SaveImage')
    } else assert.equal(g[19].class_type,'SaveImage')
  }
})

test('10 ordered references and @ aliases map to the same Tela input slots',()=>{
  const f=fixture('tela-many')
  for(const reversed of [false,true]){
    if(reversed)f.inputs.reverse()
    const g=prepare(f).graph,r=render(g)
    const paths=refs.slice(0,10).map(path)
    assert.deepEqual(references(g,r),reversed?paths.reverse():paths)
    assert.match(r.prompt,reversed?/<Picture 1> meets <Picture 10>/:/<Picture 10> meets <Picture 1>/)
    assert.ok(r.prompt.startsWith(prefix.text))
  }
  const edit=build('tela-edit')
  assert.equal(loaded(edit,render(edit).ref_image),path(refs[0]))
  const stale=shot('stale','txt2img','tela-image',[],{imageSteps:'30',imageCfg:'7',imageSampler:'res_multistep'})
  const r=render(prepare(stale).graph)
  assert.ok([0,6].includes(r.steps))
  assert.equal(r.cfg,1)
})

test('missing references, incompatible modes, out-of-range seeds fail before queuing',()=>{
  assert.throws(()=>prepare(shot('missing','img2img','tela-image',[refs[1]],{prompt:'@unknown'})),/@unknown/)
  assert.throws(()=>prepare(shot('over','img2img','tela-image',refs)),/10/)
  assert.throws(()=>prepare(shot('scene','img2img','tela-image',refs.slice(0,2),{sheetMode:'scene'})),/1|一/)
  assert.throws(()=>prepare(shot('invalid','ref2video','tela-fl2va',[refs[1]])),/Ref2VA|参考/i)
  for(const id of ['tela-image','tela-fl2va'])assert.throws(
    ()=>prepare(shot('seed',id==='tela-image'?'txt2img':'txt2video',id,[],{seed:'4294967296'})),/种子/)
})

test('character sheets use the rendered front as guide, scenes retain the source and wrap seeds',()=>{
  for(const name of ['tela-sheet','tela-sheet-ref']){
    const g=build(name),rows=ofType(g,'TelaImageRender')
    assert.equal(rows.length,4)
    assert.ok(rows.slice(1).every(r=>g[r.ref_image[0]].inputs===rows[0]))
    assert.equal(ofType(g,'SaveImage').length,1)
  }
  const g=build('tela-scene'),rows=ofType(g,'TelaImageRender')
  assert.deepEqual(rows.map(r=>r.seed),[4294967295,0,1])
  assert.ok(rows.every(r=>loaded(g,r.ref_image)===path(refs[1])))
  assert.equal(ofType(g,'ImageStitch').length,3)
  assert.equal(ofType(g,'ImageCrop').filter(i=>i.height===432).length,3)
})

test('reference video assigns pictures and voices independently, keeps text and sound',()=>{
  const g=build('tela-ref-voice'),r=render(g)
  assert.deepEqual(references(g,r),[...refs.slice(0,3),...voices].map(path))
  assert.match(r.prompt,/<Subject 3> calls <Subject 1> while <Subject 2> listens/)
  assert.match(r.prompt,/<Picture 3> speaks.*<Audio 1>/)
  assert.match(r.prompt,/<Picture 1> speaks.*<Audio 3>/)
  assert.match(r.prompt,/Distant wind/)
  assert.equal(r.audio,'generate')
  assert.equal(r.frames,73)
  assert.deepEqual(g[43].inputs.audio,['32',2])
  assert.equal(g[43].inputs.duration,3)
  const both=build('tela-both'),b=render(both)
  assert.equal(loaded(both,b.first_frame),path(refs[0]))
  assert.equal(loaded(both,b.last_frame),path(refs[1]))
  assert.ok(!b.refs)
  assert.equal(both[39].inputs.indexes.split(',').at(-1),'72')
})

test('video timing, sound switches, clipping and segment continuity survive the new backend',()=>{
  const silent=build('tela-silent')
  assert.equal(render(silent).audio,'none')
  assert.ok(!silent[42].inputs.audio)
  assert.equal(ofType(silent,'TrimAudioDuration').length,0)
  const mix=build('tela-mix')
  assert.equal(mix[mix[42].inputs.audio[0]].class_type,'AudioMerge')
  const retime=build('tela-retime')
  assert.equal(retime[42].inputs.fps,60)
  assert.equal(retime[39].inputs.indexes.split(',').length,180)
  for(const name of ['tela-long-both','tela-long-ref']){
    const g=build(name),[a,b]=ofType(g,'TelaVideoRender')
    assert.equal(g[b.first_frame[0]].class_type,'InfiniteStudioSegment')
    assert.equal(b.first_frame[1],1)
    assert.equal(ofType(g,'ConcatenateVideo').length,1)
    assert.equal(ofType(g,'SaveVideo').length,1)
    if(name==='tela-long-both'){
      assert.ok(!a.last_frame)
      assert.equal(loaded(g,b.last_frame),path(refs[1]))
      assert.equal(b.seed,0)
    } else assert.deepEqual(references(g,b),references(g,a))
  }
})

test('batch preserves mixed engines, skips done videos, isolates missing Tela nodes',async()=>{
  const nodes=['native-z','tela-many','tela-ref-voice','native-h3','tela-first'].map(fixture)
  const items=[...refs,...voices,prefix,...nodes,{kind:'video',path:'done.mp4',parent:nodes[4].id}]
  const before=structuredClone(items)
  const fake=async(mode,preflight=()=>{})=>{
    const captured=[]
    const response=await submitBatch(items,mode,{
      active:()=>true, progress(){}, register:({name})=>captured.push(name),
      async enqueue({graph,name}){await preflight(graph);return 'mock-'+name}
    })
    return {response,captured}
  }
  assert.deepEqual((await fake('images')).captured,['native-z','tela-many'])
  assert.deepEqual((await fake('missing')).captured,['tela-ref-voice','native-h3'])
  const {response,captured}=await fake('videos',telaPreflight(async()=>({})))
  assert.deepEqual(captured,['native-h3'])
  assert.equal(response.issues.length,2)
  assert.equal(response.stopped,0)
  assert.deepEqual(items,before)
})

test('node discovery uses a local installed default, refuses external defaults and retries after failure',async()=>{
  const g=build('tela-image')
  let address='https://external.invalid'
  const preflight=telaPreflight(async path=>{
    assert.equal(path,'/object_info/TelaImageRender')
    return {TelaImageRender:{input:{required:{server_url:['STRING',{default:address}]}}}}
  })
  await assert.rejects(preflight(g),e=>e.status===422)
  address='http://127.0.0.1:18888'
  await preflight(g)
  assert.equal(render(g).server_url,address)
})

function localCanvas(t) {
  const saved=Object.getOwnPropertyDescriptor(globalThis,'location')
  Object.defineProperty(globalThis,'location',{configurable:true,value:{hostname:'127.0.0.1'}})
  t.after(()=>{if(saved)Object.defineProperty(globalThis,'location',saved);else delete globalThis.location})
  t.mock.method(globalThis,'fetch',()=>assert.fail('direct browser requests are forbidden by connect-src'))
}

test('same-origin health checks send only the node type and retry offline services',async t=>{
  localCanvas(t)
  const requests=[]
  const preflight=telaPreflight(async (path,opts)=>{
    const kind=path.split('/').pop()
    if(path.startsWith('/object_info/'))return {[kind]:{input:{required:{server_url:['STRING',{default:'http://127.0.0.1:18888'}]}}}}
    requests.push(path)
    assert.equal(opts,undefined)
    return requests.length===1 ? {ok:false,error:'Tela 离线'} : {ok:true}
  })
  await preflight(build('native-h3'))
  assert.equal(requests.length,0)
  await assert.rejects(preflight(build('tela-text')),e=>e.status===422&&e.message.includes('Tela'))
  await preflight(build('tela-ref-voice'))
  await preflight(build('tela-image'))
  assert.deepEqual(requests,Array(2).fill('/infinite-studio/tela-health/TelaVideoRender'))
})

test('hot upgrades skip only a missing health route and keep validating node defaults',async t=>{
  localCanvas(t)
  const probes=[]
  let code=403
  const preflight=telaPreflight(async path=>{
    const kind=path.split('/').pop()
    if(path.startsWith('/object_info/'))return {[kind]:{input:{required:{server_url:['STRING',{default:'http://127.0.0.1:18889'}]}}}}
    probes.push(path)
    throw Object.assign(Error('HTTP '+code),{status:code})
  })
  await assert.rejects(preflight(build('tela-image')),/HTTP 403/)
  code=404
  const image=build('tela-image'), video=build('tela-text')
  await preflight(image)
  await preflight(video)
  assert.equal(render(image).server_url,'http://127.0.0.1:18889')
  assert.equal(render(video).server_url,'http://127.0.0.1:18889')
  assert.deepEqual(probes,Array(2).fill('/infinite-studio/tela-health/TelaImageRender'))
  assert.match(telaErrorMessage('tela serve unreachable at http://127.0.0.1:18889/...'),/ComfyUI 无法连接本机 Tela/)
  assert.equal(telaErrorMessage('CUDA out of memory'),'CUDA out of memory')
  assert.equal(telaErrorMessage(undefined),undefined)
})

test('Tela renderers depend on one execution-time memory release per server',async t=>{
  localCanvas(t)
  const url='http://127.0.0.1:18888'
  const preflight=telaPreflight(async path=>{
    const kind=path.split('/').pop()
    if(path.startsWith('/infinite-studio/'))return {ok:true}
    assert.ok(path.startsWith('/object_info/'))
    if(kind==='InfiniteStudioPrepareTela')return {[kind]:{output:['STRING']}}
    return {[kind]:{input:{required:{server_url:['STRING',{default:url}]}}}}
  })
  for(const fixture of ['tela-sheet','tela-scene','tela-ref-voice','tela-text','tela-image']){
    const graph=build(fixture)
    const original=structuredClone(graph)
    await preflight(graph)
    await preflight(graph)
    assert.equal(ofType(graph,'InfiniteStudioPrepareTela').length,1)
    for(const [id,n] of Object.entries(original)){
      if(n.class_type.endsWith('Render')){
        const [key,slot]=graph[id].inputs.server_url
        assert.equal(slot,0)
        assert.equal(graph[key].class_type,'InfiniteStudioPrepareTela')
        assert.equal(graph[key].inputs.server_url,url)
        n.inputs.server_url=[key,slot]
      }
      assert.deepEqual(graph[id],n)
    }
  }
  const native=build('native-h3')
  await preflight(native)
  assert.deepEqual(native,build('native-h3'))
})

test('hot upgrades use KJNodes only on a serial ComfyUI server',async t=>{
  localCanvas(t)
  for(const parallel of [true,false]){
    const graph=build('tela-ref-voice')
    const prepare=telaPreflight(async path=>{
      const type=path.split('/').pop()
      if(path.startsWith('/infinite-studio/'))throw Object.assign(Error('missing'),{status:404})
      if(type==='InfiniteStudioPrepareTela')return {}
      if(type==='StringSubstring')return {[type]:{output:['STRING']}}
      if(type==='VRAM_Debug')return {VRAM_Debug:{output:['*'],input:{
        required:{unload_all_models:[],empty_cache:[],gc_collect:[]},optional:{any_input:['*']}}}}
      if(path==='/system_stats')return {system:{argv:parallel?['--max-concurrent-workflows=2']:[]}}
      return {[type]:{input:{required:{server_url:['STRING',{default:'http://localhost:18080'}]}}}}
    })
    await prepare(graph)
    if(parallel){
      assert.equal(render(graph).server_url,'http://localhost:18080')
      assert.equal(ofType(graph,'VRAM_Debug').length,0)
    }else{
      const [id,slot]=render(graph).server_url
      assert.equal(slot,0)
      assert.equal(graph[id].class_type,'VRAM_Debug')
      const [trigger,index]=graph[id].inputs.any_input
      assert.equal(index,0)
      assert.deepEqual(graph[id].inputs,{any_input:[trigger,0],unload_all_models:true,empty_cache:true,gc_collect:true})
      assert.equal(graph[trigger].class_type,'StringSubstring')
      const input=graph[trigger].inputs
      assert.equal(input.string.slice(input.start,input.end),'http://localhost:18080')
      await prepare(graph)
      assert.notEqual(input.string,graph[trigger].inputs.string)
    }
  }
  const error=telaErrorMessage('Tela render failed\ntela: GPU 0 out of memory: 0.8 / 15.9 GiB free [preflight]\nPID list')
  assert.match(error,/显存不足.*0\.8 \/ 15\.9 GiB/)
  assert.doesNotMatch(error,/PID list/)
})
