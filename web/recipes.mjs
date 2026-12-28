import { qwenImageGraph } from './qwen-image.mjs?v=imageModels2'
import { telaImageGraph } from './tela-image.mjs?v=tela1'
import { telaVideoGraph } from './tela-video.mjs?v=tela1'

// API-format graphs for local image and MiniMax H3 models.
// Only create nodes here. Submission and tracking belong to the canvas.
const node = (class_type, inputs) => ({ class_type, inputs })
const output = (id, port = 0) => [String(id), port]
const scale = (width, height, source = 4) => node('ImageScale', {
  image: output(source), width, height, upscale_method: 'lanczos', crop: 'center'
})

function inputPath(value, kind = '图片') {
  if (typeof value !== 'string' || !value.trim()) throw new Error('请先选择' + kind)
  const path = value.replaceAll('\\', '/')
  if (path.startsWith('/') || path.includes(':') || path.includes('\0') || path.split('/').includes('..')) {
    throw new Error('请使用 ComfyUI 中的' + kind + '相对路径')
  }
  return path
}

// Keep node 4 for the original single-image graph. Additional LoadImage nodes
// start at 50, outside the existing sampler, save and interpolation node IDs.
const loaderId = index => index === 0 ? 4 : 49 + index
const label = name => typeof name === 'string'
  ? name.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim()
  : ''

function voiceInputs(mode, voices, names) {
  if (!Array.isArray(voices) || voices.length > 3) throw new Error('H3 每个镜头最多支持 3 个参考音色')
  if (!voices.length) return []
  if (mode === 'txt2video' || mode === 'img2video') {
    if (voices.length !== 1 || voices[0]?.index !== 0) throw new Error('文生视频和图生视频仅支持一个默认说话人的参考音色')
    const voice = voices[0]
    return [{ index: 0, name: label(voice.name), path: inputPath(voice.path, '参考音频') }]
  }
  if (mode !== 'ref2video') throw new Error('参考音色仅适用于视频生成')
  const used = new Set()
  return Array.from(voices, voice => {
    const index = voice?.index
    if (!Number.isInteger(index) || index < 1 || index > names.length) {
      throw new Error('参考音色对应的角色图片不存在，请重新选择角色')
    }
    if (used.has(index)) throw new Error('每个角色只能指定一个参考音色')
    used.add(index)
    return { index, name: label(voice.name) || names[index - 1], path: inputPath(voice.path, '参考音频') }
  })
}

export const videoModels = [
  { id: 'int8', label: '老版 · 融合 INT8', short: 'INT8',
    unet: 'minimax_h3_fused_refdelta_r1024_turbo8_mystic07_int8_convrot.safetensors',
    encoder: 'qwen3vl_32b_heretic_minimax_h3_nvfp4.safetensors' },
  { id: 'pruned_bf16', label: '剪枝版 · BF16', short: '剪枝 BF16', ref2va: true,
    unet: 'minimax_h3_ref2va_pruned_bf16.safetensors',
    encoder: 'qwen3vl_32b_minimax_h3_bf16.safetensors' },
  { id: 'bf16', label: '原版 · 双 BF16', short: 'BF16', ref2va: true,
    unet: 'minimax_h3_ref2va_bf16.safetensors',
    encoder: 'qwen3vl_32b_minimax_h3_bf16.safetensors' },
  { id: 'tela-ref2va', engine: 'tela', label: 'H3 Ref2VA · 多图参考', short: 'Tela · Ref2VA',
    checkpoint: 'minimax-h3-ref2va-nvfp4.safetensors' },
  { id: 'tela-fl2va', engine: 'tela', label: 'H3 FL2VA · 首尾帧', short: 'Tela · FL2VA',
    checkpoint: 'minimax-h3-fl2va-nvfp4.safetensors' }
]
export const videoModelFor = id => videoModels.find(m => m.id === id) ?? videoModels[0]

// Ref2VA and standalone voice clips use reference conditioning, including keyframe shots.
export function usesH3References({ mode, voices, videoModel }) {
  if (videoModelFor(videoModel).engine === 'tela') return mode === 'ref2video'
  if (videoModelFor(videoModel).ref2va) return true
  return mode === 'ref2video' || ((mode === 'txt2video' || mode === 'img2video') && voices?.length > 0)
}

