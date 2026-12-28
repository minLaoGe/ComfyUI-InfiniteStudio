import { telaURL, telaRefs } from './tela-common.mjs?v=tela1'

const node = (class_type, inputs) => ({ class_type, inputs })
const output = (id, slot = 0) => [String(id), slot]

// Keep sampler 32 and the standard video/last-frame outputs. Long shots
// replace loader 4 or 44 with the previous segment's tail in taskGraph.
export function telaVideoGraph({
  mode, prompt, seed, width, height, images, voices, guide, model, detail,
  frameTiming, timing, tuning, videoTrack
}, finishVideoGraph) {
  const { steps, dense, amount, crf } = tuning
  if (mode === 'ref2video' && model.id !== 'tela-ref2va') {
    throw Error('多图参考生视频请选择 Tela · Ref2VA，FL2VA 适用于文生视频和首尾帧')
  }
  if (guide && mode !== 'ref2video') throw Error('此模式不支持单独的续接引导图')
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xFFFFFFFF) {
    throw Error('Tela 视频种子应为 0 至 4294967295 的整数，也可留空随机生成')
  }
  if (!Number.isInteger(steps) || steps < 1 || steps > 100) throw Error('Tela 视频采样步数应为 1 至 100 的整数')
  if (crf != null && (!Number.isInteger(crf) || crf < 0 || crf > 51)) throw Error('视频 CRF 应为 0 至 51 的整数')

  // Both NVFP4 checkpoints use a 32px grid. The common output path crops
  // back to the requested canvas dimensions and retimes the 24 Hz clip.
  const w = Math.ceil(width / 32) * 32, h = Math.ceil(height / 32) * 32
  const render = {
    server_url: telaURL, model: model.checkpoint, prompt, seed, size: w + 'x' + h,
    frames: timing.length, steps, cfg: 4.5, advanced: output(29),
    prompt_neg: 'blurry, deformed, low quality, jitter, flicker, artifacts',
    audio: videoTrack === 'silent' ? 'none' : 'generate', decode_tensors: true
  }
  // Clamp intermediate compression independently of the user's final CRF.
  if (crf != null) render.crf = Math.min(10, crf)
  const graph = {
    29: node('TelaAdvancedOptions', { sampler: 'euler', shift: '6/3', spark: dense ? 'off' : 'on' }),
    32: node('TelaVideoRender', render)
  }
  const pictures = images.map((image, index) => {
    const id = index === 0 ? 4 : 49 + index
    graph[id] = node('LoadImage', { image })
    return output(id)
  })
  const audio = voices.map(({ path }, index) => {
    graph[60 + index] = node('LoadAudio', { audio: path })
    return output(60 + index)
  })
  // Keyframes have dedicated inputs. Putting them in refs too would shift
  // the <Picture n> labels and duplicate the images in the vision encoder.
  if (mode === 'img2video') {
    render.first_frame = pictures[0]
    if (pictures.length > 1) render.last_frame = pictures[1]
  } else if (guide) {
    graph[44] = node('LoadImage', { image: guide })
    render.first_frame = output(44)
  }
  // Up to 9 pictures plus 3 voices fit below the mixed-audio nodes (80+).
  const refs = telaRefs(graph, mode === 'ref2video' ? pictures : [], audio, 64)
  if (refs) render.refs = refs
  return finishVideoGraph(graph, output(32, 1), output(32, 2), {
    width, height, w, h, amount, detail, frameTiming, mode, images, timing, crf
  })
}
