// A mapping uses the exact relative values returned by ComfyUI's loader menus.
// Both the browser and tools/check.mjs run this resolver before submission.
const fields = new Map([
  ['UNETLoader', 'unet_name'],
  ['CLIPLoader', 'clip_name'],
  ['VAELoader', 'vae_name'],
  ['FrameInterpolationModelLoader', 'model_name'],
])

export function resolveModels(graph, info, aliases = {}) {
  if (!aliases || Array.isArray(aliases) || typeof aliases !== 'object') {
    throw Error('models.local.json 应为文件名映射对象')
  }
  const problems = new Set()
  const updates = []
  for (const {class_type: type, inputs} of Object.values(graph)) {
    const key = fields.get(type)
    if (!key) continue
    const name = inputs[key]
    const target = Object.hasOwn(aliases, name) ? aliases[name] : name
    const field = info[type]?.input?.required?.[key] ?? info[type]?.input?.optional?.[key]
    const menu = Array.isArray(field?.[0]) ? field[0] : field?.[1]?.options
    if (!Array.isArray(menu)) {
      problems.add('无法读取模型列表 ' + type + '.' + key)
      continue
    }
    if (typeof target !== 'string' || !target || /^(?:[/\\]|[a-z][a-z0-9+.-]*:)|(?:^|[/\\])\.\.(?:[/\\]|$)|\0/i.test(target)) {
      problems.add('无效的相对文件名 ' + name)
      continue
    }
    const norm = x => x.replaceAll('\\', '/')
    const exact = menu.filter(x => typeof x === 'string' && norm(x) === norm(target))
    const matches = exact.length || Object.hasOwn(aliases, name) ? exact :
      menu.filter(x => typeof x === 'string' && norm(x).split('/').at(-1) === name)
    if (matches.length !== 1) {
      problems.add(type + (matches.length ? ' 有多个同名文件，请明确指定 ' : ' 未找到 ') + target)
    } else {
      updates.push([inputs, key, matches[0]])
    }
  }
  if (problems.size) throw Error([...problems, '请核对模型选择和 web/models.local.json'].join('\n'))
  for (const [inputs, key, value] of updates) inputs[key] = value
  return graph
}

export async function adaptModels(graph, request) {
  const types = new Set(Object.values(graph).map(n => n.class_type).filter(t => fields.has(t)))
  if (!types.size) return
  const config = await fetch(new URL('./models.local.json', import.meta.url), {cache:'no-store'})
  if (!config.ok && config.status !== 404) throw Error('无法读取 web/models.local.json')
  let aliases = {}
  if (config.ok) {
    try { aliases = await config.json() }
    catch { throw Error('web/models.local.json 需要有效的 JSON') }
  }
  const lists = await Promise.all([...types].map(type => request('/object_info/' + type)))
  resolveModels(graph, Object.assign({}, ...lists), aliases)
}
