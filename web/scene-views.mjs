import {buildPrompt,imageModelFor} from './recipes.mjs?v=tela1'
import {addTelaImage} from './tela-image.mjs?v=tela1'

const views = [
  ['Right', '右侧', '向右转 90°，正面右缘的物件接到画面左缘', 65],
  ['Back', '背面', '向后转 180°，看向来路，避免镜像或重复正面构图', 75],
  ['Left', '左侧', '向左转 90°，正面左缘的物件接到画面右缘', 65]
]

function integer(value, fallback, min, max, name) {
  if (value == null || value === '') return fallback
  const n = Number(value)
  if (!['number','string'].includes(typeof value) || !String(value).trim() ||
      !Number.isInteger(n) || n < min || n > max) {
    throw new Error(name+'应为 '+min+' 至 '+max+' 之间的整数')
  }
  return n
}

// Reuse the standard image recipe so that model, sampler and negative settings
// apply to all three redraws. The upper-left tile bypasses sampling entirely.
export function sceneViewsGraph(options) {
  if (options.mode !== 'img2img') throw new Error('场景四视图需要图生图模式和一张母图')
  const family = imageModelFor(options.imageModel).family
  const qwen = family === 'qwen', tela = family === 'tela', referenceModel = qwen || tela
  if (referenceModel && options.images?.length > 1) throw new Error('场景四视图仅支持一张母图')
  const {viewSeedMode='offset'} = options
  const viewCrop = referenceModel ? 'off' : options.viewCrop ?? 'off'
  if (!['same','offset'].includes(viewSeedMode)) throw new Error('场景四视图种子模式无效')
  if (!['off','sides','legacy'].includes(viewCrop)) throw new Error('场景四视图裁切方式无效')
  const weight = referenceModel ? 0 : integer(options.viewPromptWeight,65,0,100,'方向提示词权重')
  const radius = referenceModel ? 0 : integer(options.viewBlur,0,0,31,'参考图模糊半径')
  const graph = buildPrompt({...options,mode:'img2img',width:768,height:432})
  const sampler = graph[17].inputs
  const edit = qwen ? graph[14].inputs : tela ? sampler : null
  delete graph[17]
  delete graph[18]
  const node = (id,class_type,inputs) => {
    graph[id] = {class_type,inputs}
    return [String(id),0]
  }
  const stitch = (id,image1,image2,direction) => node(id,'ImageStitch',{
    image1,image2,direction,match_image_size:true,spacing_width:0,spacing_color:'black'
  })
  const front = ['5',0]
  if (referenceModel) {
    // Use the same original image for all edits and scale just its grid tile.
    node(5,'ImageScale',{image:['4',0],width:768,height:432,upscale_method:'lanczos',crop:'center'})
    delete graph[14]
  }
  // The original scene recipe used full-height 660×720 strips from a
  // 1280×720 source. Only reproduce that stretch when explicitly selected.
  const legacy = viewCrop === 'legacy'
  if (legacy) graph[5].inputs.crop = 'disabled'
  const source = legacy
    ? node(7,'ImageScale',{...graph[5].inputs,width:1280,height:720})
    : front
  const guide = radius ? node(6,'ImageBlur',{
    image:source,blur_radius:radius,sigma:Math.min(10,radius/2)
  }) : source
  if (!referenceModel) graph[16].inputs.pixels = legacy ? node(41,'ImageScale',{...graph[5].inputs,image:guide}) : guide
  const [right,back,left] = views.map(([key,label,direction,defaultStrength],index) => {
    const base = 30 + index*10
    const raw = options['view'+key] ?? ''
    if (typeof raw !== 'string') throw new Error(label+'提示词应为文字')
    const strength = referenceModel ? 100 : integer(options['view'+key+'Strength'],defaultStrength,1,100,label+'重绘强度')
    const delta = viewSeedMode === 'same' ? 0 : index
    let latent = ['16',0]
    if (viewCrop !== 'off' && key !== 'Back') {
      // The new sides option preserves the 16:9 aspect ratio of each tile.
      const [width,height,x,y] = legacy ? [660,720,620,0] : [384,216,384,108]
      const side = node(base,'ImageCrop',{
        image:guide,width,height,x:key==='Right'?x:0,y
      })
      const pixels = node(base+1,'ImageScale',{...graph[5].inputs,image:side})
      latent = node(base+2,'VAEEncode',{pixels,vae:['12',0]})
    }
    let positive = ['14',0], negative = sampler.negative
    if (referenceModel) {
      const prompt = [edit.prompt, '从参考图的同一位置'+direction+'。仅生成单幅'+label+'空镜，保持建筑、材质和光照一致。', raw.trim()].filter(Boolean).join('\n')
      if (tela) return addTelaImage(graph,base+5,{model:edit.model,ref_image:edit.ref_image,
        prompt,seed:(edit.seed+delta)>>>0,width:768,height:432})
      positive = node(base+3,'TextEncodeQwenImage21',{...edit,prompt})
      negative = [positive[0],1]
    } else if (weight > 0) {
      const global = graph[14].inputs.text
      const text = raw.trim() || global+'\n本次仅生成单幅'+label+'空镜。'+direction+'，保持原有建筑、材质和光照，空场景、无人物、无动物。'
      const local = node(base+3,'CLIPTextEncode',{clip:['11',0],text})
      // Comfy truncates the "from" embedding to the length of "to". Use text
      // length as a token-count proxy so a short direction keeps scene context.
      const anchorGlobal = !legacy && weight < 100 && text.length < global.length
      positive = node(base+4,'ConditioningAverage',{
        conditioning_to:anchorGlobal ? positive : local,
        conditioning_from:anchorGlobal ? local : positive,
        conditioning_to_strength:(anchorGlobal ? 100-weight : weight)/100
      })
    }
    const seed = sampler.seed > Number.MAX_SAFE_INTEGER-delta
      ? sampler.seed-Number.MAX_SAFE_INTEGER+delta-1 : sampler.seed+delta
    const samples = node(base+5,'KSampler',{
      ...sampler,latent_image:latent,positive,negative,seed,denoise:strength/100
    })
    return node(base+6,'VAEDecode',{samples,vae:['12',0]})
  })
  const top = stitch(60,front,right,'right')
  const bottom = stitch(61,left,back,'right')
  graph[19].inputs.images = stitch(62,top,bottom,'down')
  graph[19].inputs.filename_prefix = 'InfiniteStudio/Images/scene_views'
  return graph
}
