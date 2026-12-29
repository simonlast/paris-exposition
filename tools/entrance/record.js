// Writes down what a page asks of the graphics card. Goes in before any script of the page: then
// `__rec.take(n)` writes down n pictures and `__rec.pack(send)` hands over all that they need.
;(() => {
  if (!('gpu' in navigator)) return
  const made = new WeakMap() // object -> { id, kind, by, how, args, cmds }
  let next = 1
  const R = (window.__rec = { on: false, frames: [], tick: 0, device: undefined })
  const note = (o, kind, by, how, args) => (made.set(o, { id: next++, kind, by, how, args, o }), o)
  const P = (T, name, f) => {
    const old = T.prototype[name]
    if (old)
      T.prototype[name] = function (...a) {
        return f.call(this, old, a)
      }
  }
  const maker = (T, name, kind, fix = (d) => d) =>
    P(T, name, function (old, a) {
      a[0] = fix(a[0])
      return note(old.apply(this, a), kind, this, name, a)
    })
  const U = GPUBufferUsage,
    V = GPUTextureUsage
  const bufferFix = (d) => ({
    ...d,
    usage: d.usage & (U.MAP_READ | U.MAP_WRITE) ? d.usage : d.usage | U.COPY_SRC | U.COPY_DST,
  })
  const textureFix = (d) => ({
    ...d,
    usage:
      (d.sampleCount ?? 1) > 1 || d.usage & (V.TRANSIENT_ATTACHMENT ?? 0)
        ? d.usage
        : d.usage | V.COPY_SRC | V.COPY_DST,
  })
  P(GPUAdapter, 'requestDevice', async function (old, a) {
    const d = await old.apply(this, a)
    note(d, 'device', this, 'requestDevice', [
      { requiredFeatures: [...d.features], requiredLimits: { ...(a[0]?.requiredLimits ?? {}) } },
    ])
    note(d.queue, 'queue', d, 'queue', [])
    R.device = d
    return d
  })
  maker(GPUDevice, 'createBuffer', 'buffer', bufferFix)
  maker(GPUDevice, 'createTexture', 'texture', textureFix)
  for (const k of [
    'Sampler',
    'BindGroupLayout',
    'PipelineLayout',
    'BindGroup',
    'ShaderModule',
    'ComputePipeline',
    'RenderPipeline',
    'QuerySet',
  ])
    maker(GPUDevice, 'create' + k, k)
  for (const k of ['ComputePipeline', 'RenderPipeline'])
    P(GPUDevice, `create${k}Async`, async function (old, a) {
      return note(await old.apply(this, a), k, this, 'create' + k, a)
    })
  maker(GPUTexture, 'createView', 'view')
  for (const T of [GPUComputePipeline, GPURenderPipeline])
    P(T, 'getBindGroupLayout', function (old, a) {
      return note(old.apply(this, a), 'layoutOf', this, 'getBindGroupLayout', a)
    })
  const gone = new Set()
  for (const T of [GPUBuffer, GPUTexture])
    P(T, 'destroy', function (old) {
      // While pictures are written down and read back nothing goes.
      if (R.holds) return void R.holds.push(() => this.destroy())
      const m = made.get(this)
      if (m) {
        gone.add(m.id)
        hold.delete(m.id)
      }
      return old.call(this)
    })
  // Encoders keep what they were told.
  const begin = (T, name, kind) =>
    P(T, name, function (old, a) {
      const o = note(old.apply(this, a), kind, this, name, a)
      const m = made.get(o)
      m.cmds = []
      const parent = made.get(this)
      if (parent?.cmds) parent.cmds.push([name, a, m])
      return o
    })
  begin(GPUDevice, 'createCommandEncoder', 'encoder')
  begin(GPUDevice, 'createRenderBundleEncoder', 'bundler')
  begin(GPUCommandEncoder, 'beginRenderPass', 'renderPass')
  begin(GPUCommandEncoder, 'beginComputePass', 'computePass')
  const bytesOf = (d, from = 0, size) => {
    const each = ArrayBuffer.isView(d) && !(d instanceof DataView) ? d.BYTES_PER_ELEMENT : 1
    const [b, o, n] = ArrayBuffer.isView(d)
      ? [d.buffer, d.byteOffset, d.byteLength]
      : [d, 0, d.byteLength]
    return new Uint8Array(b, o + from * each, size === undefined ? n - from * each : size * each).slice()
  }
  const tells = (T, names) => {
    for (const name of names)
      P(T, name, function (old, a) {
        if (name === 'setBindGroup' && ArrayBuffer.isView(a[2]))
          made
            .get(this)
            ?.cmds.push([
              name,
              [a[0], a[1], a.length > 3 ? [...a[2].subarray(a[3], a[3] + a[4])] : [...a[2]]],
            ])
        else made.get(this)?.cmds.push([name, a])
        return old.apply(this, a)
      })
  }
  const draws = [
    'setPipeline',
    'setBindGroup',
    'setVertexBuffer',
    'setIndexBuffer',
    'draw',
    'drawIndexed',
    'drawIndirect',
    'drawIndexedIndirect',
    'pushDebugGroup',
    'popDebugGroup',
  ]
  tells(GPURenderPassEncoder, [
    ...draws,
    'setViewport',
    'setScissorRect',
    'setBlendConstant',
    'setStencilReference',
    'executeBundles',
    'end',
    'beginOcclusionQuery',
    'endOcclusionQuery',
    'multiDrawIndirect',
    'multiDrawIndexedIndirect',
  ])
  tells(GPURenderBundleEncoder, draws)
  tells(GPUComputePassEncoder, [
    'setPipeline',
    'setBindGroup',
    'dispatchWorkgroups',
    'dispatchWorkgroupsIndirect',
    'end',
  ])
  tells(GPUCommandEncoder, [
    'copyBufferToBuffer',
    'copyTextureToTexture',
    'copyBufferToTexture',
    'copyTextureToBuffer',
    'clearBuffer',
    'resolveQuerySet',
  ])
  for (const T of [GPUCommandEncoder, GPURenderBundleEncoder])
    P(T, 'finish', function (old, a) {
      const m = made.get(this)
      const o = note(
        old.apply(this, a),
        T === GPUCommandEncoder ? 'commands' : 'bundle',
        this,
        'finish',
        a,
      )
      Object.assign(made.get(o), { cmds: m.cmds, start: m.args })
      return o
    })
  const step = (...x) => R.on && R.frames[R.frames.length - 1].push(x)
  P(GPUQueue, 'writeBuffer', function (old, a) {
    if (R.over) return
    if (R.on) step('writeBuffer', [a[0], a[1], bytesOf(a[2], a[3], a[4])])
    return old.apply(this, a)
  })
  P(GPUQueue, 'writeTexture', function (old, a) {
    if (R.over) return
    if (R.on) step('writeTexture', [a[0], bytesOf(a[1]), a[2], a[3]])
    return old.apply(this, a)
  })
  P(GPUQueue, 'copyExternalImageToTexture', function (old, a) {
    if (R.over) return
    if (R.on) step('lost', ['image', a[1].texture])
    return old.apply(this, a)
  })
  // Once the pictures are written down the page may go on, but nothing on the card changes any more
  // until all has been read back.
  P(GPUQueue, 'submit', function (old, a) {
    if (R.over) return
    R.own = (list) => old.call(this, list)
    const list = [...a[0]]
    if (R.on) step('submit', [list.map((c) => made.get(c))])
    const out = old.call(this, list)
    if (
      R.on &&
      list.some((c) =>
        made
          .get(c)
          ?.cmds.some(
            ([n, x]) =>
              n === 'beginRenderPass' &&
              [...(x[0].colorAttachments ?? [])].some(
                (z) => z && made.get(made.get(z.view)?.by)?.kind === 'canvas',
              ),
          ),
      )
    ) {
      // The picture can only be read in the task that drew it.
      R.frames.at(-1).canvas = true
      const t = R.shown,
        row = Math.ceil((t.width * 4) / 256) * 256
      const b = R.device.createBuffer({ size: row * t.height, usage: U.MAP_READ | U.COPY_DST })
      const e = R.device.createCommandEncoder()
      e.copyTextureToBuffer({ texture: t }, { buffer: b, bytesPerRow: row }, [t.width, t.height])
      old.call(this, [e.finish()])
      R.kept = { b, row, width: t.width, height: t.height }
    }
    return out
  })
  P(GPUCanvasContext, 'configure', function (old, a) {
    a[0] = { ...a[0], usage: (a[0].usage ?? V.RENDER_ATTACHMENT) | V.COPY_SRC }
    R.canvas = this
    R.config = a[0]
    return old.apply(this, a)
  })
  P(GPUCanvasContext, 'getCurrentTexture', function (old, a) {
    const o = old.apply(this, a)
    if (!made.has(o)) note(o, 'canvas', this, 'getCurrentTexture', [])
    R.shown = o
    return o
  })
  /** Writes down so many pictures. `pack` hands all they need to `send(name, bytes)`, or only what was said. */
  R.take = (many) =>
    new Promise((done) => {
      const raf = window.requestAnimationFrame.bind(window)
      const all = []
      R.holds = []
      const step = () => {
        const f = R.frames.at(-1)
        if (R.on && f?.canvas) all.push(f)
        if (all.length === many) {
          R.on = false
          R.over = true
          R.frames = all
          return done()
        }
        R.frames.push([])
        R.on = true
        raf(step)
      }
      raf(step)
    })
  R.pack = async (send, whole = true) => {
    const d = R.device,
      q = d.queue
    const objects = {},
      order = [],
      data = []
    const see = (o) => {
      const m = o.cmds && !made.has(o) ? o : (made.get(o) ?? o)
      if (objects[m.id]) return m.id
      const e = (objects[m.id] = { kind: m.kind, how: m.how })
      if (
        m.by &&
        made.has(m.by) &&
        !['device', 'encoder', 'bundler', 'queue'].includes(made.get(m.by).kind)
      )
        e.by = see(m.by)
      if (m.kind !== 'commands') e.args = plain(m.kind === 'bundle' ? m.start : m.args)
      if (m.cmds)
        e.cmds = m.cmds.map(([name, a, inner]) => [
          name,
          plain(a),
          inner ? inner.cmds.map(([n, b]) => [n, plain(b)]) : undefined,
        ])
      order.push(m.id)
      return m.id
    }
    const plain = (v) => {
      if (v === undefined) return
      if (v === null || typeof v !== 'object') return v
      if (made.has(v)) return { $: see(v) }
      if (v instanceof Uint8Array) {
        data.push(v)
        return { d: data.length - 1 }
      }
      if (ArrayBuffer.isView(v)) return [...v]
      if (Array.isArray(v) || typeof v[Symbol.iterator] === 'function') return [...v].map(plain)
      const o = {}
      for (const k in v) {
        const x = plain(v[k])
        if (x !== undefined) o[k] = x
      }
      return o
    }
    const frames = R.frames.map((f) => f.map(([k, a]) => [k, k === 'submit' ? a[0].map(see) : plain(a)]))
    const back = async (size, fill) => {
      const b = d.createBuffer({ size, usage: U.MAP_READ | U.COPY_DST })
      const e = d.createCommandEncoder()
      fill(e, b)
      R.own([e.finish()])
      await b.mapAsync(GPUMapMode.READ)
      const bytes = new Uint8Array(b.getMappedRange()).slice()
      b.unmap()
      b.destroy()
      return bytes
    }
    const formats = {
      r8unorm: 1,
      r8uint: 1,
      rg8unorm: 2,
      r16float: 2,
      r16uint: 2,
      rg16float: 4,
      rg16uint: 4,
      r32float: 4,
      r32uint: 4,
      rgba8unorm: 4,
      'rgba8unorm-srgb': 4,
      bgra8unorm: 4,
      'bgra8unorm-srgb': 4,
      rgb9e5ufloat: 4,
      rg11b10ufloat: 4,
      rgb10a2unorm: 4,
      rg32float: 8,
      rgba16float: 8,
      rgba16uint: 8,
      rg32uint: 8,
      rgba32float: 16,
      rgba32uint: 16,
      depth32float: 4,
      depth16unorm: 2,
      rgba8uint: 4,
      rgba8snorm: 4,
    }
    const shapeOf = (f) => {
      if (formats[f]) return [1, 1, formats[f]]
      const a = /^astc-(\d+)x(\d+)/.exec(f)
      if (a) return [+a[1], +a[2], 16]
      if (/^bc[1 4]-|^bc[14]/.test(f)) return [4, 4, 8]
      if (/^bc/.test(f)) return [4, 4, 16]
      if (/^etc2-rgb8unorm|^etc2-rgb8a1|^eac-r11/.test(f)) return [4, 4, 8]
      if (/^etc2|^eac/.test(f)) return [4, 4, 16]
    }
    const parts = [],
      fails = []
    const most = 64 << 20
    const going = new Set()
    const beside = async (job) => {
      while (going.size >= 8) await Promise.race(going)
      const one = job()
        .catch((x) => void fails.push(String(x)))
        .finally(() => going.delete(one))
      going.add(one)
    }
    for (const id of whole ? order : []) {
      const e = objects[id]
      if (e.kind === 'buffer') {
        const o = byId(id)
        if (!o || gone.has(id)) {
          fails.push(id + ' gone')
          continue
        }
        if (o.usage & U.MAP_READ) continue
        for (let at = 0; at < o.size; at += most) {
          const n = Math.min(most, o.size - at)
          await beside(async () => {
            const bytes = await back(Math.ceil(n / 4) * 4, (c, b) =>
              c.copyBufferToBuffer(o, at, b, 0, Math.floor(n / 4) * 4),
            ).catch((x) => void fails.push(id + ' ' + x))
            if (bytes) await keep(id, { at }, bytes)
          })
        }
      } else if (e.kind === 'texture') {
        const o = byId(id)
        if (!o || gone.has(id)) {
          fails.push(id + ' gone')
          continue
        }
        const s = shapeOf(o.format)
        if (o.sampleCount > 1 || !s || !(o.usage & V.COPY_SRC)) {
          fails.push(`${id} ${o.format} x${o.sampleCount}`)
          continue
        }
        const [bw, bh, size] = s
        for (let mip = 0; mip < o.mipLevelCount; mip++) {
          const w = Math.max(1, o.width >> mip),
            h = Math.max(1, o.height >> mip)
          const wide = Math.ceil(w / bw),
            high = Math.ceil(h / bh)
          const row = Math.ceil((wide * size) / 256) * 256
          const deep =
            o.dimension === '3d' ? Math.max(1, o.depthOrArrayLayers >> mip) : o.depthOrArrayLayers
          const lines = /depth/.test(o.format) ? high : Math.max(1, Math.floor(most / row))
          for (let z = 0; z < deep; z++)
            for (let y = 0; y < high; y += lines) {
              const n = Math.min(lines, high - y)
              await beside(async () => {
                const bytes = await back(row * n, (c, b) =>
                  c.copyTextureToBuffer(
                    {
                      texture: o,
                      mipLevel: mip,
                      origin: [0, y * bh, z],
                      aspect: /depth/.test(o.format) ? 'depth-only' : 'all',
                    },
                    { buffer: b, bytesPerRow: row, rowsPerImage: n },
                    [/depth/.test(o.format) ? w : wide * bw, /depth/.test(o.format) ? h : n * bh, 1],
                  ),
                ).catch((x) => void fails.push(id + ' ' + x))
                if (!bytes) return
                const tight = new Uint8Array(wide * size * n)
                for (let r = 0; r < n; r++)
                  tight.set(bytes.subarray(r * row, r * row + wide * size), r * wide * size)
                await keep(id, { mip, z, y: y * bh, row: wide * size, size: [wide * bw, n * bh] }, tight)
              })
            }
        }
      }
    }
    async function keep(id, where, bytes) {
      if (!bytes.some((x) => x)) return
      const from = +(await send('all', bytes))
      parts.push({ id, ...where, bytes: bytes.length, from })
    }
    await Promise.all(going)
    parts.sort((a, b) => a.from - b.from)
    const at = []
    let all = 0
    for (const x of data) (at.push([all, x.length]), (all += x.length))
    const joined = new Uint8Array(all)
    data.forEach((x, i) => joined.set(x, at[i][0]))
    await send('data', joined)
    const dev = made.get(d).args[0]
    const limits = {}
    for (const k in d.limits) limits[k] = d.limits[k]
    const { width, height } = R.kept
    const holds = R.holds
    R.holds = undefined
    for (const go of holds) go()
    await send(
      'frame.json',
      new TextEncoder().encode(
        JSON.stringify({
          features: dev.requiredFeatures,
          limits,
          objects,
          order,
          frames,
          at,
          parts,
          fails,
          canvas: {
            width,
            height,
            format: R.config.format,
            usage: R.config.usage,
            alphaMode: R.config.alphaMode,
            colorSpace: R.config.colorSpace,
          },
        }),
      ),
    )
    return {
      objects: order.length,
      parts: parts.length,
      MB: parts.reduce((s, p) => s + p.bytes, 0) / 1e6,
      fails: fails.slice(0, 40),
      kinds: order.reduce((s, id) => ((s[objects[id].kind] = (s[objects[id].kind] ?? 0) + 1), s), {}),
    }
  }
  const hold = new Map()
  const old = made.set.bind(made)
  // By number, for reading back.
  made.set = (o, m) => {
    if (m.kind === 'buffer' || m.kind === 'texture') hold.set(m.id, o)
    delete m.o
    return old(o, m)
  }
  const byId = (id) => hold.get(id)
  /** The picture on the canvas, as this very task has left it. */
  R.picture = async () => {
    const { b, row, width, height } = R.kept
    await b.mapAsync(GPUMapMode.READ)
    const out = new Uint8Array(4 * width * height),
      from = new Uint8Array(b.getMappedRange())
    for (let y = 0; y < height; y++) out.set(from.subarray(y * row, y * row + 4 * width), 4 * width * y)
    b.unmap()
    return { width, height, bytes: out }
  }
})()
