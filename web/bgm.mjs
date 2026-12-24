// Mix after H3 decoding, so music never becomes a voice reference.
// The uploaded WAV covers the full timeline, including repeated short tracks.
export function mixBgm(graph, bgm, offsetSeconds = 0, durationSeconds = graph[43]?.inputs.duration) {
  if (!bgm?.path || !graph[42]) return graph
  const volume = Number(bgm.volume ?? 25)
  if (!Number.isFinite(volume) || volume < 0 || volume > 100) {
    throw new Error('背景音乐音量应为 0 到 100 之间的百分比')
  }
  if (volume === 0) return graph

  const path = typeof bgm.path === 'string' ? bgm.path.replaceAll('\\', '/') : ''
  if (!path.trim() || path.startsWith('/') || path.includes(':') || path.includes('\0') || path.split('/').includes('..')) {
    throw new Error('请使用 ComfyUI 中的背景音乐相对路径')
  }
  if (!Number.isFinite(offsetSeconds) || offsetSeconds < 0 ||
      !Number.isFinite(durationSeconds) || durationSeconds <= 0 || offsetSeconds + durationSeconds > 30) {
    throw new Error('背景音乐片段应在 0 到 30 秒之间')
  }

  // AudioAdjustVolume takes whole dB. AudioMerge keeps the length of audio1
  // and normalizes the sum only if a peak would clip.
  const gainDb = Math.max(-100, Math.round(20 * Math.log10(volume / 100))) || 0
  graph[80] = { class_type: 'LoadAudio', inputs: { audio: path } }
  graph[81] = { class_type: 'TrimAudioDuration', inputs: {
    audio: ['80', 0], start_index: offsetSeconds, duration: durationSeconds
  } }
  graph[82] = { class_type: 'AudioAdjustVolume', inputs: { audio: ['81', 0], volume: gainDb } }
  graph[83] = { class_type: 'AudioMerge', inputs: {
    audio1: ['43', 0], audio2: ['82', 0], merge_method: 'add'
  } }
  graph[42].inputs.audio = ['83', 0]
  return graph
}
