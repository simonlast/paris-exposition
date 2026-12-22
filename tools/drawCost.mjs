// What it costs to draw the same triangles in different ways, on this machine's
// graphics card. The shapes are small bumpy tiles about the size of a carving.
// node tools/drawCost.mjs [--gpu]
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { existsSync } from 'node:fs'

const gpu = process.argv.includes('--gpu')
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(gpu ? { channel: 'chromium' } : {}),
  ...(existsSync(local) ? { executablePath: local } : {}),
  args: gpu
    ? ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu']
    : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const server = createServer((_, r) => {
  r.setHeader('content-type', 'text/html')
  r.end('<canvas width=1440 height=932></canvas>')
}).listen(0, '127.0.0.1')
await new Promise((done) => server.once('listening', done))

const size = gpu ? { side: 40, most: 2000, frames: 24 } : { side: 8, most: 400, frames: 4 }

// A tile of side x side cells, 2 triangles each, with a position and a normal.
function setup({ side }) {
  const position = [],
    index = []
  for (let j = 0; j <= side; j++)
    for (let i = 0; i <= side; i++)
      position.push(i / side - 0.5, j / side - 0.5, 0.05 * Math.sin(i) * Math.cos(j), 0, 0, 1)
  for (let j = 0; j < side; j++)
    for (let i = 0; i < side; i++) {
      const a = j * (side + 1) + i
      index.push(a, a + 1, a + side + 1, a + 1, a + side + 2, a + side + 1)
    }
  // Each tile covers about 45 x 30 pixels, so its triangles are below one.
  window.tile = { position: new Float32Array(position), index: new Uint32Array(index) }
  window.places = (n) => {
    const m = new Float32Array(16 * n)
    for (let i = 0; i < n; i++) {
      const x = (i % 45) / 22.5 - 0.98,
        y = Math.floor(i / 45) / 22.5 - 0.98
      m.set([0.04, 0, 0, 0, 0, 0.04, 0, 0, 0, 0, 1, 0, x, y, 0.5 - i * 1e-4, 1], 16 * i)
    }
    return m
  }
  window.median = (v) => v.sort((a, b) => a - b)[v.length >> 1]
}