const qwen21Defaults = {
  family: 'qwen', references: 10, vae: 'qwen_image_2.1_vae_bf16.safetensors',
  sampling: { imageSteps: '25', imageSampler: 'euler' }
}

// A choice always switches the diffusion model and its text encoder together.
export const imageModels = [
  { id: 'int8', family: 'zimage', label: 'Z-Image Turbo · INT8', short: 'Z-Image INT8', vae: 'ae.safetensors',
    unet: 'z_image_turbo_int8_convrot.safetensors', encoder: 'qwen_3_4b_fp8_mixed.safetensors' },
  { id: 'bf16', family: 'zimage', label: 'Z-Image Turbo · BF16', short: 'Z-Image BF16', vae: 'ae.safetensors',
    unet: 'z_image_turbo_bf16.safetensors', encoder: 'qwen_3_4b.safetensors' },
  { ...qwen21Defaults, id: 'qwen21', label: 'Qwen-Image 2.1 · INT8', short: 'Qwen 2.1 INT8',
    unet: 'qwen_image_2.1_int8_convrot.safetensors', encoder: 'qwen3vl_8b_int8_convrot.safetensors' },
  { ...qwen21Defaults, id: 'qwen21-bf16', label: 'Qwen-Image 2.1 · BF16', short: 'Qwen 2.1 BF16',
    unet: 'qwen_image_2.1_bf16.safetensors', encoder: 'qwen3vl_8b_bf16.safetensors' },
  { id: 'anima11', family: 'anima', label: 'Anima Aesthetic 1.1', short: 'Anima 1.1',
    unet: 'anima-aesthetic-v1.1.safetensors', encoder: 'qwen_3_06b_base.safetensors',
    vae: 'qwen_image_vae.safetensors',
    sampling: { imageSteps: '30', imageCfg: '4', imageSampler: 'er_sde' } },
  { id: 'tela-image', engine: 'tela', family: 'tela', references: 10,
    label: 'H3 Image · NVFP4', short: 'Tela · H3 Image',
    checkpoint: 'minimax-h3-image-nvfp4.safetensors',
    sampling: { imageSteps: '6', imageSampler: 'euler', imageCfg: '1' } }
]
// Older boards have no model key. Never accept a filename from a saved draft.
export const imageModelFor = id => imageModels.find(m => m.id === id) ?? imageModels[0]

export const imageDefaults = Object.freeze({
  imageSteps: '8', imageCfg: '1', imageShift: '3', imageSampler: 'res_multistep',
  imageScheduler: 'simple', negative: ''
})

export const imageDefaultsFor = id => ({ ...imageDefaults, ...imageModelFor(id).sampling })
export const referenceLimit = ({imageModel, sheetMode}) =>
  sheetMode === 'scene' ? 1 : imageModelFor(imageModel).references ?? 1

export function imageTuning(options = {}) {
  if (imageModelFor(options.imageModel).engine === 'tela') {
    return { steps: 6, cfg: 1, sampler_name: 'euler', scheduler: 'simple', negative: '' }
  }
  const defaults = imageDefaultsFor(options.imageModel)
  const value = key => options[key] ?? defaults[key]
  const numeric = (key, label, min, max, integer = false) => {
    const raw = value(key)
    const n = Number(raw)
    if (!['number','string'].includes(typeof raw) || !String(raw).trim() || !Number.isFinite(n) || n < min || n > max || (integer && !Number.isInteger(n))) {
      throw Error(label + '应为 ' + min + ' 至 ' + max + (integer ? ' 的整数' : ' 之间的数值'))
    }
    return n
  }
  const choice = (key, label) => {
    const name = value(key)
    if (typeof name !== 'string' || !/^[a-zA-Z0-9_+.-]+$/.test(name)) throw Error('请选择有效的' + label)
    return name
  }
  return {
    steps: numeric('imageSteps', '图片采样步数', 1, 10000, true),
    cfg: numeric('imageCfg', 'CFG', 0, 100),
    shift: imageModelFor(options.imageModel).family === 'zimage' ? numeric('imageShift', '采样偏移', 0, 100) : undefined,
    sampler_name: choice('imageSampler', '采样器'),
    scheduler: choice('imageScheduler', '调度器'),
    negative: String(value('negative')).trim()
  }
}

