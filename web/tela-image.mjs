import { telaURL, telaRefs } from './tela-common.mjs?v=tela1'

// H3 Image has its own six-step PDD schedule. A zero step count tells the
// official node to leave the schedule to the checkpoint, including on edits.
export function addTelaImage(graph, id, {model, prompt, width, height, seed, refs, ref_image}) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new Error('Tela 图片种子应为 0 至 4294967295 之间的整数')
  }
  const w = Math.ceil(width / 32) * 32, h = Math.ceil(height / 32) * 32
  const inputs = {server_url: telaURL, model, prompt, size: w+'x'+h, seed, steps: 0, cfg: 1}
  if (ref_image) inputs.ref_image = ref_image
  if (refs) inputs.refs = refs
  graph[id] = {class_type: 'TelaImageRender', inputs}
  const image = [String(id), 0]
  if (w === width && h === height) return image
  // The canvas accepts multiples of 16. H3 needs 32, even for 768×432 tiles.
  graph[id+1] = {class_type: 'ImageCrop', inputs: {image, width, height, x:(w-width)/2, y:(h-height)/2}}
  return [String(id+1), 0]
}

export function telaImageGraph({mode, prompt, seed, width, height, images, model}) {
  const graph = {}
  const sources = images.map((image, index) => {
    const id = index === 0 ? 4 : 49 + index
    graph[id] = {class_type: 'LoadImage', inputs: {image}}
    return [String(id), 0]
  })
  for (const tag of prompt.matchAll(/<Picture\s+(\d+)>/gi)) {
    if (!sources[Number(tag[1])-1]) throw new Error(tag[0]+' 对应的参考图不存在，请从 @ 列表中重新选图')
  }
  const input = sources.length > 1 ? {refs: telaRefs(graph, sources)} : {ref_image: sources[0]}
  const result = addTelaImage(graph, 17, {model: model.checkpoint, prompt, seed, width, height, ...input})
  graph[19] = {class_type: 'SaveImage', inputs: {images: result, filename_prefix: 'InfiniteStudio/Images/'+mode}}
  return graph
}
