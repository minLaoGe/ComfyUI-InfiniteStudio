// Read-only compatibility probe. No plugins or models are installed or loaded.
import {readFile} from 'node:fs/promises'
import {resolveModels} from '../web/models.mjs'
import {prepareJob,taskGraph} from '../web/timing.mjs'
import {buildJoin, imageModels, videoModels} from '../web/recipes.mjs'

const probes = new Map()
function add(id, mode, params) {
  const draft = {mode, seed:'1', size:'1152×640', seconds:'3', fps:'24', strength:'65',
    prompt:'Local compatibility check', ...params}
  probes.set(id, () => taskGraph(prepareJob(draft)))
}
for (const {id,family} of imageModels) {
  add('image-'+id,'txt2img',{imageModel:id})
  add('redraw-'+id,'img2img',{imageModel:id,images:['sample.png']})
  add('sheet-'+id,'img2img',{imageModel:id,images:['sample.png'],sheetMode:'on'})
  const scene = {imageModel:id, images:['sample.png'], sheetMode:'scene'}
  add('scene-'+id,'img2img',scene)
  if (!['qwen','tela'].includes(family)) add('scene-crop-'+id,'img2img',{...scene, viewCrop:'sides', viewBlur:'2'})
  if (family === 'tela') add('refs-'+id,'img2img',{imageModel:id,images:['actor.png','place.png']})
}
for (const {id} of videoModels) {
  add('video-'+id,'txt2video',{videoModel:id})
  add('frames-'+id,'img2video',{videoModel:id,images:['first.png','last.png']})
  if (id === 'tela-fl2va') {
    add('long-'+id,'img2video',{videoModel:id,images:['first.png','last.png'],seconds:'18',fps:'60'})
    continue
  }
  add('ref60-'+id,'ref2video',{videoModel:id,images:['actor.png','place.png'],fps:'60'})
  add('long-'+id,'ref2video',{videoModel:id,images:['actor.png'],seconds:'18',fps:'60'})
}
probes.set('join',()=>buildJoin(['a.mp4','b.mp4'],'join'))

async function run() {
  const [base='http://127.0.0.1:8188', ...selection] = process.argv.slice(2)
  if (base==='--help') {
    console.log('node tools/check.mjs [http://127.0.0.1:8188] [checks...]\n'+[...probes.keys()].join(' '))
    return
  }
  const url = new URL(base)
  if (!['http:','https:'].includes(url.protocol) || !['localhost','127.0.0.1','[::1]'].includes(url.hostname)
    || url.username || url.password || url.search || url.hash || url.pathname!=='/') {
    throw Error('请使用本机 ComfyUI 根地址，不带路径、用户名或凭据')
  }
  const checks = selection.length ? selection : [...probes.keys()]
  for (const key of checks) if (!probes.has(key)) throw Error('未知检查项 '+key+'，用 --help 查看')
  let aliases = {}
  try {
    aliases = JSON.parse(await readFile(new URL('../web/models.local.json',import.meta.url),'utf8'))
  } catch (e) {
    if (e.code!=='ENOENT') throw Error('无法读取 web/models.local.json，请检查格式和权限')
  }
  async function get(path) {
    const r = await fetch(new URL(path,url),{redirect:'error',signal:AbortSignal.timeout(30000)})
    if (!r.ok) throw Error(path+' HTTP '+r.status)
    return r.json()
  }
  const [info,extensions] = await Promise.all([get('/api/object_info'),get('/api/extensions')])
  const paths = extensions.filter(p=>p.endsWith('/infinite.js'))
  const entries = new Set(paths)
  const loaded = entries.size===1 && !!info.InfiniteStudioSegment
  console.log('InfiniteStudio 独立前端入口数 '+entries.size+'，分段节点 '+(info.InfiniteStudioSegment?'已加载':'未加载'))
  if (entries.size < paths.length) console.warn('提示：同一个前端入口被重复列出，请检查是否存在多余的静态副本。')
  let passed = 0
  for (const key of checks) {
    const graph=probes.get(key)()
    const issues=new Set()
    for (const {class_type:type,inputs} of Object.values(graph)) {
      if (!info[type]) {issues.add('缺少节点 '+type);continue}
      for (const [field, spec] of Object.entries(info[type].input?.required ?? {})) {
        const value=inputs[field]
        const emptyGroup=spec[0]==='COMFY_AUTOGROW_V3' && spec[1]?.template?.min===0
        if (value===undefined && !emptyGroup && !Object.keys(inputs).some(k=>k.startsWith(field+'.'))) {
          issues.add('缺少必填输入 '+type+'.'+field)
        }
        if (['type','sampler_name','scheduler'].includes(field)) {
          const list=Array.isArray(spec[0])?spec[0]:spec[1]?.options
          if (list && !list.includes(value)) issues.add(type+'.'+field+' 不支持 '+value)
        }
      }
    }
    try { resolveModels(graph,info,aliases) }
    catch (error) { issues.add(error.message) }
    if (!issues.size) passed++
    console.log(issues.size?'[缺项]':'[通过]', key, [...issues].join(' | '))
  }
  console.log('配方静态检查 '+passed+'/'+checks.length+'。未提交任务，未验证实际推理、显存或画质。')
  if (!loaded || passed!==checks.length) process.exitCode=1
}
run().catch(e=>{console.error(e.message, e.cause?.code??'');process.exitCode=2})
