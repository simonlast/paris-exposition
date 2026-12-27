// Run from the repository root. --check validates the Vite hook without a browser.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer, transformWithOxc } from 'vite'
import { chromium } from 'playwright'

const here = (process.env.QA_DIR || '.test/transient') + '/'
const file = '/src/renderer/contact.ts'

// Read both inputs to contact from a single resolved render. Encode the
// positive R11 G11 B10 bits via their binary16 exponents and mantissas.
function instrument(src) {
  const i = src.indexOf('void main(){', src.indexOf('fragmentShader:'))
  const end = src.indexOf('`', i)
  assert(i > 0 && src.slice(i, end).includes('printLight'))
  const code =
    src.slice(0, i) +
    `void main(){
    ivec2 xy=ivec2(gl_FragCoord.xy);
    vec3 c=texelFetch(frame,xy,0).rgb;
    uint rg=packHalf2x16(c.rg);
    uint b=packHalf2x16(vec2(c.b,0.));
    uint v=((rg>>4u)&2047u)|(((rg>>20u)&2047u)<<11u)|((b>>5u)<<22u);
    if(gain<0.)v=uint(round(texelFetch(zBuffer,xy,0).x*16777215.));
    gl_FragColor=vec4(float(v&255u),float((v>>8u)&255u),float((v>>16u)&255u),float(v>>24u))/255.;
  }` +
    src.slice(end)
  assert(code.includes('renderer.render(quad, screen)'))
  return code
    .replace('uniform sampler2D frame,zBuffer', 'uniform highp sampler2D frame,zBuffer')
    .replace(
      'renderer.render(quad, screen)',
      `
      if (!target.resolveDepthBuffer) throw Error('No active contact depth')
      const sink = new T.WebGLRenderTarget(width,height,{depthBuffer:false})
      renderer.setRenderTarget(sink)
      gl.disable(gl.DITHER)
      window.snapshot=[1,-1].map(mode=>{
        uniforms.gain.value=mode; quad.material.uniformsNeedUpdate=true
        renderer.render(quad,screen)
        const bytes=new Uint8Array(width*height*4)
        gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
        if (gl.getError()) throw Error('WebGL capture')
        return bytes
      })
      renderer.setRenderTarget(null)
      sink.dispose()
    `,
    )
}
await transformWithOxc(instrument(readFileSync('.' + file, 'utf8')), file)
if (process.argv.includes('--check')) process.exit()
mkdirSync(here, { recursive: true })
const server = await createServer({
  cacheDir: here + 'cache',
  server: { host: '127.0.0.1', port: 4384, strictPort: true, hmr: false, watch: null },
  plugins: [
    {
      name: 'capture',
      enforce: 'pre',
      transform(src, id) {
        if (id.endsWith(file)) return instrument(src)
      },
    },
  ],
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 1440, height: 932 }, deviceScaleFactor: 2 })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/experiment.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><link rel="icon" href="data:,"><canvas style="width:1440px;height:932px"></canvas>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'experiment.html')
  const data = await page.evaluate(measure)
  assert.deepEqual(errors, [])
  writeFileSync(here + 'result.json', JSON.stringify({ chrome: browser.version(), ...data }, null, 2))
  for (const { depth, ordinary, transient } of data.runs) {
    const q = (v, f) => v.toSorted((a, b) => a - b)[Math.ceil(v.length * f) - 1]
    const delta = transient.map((v, i) => v - ordinary[i])
    const median = (v) => q(v, 0.5)
    console.log(
      depth,
      'p50 ms',
      median(ordinary),
      median(transient),
      'p95',
      q(ordinary, 0.95),
      q(transient, 0.95),
      'paired median',
      median(delta),
      'AB/BA',
      ...[0, 1].map((o) => median(delta.filter((v, i) => i % 2 === o))),
    )
  }
} finally {
  await browser?.close()
  await server.close()
}