function imageGraph(options) {
  const { mode, prompt, seed, width, height, images, denoise, imageModel, tuning } = options
  const model = imageModelFor(imageModel)
  if (model.engine === 'tela') return telaImageGraph({ ...options, model })
  if (model.family === 'qwen') return qwenImageGraph({ ...options, model })
  const { unet, encoder, vae } = model
  const anima = model.family === 'anima'
  const { shift, steps, cfg, sampler_name, scheduler, negative } = tuning
  const redraw = mode === 'img2img'
  if (redraw && !(denoise >= 0 && denoise <= 1)) {
    throw new Error('重绘强度应在 0 到 1 之间')
  }
  const graph = {
    10: node('UNETLoader', { unet_name: unet, weight_dtype: 'default' }),
    11: node('CLIPLoader', { clip_name: encoder, type: anima ? 'stable_diffusion' : 'lumina2', device: 'default' }),
    12: node('VAELoader', { vae_name: vae }),
    14: node('CLIPTextEncode', { clip: output(11), text: prompt }),
    15: anima || negative ? node('CLIPTextEncode', { clip: output(11), text: negative })
      : node('ConditioningZeroOut', { conditioning: output(14) }),
    16: redraw
      ? node('VAEEncode', { pixels: output(5), vae: output(12) })
      : node(anima ? 'EmptyLatentImage' : 'EmptySD3LatentImage', { width, height, batch_size: 1 }),
    17: node('KSampler', {
      model: output(anima ? 10 : 13), positive: output(14), negative: output(15), latent_image: output(16),
      seed, steps, cfg, sampler_name, scheduler,
      denoise: redraw ? denoise : 1
    }),
    18: node('VAEDecode', { samples: output(17), vae: output(12) }),
    19: node('SaveImage', { images: output(18), filename_prefix: 'InfiniteStudio/Images/' + mode })
  }
  if (!anima) graph[13] = node('ModelSamplingAuraFlow', { model: output(10), shift, sampling: 'flow' })
  if (redraw) {
    graph[4] = node('LoadImage', { image: images[0] })
    graph[5] = scale(width, height)
  }
  return graph
}

export function speakerInstructions(voices) {
  // Audio labels are numbered independently of picture and subject labels.
  const speakers = voices.map(({ index, name }, slot) => {
    const who = name ? ' “' + name + '”' : ''
    const speaker = index === 0 ? 'The main speaker' + who : '<Subject ' + index + '>' + who + ' in <Picture ' + index + '>'
    return speaker + ' speaks with the voice and timbre of <Audio ' + (slot + 1) + '>.'
  })
  if (speakers.length) speakers.push(
    'Use each reference voice only for its assigned speaker. All other speakers use their own distinct natural voices.',
    'Speak only the scripted lines. Do not repeat the words in the reference recordings.'
  )
  return speakers
}

function h3Description(mode, prompt, sound, names, voices) {
  const speakers = speakerInstructions(voices)
  const audio = '\noverall_soundscape:\n' + [...speakers, sound || 'Natural ambience synchronized with the scene.'].join('\n')
    + '\nnon_diegetic_music:\nNone.'
  if (mode === 'ref2video') {
    if (names.length > 1 || names[0]) {
      const definitions = names.map((name, i) =>
        '<Subject ' + (i + 1) + '> refers to ' + (name ? '“' + name + '”' : 'the visual reference')
        + ' in <Picture ' + (i + 1) + '>.'
      )
      return [
        'subject_definitions:',
        ...definitions,
        'summary:',
        '[reference generation] A single shot using the visual references in their specified roles.',
        'retention_analysis:',
        'Match the appearance of each referenced element to its own picture. Preserve the requested scene layout.',
        'detailed_description:',
        '[Shot 1] ' + prompt
      ].join('\n') + audio
    }
    return [
      'subject_definitions:',
      '<Subject 1> denotes the principal subject of <Picture 1>.',
      'summary:',
      '[reference generation] A continuous view of <Subject 1>.',
      'retention_analysis:',
      'Use the visual identity and distinguishing features of <Subject 1> in <Picture 1>.',
      'detailed_description:',
      '[Shot 1] ' + prompt
    ].join('\n') + audio
  }
  let start = ''
  if (mode === 'img2video') {
    const frame = i => '<Picture ' + (i + 1) + '>' + (names[i] ? ' (“' + names[i] + '”)' : '')
    if (names.length === 2) {
      start = 'Begin with ' + frame(0) + ' and end with ' + frame(1) + ' in one continuous shot. '
    } else {
      start = names[0] || voices.length ? 'Begin with ' + frame(0) + '. ' : 'The input image is the opening frame. '
    }
  }
  return 'integrated_multimodal_description:\n[Shot 1] ' + start + prompt + audio
}

