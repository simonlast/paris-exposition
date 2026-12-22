// Where a frame goes. Runs in the page before the scene does, and can take one kind
// of work away: `window.costs.without = 'pixels'`. The scene's own code runs as
// always, so whatever a frame gets faster by is what that work cost.
// This function is sent to the page as text. It cannot use imports.
export function installCosts() {
  const gl = WebGL2RenderingContext.prototype
  // Pictures an eighth as wide and high: next to no pixels, the same triangles.
  const small = 8
  const asked = { viewport: [0, 0, 1, 1], scissor: [0, 0, 1, 1] }
  let context,
    without = '',
    stage = '',
    sent = { times: 0, bytes: 0 },
    own = {},
    began = 0,
    draws = {}
  const pipelines = new Set()
  const less = (level) => ({ pixels: 1, triangles: 2, draws: 3 })[without] >= level
  const real = {}
  for (const name of ['viewport', 'scissor']) {
    real[name] = gl[name]
    gl[name] = function (...a) {
      context = this
      asked[name] = a
      const shrunk = [a[0] / small, a[1] / small, a[2] / small, a[3] / small].map(Math.floor)
      return real[name].apply(
        this,
        less(1) ? [...shrunk.slice(0, 2), ...shrunk.slice(2).map((v) => Math.max(1, v))] : a,
      )
    }
  }
  // Pictures drawn into inside the scene's own stage: the shadow map is square.
  const pass = () => {
    const [, , w, h] = asked.viewport
    return stage === 'scene' && w === h ? 'sun shadow' : stage || 'other'
  }
  const skips = () => {
    const name = pass()
    draws[name] = (draws[name] ?? 0) + 1
    return less(3) || without === 'pass ' + name
  }
  for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
    const draw = gl[name]
    gl[name] = function (...a) {
      if (!skips()) draw.apply(this, a)
    }
  }
  const extension = gl.getExtension
  gl.getExtension = function (name) {
    const found = extension.call(this, name)
    if (name !== 'WEBGL_multi_draw' || !found || found.costs) return found
    found.costs = true
    for (const call of [
      'multiDrawElementsWEBGL',
      'multiDrawArraysWEBGL',
      'multiDrawElementsInstancedWEBGL',
      'multiDrawArraysInstancedWEBGL',
    ]) {
      const draw = found[call]
      found[call] = (...a) => {
        if (!skips()) draw.apply(found, a)
      }
    }
    return found
  }
  real.image = gl.texImage2D
  // Data on its way to the card. Leaving it out would spoil the scene for good, so
  // send it twice instead: the frame then takes longer by what sending costs.
  for (const name of ['bufferData', 'bufferSubData', 'texSubImage2D', 'texImage2D']) {
    const send = gl[name]
    gl[name] = function (...a) {
      const data = a.findLast((v) => ArrayBuffer.isView(v))
      if (data) {
        const one = data.BYTES_PER_ELEMENT
        // Part of a list, or a rectangle of a table, of which only that much travels.
        const channels = { [this.RED]: 1, [this.RED_INTEGER]: 1, [this.RG]: 2, [this.RG_INTEGER]: 2 }
        const rows =
          name === 'bufferSubData'
            ? (a[4] || data.length - (a[3] ?? 0)) * one
            : name === 'texSubImage2D'
              ? a[4] * a[5] * (channels[a[6]] ?? 4) * one
              : data.byteLength
        sent.times++
        sent.bytes += rows
        if (without === 'nothing, sent twice') send.apply(this, a)
      }
      return send.apply(this, a)
    }
  }
  // Large pictures of the scene, each swapped for a single dot while it is bound. The
  // card then needs none of them, which tells whether they still fit in its memory.
  // Tables of numbers and targets of the scene's own drawing stay.
  const large = new WeakSet(),
    held = new Map()
  let unit = 0
  const twoD = gl.TEXTURE_2D ?? WebGL2RenderingContext.TEXTURE_2D
  const bind = gl.bindTexture,
    activate = gl.activeTexture
  const dots = new WeakMap()
  const dot = (g) => {
    let t = dots.get(g)
    if (t) return t
    dots.set(g, (t = g.createTexture()))
    bind.call(g, twoD, t)
    const flip = g.getParameter(g.UNPACK_FLIP_Y_WEBGL)
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false)
    real.image.call(
      g,
      twoD,
      0,
      g.RGBA,
      1,
      1,
      0,
      g.RGBA,
      g.UNSIGNED_BYTE,
      new Uint8Array([140, 130, 120, 255]),
    )
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, flip)
    g.texParameteri(twoD, g.TEXTURE_MIN_FILTER, g.NEAREST)
    return t
  }
  const instead = (g, t) => (without === 'pictures' && t && large.has(t) ? dot(g) : t)
  gl.activeTexture = function (which) {
    unit = which
    return activate.call(this, which)
  }
  gl.bindTexture = function (target, t) {
    context = this
    if (target !== twoD) return bind.call(this, target, t)
    held.set(unit, t)
    const use = instead(this, t)
    return bind.call(this, target, use)
  }
  const isLarge = (w, h) => w * h >= 256 * 256
  const store = gl.texStorage2D
  gl.texStorage2D = function (target, levels, format, w, h) {
    const made = store.call(this, target, levels, format, w, h)
    // Drawn into, or filled with numbers: not a picture with smaller versions.
    if (target === twoD && levels > 1 && isLarge(w, h)) large.add(held.get(unit))
    return made
  }
  const packed = gl.compressedTexImage2D
  gl.compressedTexImage2D = function (target, level, format, w, h, ...rest) {
    if (target === twoD && isLarge(w, h)) large.add(held.get(unit))
    return packed.call(this, target, level, format, w, h, ...rest)
  }
  // What arrives in the meantime still goes to the picture itself.
  for (const name of ['texSubImage2D', 'compressedTexSubImage2D', 'texImage2D', 'generateMipmap']) {
    const fill = gl[name]
    gl[name] = function (...a) {
      const t = held.get(unit)
      if (a[0] !== twoD || instead(this, t) === t) return fill.apply(this, a)
      bind.call(this, twoD, t)
      const done = fill.apply(this, a)
      bind.call(this, twoD, dot(this))
      return done
    }
  }
  // The scene asks the card whether water shows. Without draws the answer would be no,
  // and the next frame would hold less work. Repeat the last honest answer.
  const answer = gl.getQueryParameter
  const honest = new Map()
  gl.getQueryParameter = function (query, what) {
    const said = answer.call(this, query, what)
    if (what !== this.QUERY_RESULT) return said
    if (!without) honest.set('last', said)
    return without ? (honest.get('last') ?? true) : said
  }
  installOnCard()
  const { begin, end } = window.renderProbe
  const note = (now) => (own[stage || 'other'] = (own[stage || 'other'] ?? 0) + now - began)
  window.renderProbe.begin = (name, ...rest) => {
    const now = performance.now()
    note(now)
    stage = name
    began = now
    begin(name, ...rest)
  }
  window.renderProbe.end = () => {
    const now = performance.now()
    note(now)
    stage = ''
    began = now
    end()
  }
  window.costs = {
    set without(kind) {
      without = kind
      // The scene does not repeat what it thinks is set already.
      for (const name of ['viewport', 'scissor']) if (context) context[name](...asked[name])
      if (!context) return
      for (const [which, t] of held) {
        activate.call(context, which)
        bind.call(context, twoD, instead(context, t))
      }
      activate.call(context, unit || context.TEXTURE0)
    },
    start() {
      sent = { times: 0, bytes: 0 }
      own = {}
      draws = {}
      pipelines.clear()
      began = performance.now()
    },
    stop() {
      note(performance.now())
      return { sent, own, draws, pipelines: pipelines.size }
    },
  }

  // The same for a version that draws with WebGPU.
  function installOnCard() {
    if (!window.GPURenderPassEncoder) return
    const wrap = (type, name, make) => {
      const was = type.prototype[name]
      if (was) type.prototype[name] = make(was)
    }
    const sizes = new WeakMap()
    wrap(
      GPUTexture,
      'createView',
      (view) =>
        function (d) {
          const made = view.call(this, d)
          const level = d?.baseMipLevel ?? 0
          sizes.set(made, [Math.max(1, this.width >> level), Math.max(1, this.height >> level)])
          return made
        },
    )
    const scaled = (a) => a.map((v, i) => (i < 4 ? v / small : v))
    const viewport = GPURenderPassEncoder.prototype.setViewport
    const targets = new WeakMap()
    wrap(
      GPUCommandEncoder,
      'beginRenderPass',
      (open) =>
        function (d) {
          const made = open.call(this, d)
          const target = d.colorAttachments?.find(Boolean)?.view ?? d.depthStencilAttachment?.view
          const size = target instanceof GPUTexture ? [target.width, target.height] : sizes.get(target)
          targets.set(made, size)
          if (size) asked.viewport = [0, 0, ...size]
          if (size && less(1)) viewport.call(made, ...scaled([0, 0, ...size]), 0, 1)
          return made
        },
    )
    GPURenderPassEncoder.prototype.setViewport = function (...a) {
      asked.viewport = a
      return viewport.apply(this, less(1) ? scaled(a) : a)
    }
    // A scissor is only ever smaller than the viewport, which rules already.
    for (const name of [
      'draw',
      'drawIndexed',
      'drawIndirect',
      'drawIndexedIndirect',
      'executeBundles',
      'multiDrawIndirect',
      'multiDrawIndexedIndirect',
    ])
      wrap(
        GPURenderPassEncoder,
        name,
        (draw) =>
          function (...a) {
            if (!skips()) draw.apply(this, a)
          },
      )
    wrap(
      GPURenderPassEncoder,
      'setPipeline',
      (set) =>
        function (p) {
          pipelines.add(p)
          return set.call(this, p)
        },
    )
    // Work of the card that draws nothing, such as choosing pieces. Without it the
    // last choice stays, so the picture and the triangles are the same.
    for (const name of ['dispatchWorkgroups', 'dispatchWorkgroupsIndirect'])
      wrap(
        GPUComputePassEncoder,
        name,
        (run) =>
          function (...a) {
            draws['choosing on the card'] = (draws['choosing on the card'] ?? 0) + 1
            if (without !== 'pass choosing on the card' && !less(3)) run.apply(this, a)
          },
      )
    wrap(
      GPUQueue,
      'writeBuffer',
      (send) =>
        function (...a) {
          const data = a[2]
          const one = data.BYTES_PER_ELEMENT ?? 1
          sent.times++
          sent.bytes += a[4] === undefined ? data.byteLength - (a[3] ?? 0) * one : a[4] * one
          if (without === 'nothing, sent twice') send.apply(this, a)
          return send.apply(this, a)
        },
    )
    wrap(
      GPUQueue,
      'writeTexture',
      (send) =>
        function (...a) {
          const [, , { bytesPerRow = 0, rowsPerImage }, size] = a
          const [, h = 1, d = 1] = size[Symbol.iterator]
            ? size
            : [size.width, size.height, size.depthOrArrayLayers]
          sent.times++
          sent.bytes += bytesPerRow * (rowsPerImage ?? h) * d
          if (without === 'nothing, sent twice') send.apply(this, a)
          return send.apply(this, a)
        },
    )
  }
}
