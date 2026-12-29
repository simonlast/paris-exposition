// Draws what rec.js has written down, in a page that has nothing else.
window.play = async (base, { frames = 3, again = 0, poses } = {}) => {
  const t = [], tick = (n) => t.push([n, Math.round(performance.now() * 10) / 10])
  tick('begin')
  const F = await (await fetch(base + 'frame.json')).json()
  tick('list')
  const load = async (n, from, size) => new Uint8Array(await (await fetch(base + n, size ? { headers: { Range: `bytes=${from}-${from + size - 1}` } } : {})).arrayBuffer())
  // All in runs of up to 64 MB, six beside each other.
  const parts = [], runs = []
  F.parts.forEach((p, i) => {
    const r = runs.at(-1)
    if (r && r.from + r.size === p.from && r.size + p.bytes <= 64 << 20) { r.size += p.bytes; r.of.push(i) } else runs.push({ from: p.from, size: p.bytes, of: [i] })
  })
  const left = [...runs]
  const some = async () => { for (let r; (r = left.shift()); ) { const all = await load('all', r.from, r.size); for (const i of r.of) parts[i] = all.subarray(F.parts[i].from - r.from, F.parts[i].from - r.from + F.parts[i].bytes) } }
  const coming = Promise.all([load('data'), some(), some(), some(), some(), some(), some()])
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' })
  const limits = {}
  for (const k in F.limits) if (adapter.limits[k] !== undefined && !/Subgroup/i.test(k)) limits[k] = F.limits[k]
  const d = await adapter.requestDevice({ requiredFeatures: F.features.filter((f) => adapter.features.has(f)), requiredLimits: limits })
  const errors = (window.errors = [])
  d.addEventListener('uncapturederror', (e) => errors.length < 20 && errors.push(e.error.message.slice(0, 400)))
  const canvas = document.querySelector('canvas')
  canvas.width = F.canvas.width
  canvas.height = F.canvas.height
  const context = canvas.getContext('webgpu')
  context.configure({ device: d, format: F.canvas.format, usage: F.canvas.usage, alphaMode: F.canvas.alphaMode, colorSpace: F.canvas.colorSpace })
  tick('device')
  const O = new Map()
  let data
  const live = (v) => {
    if (v === null || typeof v !== 'object') return v
    if ('$' in v) return get(v.$)
    if ('d' in v && typeof v.d === 'number') { const [a, n] = F.at[v.d]; return data.subarray(a, a + n) }
    if (Array.isArray(v)) return v.map(live)
    const o = {}
    for (const k in v) o[k] = live(v[k])
    return o
  }
  let shown
  const pipes = []
  const get = (id) => {
    if (O.has(id)) return O.get(id)
    const e = F.objects[id]
    if (e.kind === 'canvas') return (shown ??= context.getCurrentTexture())
    if (e.kind === 'view' && F.objects[e.by].kind === 'canvas') return get(e.by).createView(...(e.args ?? []).map(live))
    let o
    if (e.kind === 'bundle') {
      o = d.createRenderBundleEncoder(live(e.args[0]))
      run(o, e.cmds)
      o = o.finish()
    } else {
      const args = (e.args ?? []).map(live)
      if (args[0]) delete args[0].mappedAtCreation
      o = (e.by ? get(e.by) : d)[e.how](...args)
    }
    O.set(id, o)
    return o
  }
  const run = (to, cmds) => {
    for (const [name, a, inner] of cmds) {
      if (name === 'copyTextureToBuffer' || name === 'resolveQuerySet') { }
      const r = to[name](...a.map(live))
      if (inner) run(r, inner)
    }
  }
  // Ways to draw are made beside each other, on the driver's own threads.
  await Promise.all(F.order.filter((id) => /Pipeline$/.test(F.objects[id].kind)).map(async (id) => {
    const e = F.objects[id]
    O.set(id, await d[e.how + 'Async'](...e.args.map(live)))
  }))
  tick('ways to draw')
  for (const id of F.order) if (['buffer', 'texture'].includes(F.objects[id].kind)) get(id)
  tick('room')
  ;[data] = await coming
  tick('bytes there')
  F.parts.forEach((p, i) => {
    const o = get(p.id)
    if (p.at !== undefined) return d.queue.writeBuffer(o, p.at, parts[i])
    const depth = /depth/.test(o.format)
    if (depth) return void (window.depths ??= []).push(p)
    d.queue.writeTexture({ texture: o, mipLevel: p.mip, origin: [0, p.y, p.z] }, parts[i], { bytesPerRow: p.row, rowsPerImage: p.size[1] }, [p.size[0], p.size[1], 1])
  })
  // Depth can only be drawn.
  const dp = window.depths ?? []
  if (dp.length) {
    const module = d.createShaderModule({ code: `@group(0) @binding(0) var t:texture_2d<f32>;
@vertex fn v(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{return vec4f(vec2f(f32(i&1u),f32(i>>1u))*4.-1.,0.,1.);}
@fragment fn f(@builtin(position) p:vec4f)->@builtin(frag_depth) f32{return textureLoad(t,vec2i(p.xy),0).r;}` })
    const enc = d.createCommandEncoder()
    for (const p of dp) {
      const o = get(p.id), i = F.parts.indexOf(p)
      const bytes = o.format === 'depth16unorm' ? Float32Array.from(new Uint16Array(parts[i].slice().buffer), (x) => x / 65535) : parts[i]
      const [w, h] = p.size
      const c = d.createTexture({ size: [w, h], format: 'r32float', usage: 6 })
      d.queue.writeTexture({ texture: c }, bytes, { bytesPerRow: 4 * w }, [w, h])
      const pipeline = d.createRenderPipeline({ layout: 'auto', vertex: { module }, fragment: { module, targets: [] }, primitive: { topology: 'triangle-list' }, depthStencil: { format: o.format, depthWriteEnabled: true, depthCompare: 'always' } })
      const pass = enc.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: o.createView({ dimension: '2d', baseMipLevel: p.mip, mipLevelCount: 1, baseArrayLayer: p.z, arrayLayerCount: 1 }), depthLoadOp: 'clear', depthClearValue: 1, depthStoreOp: 'store' } })
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, d.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [{ binding: 0, resource: c.createView() }] }))
      pass.draw(3)
      pass.end()
    }
    d.queue.submit([enc.finish()])
  }
  tick('handed over')
  await d.queue.onSubmittedWorkDone()
  tick('on the card')
  let last
  const drawFrame = (f) => {
    shown = undefined
    for (const [k, a] of f) {
      if (k === 'writeBuffer') d.queue.writeBuffer(get(a[0].$), a[1], live(a[2]))
      else if (k === 'writeTexture') d.queue.writeTexture(live(a[0]), live(a[1]), a[2], a[3])
      else if (k === 'submit')
        for (const id of a) {
          const e = d.createCommandEncoder()
          run(e, F.objects[id].cmds)
          d.queue.submit([e.finish()])
        }
    }
    last = shown
  }
  for (let i = 0; i < Math.min(frames, F.frames.length); i++) {
    drawFrame(F.frames[i])
    await d.queue.onSubmittedWorkDone()
    tick('picture ' + (i + 1))
    if (i < F.frames.length - 1 && i < frames - 1) await new Promise(requestAnimationFrame)
  }
  drawFrame(F.frames.at(-1))
  // The last one once more, to be read in the same task.
  const grab = async () => {
    const row = Math.ceil((last.width * 4) / 256) * 256
    const b = d.createBuffer({ size: row * last.height, usage: 9 })
    const e = d.createCommandEncoder()
    e.copyTextureToBuffer({ texture: last }, { buffer: b, bytesPerRow: row }, [last.width, last.height])
    d.queue.submit([e.finish()])
    await b.mapAsync(1)
    const from = new Uint8Array(b.getMappedRange())
    const picture = new Uint8Array(4 * last.width * last.height)
    for (let y = 0; y < last.height; y++) picture.set(from.subarray(y * row, y * row + 4 * last.width), 4 * last.width * y)
    return picture
  }
  const picture = await grab()
  // Another eye: every number that hangs on it is worked out anew, by its name.
  let looks
  if (poses) {
    const parts_ = new Map()
    F.parts.forEach((p, i) => p.at !== undefined && (parts_.get(p.id) ?? parts_.set(p.id, []).get(p.id)).push([p, i]))
    const s = performance.now()
    const L = lensOf(F, {
      data: (n, at, size) => data.slice(F.at[n][0] + at, F.at[n][0] + at + size),
      held: (id, at, size) => { const x = parts_.get(id)?.find(([p]) => at >= p.at && at < p.at + p.bytes); return x ? parts[x[1]].slice(at - x[0].at, at - x[0].at + size) : new Uint8Array(size) },
    })
    looks = { found: Math.round(performance.now() - s), patches: L.patches.length, unknown: [...L.unknown].filter(([, v]) => /NOT/.test(v)) }
    let before
    const see = (V, P) => {
      const e = L.eyeOf(V, P)
      before ??= e
      for (const p of L.patches) {
        const bytes = new Uint8Array(L.write(p.type, p.how(e, before)).buffer)
        if (p.write) data.set(bytes, F.at[p.write.d][0] + p.at - p.write.at)
        else d.queue.writeBuffer(get(p.buffer), p.at, bytes)
      }
      before = e
    }
    looks.pictures = []
    if (poses === 'some') {
      // From the entrance: a turn to each side and about, then some steps ahead.
      const { V, P, E } = L.eye
      poses = [[60, 0], [-60, 0], [180, 0], [0, 8], [0, 25], [40, 25]].map(([deg, ahead]) => {
        const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180)
        // Ahead is level, whichever way the eye looks.
        const f = [-V[2], 0, -V[10]], l = Math.hypot(f[0], f[2])
        const at = [E[0] + (f[0] / l) * ahead, E[1], E[2] + (f[2] / l) * ahead]
        const away = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -at[0], -at[1], -at[2], 1]
        const own = [...V]; own[12] = own[13] = own[14] = 0
        return { V: [...L.mul(own, L.mul([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1], away))], P }
      })
    }
    for (const { V, P } of poses) {
      for (let i = 0; i < 4; i++) { see(V, P); drawFrame(F.frames.at(-1)); if (i < 3) await d.queue.onSubmittedWorkDone() }
      looks.pictures.push(await grab())
    }
  }
  const cost = []
  for (let i = 0; i < again; i++) {
    const s = performance.now()
    drawFrame(F.frames.at(-1))
    const m = performance.now()
    await d.queue.onSubmittedWorkDone()
    cost.push([+(m - s).toFixed(1), +(performance.now() - s).toFixed(1)])
    await new Promise(requestAnimationFrame)
  }
  return { t, errors, cost, looks, picture, size: [canvas.width, canvas.height] }
}