export const partLimit = 15

function videoTiming({ width, height, seconds, fps, frames }) {
  const hd = Math.max(width, height) === 1280 && Math.min(width, height) === 720
  fps = fps === undefined ? (hd ? 60 : 24) : Number(fps)
  if (![24, 30, 48, 60].includes(fps)) throw new Error('帧率请选择 24、30、48 或 60 FPS')
  frames = frames === undefined ? Math.round(seconds * fps) : Number(frames)
  if (!Number.isInteger(frames) || frames < 1 || frames > partLimit * fps) {
    throw new Error('每段帧数应为 1 至 ' + (partLimit * fps) + ' 的整数，较长视频需要分段生成')
  }
  // H3 always runs at 24 fps on the 17k + 5 grid. Round up so the
  // generated clip covers the requested duration, including fractional frames.
  const native = Math.ceil(frames * 24 / fps)
  const length = 5 + 17 * Math.ceil(Math.max(0, native - 5) / 17)
  return { length, fps, frames }
}

function retime(graph, images, { length, fps, frames }, nativeClock, audio) {
  // RIFE interpolates intervals, retaining both endpoints. Use the smallest
  // multiplier that provides enough samples, then select exact frame indices.
  // Keep the 24 Hz source clock when trimming H3's extra grid frames.
  // Explicit end-frame shots still need both endpoints of the generated clip.
  const multiplier = nativeClock && frames > 1 ? Math.ceil(fps / 24)
    : Math.max(1, Math.ceil((frames - 1) / (length - 1)))
  if (multiplier > 1) {
    graph[37] = node('FrameInterpolationModelLoader', { model_name: 'rife_v4.26.safetensors' })
    graph[38] = node('FrameInterpolate', { images, multiplier, interp_model: output(37) })
    images = output(38)
  }
  const last = (length - 1) * multiplier
  if (frames !== last + 1 || (nativeClock && fps !== multiplier * 24)) {
    const indexes = Array.from({ length: frames }, (_, i) => {
      if (nativeClock) return Math.min(last, Math.round(i * 24 * multiplier / fps))
      return frames === 1 ? last : Math.round(i * last / (frames - 1))
    })
    graph[39] = node('GetImagesFromBatchIndexed', { images, indexes: indexes.join(',') })
    images = output(39)
  }
  graph[36] = node('ImageFromBatch', { image: images, batch_index: -1, length: 1 })

  // H3 audio uses 40 latents/s. Rounding down can leave the track shorter
  // than the requested clip by a fraction of one latent. Pad before trimming.
  const duration = frames / fps
  if (Math.round(length * 40 / 24) < duration * 40) {
    graph[40] = node('EmptyAudio', { duration: 1 / 40, sample_rate: 32000, channels: 2 })
    graph[41] = node('AudioConcat', { audio1: audio, audio2: output(40), direction: 'after' })
    audio = output(41)
  }
  graph[43] = node('TrimAudioDuration', { audio, start_index: 0, duration })
  graph[42] = node('CreateVideo', {
    images, audio: output(43), fps, bit_depth: 8, color_space: 'sRGB',
    chroma_subsampling: 'auto', codec: 'none'
  })
}

const saveVideo = (source, prefix) => node('SaveVideo', {
  video: output(source), filename_prefix: 'InfiniteStudio/Video/' + prefix,
  format: 'mp4', 'format.codec': 'h264', 'format.codec.encoding': 'auto', codec: 'auto'
})

export const originalSteps = value => [10, 14, 20].includes(Number(value)) ? Number(value) : 14

