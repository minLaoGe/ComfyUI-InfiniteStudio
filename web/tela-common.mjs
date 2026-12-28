// Only local Tela nodes are used. Re-read the installed server default before
// submitting, so a board cannot supply its own URL or authentication details.
export const telaURL = 'http://127.0.0.1:8080'

export function telaRefs(graph, imageOutputs, audioOutputs = [], start = 70) {
  let prev
  for (const [kind, outputs] of [['image', imageOutputs], ['audio', audioOutputs]]) {
    for (const source of outputs) {
      const id = String(start++)
      if (graph[id]) throw Error('Tela 参考素材节点编号重复')
      const inputs = { [kind]: source }
      if (prev) inputs.prev_refs = prev
      graph[id] = { class_type: 'TelaRefs', inputs }
      prev = [id, 0]
    }
  }
  return prev
}

const local = host => ['localhost', '127.0.0.1', '[::1]'].includes(host)
function localAddress(value) {
  try {
    const url = new URL(value || telaURL)
    if (local(url.hostname) && ['http:', 'https:'].includes(url.protocol) &&
        !url.username && !url.password && url.pathname === '/' && !url.search && !url.hash) return url.origin
  } catch {}
  throw Error('请检查 ComfyUI 的 Tela 节点默认地址，需要本机服务地址')
}

export function telaErrorMessage(message) {
  if (/tela/i.test(message) && /out of memory/i.test(message)) {
    const free = /(\d+(?:\.\d+)?\s*\/\s*\d+(?:\.\d+)?\s*GiB) free/i.exec(message)?.[1]
    return 'Tela 显存不足' + (free ? '（可用 / 总量 ' + free + '）' : '') +
      '。请等其他显卡任务结束后重试。若仍不足，可降低分辨率或缩短单段时长。'
  }
  if (/^tela serve unreachable at /i.test(message)) {
    return 'ComfyUI 无法连接本机 Tela，请检查服务是否已启动，以及节点的 server_url 和服务端口是否一致。'
  }
  return message
}

// /free runs when the whole queue is idle, too late for mixed-engine batches.
// Tie cleanup to the render's required URL so it runs in the worker, once per
// workflow, before any of the parallel views can ask Tela to allocate VRAM.
function prepareRender(graph, nodes, addresses, kind) {
  const prepared = new Map()
  for (const n of nodes) {
    const base = addresses.get(n.class_type)
    if (!base) continue
    if (!kind) {
      n.inputs.server_url = base
      continue
    }
    if (!prepared.has(base)) {
      const id = 'prepare_tela_' + prepared.size
      let inputs = {server_url: base}
      if (kind === 'VRAM_Debug') {
        // This older node has no IS_CHANGED. Vary its upstream cache key on
        // every submission while passing the exact same local address through.
        const trigger = id + '_url'
        graph[trigger] = {class_type: 'StringSubstring',
          inputs: {string: base + '#' + crypto.randomUUID(), start: 0, end: base.length},
          _meta: {title: 'Tela · 准备本机地址'}}
        inputs = {any_input: [trigger, 0], unload_all_models: true, gc_collect: true, empty_cache: true}
      }
      graph[id] = {class_type: kind, inputs, _meta: {title: 'Tela · 释放原生模型显存'}}
      prepared.set(base, [id, 0])
    }
    n.inputs.server_url = prepared.get(base)
  }
}

// Cache discovery only briefly during bulk submission. A failed Tela check
// must not stop unrelated native jobs in the same batch.
export function telaPreflight(request) {
  const cached = new Map()
  let hasHealthRoute = true
  async function optionalNode(type) {
    try { return (await request('/object_info/' + type))?.[type] }
    catch (error) { if (error.status !== 404) throw error }
  }
  async function check(key, run) {
    let entry = cached.get(key)
    if (!entry || Date.now() >= entry.expires) {
      entry = { expires: Date.now() + 5000, result: run() }
      cached.set(key, entry)
    }
    try { return await entry.result }
    catch (error) {
      if (cached.get(key) === entry) cached.delete(key)
      throw Object.assign(error, { status: 422 })
    }
  }
  return async graph => {
    const nodes = Object.values(graph).filter(n => n.class_type?.startsWith('Tela'))
    if (!nodes.length) return
    const types = [...new Set(nodes.map(n => n.class_type))]
    const addresses = new Map()
    await Promise.all(types.map(type => check(type, async () => {
      const data = await request('/object_info/' + type)
      if (!data?.[type]) throw Error('ComfyUI 缺少 ' + type + '，请检查 Tela 节点是否已加载')
      if (type.endsWith('Render')) return localAddress(data[type].input?.required?.server_url?.[1]?.default)
    }).then(url => { if (url) addresses.set(type, url) })))
    for (const [type, base] of addresses) {
      // ComfyUI restricts connect-src to self. Ask the server to check its
      // installed node, never send prompts, credentials or a URL to the route.
      if (!hasHealthRoute || !local(globalThis.location?.hostname)) continue
      await check(base, async () => {
        let status
        try {
          status = await request('/infinite-studio/tela-health/' + type)
        } catch (error) {
          // An already-running ComfyUI can serve the new JS before it loads
          // the Python route. In that case the render node handles connectivity.
          if (error.status !== 404) throw error
          hasHealthRoute = false
          return
        }
        if (status?.ok !== true) throw Error(status?.error || 'ComfyUI 未能确认本机 Tela 的运行状态')
      })
    }
    let kind
    if (addresses.size && local(globalThis.location?.hostname)) {
      kind = await check('prepare', async () => {
        const type = 'InfiniteStudioPrepareTela'
        if ((await optionalNode(type))?.output?.[0] === 'STRING') return type
        // A hot-upgraded server can already have the equivalent KJNodes
        // passthrough. Avoid unloading other workflows on concurrent servers.
        const debug = await optionalNode('VRAM_Debug')
        if (debug?.output?.[0] !== '*' || !debug.input?.optional?.any_input ||
            !['unload_all_models', 'gc_collect', 'empty_cache'].every(k => debug.input.required?.[k])) return
        if ((await optionalNode('StringSubstring'))?.output?.[0] !== 'STRING') return
        const args = (await request('/system_stats'))?.system?.argv
        if (Array.isArray(args) && !args.some(a => /^--max-concurrent-workflows(?:=|$)/.test(a))) return 'VRAM_Debug'
      })
    }
    prepareRender(graph, nodes, addresses, kind)
  }
}
