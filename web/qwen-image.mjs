const node = (class_type, inputs) => ({ class_type, inputs })

// Mirrors the native Qwen-Image 2.1 templates with custom output size enabled.
// Editing uses reference conditioning and starts from noise at full denoise.
export function qwenImageGraph({ mode, prompt, seed, width, height, images, model, tuning }) {
  const { steps, cfg, sampler_name, scheduler, negative } = tuning
  const encode = { clip: ['11', 0], prompt, negative_prompt: negative, resolution: 1024 }
  const graph = {
    10: node('UNETLoader', { unet_name: model.unet, weight_dtype: 'default' }),
    11: node('CLIPLoader', { clip_name: model.encoder, type: 'qwen_image', device: 'default' }),
    12: node('VAELoader', { vae_name: model.vae }),
    13: node('QwenImage21Cache', { model: ['10', 0], device: 'auto', dtype: 'default' }),
    14: node('TextEncodeQwenImage21', encode),
    16: node('EmptyLatentImage', { width, height, batch_size: 1 }),
    17: node('KSampler', {
      model: ['13', 0], positive: ['14', 0], negative: ['14', 1], latent_image: ['16', 0],
      seed, steps, cfg, sampler_name, scheduler, denoise: 1
    }),
    18: node('VAEDecode', { samples: ['17', 0], vae: ['12', 0] }),
    19: node('SaveImage', { images: ['18', 0], filename_prefix: 'InfiniteStudio/Images/' + mode })
  }
  if (mode === 'img2img') {
    encode.vae = ['12', 0]
    images.forEach((image, index) => {
      const id = index === 0 ? 4 : 49 + index
      graph[id] = node('LoadImage', { image })
      encode['images.image_' + (index + 1)] = [String(id), 0]
    })
  }
  return graph
}
