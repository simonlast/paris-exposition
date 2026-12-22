// What it costs a graphics card to draw many small pieces, each with a place of
// its own: handed over one by one, as joined drawing does, or kept in a pool on
// the card and drawn at once, with only what changed sent for a frame.
// In the pool each piece owns a slot in one list of corners. A corner says
// which slot it belongs to and which vertex of the piece it is, and the vertex
// shader looks both up in textures.
// node tools/poolCost.mjs [--gpu]
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { existsSync } from 'node:fs'

const gpu = process.argv.includes('--gpu')
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(gpu ? { channel: 'chromium' } : {}),
  ...(existsSync(local) ? { executablePath: local } : {}),
  args: gpu
    ? ['--use-angle=metal', '--ignore-gpu-blocklist']
    : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const server = createServer((_, r) => {
  r.setHeader('content-type', 'text/html')
  r.end('<canvas width=2880 height=1864></canvas>')
}).listen(0, '127.0.0.1')
await new Promise((done) => server.once('listening', done))

function trial({ frames, sets }) {
  const gl = document.querySelector('canvas').getContext('webgl2', { antialias: false })
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const multi = gl.getExtension('WEBGL_multi_draw')
  const pixel = new Uint8Array(4)
  const median = (v) => v.sort((a, b) => a - b)[v.length >> 1]
  const program = (vertex, multi) => {
    const p = gl.createProgram()
    const head =
      '#version 300 es\n' +
      (multi ? '#extension GL_ANGLE_multi_draw : require\n' : '') +
      'precision highp float;precision highp int;precision highp sampler2D;precision highp isampler2D;'
    for (const [type, text] of [
      [gl.VERTEX_SHADER, head + vertex],
      [
        gl.FRAGMENT_SHADER,
        '#version 300 es\nprecision highp float;in vec3 n;out vec4 c;void main(){c=vec4(normalize(n)*.5+.5,1);}',
      ],
    ]) {
      const s = gl.createShader(type)
      gl.shaderSource(s, text)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
      gl.attachShader(p, s)
    }
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p))
    return p
  }
  const sheet = (inner, format, type, data, unit) => {
    const t = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, t)
    const rows = Math.ceil(data.length / 4096)
    const whole = new data.constructor(4096 * rows)
    whole.set(data)
    gl.texStorage2D(gl.TEXTURE_2D, 1, inner, 1024, rows)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, rows, format, type, whole)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    return t
  }
  const time = (draw) => {
    const total = [],
      own = []
    for (let f = 0; f < frames; f++) {
      const began = performance.now()
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      draw(f)
      own.push(performance.now() - began)
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      total.push(performance.now() - began)
    }
    const error = gl.getError()
    if (error) throw Error('WebGL error ' + error)
    return { frame: median(total), page: median(own) }
  }
  const look =
    'uniform sampler2D places;vec4 row(int i){return texelFetch(places,ivec2(i&1023,i>>10),0);}' +
    'mat4 at(int i){vec4 a=row(4*i),b=row(4*i+1),c=row(4*i+2);return mat4(a.x,b.x,c.x,0,a.y,b.y,c.y,0,a.z,b.z,c.z,0,a.w,b.w,c.w,1);}'
  gl.enable(gl.DEPTH_TEST)
  gl.enable(gl.CULL_FACE)
  const rows = {}
  for (const [side, high, most] of sets) {
    // A bumpy tile. The pieces lie over the picture in a few layers.
    const point = [],
      list = []
    for (let j = 0; j <= high; j++)
      for (let i = 0; i <= side; i++)
        point.push(i / side - 0.5, j / high - 0.5, 0.05 * Math.sin(i) * Math.cos(j), 0)
    for (let j = 0; j < high; j++)
      for (let i = 0; i < side; i++) {
        const a = j * (side + 1) + i
        list.push(a, a + 1, a + side + 1, a + 1, a + side + 2, a + side + 1)
      }
    const vertices = point.length / 4,
      corners = list.length
    const shapes = 256
    // As in the fair: many shapes, each at another place of the lists.
    const position = new Float32Array(shapes * point.length),
      normal = new Int16Array(shapes * point.length)
    for (let s = 0; s < shapes; s++) {
      position.set(point, s * point.length)
      for (let v = 0; v < vertices; v++)
        normal.set([3000 * Math.sin(v), 0, 32000, 0], 4 * (s * vertices + v))
    }
    const across = Math.ceil(Math.sqrt(most / 3))
    const place = new Float32Array(16 * most)
    for (let i = 0; i < most; i++) {
      const x = ((i % across) + 0.5) / across,
        y = ((Math.floor(i / across) % across) + 0.5) / across
      const s = 2 / across
      place.set(
        [s, 0, 0, 2 * x - 1, 0, s, 0, 2 * y - 1, 0, 0, 1, 0.5 - (i / most) * 0.5, i % shapes],
        16 * i,
      )
    }
    const made = [sheet(gl.RGBA32F, gl.RGBA, gl.FLOAT, place, 0)]
    // One by one.
    const old = program(
      'layout(location=0) in vec3 p;layout(location=1) in vec3 q;out vec3 n;' +
        look +
        'void main(){mat4 m=at(gl_DrawID+gl_InstanceID);n=mat3(m)*q;gl_Position=m*vec4(p,1);}',
      true,
    )
    const each = gl.createVertexArray()
    gl.bindVertexArray(each)
    const fill = (target, data, use = gl.STATIC_DRAW) => {
      const b = gl.createBuffer()
      gl.bindBuffer(target, b)
      gl.bufferData(target, data, use)
      return b
    }
    const buffers = [fill(gl.ARRAY_BUFFER, position)]
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0)
    buffers.push(fill(gl.ARRAY_BUFFER, normal))
    gl.enableVertexAttribArray(1)
    gl.vertexAttribPointer(1, 3, gl.SHORT, true, 8, 0)
    const all = new Uint32Array(shapes * corners)
    for (let s = 0; s < shapes; s++)
      for (let k = 0; k < corners; k++) all[s * corners + k] = s * vertices + list[k]
    buffers.push(fill(gl.ELEMENT_ARRAY_BUFFER, all))
    // The pool: the same corners for every slot, but each names its slot.
    const pool = program(
      'out vec3 n;uniform sampler2D points;uniform sampler2D turns;' +
        look +
        `void main(){int slot=gl_VertexID>>8;mat4 m=at(slot);int v=int(row(4*slot+3).x)*${vertices}+(gl_VertexID&255);` +
        'ivec2 t=ivec2(v&1023,v>>10);n=mat3(m)*texelFetch(turns,t,0).xyz;gl_Position=m*vec4(texelFetch(points,t,0).xyz,1);}',
    )
    made.push(sheet(gl.RGBA32F, gl.RGBA, gl.FLOAT, position, 1))
    made.push(
      sheet(
        gl.RGBA8_SNORM,
        gl.RGBA,
        gl.BYTE,
        Int8Array.from(normal, (v) => v / 256),
        2,
      ),
    )
    gl.useProgram(pool)
    gl.uniform1i(gl.getUniformLocation(pool, 'points'), 1)
    gl.uniform1i(gl.getUniformLocation(pool, 'turns'), 2)
    const slots = gl.createVertexArray()
    gl.bindVertexArray(slots)
    const named = new Uint32Array(most * corners)
    for (let i = 0, at = 0; i < most; i++)
      for (let k = 0; k < corners; k++) named[at++] = (i << 8) | list[k]
    const kept = fill(gl.ELEMENT_ARRAY_BUFFER, named, gl.DYNAMIC_DRAW)
    gl.bindVertexArray(null)
    const label = (n) =>
      `${n} pieces of ${corners / 3}, ${((n * corners) / 3e6).toFixed(1)} M triangles | `
    for (const n of [most / 4, most / 2, most]) {
      const counts = new Int32Array(n).fill(corners),
        starts = Int32Array.from({ length: n }, (_, i) => (i % shapes) * corners * 4),
        ones = new Int32Array(n).fill(1)
      if (multi)
        rows[label(n) + 'one by one'] = time(() => {
          gl.useProgram(old)
          gl.bindVertexArray(each)
          multi.multiDrawElementsInstancedWEBGL(
            gl.TRIANGLES,
            counts,
            0,
            gl.UNSIGNED_INT,
            starts,
            0,
            ones,
            0,
            n,
          )
        })
      rows[label(n) + 'pool'] = time(() => {
        gl.useProgram(pool)
        gl.bindVertexArray(slots)
        gl.drawElements(gl.TRIANGLES, n * corners, gl.UNSIGNED_INT, 0)
      })
    }
    // What changes from frame to frame. Rewriting part of a long list costs as
    // much as going through all of it, so new slots go in a short list of their
    // own, and a slot that is no longer wanted gets an empty place.
    const table = (f, some) => {
      const row = f % Math.ceil((4 * most) / 1024)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, made[0])
      const rows = Math.min(Math.ceil((4 * some) / 1024), Math.floor((4 * most) / 1024) - row)
      if (rows > 0)
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, row, 1024, rows, gl.RGBA, gl.FLOAT, place, 4096 * row)
    }
    const chunk = (from, count) => {
      const a = gl.createVertexArray()
      gl.bindVertexArray(a)
      const b = fill(gl.ELEMENT_ARRAY_BUFFER, named.subarray(from * corners, (from + count) * corners))
      gl.bindVertexArray(null)
      return { a, b, count }
    }
    for (const parts of [16, 128]) {
      const each = Math.floor(most / parts)
      const lists = Array.from({ length: parts }, (_, i) => chunk(i * each, each))
      const draw = () => {
        for (const { a, count } of lists) {
          gl.bindVertexArray(a)
          gl.drawElements(gl.TRIANGLES, count * corners, gl.UNSIGNED_INT, 0)
        }
      }
      rows[label(most) + `pool in ${parts} lists`] = time(() => {
        gl.useProgram(pool)
        draw()
      })
      for (const share of [0.02, 0.1]) {
        const some = Math.floor(most * share)
        const patch = new Uint32Array(some * corners)
        rows[
          label(most) +
            `pool in ${parts} lists, ${100 * share} % new in a fresh one, ${((some * corners * 4) / 1e6).toFixed(1)} MB`
        ] = time((f) => {
          for (let i = 0, at = 0; i < some; i++) {
            const s = ((i * 7 + f) % most) << 8
            for (let k = 0; k < corners; k++) patch[at++] = s | list[k]
          }
          table(f, some)
          gl.useProgram(pool)
          const last = lists[f % parts]
          gl.bindVertexArray(last.a)
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, last.b)
          gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, patch, gl.STATIC_DRAW)
          last.count = some
          draw()
        })
      }
      for (const { a, b } of lists) {
        gl.deleteVertexArray(a)
        gl.deleteBuffer(b)
      }
    }
    // A slot list that is short of its room: what is left over draws nothing.
    const holes = named.slice()
    for (let i = 0; i < most; i++) if (i % 2) holes.fill(0, i * corners, (i + 1) * corners)
    gl.bindVertexArray(slots)
    gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, holes)
    rows[label(most) + 'pool, every other slot empty'] = time(() => {
      gl.useProgram(pool)
      gl.bindVertexArray(slots)
      gl.drawElements(gl.TRIANGLES, most * corners, gl.UNSIGNED_INT, 0)
    })
    gl.bindVertexArray(null)
    for (const b of [...buffers, kept]) gl.deleteBuffer(b)
    for (const t of made) gl.deleteTexture(t)
  }
  return { on: gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER), rows }
}
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(600000)
  await page.goto(`http://127.0.0.1:${server.address().port}`)
  const { on, rows } = await page.evaluate(
    trial,
    gpu
      ? {
          frames: 40,
          sets: [
            [15, 15, 16000],
            [8, 8, 32000],
          ],
        }
      : { frames: 3, sets: [[15, 15, 400]] },
  )
  console.log(on)
  console.log('  frame   page   in milliseconds')
  for (const [name, { frame, page }] of Object.entries(rows))
    console.log(`${frame.toFixed(1).padStart(7)} ${page.toFixed(1).padStart(6)}   ${name}`)
} finally {
  await browser.close()
  server.close()
}
