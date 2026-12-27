// Draws finishes that were written down from a real scene, each on the same made-up sheet. The
// numbers are those of the scene. The pictures and what the corners say are made up, so that
// nothing of the scene is needed. See finishes.mjs.
import { preprocess } from '/src/marquetry/glsl.ts'

export const wide = 192,
  high = 128
const across = 24,
  up = 16

/** What the corners tell the finish, as a function of the place on the sheet. */
function made(name, type, n) {
  const wave = (k) =>
    `(.5+.5*sin(${(2.1 + k * 1.3 + n * 0.37).toFixed(2)}*s.x+${(k + n * 0.7).toFixed(2)}+3.*s.y))`
  const waves = (count) => Array.from({ length: count }, (_, k) => wave(k)).join(',')
  const place = '(sheetAt+sheetAcross*(s.x-.5)*4.+sheetUp*(s.y-.5)*3.)'
  const facing = 'normalize(vec3(sin(5.*s.x)*.6,cos(4.*s.y)*.6,1.))'
  if (/^u?int$|^[iu]vec/.test(type)) return `${type}(0)`
  if (type === 'vec2') return `s*${(1 + (n % 3)).toFixed(1)}`
  if (type === 'float') return wave(0)
  if (/^mat/.test(type)) return `${type}(1.)`
  const three = /normal|tangent|facing/i.test(name)
    ? facing
    : /world|place|position|spot|where/i.test(name) && !/view/i.test(name)
      ? place
      : /view/i.test(name)
        ? 'vec3((s-.5)*vec2(-4.,-3.),6.)'
        : `vec3(${waves(3)})`
  return type === 'vec3' ? three : `vec4(${three},1.)`
}
function vertexOf(fragment) {
  const text = preprocess(fragment, { GL_ES: '1', __VERSION__: '300' })
  const outs = [],
    lines = []
  const found =
    /(?<=^|[;\n}]\s*)((?:flat|smooth|centroid)\s+)*(?:in|varying)\s+(?:(?:highp|mediump|lowp)\s+)?(\w+)\s+([^;(){}]+);/g
  for (const [all, , type, names] of text.matchAll(found))
    for (const one of names.split(',')) {
      const [, name, count] = one.trim().match(/^(\w+)\s*(?:\[\s*(\d+)\s*\])?/)
      const flat = /\bflat\b/.test(all) || /^u?int$|^[iu]vec/.test(type) ? 'flat ' : ''
      outs.push(`${flat}out ${type} ${name}${count ? `[${count}]` : ''};`)
      for (let k = 0; k < (count ? +count : 1); k++)
        lines.push(`${name}${count ? `[${k}]` : ''}=${made(name, type, outs.length + k)};`)
    }
  return `#version 300 es
precision highp float;
precision highp int;
in vec2 spot;
uniform vec3 sheetAt,sheetAcross,sheetUp;
${outs.join('\n')}
void main(){
  vec2 s=spot;
  ${lines.join('\n  ')}
  gl_Position=vec4(spot*2.-1.,.5,1.);
}`
}

