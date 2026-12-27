// These functions are serialized into the test page. They cannot use imports.

// Count draw work and the memory a build hands to the driver.
export function installMeter() {
  const textures = new Map(),
    buffers = new Map(),
    targets = new Map()
  const bound = { unit: 0, texture: new Map(), buffer: new Map(), renderbuffer: null }
  const gl = WebGL2RenderingContext.prototype
  const wrap = (name, before) => {
    const original = gl[name]
    gl[name] = function (...args) {
      before.apply(this, args)
      return original.apply(this, args)
    }
  }
  const C = WebGL2RenderingContext
  // Bits per texel. ASTC 4×4, BC7, BC3 and ETC2 RGBA take 8, BC1 and ETC2 RGB 4.
  const wide = {
    [C.RGBA16F]: 64,
    [C.RGB16F]: 48,
    [C.RG16F]: 32,
    [C.R16F]: 16,
    [C.RGBA32F]: 128,
    [C.RGB32F]: 96,
    [C.RG32F]: 64,
    [C.R32F]: 32,
    [C.R8]: 8,
    [C.RG8]: 16,
    [C.DEPTH_COMPONENT16]: 16,
    [C.LUMINANCE]: 8,
    [C.ALPHA]: 8,
  }
  const four = new Set([0x83f0, 0x83f1, 0x8c4c, 0x8c4d, 0x9274, 0x9275])
  const bits = (format) => {
    if (four.has(format)) return 4
    if ((format >= 0x8e8c && format <= 0x8e8f) || (format >= 0x83f2 && format <= 0x83f3)) return 8
    if (format === 0x9278 || format === 0x9279 || format === 0x93b0 || format === 0x93d0) return 8
    return wide[format] ?? 32
  }
  const cube = (target) =>
    target >= C.TEXTURE_CUBE_MAP_POSITIVE_X && target <= C.TEXTURE_CUBE_MAP_NEGATIVE_Z
  const current = (target) =>
    bound.texture.get(bound.unit + ':' + (cube(target) ? C.TEXTURE_CUBE_MAP : target))
  const store = (target, levels, format, w, h, d = 1) => {
    let texels = 0
    for (let i = 0; i < levels; i++)
      texels +=
        Math.max(1, w >> i) * Math.max(1, h >> i) * (target === C.TEXTURE_3D ? Math.max(1, d >> i) : d)
    if (target === C.TEXTURE_CUBE_MAP) texels *= 6
    textures.set(current(target), new Map([['all', (texels * bits(format)) / 8]]))
  }
  const image = (target, level, bytes) => {
    const t = current(target)
    if (!textures.has(t)) textures.set(t, new Map())
    textures.get(t).set(target + ':' + level, bytes)
  }
  wrap('activeTexture', (unit) => (bound.unit = unit))
  wrap('bindTexture', (target, t) => bound.texture.set(bound.unit + ':' + target, t))
  wrap('texStorage2D', (target, levels, f, w, h) => store(target, levels, f, w, h))
  wrap('texStorage3D', (target, levels, f, w, h, d) => store(target, levels, f, w, h, d))
  wrap('texImage2D', (target, level, f, ...rest) => {
    const source = rest.at(-1)
    const [w, h] = rest.length > 3 ? rest : [source?.width ?? 1, source?.height ?? 1]
    image(target, level, (w * h * bits(f)) / 8)
  })
  wrap('texImage3D', (target, level, f, w, h, d) => image(target, level, (w * h * d * bits(f)) / 8))
  wrap('compressedTexImage2D', (target, level, f, w, h) => image(target, level, (w * h * bits(f)) / 8))
  wrap('deleteTexture', (t) => textures.delete(t))
  wrap('bindRenderbuffer', (_, r) => (bound.renderbuffer = r))
  wrap('renderbufferStorage', (_, f, w, h) => targets.set(bound.renderbuffer, (w * h * bits(f)) / 8))
  wrap('renderbufferStorageMultisample', (_, n, f, w, h) =>
    targets.set(bound.renderbuffer, (Math.max(1, n) * w * h * bits(f)) / 8),
  )
  wrap('deleteRenderbuffer', (r) => targets.delete(r))
  wrap('bindBuffer', (target, b) => bound.buffer.set(target, b))
  wrap('bufferData', (target, data) =>
    buffers.set(bound.buffer.get(target), typeof data === 'number' ? data : (data?.byteLength ?? 0)),
  )
  wrap('deleteBuffer', (b) => buffers.delete(b))
  const sum = (values) => [...values].reduce((a, b) => a + b, 0)
  window.meter = {
    memory: () => ({
      textures: sum([...textures.values()].map((levels) => sum(levels.values()))) / 1e6,
      buffers: sum(buffers.values()) / 1e6,
      download:
        performance
          .getEntriesByType('resource')
          .filter((r) => !/\.(m?[jt]s|css)(\?|$)|\/node_modules\/|\/@/.test(r.name))
          .reduce((n, r) => n + (r.encodedBodySize || 0), 0) / 1e6,
    }),
  }
  performance.setResourceTimingBufferSize(5000)
  // The renderer reads this observer before its first frame.
  window.renderProbe = {
    walkPixels: undefined,
    begin() {},
    end() {},
    frame() {},
    present(calls, triangles) {
      window.meter.calls = calls
      window.meter.triangles = triangles
    },
  }
}

export async function openWalk() {
  const { world } = await import('/src/app/world.ts')
  const canvas = document.querySelector('#view')
  const began = performance.now()
  window.draw = await world(canvas)
  const load = performance.now() - began
  const gl = canvas.getContext('webgl2')
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  return { load, renderer: gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) }
}

// Graphics pipelines that one frame of a view needs.
export function countPipelines({ pose: [x, z, y, yaw, pitch], pixels }) {
  window.renderProbe.walkPixels = pixels
  const programs = window.pipelines(() => window.draw({ x, z, y, yaw, pitch }, (window.step ?? 0) * 33))
  return programs.reduce((n, rows) => n + rows.length, 0)
}

export async function drawView({ pose: [x, z, y, yaw, pitch], pixels, frames }) {
  const gl = document.querySelector('#view').getContext('webgl2')
  const pixel = new Uint8Array(4)
  window.renderProbe.walkPixels = pixels
  const began = performance.now()
  // Every timed frame moves slightly, as on a walk, so no mirror is cached.
  // Reading a pixel waits until the frame is really finished.
  for (let i = 0; i < frames; i++) {
    window.step = (window.step ?? 0) + 1
    window.draw({ x, z, y, yaw: yaw + (window.step % 2 ? 0.04 : -0.04), pitch }, window.step * 33)
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
  }
  const wall = (performance.now() - began) / frames
  const error = gl.getError()
  if (error) throw Error('WebGL error ' + error)
  return { wall, calls: window.meter.calls, triangles: window.meter.triangles }
}
