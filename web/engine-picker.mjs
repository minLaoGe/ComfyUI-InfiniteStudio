import { imageModelFor, videoModelFor } from './recipes.mjs?v=tela1'

export const defaultTelaVideo = mode => mode === 'ref2video' ? 'tela-ref2va' : 'tela-fl2va'

// Persist the selected model id as the single source of truth. This also
// covers existing boards, undo, and drafts reconstructed from a result.
export function enginePicker($, imagePanel, referenceCount) {
  const engine = $('#engine'), mode = $('#mode')
  const image = $('#imageModel'), video = $('#videoModel')
  const steps = $('#tuneSteps'), attention = $('#tuneAttention')
  let nativeImage, nativeVideo
  const isVideo = () => mode.value.endsWith('video')
  const active = () => isVideo() ? videoModelFor(video.value) : imageModelFor(image.value)

  function fill(d) {
    const prev = d.nativeModel
    nativeImage = imageModelFor(image.value === 'tela-image' ? prev : image.value).id
    nativeVideo = videoModelFor(videoModelFor(video.value).engine ? prev : video.value).id
    engine.value = active().engine || 'native'
  }
  function collect(d) {
    if (engine.value === 'tela') d.nativeModel = isVideo() ? nativeVideo : nativeImage
  }
  function select() {
    const tela = engine.value === 'tela'
    if (isVideo()) {
      const current = videoModelFor(video.value)
      if (!current.engine) nativeVideo = current.id
      if (tela !== (current.engine === 'tela')) {
        video.value = tela ? defaultTelaVideo(mode.value) : nativeVideo
        steps.value = attention.value = ''
        $('#tuneReference').value = ''
      }
      if (tela && mode.value === 'ref2video') video.value = 'tela-ref2va'
    } else {
      const current = imageModelFor(image.value)
      if (!current.engine) nativeImage = current.id
      if (tela !== (current.engine === 'tela')) {
        const multi = referenceCount() > (imageModelFor(nativeImage).references || 1)
        image.value = tela ? 'tela-image' : multi ? 'qwen21' : nativeImage
        imagePanel.changeModel()
      }
    }
  }
  function update() {
    const selected = active()
    engine.value = selected.engine || 'native'
    const tela = engine.value === 'tela'
    for (const [menu, lookup] of [[image, imageModelFor], [video, videoModelFor]]) {
      for (const opt of menu.options) {
        opt.hidden = (lookup(opt.value).engine === 'tela') !== tela
        if (menu === video) {
          opt.disabled = opt.value === 'tela-fl2va' && mode.value === 'ref2video'
          opt.title = opt.disabled ? '多图参考请选 Ref2VA，首尾帧请切换到图生视频' : ''
        }
      }
    }
    engine.title = tela ? 'Tela 本机推理 · NVFP4 · 通过 ComfyUI 队列执行' : 'ComfyUI 原生推理'
    const telaVideo = videoModelFor(video.value).engine === 'tela'
    for (const opt of steps.options) {
      if (opt.value) opt.hidden = opt.disabled = (+opt.value >= 25) !== telaVideo
    }
    attention.options[2].textContent = telaVideo ? '稀疏 Spark' : '稀疏 SLA'
  }
  return { fill, collect, select, update }
}