function webgl({ side, most, frames }) {
  const gl = document.querySelector('canvas').getContext('webgl2', { antialias: false })
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const multi = gl.getExtension('WEBGL_multi_draw')
  const { position, index } = window.tile
  const vertices = position.length / 6
  const program = (vertex) => {
    const p = gl.createProgram()
    for (const [type, text] of [
      [gl.VERTEX_SHADER, vertex],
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
    gl.bindAttribLocation(p, 0, 'p')
    gl.bindAttribLocation(p, 1, 'q')
    gl.bindAttribLocation(p, 2, 'm')
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p))
    return p
  }
  const buffer = (target, data, use = gl.STATIC_DRAW) => {
    const b = gl.createBuffer()
    gl.bindBuffer(target, b)
    gl.bufferData(target, data, use)
    return b
  }
  const shape = () => {
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0)
    gl.enableVertexAttribArray(1)
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12)
  }
  const head = '#version 300 es\nin vec3 p,q;out vec3 n;'
  const own = program(head + 'in mat4 m;void main(){n=mat3(m)*q;gl_Position=m*vec4(p,1);}')
  const plain = program(head + 'void main(){n=q;gl_Position=vec4(p,1);}')
  const looked =
    multi &&
    program(
      '#version 300 es\n#extension GL_ANGLE_multi_draw : require\nin vec3 p,q;out vec3 n;uniform highp sampler2D t;' +
        'void main(){int i=gl_DrawID;ivec2 a=ivec2(4*(i%256),i/256);mat4 m=mat4(texelFetch(t,a,0),texelFetch(t,a+ivec2(1,0),0),texelFetch(t,a+ivec2(2,0),0),texelFetch(t,a+ivec2(3,0),0));n=mat3(m)*q;gl_Position=m*vec4(p,1);}',
    )
  const m = window.places(most)
  // Separate buffers and vertex arrays, as three.js keeps them.
  const separate = Array.from({ length: most }, (_, i) => {
    const a = gl.createVertexArray()
    gl.bindVertexArray(a)
    buffer(gl.ARRAY_BUFFER, position)
    shape()
    buffer(gl.ARRAY_BUFFER, m.slice(16 * i, 16 * i + 16))
    for (let k = 0; k < 4; k++) {
      gl.enableVertexAttribArray(2 + k)
      gl.vertexAttribPointer(2 + k, 4, gl.FLOAT, false, 64, 16 * k)
      gl.vertexAttribDivisor(2 + k, 1)
    }
    buffer(gl.ELEMENT_ARRAY_BUFFER, index)
    return a
  })
  // One buffer with every tile in its place, and one index list over them all.
  const all = new Float32Array(position.length * most),
    list = new Uint32Array(index.length * most)
  for (let i = 0; i < most; i++) {
    all.set(position, i * position.length)
    for (let v = 0; v < vertices; v++) {
      const at = i * position.length + v * 6
      all[at] = 0.04 * position[v * 6] + m[16 * i + 12]
      all[at + 1] = 0.04 * position[v * 6 + 1] + m[16 * i + 13]
      all[at + 2] = position[v * 6 + 2] + m[16 * i + 14]
    }
    for (let k = 0; k < index.length; k++) list[i * index.length + k] = index[k] + i * vertices
  }
  gl.bindVertexArray(null)
  const joined = gl.createVertexArray()
  gl.bindVertexArray(joined)
  buffer(gl.ARRAY_BUFFER, all)
  shape()
  buffer(gl.ELEMENT_ARRAY_BUFFER, list)
  // The same tiles, still to be moved into place by a table.
  const loose = gl.createVertexArray()
  gl.bindVertexArray(loose)
  buffer(gl.ARRAY_BUFFER, position)
  shape()
  buffer(gl.ELEMENT_ARRAY_BUFFER, index)
  const packed = gl.createVertexArray()
  gl.bindVertexArray(packed)
  buffer(gl.ARRAY_BUFFER, position)
  shape()
  buffer(gl.ARRAY_BUFFER, m)
  for (let k = 0; k < 4; k++) {
    gl.enableVertexAttribArray(2 + k)
    gl.vertexAttribPointer(2 + k, 4, gl.FLOAT, false, 64, 16 * k)
    gl.vertexAttribDivisor(2 + k, 1)
  }
  buffer(gl.ELEMENT_ARRAY_BUFFER, index)
  // Three index buffers in turn, rewritten each frame.
  const written = [0, 1, 2].map(() => {
    const a = gl.createVertexArray()
    gl.bindVertexArray(a)
    gl.bindBuffer(gl.ARRAY_BUFFER, null)
    buffer(gl.ARRAY_BUFFER, all)
    shape()
    const b = buffer(gl.ELEMENT_ARRAY_BUFFER, list, gl.DYNAMIC_DRAW)
    return { a, b }
  })
  gl.bindVertexArray(null)
  const table = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, table)
  const rows = new Float32Array(1024 * Math.ceil(most / 256) * 4)
  rows.set(m)
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 1024, Math.ceil(most / 256))
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, Math.ceil(most / 256), gl.RGBA, gl.FLOAT, rows)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  // Pieces of 128 triangles drawn as instances of a bare list of 384 corners,
  // which the vertex shader looks up in textures.
  const sheet = (data, parts, format, type, inner) => {
    const t = gl.createTexture()
    const rows = Math.ceil(data.length / parts / 1024)
    const whole = new data.constructor(rows * 1024 * parts)
    whole.set(data)
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texStorage2D(gl.TEXTURE_2D, 1, inner, 1024, rows)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, rows, format, type, whole)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    return t
  }
  const points = sheet(position, 3, gl.RGB, gl.FLOAT, gl.RGB32F)
  const corners = sheet(index, 1, gl.RED_INTEGER, gl.UNSIGNED_INT, gl.R32UI)
  const per = Math.ceil(index.length / 384)
  const fetched = program(
    `#version 300 es
    precision highp usampler2D;precision highp sampler2D;
    layout(location=0) in uint piece;out vec3 n;uniform sampler2D t,points;uniform usampler2D corners;
    void main(){
      int c=int(piece),at=(c%${per})*384+gl_VertexID,i=c/${per};
      if(at>=${index.length}){gl_Position=vec4(0,0,0,1);return;}
      int k=2*int(texelFetch(corners,ivec2(at&1023,at>>10),0).r);
      ivec2 a=ivec2(4*(i%256),i/256);
      mat4 m=mat4(texelFetch(t,a,0),texelFetch(t,a+ivec2(1,0),0),texelFetch(t,a+ivec2(2,0),0),texelFetch(t,a+ivec2(3,0),0));
      n=mat3(m)*texelFetch(points,ivec2((k+1)&1023,(k+1)>>10),0).xyz;
      gl_Position=m*vec4(texelFetch(points,ivec2(k&1023,k>>10),0).xyz,1);
    }`,
  )
  gl.useProgram(fetched)
  gl.uniform1i(gl.getUniformLocation(fetched, 'points'), 1)
  gl.uniform1i(gl.getUniformLocation(fetched, 'corners'), 2)
  const chosen = Uint32Array.from({ length: most * per }, (_, i) => i)
  const pieces = [0, 1, 2].map(() => {
    const a = gl.createVertexArray()
    gl.bindVertexArray(a)
    const b = buffer(gl.ARRAY_BUFFER, chosen, gl.DYNAMIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribIPointer(0, 1, gl.UNSIGNED_INT, 4, 0)
    gl.vertexAttribDivisor(0, 1)
    return { a, b }
  })
  for (const [unit, texture] of [table, points, corners].entries()) {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, texture)
  }
  gl.enable(gl.DEPTH_TEST)
  const n = index.length,
    pixel = new Uint8Array(4)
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
    return { frame: window.median(total), page: window.median(own) }
  }
  // Every other piece, so that no two ranges can be joined into one.
  const ranges = (count, pieces, triangles) => ({
    counts: new Int32Array(count * pieces).fill(triangles * 3),
    starts: Int32Array.from(
      { length: count * pieces },
      (_, i) => 4 * (Math.floor(i / pieces) * n + (i % pieces) * Math.floor(n / 3 / pieces) * 3),
    ),
  })
  const rows2 = {}
  for (const count of [most / 4, most / 2, most]) {
    const label = `${count} tiles, ${((count * n) / 3e6).toFixed(1)} M triangles`
    rows2[label + ' | an object each'] = time(() => {
      gl.useProgram(own)
      for (let i = 0; i < count; i++) {
        gl.bindVertexArray(separate[i])
        gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0, 1)
      }
    })
    rows2[label + ' | one instanced draw'] = time(() => {
      gl.useProgram(own)
      gl.bindVertexArray(packed)
      gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0, count)
    })
    rows2[label + ' | one joined draw'] = time(() => {
      gl.useProgram(plain)
      gl.bindVertexArray(joined)
      gl.drawElements(gl.TRIANGLES, n * count, gl.UNSIGNED_INT, 0)
    })
    if (multi)
      for (const pieces of [1, 8]) {
        const { counts, starts } = ranges(count, pieces, Math.floor(n / 3 / pieces))
        rows2[label + ` | joined, ${count * pieces} ranges`] = time(() => {
          gl.useProgram(plain)
          gl.bindVertexArray(joined)
          multi.multiDrawElementsWEBGL(
            gl.TRIANGLES,
            counts,
            0,
            gl.UNSIGNED_INT,
            starts,
            0,
            counts.length,
          )
        })
      }
    if (multi) {
      const counts = new Int32Array(count).fill(n),
        starts = new Int32Array(count)
      rows2[label + ` | ${count} ranges, place from a table`] = time(() => {
        gl.useProgram(looked)
        gl.bindVertexArray(loose)
        multi.multiDrawElementsWEBGL(gl.TRIANGLES, counts, 0, gl.UNSIGNED_INT, starts, 0, count)
      })
    }
    rows2[label + ` | ${count * per} pieces looked up in textures, one draw`] = time((f) => {
      const { a, b } = pieces[f % 3]
      gl.useProgram(fetched)
      gl.bindVertexArray(a)
      gl.bindBuffer(gl.ARRAY_BUFFER, b)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, chosen, 0, count * per)
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 384, count * per)
    })
    rows2[label + ' | joined, index list rewritten'] = time((f) => {
      const { a, b } = written[f % 3]
      gl.useProgram(plain)
      gl.bindVertexArray(a)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b)
      gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, list, 0, n * count)
      gl.drawElements(gl.TRIANGLES, n * count, gl.UNSIGNED_INT, 0)
    })
  }
  return { on: gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER), rows: rows2 }
}