// One set of effective values for the card, editor and submitted H3 graph.
export function videoTuning(d, segmented = false) {
  const { ref2va: original = false, engine } = videoModelFor(d.videoModel)
  const max = original || d.quality !== 'fast'
  const steps = original ? originalSteps(d.bf16Steps) : Number(d.tuneSteps || (max ? 8 : 4))
  const dense = original || (d.tuneAttention ? d.tuneAttention === 'dense' : max)
  const protection = d.tuneReference || (max ? 'Heavy Enforcement' : 'Off')
  const amount = d.detail === 'off' ? 0 : Number(d.tuneSharpen || (d.detail === 'light' ? 0.32 : 0.58))
  // InfiniteStudioSegment supports only automatic encoding and CRF 10.
  const encoding = d.tuneCrf === '' || d.tuneCrf == null ? (max ? 10 : 'auto') : d.tuneCrf
  const crf = encoding === 'auto' ? null : segmented ? 10 : Number(encoding)
  if (engine === 'tela') {
    // Do not reuse 4/6/8-step native turbo settings with a base NVFP4 checkpoint.
    const steps = [25, 28, 32].includes(+d.tuneSteps) ? +d.tuneSteps : 28
    return { steps, dense: d.tuneAttention === 'dense', protection: 'Off', amount, crf }
  }
  return { steps, dense, protection, amount, crf }
}

function videoGraph({ mode, prompt, sound, seed, width, height, seconds, fps, frames, guide,
  images, names, voices, videoModel, videoTrack, detail, frameTiming, tuning }) {
  const { unet, encoder, id, ref2va: original = false } = videoModelFor(videoModel)
  const { steps, dense, protection, amount, crf } = tuning
  const timing = videoTiming({ width, height, seconds, fps, frames })
  const selected = videoModelFor(videoModel)
  if (selected.engine === 'tela') {
    return telaVideoGraph({
      mode, prompt: h3Description(mode, prompt, sound, names, voices), seed, width, height,
      images, voices, guide: guide ? inputPath(guide) : null, model: selected, detail,
      videoTrack, frameTiming, tuning, timing
    }, finishVideoGraph)
  }
  const w = Math.ceil(width / 32) * 32
  const h = Math.ceil(height / 32) * 32
  const reference = usesH3References({ mode, voices, videoModel: id })
  const condition = {
    width: w, height: h, length: timing.length, clip: output(21), vae: output(22),
    prompt: h3Description(mode, prompt, sound, names, voices)
  }
  if (reference) {
    condition.audio_vae = output(23)
    condition.ref_image_size = 'match'
    // H3's dynamic input slots are zero-based, but the tokenizer labels each
    // visual block as <Picture 1>, <Picture 2>, ... in this exact order.
    images.forEach((_, index) => {
      condition['ref_images.ref_image_' + index] = output(loaderId(index))
    })
  } else if (mode === 'img2video') {
    condition.first_frame = output(5)
    if (images.length === 2) condition.last_frame = output(6)
  }
  // Only the fused Turbo checkpoint uses SLA and the extra sigma shift.
  const model = output(original ? 20 : 26)
  const graph = {
    20: node('UNETLoader', {
      unet_name: unet,
      weight_dtype: 'default'
    }),
    21: node('CLIPLoader', {
      clip_name: encoder, type: 'minimax', device: 'default'
    }),
    22: node('VAELoader', { vae_name: 'minimax_h3_video_vae_int8_convrot.safetensors' }),
    23: node('VAELoader', { vae_name: 'minimax_h3_audio_vae_fp32.safetensors' }),
    27: node('KSamplerSelect', { sampler_name: 'res_multistep' }),
    28: node('BasicScheduler', { model, scheduler: 'simple', steps, denoise: 1 }),
    29: node(reference ? 'MiniMaxH3ReferenceToVideo' : 'MiniMaxH3ImageToVideo', condition),
    30: node('RandomNoise', { noise_seed: seed }),
    31: node('BasicGuider', { model, conditioning: output(29) }),
    32: node('SamplerCustomAdvanced', {
      noise: output(30), guider: output(31), sampler: output(27), sigmas: output(28), latent_image: output(29, 1)
    }),
    33: node('VAEDecode', { samples: output(32), vae: output(22) }),
    34: node('VAEDecodeAudio', { samples: output(32), vae: output(23) })
  }
  if (!original) Object.assign(graph, {
    24: node('MiniMaxChunkFeedForward', { model: output(20), chunks: 4, seq_threshold: 4096 }),
    25: node('H3SLAAttention', {
      // Keep the precision override active even when every step is dense.
      model: output(24), sparsity_ratio: dense ? 0.85 : 0.9, block_size: '64', min_seq_len: 8192, dense_last_steps: dense ? steps : 0,
      protect_audio: true, enabled: true, dense_steps: dense ? '0-' + (steps - 1) : '1', dense_backend: dense ? 'pytorch' : 'comfy_kitchen',
      disable_fp16_accum: true, stabilize_motion: false, reference_protection: images.length ? (dense ? 'Heavy Enforcement' : protection) : 'Off',
      tail_correction: false, use_int8_qk: !dense, engine: 'comfy_kitchen', token_aug: '0', ref_bias: 0
    }),
    26: node('MiniMaxH3SigmaShift', { model: output(25), shift_video: 12, shift_audio: 3 }),
  })
  images.forEach((image, index) => {
    graph[loaderId(index)] = node('LoadImage', { image })
    if (mode === 'img2video') graph[5 + index] = scale(w, h, loaderId(index))
  })
  voices.forEach(({ path }, slot) => {
    graph[60 + slot] = node('LoadAudio', { audio: path })
    condition['ref_audios.ref_audio_' + slot] = output(60 + slot)
  })
  function addGuide(id, image, frame_idx) {
    graph[id] = node('MiniMaxH3AddGuide', {
      positive: graph[31].inputs.conditioning, latent: output(29, 1), vae: output(22), image, frame_idx
    })
    graph[31].inputs.conditioning = output(id)
  }
  if (guide) {
    if (!reference || mode === 'img2video') throw new Error('此模式不支持单独的续接引导图')
    // Anchor the previous segment at frame 0 without renumbering any of
    // the reference pictures or consuming one of their nine slots.
    graph[44] = node('LoadImage', { image: inputPath(guide) })
    addGuide(45, output(44), 0)
  } else if (reference && mode === 'img2video') {
    // Reference images describe the content. Anchor their canvas-sized
    // keyframes explicitly, as ReferenceToVideo has no first/last inputs.
    addGuide(45, output(5), 0)
    if (images.length === 2) addGuide(46, output(6), -1)
  }

  return finishVideoGraph(graph, output(33), output(34), {
    width, height, w, h, amount, detail, frameTiming, mode, images, timing, crf
  })
}