async function measure() {
  const canvas = document.querySelector('canvas')
  const { world } = await import('/src/app/world.ts')
  const draw = await world(canvas)
  draw({ x: 11.25, z: -2.8, y: 1.72, yaw: 0, pitch: 4 }, 0)
  const gl = canvas.getContext('webgl2')
  const renderer = gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  const { width, height } = canvas
  if (!/Apple M5\b/.test(renderer) || width !== 1925 || height !== 1246)
    throw Error(renderer + ' ' + width + 'x' + height)
  const U = GPUTextureUsage,
    B = GPUBufferUsage
  if (!U.TRANSIENT_ATTACHMENT) throw Error('Transient attachments unavailable')
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' })
  if (adapter?.info.vendor !== 'apple') throw Error('No Apple adapter')
  const device = await adapter.requestDevice({
    requiredFeatures: ['timestamp-query', 'rg11b10ufloat-renderable'],
  })
  const errors = []
  device.onuncapturederror = (e) => errors.push(e.error.message)
  device.pushErrorScope('validation')
  const size = [width, height],
    format = 'rg11b10ufloat',
    Z = 'depth32float'
  const [rgb, z] = window.snapshot
  const colors = new Uint32Array(rgb.buffer),
    depths = new Uint32Array(z.buffer)
  const centre = Math.floor(height / 2) * width + Math.floor(width / 2)
  if (
    colors.length !== width * height ||
    depths.length !== colors.length ||
    !colors.some((w) => w !== colors[centre]) ||
    depths.some((d) => d > 0xffffff) ||
    !depths.some((d) => d < 0xffff00) ||
    !depths.some((d) => d !== depths[centre])
  )
    throw Error('Invalid source')
  const input = (format, bytes) => {
    const t = device.createTexture({ size, format, usage: U.TEXTURE_BINDING | U.COPY_DST })
    device.queue.writeTexture({ texture: t }, bytes, { bytesPerRow: width * 4 }, size)
    return t.createView()
  }
  // Use exact binary fractions for transport. Dividing by 2^24 - 1
  // introduced a one-code rounding error on the M5. No camera-space
  // reconstruction or mixed-depth edge resolve is timed by this replay.
  const module = device.createShaderModule({
    code: `
    @group(0) @binding(0) var rgb:texture_2d<f32>;
    @group(0) @binding(1) var z:texture_2d<u32>;
    @vertex fn vs(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
      let p=array(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3));
      return vec4f(p[i],0,1);
    }
    struct Sample { @location(0) rgb:vec4f, @builtin(frag_depth) depth:f32 }
    @fragment fn fs(@builtin(position) p:vec4f)->Sample{
      let xy=vec2i(p.xy);
      return Sample(textureLoad(rgb,xy,0),f32(textureLoad(z,xy,0).r)/16777216.);
    }`,
  })
  const pipeline = await device.createRenderPipelineAsync({
    layout: 'auto',
    vertex: { module, entryPoint: 'vs' },
    fragment: { module, entryPoint: 'fs', targets: [{ format }] },
    multisample: { count: 4 },
    depthStencil: { format: Z, depthWriteEnabled: true, depthCompare: 'always' },
  })
  const bind = (p, ...resources) =>
    device.createBindGroup({
      layout: p.getBindGroupLayout(0),
      entries: resources.map((resource, binding) => ({ resource, binding })),
    })
  const inputs = bind(pipeline, input(format, rgb), input('r32uint', z))
  const output = device.createTexture({ size, format, usage: U.RENDER_ATTACHMENT | U.COPY_SRC })
  const resolveTarget = output.createView()
  const count = 128 // Two slots for each of the 64 passes per submission.
  const querySet = device.createQuerySet({ type: 'timestamp', count })
  const timestamps = device.createBuffer({ size: count * 8, usage: B.QUERY_RESOLVE | B.COPY_SRC })
  const read = (size) => device.createBuffer({ size, usage: B.COPY_DST | B.MAP_READ })
  const clock = read(count * 8)
  const stride = Math.ceil(width / 64) * 256
  const words = read(stride * height)
  const depthBuffer = device.createBuffer({ size: z.byteLength, usage: B.STORAGE | B.COPY_SRC })
  const depthCheck = await device.createComputePipelineAsync({
    layout: 'auto',
    compute: {
      module: device.createShaderModule({
        code: `
    @group(0) @binding(0) var d:texture_depth_multisampled_2d;
    @group(0) @binding(1) var<storage,read_write> outDepth:array<u32>;
    @compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) pos:vec3u){
      let n=textureDimensions(d);
      if(all(pos.xy<n)){outDepth[pos.x+n.x*pos.y]=u32(round(textureLoad(d,vec2i(pos.xy),0)*16777216.));}
    }`,
      }),
      entryPoint: 'main',
    },
  })
  const mapped = async (buf, T) => {
    await buf.mapAsync(GPUMapMode.READ)
    const copy = new T(buf.getMappedRange()).slice()
    buf.unmap()
    return copy
  }
  const runs = []
  for (const keep of [true, false]) {
    const ms = (format, usage) =>
      device.createTexture({ size, format, sampleCount: 4, usage: U.RENDER_ATTACHMENT | usage })
    const attachments = [0, U.TRANSIENT_ATTACHMENT].map((flag) => [
      ms(format, flag),
      ms(Z, keep ? U.TEXTURE_BINDING : flag),
    ])
    function drawPass(cmd, which, index) {
      const [c, d] = attachments[which]
      const pass = cmd.beginRenderPass({
        colorAttachments: [
          {
            view: c.createView(),
            resolveTarget,
            loadOp: 'clear',
            storeOp: 'discard',
            clearValue: [0, 0, 0, 0],
          },
        ],
        depthStencilAttachment: {
          view: d.createView(),
          depthClearValue: 1,
          depthLoadOp: 'clear',
          depthStoreOp: keep ? 'store' : 'discard',
        },
        timestampWrites:
          index === undefined
            ? undefined
            : { querySet, beginningOfPassWriteIndex: index, endOfPassWriteIndex: index + 1 },
      })
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, inputs)
      pass.draw(3)
      pass.end()
    }
    // Verify the full linear resolve before timing. A real contact pass needs
    // accessible depth. Read sample zero only to prove it survived the pass.
    for (const which of [0, 1]) {
      const cmd = device.createCommandEncoder()
      drawPass(cmd, which)
      cmd.copyTextureToBuffer({ texture: output }, { buffer: words, bytesPerRow: stride }, size)
      device.queue.submit([cmd.finish()])
      const actual = await mapped(words, Uint32Array),
        expected = colors
      for (let i = 0; i < expected.length; i++)
        if (actual[Math.floor(i / width) * (stride / 4) + (i % width)] !== expected[i])
          throw Error('Wrong HDR word ' + i)
      if (keep) {
        const cmd = device.createCommandEncoder(),
          pass = cmd.beginComputePass()
        pass.setPipeline(depthCheck)
        pass.setBindGroup(
          0,
          bind(depthCheck, attachments[which][1].createView(), { buffer: depthBuffer }),
        )
        pass.dispatchWorkgroups(Math.ceil(width / 8), Math.ceil(height / 8))
        pass.end()
        cmd.copyBufferToBuffer(depthBuffer, 0, words, 0, z.byteLength)
        device.queue.submit([cmd.finish()])
        const depth = await mapped(words, Uint32Array),
          expected = depths
        for (let i = 0; i < expected.length; i++)
          if (depth[i] !== expected[i])
            throw Error('Depth mismatch ' + i + ' want ' + expected[i] + ' got ' + depth[i])
      }
    }
    // READ: timestamps for adjacent passes can overlap on a tile GPU.
    // Compare the two orders separately. Never sum durations as throughput.
    const run = { depth: keep ? 'retained' : 'discarded', ordinary: [], transient: [] }
    const order = [0, 1, 1, 0]
    for (let b = 0; b < 3; b++) {
      const cmd = device.createCommandEncoder()
      for (let i = 0; i < count / 2; i++) drawPass(cmd, order[i % 4], 2 * i)
      cmd.resolveQuerySet(querySet, 0, count, timestamps, 0)
      cmd.copyBufferToBuffer(timestamps, 0, clock, 0, count * 8)
      device.queue.submit([cmd.finish()])
      const ticks = await mapped(clock, BigUint64Array)
      if (!b) continue // one full ABBA warmup batch
      for (let i = 0; i < count / 2; i++) {
        const dt = Number(ticks[2 * i + 1] - ticks[2 * i]) / 1e6
        if (dt < 0) throw Error('Invalid timestamp')
        ;(order[i % 4] ? run.transient : run.ordinary).push(dt)
      }
    }
    if (!run.ordinary.some(Boolean) || !run.transient.some(Boolean)) throw Error('No GPU time')
    for (const texture of attachments.flat()) texture.destroy()
    runs.push(run)
  }
  const invalid = await device.popErrorScope()
  if (invalid || errors.length) throw Error(invalid?.message || errors.join(','))
  return {
    renderer,
    width,
    height,
    adapter: adapter.info.architecture,
    centre: { hdr: colors[centre], depth: depths[centre] },
    runs,
  }
}