// The same tiles as clusters of 128 triangles: a compute step keeps the ones on
// screen and writes a single indirect draw, whose vertex shader fetches the rest.
async function webgpu({ most, frames }) {
  const adapter = await navigator.gpu?.requestAdapter()
  if (!adapter) return 'WebGPU is not available here'
  const device = await adapter.requestDevice({
    requiredLimits: {
      maxStorageBufferBindingSize: adapter.limits.maxStorageBufferBindingSize,
      maxBufferSize: adapter.limits.maxBufferSize,
    },
  })
  const { position, index } = window.tile
  const make = (data, usage) => {
    const b = device.createBuffer({ size: data.byteLength, usage: usage | GPUBufferUsage.COPY_DST })
    device.queue.writeBuffer(b, 0, data)
    return b
  }
  const S = GPUBufferUsage.STORAGE
  const vertices = make(position, S | GPUBufferUsage.VERTEX),
    indices = make(index, S | GPUBufferUsage.INDEX),
    places = make(window.places(most), S)
  const per = Math.ceil(index.length / 384)
  const found = make(new Uint32Array(most * per), S)
  const args = make(new Uint32Array([384, 0, 0, 0]), S | GPUBufferUsage.INDIRECT)
  const count = make(new Uint32Array([0, per]), GPUBufferUsage.UNIFORM)
  const code = device.createShaderModule({
    code: `
    struct Args { vertices:u32, clusters:atomic<u32>, a:u32, b:u32 }
    @group(0) @binding(0) var<storage,read_write> kept:array<u32>;
    @group(0) @binding(1) var<storage,read_write> args:Args;
    @group(0) @binding(2) var<uniform> amount:vec2u;
    @group(0) @binding(3) var<storage,read> m:array<mat4x4f>;
    @compute @workgroup_size(64) fn cull(@builtin(global_invocation_id) id:vec3u){
      if(id.x>=amount.x*amount.y){return;}
      let c=m[id.x/amount.y][3];
      if(abs(c.x)<1.1&&abs(c.y)<1.1){ kept[atomicAdd(&args.clusters,1u)]=id.x; }
    }
    @group(1) @binding(0) var<storage,read> list:array<u32>;
    @group(1) @binding(1) var<storage,read> where_:array<mat4x4f>;
    @group(1) @binding(2) var<storage,read> points:array<f32>;
    @group(1) @binding(3) var<storage,read> tris:array<u32>;
    struct Out { @builtin(position) p:vec4f, @location(0) n:vec3f }
    @vertex fn vs(@builtin(vertex_index) v:u32,@builtin(instance_index) i:u32)->Out{
      let c=list[i]; let at=(c%${per}u)*384u+v;
      var o:Out;
      if(at>=${index.length}u){ o.p=vec4f(0.,0.,0.,1.); return o; }
      let k=tris[at]*6u; let t=where_[c/${per}u];
      o.p=t*vec4f(points[k],points[k+1u],points[k+2u],1.);
      o.n=(t*vec4f(points[k+3u],points[k+4u],points[k+5u],0.)).xyz;
      return o;
    }
    @fragment fn fs(i:Out)->@location(0) vec4f{ return vec4f(normalize(i.n)*.5+.5,1.); }`,
  })
  const cull = await device.createComputePipelineAsync({
    layout: 'auto',
    compute: { module: code, entryPoint: 'cull' },
  })
  const draw = await device.createRenderPipelineAsync({
    layout: 'auto',
    vertex: { module: code, entryPoint: 'vs' },
    fragment: { module: code, entryPoint: 'fs', targets: [{ format: 'rgba8unorm' }] },
    depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' },
  })
  const bind = (pipeline, group, buffers) =>
    device.createBindGroup({
      layout: pipeline.getBindGroupLayout(group),
      entries: buffers.map((buffer, binding) => ({ binding, resource: { buffer } })),
    })
  const one = bind(cull, 0, [found, args, count, places]),
    two = bind(draw, 1, [found, places, vertices, indices])
  const target = (format) =>
    device
      .createTexture({ size: [1440, 932], format, usage: GPUTextureUsage.RENDER_ATTACHMENT })
      .createView()
  const colour = target('rgba8unorm'),
    depth = target('depth32float')
  const rows = {}
  for (const n of [most / 4, most / 2, most]) {
    device.queue.writeBuffer(count, 0, new Uint32Array([n, per]))
    const total = []
    for (let f = 0; f < frames; f++) {
      const began = performance.now()
      device.queue.writeBuffer(args, 0, new Uint32Array([384, 0, 0, 0]))
      const e = device.createCommandEncoder()
      const c = e.beginComputePass()
      c.setPipeline(cull)
      c.setBindGroup(0, one)
      c.dispatchWorkgroups(Math.ceil((n * per) / 64))
      c.end()
      const r = e.beginRenderPass({
        colorAttachments: [{ view: colour, loadOp: 'clear', storeOp: 'store' }],
        depthStencilAttachment: {
          view: depth,
          depthLoadOp: 'clear',
          depthStoreOp: 'store',
          depthClearValue: 1,
        },
      })
      r.setPipeline(draw)
      r.setBindGroup(1, two)
      r.drawIndirect(args, 0)
      r.end()
      device.queue.submit([e.finish()])
      await device.queue.onSubmittedWorkDone()
      total.push(performance.now() - began)
    }
    rows[`${n} tiles, ${((n * index.length) / 3e6).toFixed(1)} M triangles | chosen by the card`] = {
      frame: window.median(total),
    }
  }
  return rows
}

try {
  const page = await browser.newPage()
  page.setDefaultTimeout(300000)
  page.on('pageerror', (e) => console.error(e.message))
  page.on('console', (m) => m.type() === 'error' && console.error(m.text()))
  await page.goto(`http://127.0.0.1:${server.address().port}/`)
  await page.evaluate(setup, size)
  const { on, rows } = await page.evaluate(webgl, size)
  console.log(on)
  const show = (rows) => {
    for (const [name, { frame, page }] of Object.entries(rows))
      console.log(`${frame.toFixed(2).padStart(8)} ms  ${(page?.toFixed(2) ?? '').padStart(6)}  ${name}`)
  }
  show(rows)
  const other = await page.evaluate(webgpu, size).catch((e) => 'WebGPU failed: ' + e.message)
  if (typeof other === 'string') console.log(other)
  else show(other)
} finally {
  await browser.close()
  server.close()
}