/** Hands each picture to `tell`, the lowest row first. */
export async function drawFinishes(canvas, gl, read, finishes, tell) {
  canvas.width = wide
  canvas.height = high
  gl.getExtension('EXT_color_buffer_float')
  gl.getExtension('OES_texture_float_linear')
  const build = (vertex, fragment) => {
    const program = gl.createProgram()
    for (const [type, text] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, text)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(program, shader)
    }
    gl.bindAttribLocation(program, 0, 'spot')
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
    return program
  }
  const spots = [],
    order = []
  for (let y = 0; y <= up; y++) for (let x = 0; x <= across; x++) spots.push(x / across, y / up)
  for (let y = 0; y < up; y++)
    for (let x = 0; x < across; x++) {
      const a = y * (across + 1) + x,
        b = a + across + 1
      order.push(a, a + 1, b, b, a + 1, b + 1)
    }
  const sheet = gl.createVertexArray()
  gl.bindVertexArray(sheet)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(spots), gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(order), gl.STATIC_DRAW)
  const draw = (program) => {
    const at = gl.getAttribLocation(program, 'spot')
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
    gl.drawElements(gl.TRIANGLES, order.length, gl.UNSIGNED_SHORT, 0)
  }

  // Pictures for every kind of sampler, soft enough that a rounding changes little.
  const size = 32
  const soft = (seed, whole) =>
    Uint8Array.from({ length: 4 * size * size }, (_, i) => {
      const x = ((i >> 2) % size) / size,
        y = Math.floor(i / 4 / size) / size
      if (whole) return (i >> 2) % 3
      return 128 + 100 * Math.sin(2 * Math.PI * (x + ((i % 4) + seed) / 5) + Math.sin(2 * Math.PI * y))
    })
  const settle = (target, whole) => {
    const smooth = whole ? gl.NEAREST : gl.LINEAR
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, smooth)
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, whole ? smooth : gl.LINEAR_MIPMAP_LINEAR)
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(target, side, target === gl.TEXTURE_CUBE_MAP ? gl.CLAMP_TO_EDGE : gl.REPEAT)
    if (!whole) gl.generateMipmap(target)
  }
  const kinds = {
    [gl.SAMPLER_2D]: [gl.TEXTURE_2D],
    [gl.SAMPLER_3D]: [gl.TEXTURE_3D],
    [gl.SAMPLER_CUBE]: [gl.TEXTURE_CUBE_MAP],
    [gl.SAMPLER_2D_ARRAY]: [gl.TEXTURE_2D_ARRAY],
    [gl.INT_SAMPLER_2D]: [gl.TEXTURE_2D, gl.RGBA8I, gl.BYTE],
    [gl.UNSIGNED_INT_SAMPLER_2D]: [gl.TEXTURE_2D, gl.RGBA8UI, gl.UNSIGNED_BYTE],
    [gl.SAMPLER_2D_SHADOW]: [gl.TEXTURE_2D, 'depth'],
  }
  const depthOf = () => {
    const texture = gl.createTexture(),
      frame = gl.createFramebuffer(),
      colour = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, colour)
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, size, size)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL)
    for (const [side, v] of [
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, side, v)
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, colour, 0)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texture, 0)
    gl.viewport(0, 0, size, size)
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.ALWAYS)
    gl.depthMask(true)
    const slope = build(
      '#version 300 es\nin vec2 spot; void main(){ gl_Position=vec4(spot*2.-1.,spot.x*1.2-.6,1.); }',
      '#version 300 es\nprecision highp float; out vec4 c; void main(){ c=vec4(1.); }',
    )
    gl.useProgram(slope)
    draw(slope)
    gl.disable(gl.DEPTH_TEST)
    return texture
  }
  const shelf = new Map()
  const pictureOf = (type, seed) => {
    const key = type + ' ' + seed
    if (shelf.has(key)) return shelf.get(key)
    const [target, inside = gl.RGBA8, unit = gl.UNSIGNED_BYTE] = kinds[type]
    let texture
    if (inside === 'depth') texture = depthOf()
    else {
      texture = gl.createTexture()
      gl.bindTexture(target, texture)
      const whole = inside !== gl.RGBA8,
        format = whole ? gl.RGBA_INTEGER : gl.RGBA,
        levels = whole ? 1 : 6
      const data = soft(seed, whole)
      const texels = unit === gl.BYTE ? new Int8Array(data.buffer) : data
      if (target === gl.TEXTURE_3D || target === gl.TEXTURE_2D_ARRAY) {
        const deep = 8
        gl.texStorage3D(target, levels, inside, size, size, deep)
        for (let k = 0; k < deep; k++)
          gl.texSubImage3D(target, 0, 0, 0, k, size, size, 1, format, unit, soft(seed + k, whole))
      } else {
        gl.texStorage2D(target, levels, inside, size, size)
        const faces = target === gl.TEXTURE_CUBE_MAP ? 6 : 1
        for (let k = 0; k < faces; k++)
          gl.texSubImage2D(
            faces > 1 ? gl.TEXTURE_CUBE_MAP_POSITIVE_X + k : target,
            0,
            0,
            0,
            size,
            size,
            format,
            unit,
            texels,
          )
      }
      settle(target, whole)
    }
    const entry = { target, texture }
    shelf.set(key, entry)
    return entry
  }

  // Finishes write light, not colours, so they go into numbers first.
  const light = gl.createTexture(),
    target = gl.createFramebuffer()
  gl.bindTexture(gl.TEXTURE_2D, light)
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, wide, high)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.bindFramebuffer(gl.FRAMEBUFFER, target)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, light, 0)
  // Some finishes say themselves how far away they are.
  const far = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, far)
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, wide, high)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, far, 0)
  const print = build(
    '#version 300 es\nin vec2 spot; out vec2 v; void main(){ v=spot; gl_Position=vec4(spot*2.-1.,0.,1.); }',
    `#version 300 es
precision highp float; uniform sampler2D light; in vec2 v; out vec4 c;
void main(){ vec4 l=texture(light,v); vec3 k=max(l.rgb,0.); c=vec4(pow(k/(k+.5),vec3(.6)),1.); }`,
  )
  const sizes = {
    [gl.FLOAT]: '1f',
    [gl.FLOAT_VEC2]: '2f',
    [gl.FLOAT_VEC3]: '3f',
    [gl.FLOAT_VEC4]: '4f',
    [gl.INT]: '1i',
    [gl.BOOL]: '1i',
    [gl.UNSIGNED_INT]: '1ui',
    [gl.INT_VEC2]: '2i',
    [gl.INT_VEC3]: '3i',
    [gl.INT_VEC4]: '4i',
    [gl.FLOAT_MAT2]: 'Matrix2f',
    [gl.FLOAT_MAT3]: 'Matrix3f',
    [gl.FLOAT_MAT4]: 'Matrix4f',
  }
  for (const { name, fragment, values } of finishes) {
    let program
    try {
      program = build(vertexOf(fragment), fragment)
    } catch (e) {
      await tell(name, null, String(e.message).slice(0, 300))
      continue
    }
    gl.useProgram(program)
    let unit = 0
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const { name: said, type, size: count } = gl.getActiveUniform(program, i)
      if (kinds[type]) {
        const list = said.endsWith('[0]') ? said.slice(0, -3) : undefined
        const units = []
        for (let k = 0; k < count; k++) {
          const picture = pictureOf(type, unit % 4)
          gl.activeTexture(gl.TEXTURE0 + unit)
          gl.bindTexture(picture.target, picture.texture)
          units.push(unit++)
        }
        if (list) gl.uniform1iv(gl.getUniformLocation(program, said), units)
        else gl.uniform1i(gl.getUniformLocation(program, said), units[0])
        continue
      }
      const how = sizes[type]
      if (!how) continue
      // What was not in view when the scene was written down has no numbers.
      const square = how.startsWith('Matrix') ? +how[6] : 0
      const kept =
        values[said] ??
        values[said.replace(/\[0\]$/, '')] ??
        Array.from({ length: count * (square ** 2 || +how[0]) }, (_, k) =>
          square
            ? +((k % square ** 2) % (square + 1) === 0)
            : how.endsWith('f')
              ? 0.3 + 0.1 * (k % 5)
              : 1,
        )
      const where = gl.getUniformLocation(program, said)
      if (how.startsWith('Matrix')) gl[`uniform${how}v`](where, false, new Float32Array(kept))
      else
        gl[`uniform${how}v`](
          where,
          how.endsWith('ui')
            ? new Uint32Array(kept)
            : how.endsWith('i')
              ? new Int32Array(kept)
              : new Float32Array(kept),
        )
    }
    const v = values.viewMatrix ?? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
      eye = values.cameraPosition ?? [0, 1.7, 0]
    for (const [name, at] of [
      ['sheetAt', eye.map((c, k) => c - 6 * v[4 * k + 2])],
      ['sheetAcross', [v[0], v[4], v[8]]],
      ['sheetUp', [v[1], v[5], v[9]]],
    ]) {
      const where = gl.getUniformLocation(program, name)
      if (where) gl.uniform3f(where, ...at)
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, target)
    gl.viewport(0, 0, wide, high)
    gl.clearColor(0, 0, 0, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    draw(program)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.useProgram(print)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, light)
    gl.uniform1i(gl.getUniformLocation(print, 'light'), 0)
    draw(print)
    await tell(name, Array.from(await read(wide, high)))
  }
}