function finishVideoGraph(graph, pixels, audio, { width, height, w, h, amount, detail, frameTiming, mode, images, timing, crf }) {
  if (width !== w || height !== h) {
    graph[35] = node('ImageCrop', { image: pixels, width, height, x: (w - width) / 2, y: (h - height) / 2 })
    pixels = output(35)
  }
  // Filter native frames only, before allocating the much larger RIFE batch.
  if (amount > 0 && (detail === 'clear' || detail === 'light')) {
    graph[47] = node('ImageSharpenKJ', {
      image: pixels, method: 'adaptive_usm', 'method.strength': amount,
      'method.radius': 1.15, 'method.threshold': 0.055
    })
    pixels = output(47)
  }
  retime(graph, pixels, timing, frameTiming === 'native' && !(mode === 'img2video' && images.length === 2), audio)
  graph[8] = saveVideo(42, mode)
  if (crf !== null) Object.assign(graph[8].inputs, {'format.codec.encoding': 're-encode', 'format.codec.encoding.crf': crf})
  graph[9] = node('SaveImage', { images: output(36), filename_prefix: 'InfiniteStudio/Frames/' + mode + '_last' })
  return graph
}

/** Concatenate compatible on-disk MP4 segments without a full RGB frame batch. */
export function buildJoin(paths, mode) {
  const editing = mode === 'join'
  if (!editing && !['txt2video', 'img2video', 'ref2video'].includes(mode)) throw new Error('请选择视频生成模式')
  if (!Array.isArray(paths) || paths.length < 2 || paths.length > (editing ? 100 : 6)) {
    throw new Error(editing ? '视频合一需要 2 至 100 段视频' : '合并视频需要 2 至 6 个片段')
  }
  const graph = {}
  const inputs = { codec: 'auto' }
  for (const [index, value] of paths.entries()) {
    const file = inputPath(value, '视频')
    const loader = editing ? index + 10 : index + 1
    if (editing && !/\.(mp4|mov|webm|m4v|mkv|avi)( \[output\])?$/i.test(file)) throw new Error('请连接有效的视频文件')
    if (!editing && !/\.mp4 \[output\]$/i.test(file)) throw new Error('请使用 ComfyUI 输出的 MP4 片段')
    graph[loader] = node('LoadVideo', { file })
    inputs['videos.video' + index] = output(loader)
  }
  graph[7] = node('ConcatenateVideo', inputs)
  graph[8] = saveVideo(7, editing ? 'Edited/Joined' : mode + '_joined')
  return graph
}

