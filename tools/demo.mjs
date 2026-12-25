// Build the same API graphs as the canvas, without loading a board or contacting ComfyUI.
import {mkdir, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {teahouseExample} from '../web/examples.mjs'
import {connect, newFlow, resolveInputs} from '../web/flow.mjs'
import {prepareJob, taskGraph} from '../web/timing.mjs'
import {newJoin, joinJob} from '../web/join.mjs'

const help = `node tools/demo.mjs teahouse-api

Export 9 Rainy Teahouse graphs to a new directory. Node.js 22+, no packages.
离线导出 9 份「雨巷茶馆」工作流。需要 Node.js 22 或更高版本，目标目录必须尚不存在。
Each JSON is the prompt field for ComfyUI's API. No jobs are submitted.
每份 JSON 对应 ComfyUI API 的 prompt 字段。脚本不联网，不提交任务。
To render separately, check the model filenames and required nodes in the README.
实际渲染前请按 README 检查模型文件名和所需节点。使用中文版示例的原始提示词。

01–04  Warm A/B, cool A/B · 暖光和冷光对照（Z-Image Turbo INT8）
       Copy warm outputs 01 and 02 into ComfyUI/input/ as
       将 01 和 02 的暖光输出分别复制到 ComfyUI/input/，命名为
       teahouse-a.png, teahouse-b.png
05–06  Default and tuned grids from A · 用 A 生成默认和调参后的场景四视图
07–08  Silent A (3 s) and B (5 s) · 由 A、B 生成 3 秒和 5 秒静音视频（MiniMax H3 INT8）
       Copy the two MP4 outputs into ComfyUI/input/ as
       将 07 和 08 的 MP4 分别复制到 ComfyUI/input/，命名为
       teahouse-a3.mp4, teahouse-b5.mp4
09     Join A then B · 按 A、B 顺序合成 8 秒成片

Render outputs · 渲染输出目录    ComfyUI/output/InfiniteStudio/Teahouse/`

function stills(cool) {
  const {items} = teahouseExample('zh')
  const [style, a, b] = items
  if (cool) style.text = style.text.replace('暖黄灯光', '冷蓝天光')
  return [a,b].map(shot => taskGraph(prepareJob(resolveInputs(shot, items))))
}

function fromImage(name, mode, draft) {
  const ref = {kind:'image', id:name, type:'input', name, path:'teahouse-'+name.toLowerCase()+'.png'}
  const shot = newFlow(mode)
  const items = [ref,shot]
  connect(shot,ref,items)
  Object.assign(shot.draft,draft)
  return taskGraph(prepareJob(resolveInputs(shot,items),shot))
}

function grid(tuned) {
  return fromImage('A','img2img',{
    sheetMode:'scene', seed:'428',
    prompt:'空茶馆，深色榆木家具，灰砖地面，雨后清晨的漫射光，水彩插画，室内平视，无人。',
    viewRight:'向右转 90 度，正对整面木茶架。架上有一排白瓷罐，圆窗只在画面左缘露出一角。',
    viewBack:'回头看向入口。深蓝门帘分开，门外是湿润的石板巷。',
    viewLeft:'向左转 90 度，正对一排木窗。窗下是长桌，桌上只有一只青瓷杯。',
    ...(tuned ? {viewRightStrength:'88', viewBackStrength:'84', viewLeftStrength:'88',
      viewBlur:'3', viewPromptWeight:'80'} : {})
  })
}

function clip(name, seconds, seed, prompt) {
  return fromImage(name,'img2video',{
    seconds, seed, prompt, fps:'24', size:'1152×640', videoModel:'int8', quality:'max',
    videoTrack:'silent', sound:'Only room ambience, no music, no speech.'
  })
}

function edit() {
  const clips = ['a3','b5'].map(id=>({kind:'video', id, path:'teahouse-'+id+'.mp4', type:'input'}))
  const node = newJoin()
  node.inputs = clips.map(clip=>clip.id)
  return joinJob(node,clips).graph
}

async function exportDemo(directory) {
  const [warmA,warmB] = stills(false)
  const [coolA,coolB] = stills(true)
  const workflows = {
    '01-warm-a':warmA, '02-warm-b':warmB,
    '03-cool-a':coolA, '04-cool-b':coolB,
    '05-grid-default':grid(false), '06-grid-tuned':grid(true),
    '07-a3':clip('A','3','428','镜头从门口缓慢推进，掠过右侧的木茶架，停在窗边木桌前。保持房间布局稳定。'),
    '08-b5':clip('B','5','429','固定机位，青瓷杯不动，杯口的热气缓缓向左飘散，窗上的雨滴滑落。'),
    '09-join':edit()
  }
  await mkdir(directory)
  for (const [name,graph] of Object.entries(workflows)) {
    const nodes = Object.values(graph)
    const hasVideo = nodes.some(node=>node.class_type==='SaveVideo')
    for (const node of nodes) {
      if (node.class_type==='SaveImage' || node.class_type==='SaveVideo') {
        const tail = node.class_type==='SaveImage' && hasVideo
        node.inputs.filename_prefix = 'InfiniteStudio/Teahouse/'+name+(tail?'_tail':'')
      }
    }
    const path = join(directory,name+'.json')
    await writeFile(path,JSON.stringify(graph,null,2)+'\n',{flag:'wx'})
    console.log(path)
  }
}

const args = process.argv.slice(2)
if (!args.length || args[0]==='--help' || args[0]==='-h') {
  console.log(help)
} else if (args.length!==1 || !args[0].trim() || args[0].startsWith('-')) {
  console.error(help)
  process.exitCode = 2
} else {
  try {
    await exportDemo(args[0])
  } catch (error) {
    console.error(error.code==='EEXIST' ? 'Choose a new directory. 请指定尚不存在的目录。' : error.message)
    process.exitCode = 1
  }
}
