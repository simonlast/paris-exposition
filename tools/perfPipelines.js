// Counts the pipelines of a frame as Chrome builds them on a Mac. One stands for
// each pairing of a program with a vertex layout, a target and its blending.
// Chrome keeps 96 at most and then drops all but the 64 used last, so a frame
// that needs more builds some of them again every time it is drawn.
// https://github.com/google/angle/blob/main/src/libANGLE/renderer/metal/mtl_pipeline_cache.h
export function installPipelines() {
  const gl = WebGL2RenderingContext.prototype
  const active = new Map(),
    formats = new Map()
  let found
  // The city's targets differ only in these.
  for (const [name, at] of [
    ['texStorage2D', 2],
    ['texStorage3D', 2],
    ['texImage2D', 2],
  ]) {
    const store = gl[name]
    gl[name] = function (...a) {
      const cube = a[0] >= gl.TEXTURE_CUBE_MAP_POSITIVE_X && a[0] <= gl.TEXTURE_CUBE_MAP_NEGATIVE_Z
      const binding = {
        [gl.TEXTURE_2D]: gl.TEXTURE_BINDING_2D,
        [gl.TEXTURE_3D]: gl.TEXTURE_BINDING_3D,
        [gl.TEXTURE_2D_ARRAY]: gl.TEXTURE_BINDING_2D_ARRAY,
        [gl.TEXTURE_CUBE_MAP]: gl.TEXTURE_BINDING_CUBE_MAP,
      }[cube ? gl.TEXTURE_CUBE_MAP : a[0]]
      formats.set(this.getParameter(binding), a[at])
      return store.apply(this, a)
    }
  }
  for (const [name, at] of [
    ['renderbufferStorage', 1],
    ['renderbufferStorageMultisample', 2],
  ]) {
    const store = gl[name]
    gl[name] = function (...a) {
      formats.set(this.getParameter(gl.RENDERBUFFER_BINDING), a[at] + 'x' + (at === 2 ? a[1] : 0))
      return store.apply(this, a)
    }
  }
  const inputs = (g, program) => {
    let list = active.get(program)
    if (list) return list
    list = []
    const slots = { [g.FLOAT_MAT4]: 4, [g.FLOAT_MAT3]: 3, [g.FLOAT_MAT2]: 2 }
    for (let i = 0; i < g.getProgramParameter(program, g.ACTIVE_ATTRIBUTES); i++) {
      const { name, type } = g.getActiveAttrib(program, i)
      const first = g.getAttribLocation(program, name)
      if (first < 0) continue
      for (let k = 0; k < (slots[type] ?? 1); k++) list.push({ name: name + (k || ''), slot: first + k })
    }
    active.set(program, list)
    return list
  }
  const layout = (g, program) =>
    inputs(g, program)
      .map(({ name, slot }) => {
        if (!g.getVertexAttrib(slot, g.VERTEX_ATTRIB_ARRAY_ENABLED)) return name + ':none'
        const [size, type, whole, stride, divisor] = [
          g.VERTEX_ATTRIB_ARRAY_SIZE,
          g.VERTEX_ATTRIB_ARRAY_TYPE,
          g.VERTEX_ATTRIB_ARRAY_NORMALIZED,
          g.VERTEX_ATTRIB_ARRAY_STRIDE,
          g.VERTEX_ATTRIB_ARRAY_DIVISOR,
        ].map((k) => g.getVertexAttrib(slot, k))
        return `${name}:${size}x${type}${whole ? 'n' : ''}/${stride}${divisor ? '@' + divisor : ''}`
      })
      .join(' ')
  const target = (g) => {
    const bound = g.getParameter(g.DRAW_FRAMEBUFFER_BINDING)
    if (!bound) return 'canvas'
    return [g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1, g.DEPTH_ATTACHMENT]
      .map((point) => {
        const kind = g.getFramebufferAttachmentParameter(
          g.DRAW_FRAMEBUFFER,
          point,
          g.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE,
        )
        if (!kind) return '-'
        return formats.get(
          g.getFramebufferAttachmentParameter(
            g.DRAW_FRAMEBUFFER,
            point,
            g.FRAMEBUFFER_ATTACHMENT_OBJECT_NAME,
          ),
        )
      })
      .join('+')
  }
  const blending = (g) =>
    [
      g.isEnabled(g.BLEND)
        ? [g.BLEND_SRC_RGB, g.BLEND_DST_RGB, g.BLEND_SRC_ALPHA, g.BLEND_DST_ALPHA, g.BLEND_EQUATION_RGB]
            .map((k) => g.getParameter(k))
            .join()
        : 'solid',
      g.getParameter(g.COLOR_WRITEMASK).join(''),
      g.isEnabled(g.SAMPLE_ALPHA_TO_COVERAGE) ? 'coverage' : '',
    ].join(' ')
  const note = (g, mode) => {
    if (!found) return
    const program = g.getParameter(g.CURRENT_PROGRAM)
    const parts = {
      layout: layout(g, program),
      target: target(g),
      blending: blending(g),
      shape: mode > 3 ? 'triangles' : mode ? 'lines' : 'points',
    }
    const id = Object.values(parts).join('|')
    let rows = found.get(program)
    if (!rows) found.set(program, (rows = new Map()))
    const row = rows.get(id)
    if (row) row.draws++
    else rows.set(id, { ...parts, draws: 1, mesh: window.drawing })
  }
  for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
    const draw = gl[name]
    gl[name] = function (...a) {
      // Joined drawing starts with a draw of nothing.
      if (a[name.startsWith('drawElements') ? 1 : 2]) note(this, a[0])
      return draw.apply(this, a)
    }
  }
  const extension = gl.getExtension
  gl.getExtension = function (name) {
    const found = extension.call(this, name)
    const draw = found?.multiDrawElementsInstancedWEBGL
    if (name === 'WEBGL_multi_draw' && draw && !Object.hasOwn(found, 'multiDrawElementsInstancedWEBGL'))
      found.multiDrawElementsInstancedWEBGL = (...a) => {
        note(this, a[0])
        return draw.apply(found, a)
      }
    return found
  }
  // Every pipeline that a drawing needs, program by program.
  window.pipelines = (draw) => {
    found = new Map()
    draw()
    const programs = [...found.values()].map((rows) => [...rows.values()])
    found = undefined
    return programs
  }
}
