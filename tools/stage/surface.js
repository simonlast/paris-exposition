// Runs in the page that stays open between runs (tools/stage.mjs). It owns the canvas. A tool
// draws the scene on it from a window of its own, and closes that when it is done.
//
// Without a graphics card, preparing the shaders takes longer than all the drawing. What is
// prepared belongs to a program and goes with it. So no program is ever deleted here: whoever
// asks for one from the same text gets the one that is there, set back as if it were new.
{
  const gl = WebGL2RenderingContext.prototype
  const plain = {}
  for (const name of Object.getOwnPropertyNames(gl)) {
    const { value } = Object.getOwnPropertyDescriptor(gl, name)
    if (typeof value === 'function') plain[name] = value
  }

  // By text, all that were ever made. Two of one text can be in use at once.
  const made = new Map()
  // Each takes megabytes of machine code. Those of the last run stay, and of older ones as
  // many as there is room for.
  const room = 300
  let run = 0
  // What a tool holds, and the program that stands in for it once it is linked.
  const real = new WeakMap()
  const texts = new WeakMap()
  const parts = new WeakMap()
  const noteOf = (held) => {
    let note = parts.get(held)
    if (!note) parts.set(held, (note = { shaders: [], places: [] }))
    return note
  }
  const setBack = (context, program) => {
    // Uniforms keep their numbers, and three takes them for nought.
    const zero = new Float32Array(4096),
      none = new Int32Array(1024)
    const kinds = {
      [context.FLOAT]: ['uniform1fv', 1],
      [context.FLOAT_VEC2]: ['uniform2fv', 2],
      [context.FLOAT_VEC3]: ['uniform3fv', 3],
      [context.FLOAT_VEC4]: ['uniform4fv', 4],
      [context.INT_VEC2]: ['uniform2iv', 2, none],
      [context.INT_VEC3]: ['uniform3iv', 3, none],
      [context.INT_VEC4]: ['uniform4iv', 4, none],
      [context.UNSIGNED_INT]: ['uniform1uiv', 1, new Uint32Array(1024)],
    }
    const matrices = {
      [context.FLOAT_MAT2]: ['uniformMatrix2fv', 4],
      [context.FLOAT_MAT3]: ['uniformMatrix3fv', 9],
      [context.FLOAT_MAT4]: ['uniformMatrix4fv', 16],
    }
    plain.useProgram.call(context, program)
    const many = plain.getProgramParameter.call(context, program, context.ACTIVE_UNIFORMS)
    for (let i = 0; i < many; i++) {
      const { name, type, size } = plain.getActiveUniform.call(context, program, i)
      const place = plain.getUniformLocation.call(context, program, name)
      if (!place) continue
      if (matrices[type]) {
        const [call, wide] = matrices[type]
        plain[call].call(context, place, false, zero.subarray(0, wide * size))
      } else {
        const [call, wide, from = zero] = kinds[type] ?? ['uniform1iv', 1, none]
        plain[call].call(context, place, from.subarray(0, wide * size))
      }
    }
    plain.useProgram.call(context, null)
  }
  gl.shaderSource = function (shader, text) {
    texts.set(shader, text)
    plain.shaderSource.call(this, shader, text)
  }
  // Compiled only for a program that is new.
  const compiled = new WeakSet()
  gl.compileShader = () => {}
  gl.getShaderParameter = function (shader, what) {
    if (what === this.COMPILE_STATUS && !compiled.has(shader)) {
      compiled.add(shader)
      plain.compileShader.call(this, shader)
    }
    return plain.getShaderParameter.call(this, shader, what)
  }
  gl.attachShader = function (held, shader) {
    noteOf(held).shaders.push(shader)
  }
  gl.detachShader = () => {}
  gl.bindAttribLocation = function (held, at, name) {
    noteOf(held).places.push([at, name])
  }
  gl.linkProgram = function (held) {
    const { shaders, places } = noteOf(held)
    const key = JSON.stringify([shaders.map((s) => texts.get(s)), places])
    const all = made.get(key) ?? []
    made.set(key, all)
    let found = all.find((one) => !one.busy)
    if (found) {
      setBack(this, found.program)
      window.kept.again++
    } else {
      for (const shader of shaders) {
        if (!compiled.has(shader)) plain.compileShader.call(this, shader)
        compiled.add(shader)
        plain.attachShader.call(this, held, shader)
      }
      for (const place of places) plain.bindAttribLocation.call(this, held, ...place)
      plain.linkProgram.call(this, held)
      all.push((found = { program: held }))
      window.kept.fresh++
    }
    found.busy = true
    found.run = run
    real.set(held, found)
  }
  const of = (held) => real.get(held)?.program ?? held
  for (const name of [
    'useProgram',
    'getProgramParameter',
    'getProgramInfoLog',
    'getActiveUniform',
    'getActiveUniforms',
    'getActiveAttrib',
    'getActiveUniformBlockParameter',
    'getActiveUniformBlockName',
    'getAttribLocation',
    'getUniformLocation',
    'getUniformBlockIndex',
    'getUniformIndices',
    'getUniform',
    'uniformBlockBinding',
    'validateProgram',
    'getAttachedShaders',
    'isProgram',
  ])
    gl[name] = function (held, ...rest) {
      return plain[name].call(this, held && of(held), ...rest)
    }
  gl.deleteProgram = function (held) {
    const found = held && real.get(held)
    if (found) found.busy = false
    real.delete(held)
  }

  // All else that a run leaves behind goes when it ends.
  const left = new Map()
  for (const kind of [
    'Buffer',
    'Texture',
    'Framebuffer',
    'Renderbuffer',
    'VertexArray',
    'Query',
    'Sampler',
    'TransformFeedback',
  ]) {
    const all = new Set()
    left.set(kind, all)
    gl['create' + kind] = function () {
      const thing = plain['create' + kind].call(this)
      all.add(thing)
      return thing
    }
    gl['delete' + kind] = function (thing) {
      all.delete(thing)
      plain['delete' + kind].call(this, thing)
    }
  }

  const canvas = document.querySelector('canvas')
  let context
  const getContext = HTMLCanvasElement.prototype.getContext
  canvas.getContext = (kind, options) => {
    if (kind !== 'webgl2') return null
    if (context) asNew()
    return (context ??= getContext.call(canvas, kind, options))
  }
  // Three listens to its canvas, and would keep a whole scene alive with that.
  const listeners = []
  const { addEventListener } = canvas
  canvas.addEventListener = (...given) => {
    listeners.push(given)
    addEventListener.apply(canvas, given)
  }
  const caps = [
    'BLEND',
    'CULL_FACE',
    'DEPTH_TEST',
    'POLYGON_OFFSET_FILL',
    'RASTERIZER_DISCARD',
    'SAMPLE_ALPHA_TO_COVERAGE',
    'SAMPLE_COVERAGE',
    'SCISSOR_TEST',
    'STENCIL_TEST',
  ]
  /** As a context is when it has just been made. */
  function asNew() {
    const c = context
    const call = (name, ...rest) => plain[name].call(c, ...rest)
    call('useProgram', null)
    call('bindVertexArray', null)
    call('bindFramebuffer', c.FRAMEBUFFER, null)
    call('bindRenderbuffer', c.RENDERBUFFER, null)
    const units = call('getParameter', c.MAX_COMBINED_TEXTURE_IMAGE_UNITS)
    for (let i = 0; i < units; i++) {
      call('activeTexture', c.TEXTURE0 + i)
      call('bindSampler', i, null)
      for (const target of ['TEXTURE_2D', 'TEXTURE_CUBE_MAP', 'TEXTURE_3D', 'TEXTURE_2D_ARRAY'])
        call('bindTexture', c[target], null)
    }
    call('activeTexture', c.TEXTURE0)
    for (const target of ['ARRAY', 'COPY_READ', 'COPY_WRITE', 'PIXEL_PACK', 'PIXEL_UNPACK', 'UNIFORM'])
      call('bindBuffer', c[target + '_BUFFER'], null)
    for (const cap of caps) call('disable', c[cap])
    call('enable', c.DITHER)
    call('blendColor', 0, 0, 0, 0)
    call('blendEquation', c.FUNC_ADD)
    call('blendFunc', c.ONE, c.ZERO)
    call('clearColor', 0, 0, 0, 0)
    call('clearDepth', 1)
    call('clearStencil', 0)
    call('colorMask', true, true, true, true)
    call('cullFace', c.BACK)
    call('depthFunc', c.LESS)
    call('depthMask', true)
    call('depthRange', 0, 1)
    call('frontFace', c.CCW)
    call('lineWidth', 1)
    call('polygonOffset', 0, 0)
    call('stencilFunc', c.ALWAYS, 0, 0xffffffff)
    call('stencilMask', 0xffffffff)
    call('stencilOp', c.KEEP, c.KEEP, c.KEEP)
    for (const store of ['PACK_ROW_LENGTH', 'PACK_SKIP_PIXELS', 'PACK_SKIP_ROWS'])
      call('pixelStorei', c[store], 0)
    for (const store of ['ROW_LENGTH', 'IMAGE_HEIGHT', 'SKIP_PIXELS', 'SKIP_ROWS', 'SKIP_IMAGES'])
      call('pixelStorei', c['UNPACK_' + store], 0)
    call('pixelStorei', c.PACK_ALIGNMENT, 4)
    call('pixelStorei', c.UNPACK_ALIGNMENT, 4)
    call('pixelStorei', c.UNPACK_FLIP_Y_WEBGL, false)
    call('pixelStorei', c.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    call('pixelStorei', c.UNPACK_COLORSPACE_CONVERSION_WEBGL, c.BROWSER_DEFAULT_WEBGL)
    call('viewport', 0, 0, canvas.width, canvas.height)
    call('scissor', 0, 0, canvas.width, canvas.height)
  }
  window.kept = {
    canvas,
    fresh: 0,
    again: 0,
    /** Clears up after a run. */
    async empty() {
      if (context) {
        asNew()
        for (const [kind, all] of left) {
          for (const thing of all) plain['delete' + kind].call(context, thing)
          all.clear()
        }
        const old = []
        let count = 0
        for (const [key, all] of made)
          for (const one of all) {
            one.busy = false
            count++
            if (one.run < run) old.push({ key, one })
          }
        old.sort((a, b) => a.one.run - b.one.run)
        for (const { key, one } of old.slice(0, Math.max(0, count - room))) {
          plain.deleteProgram.call(context, one.program)
          const others = made.get(key).filter((other) => other !== one)
          if (others.length) made.set(key, others)
          else made.delete(key)
        }
        run++
        context.flush()
      }
      for (const given of listeners.splice(0)) canvas.removeEventListener(...given)
      canvas.removeAttribute('style')
      canvas.width = canvas.height = 1
      this.fresh = this.again = 0
      for (let i = 0; i < 3; i++) {
        globalThis.gc?.()
        await new Promise((done) => setTimeout(done, 300))
      }
    },
    lost: () => !!context?.isContextLost(),
  }
}
