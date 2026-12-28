/** Real graph factories, synthetic names only. No queue, HTTP or generation calls. */
import {newFlow} from '../web/flow.mjs'
import {prepareFlow} from '../web/batch-queue.mjs'

export const refs = Array.from({length:11}, (_, i) => ({
  kind:'image', id:'picture-'+i, path:'ref-'+i+'.png', type:i%2?'output':'input', name:'角色'+i
}))
export const voices = Array.from({length:3}, (_, i) => ({
  kind:'voice', id:'voice-'+i, path:'voice-'+i+'.wav', type:i%2?'output':'input'
}))
export const prefix = {kind:'prefix',id:'prefix',text:'A landscape at sunrise.'}

export function shot(name, mode, model, sources=[], options={}) {
  const f = newFlow(mode,name)
  f.inputs = sources.map(o=>o.id)
  const kind = mode.endsWith('img') ? 'imageModel' : 'videoModel'
  Object.assign(f.draft,{
    [kind]:model, size:kind==='imageModel'?'2048×1152':'1024×576',
    seed:'42',seconds:'3',fps:'24',sheetMode:'off',prompt:'Clouds moving over a mountain.'
  },options)
  return f
}
export function prepare(f) {
  return prepareFlow(f, [f,...refs,...voices,prefix])
}
export function fixtures() {
  const refShot=shot('tela-ref-voice','ref2video','tela-ref2va',
    [prefix,...refs.slice(0,3),...voices],{prompt:'@角色2 calls @角色0 while @角色1 listens.', sound:'Distant wind.'})
  refShot.voiceTargets=Object.fromEntries(voices.map((v,i)=>[v.id,refs[2-i].id]))
  return [
    shot('native-z','txt2img',undefined),
    shot('native-qwen','img2img','qwen21',refs.slice(0,2),{prompt:'@角色1 stands behind @角色0'}),
    shot('native-anima','txt2img','anima11'),
    shot('native-h3','txt2video','int8'),
    shot('tela-image','txt2img','tela-image'),
    shot('tela-edit','img2img','tela-image',[refs[0]],{prompt:'@角色0 turns around.'}),
    shot('tela-many','img2img','tela-image',[prefix,...refs.slice(0,10)],{prompt:'@角色9 meets @角色0 at dawn.'}),
    shot('tela-sheet','txt2img','tela-image',[],{sheetMode:'on',prompt:'A ranger in a grey cloak.'}),
    shot('tela-sheet-ref','img2img','tela-image',refs.slice(0,2),{sheetMode:'on',prompt:'@角色0 in the outfit of @角色1.'}),
    shot('tela-scene','img2img','tela-image',[refs[1]],{sheetMode:'scene',seed:'4294967295'}),
    shot('tela-text','txt2video','tela-fl2va'),
    shot('tela-first','img2video','tela-fl2va',[refs[0]]),
    shot('tela-both','img2video','tela-fl2va',refs.slice(0,2)),
    refShot,
    shot('tela-ref-max','ref2video','tela-ref2va',refs.slice(0,9),{prompt:'@角色8 greets @角色0'}),
    shot('tela-retime','img2video','tela-fl2va',[refs[0]],{size:'1280×720',fps:'60'}),
    shot('tela-silent','txt2video','tela-fl2va',[],{videoTrack:'silent'}),
    shot('tela-long-both','img2video','tela-fl2va',refs.slice(0,2),{seconds:'16',seed:'4294967295'}),
    shot('tela-long-ref','ref2video','tela-ref2va',refs.slice(0,2),{seconds:'17',prompt:'@角色1 follows @角色0.'}),
    shot('tela-voice','txt2video','tela-fl2va',[voices[0]]),
    shot('tela-mix','txt2video','tela-fl2va',[],{bgm:{path:'silence.wav',volume:20}})
  ]
}
if(process.argv.includes('--graphs')){
  const all={}
  for(const f of fixtures()) {
    try {
      all[f.name]=prepare(f).graph
    } catch(e) {
      throw new Error(f.name+' · '+e.message,{cause:e})
    }
  }
  process.stdout.write(JSON.stringify(all))
}