/** Return the "prompt" member of a ComfyUI /api/prompt request.
 * Nonempty images replaces the legacy image argument. Its order determines
 * reference numbers or first/last frames. imageNames is an optional parallel list.
 * voices maps up to three audio clips to 1-based picture indices in Ref2V,
 * or a single clip to the main speaker (index 0) in text/first-frame shots.
 * For video, frames takes precedence over seconds and applies to one segment.
 */
export function buildPrompt({
  mode, prompt, sound = '', seed = Math.floor(Math.random() * 2 ** 32),
  imageSteps, imageCfg, imageShift, imageSampler, imageScheduler, negative,
  width = 832, height = 480, seconds = 5, fps, frames, guide, imageModel, sheetMode, videoModel, bf16Steps, detail, frameTiming, image, images = [], imageNames = [], voices = [], denoise = 0.65, quality = 'max', h3Prompt,
  tuneSteps, tuneAttention, tuneReference, tuneSharpen, tuneCrf, videoTrack
}) {
  if (!['txt2img', 'img2img', 'txt2video', 'img2video', 'ref2video'].includes(mode)) {
    throw new Error('未知的生成模式')
  }
  if (typeof prompt !== 'string' || !prompt.trim()) throw new Error('请填写提示词')
  if (!Array.isArray(images) || !Array.isArray(imageNames)) throw new Error('图片及称呼需按顺序传入数组')
  const paths = mode.startsWith('txt') ? [] : images.length ? images : [image]
  if (mode === 'ref2video' && paths.length > 9) throw new Error('参考生视频最多使用 9 张图片')
  if (mode === 'img2video' && paths.length > 2) throw new Error('图生视频最多使用首帧和尾帧两张图片')
  if (mode === 'img2img') {
    const max = referenceLimit({ imageModel, sheetMode })
    if (paths.length > max) throw new Error('图生图仅支持 ' + max + ' 张输入图')
  }
  const sources = Array.from(paths, path => inputPath(path))
  const names = sources.map((_, i) => label(imageNames[i]))
  const speakers = voiceInputs(mode, voices, names)
  width = Number(width)
  height = Number(height)
  seed = Number(seed)
  if (![width, height].every(n => n >= 32 && n <= 16384 && n % 16 === 0)) {
    throw new Error('宽高需为 16 的倍数，范围为 32 至 16384')
  }
  if (!Number.isSafeInteger(seed) || seed < 0) throw new Error('种子应为非负安全整数')
  const params = { mode, prompt: prompt.trim(), seed, width, height }
  return mode.endsWith('video')
    ? videoGraph({ ...params, prompt: h3Prompt?.trim() || params.prompt, videoModel, videoTrack, detail, frameTiming,
      tuning: videoTuning({ quality, videoModel, bf16Steps, detail, tuneSteps, tuneAttention, tuneReference, tuneSharpen, tuneCrf }),
      images: sources, names, voices: speakers, sound: String(sound ?? '').trim(), seconds: Number(seconds), fps, frames, guide })
    : imageGraph({ ...params, imageModel, images: sources, denoise: Number(denoise),
      tuning: imageTuning({ imageModel, imageSteps, imageCfg, imageShift, imageSampler, imageScheduler, negative }) })
}
