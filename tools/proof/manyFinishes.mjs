// How dear is it when many different finishes meet in every small square of the screen? Draws 600,000
// triangles of two dots, first as one finish, then dealt to 4, 16, 64 and 128, either mixed everywhere
// or each in a strip of its own. The dots, triangles and sums are the same in all of them.
//   node manyFinishes.mjs [--gpu]     stands alone, opens no site. Prints a table, about half a minute.
import { chromium } from 'playwright'
import { existsSync, writeFileSync } from 'node:fs'

const gpu = process.argv.includes('--gpu')
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(gpu ? { channel: 'chromium' } : {}),
  ...(existsSync(local) ? { executablePath: local } : {}),
  args: gpu
    ? ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--enable-webgpu-developer-features']
    : ['--enable-unsafe-swiftshader', '--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader'],
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.log(e.message))
page.on('console', (m) => console.log(m.text().slice(0, 500)))
await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>t</title>' }))
await page.goto('http://localhost:9/')
const rows = await page.evaluate(trial, { gpu })
console.table(rows)
writeFileSync('manyFinishes.json', JSON.stringify(rows, null, 1))
await browser.close()

async function trial({ gpu }) {
  const W = gpu ? 1360 : 160, H = gpu ? 880 : 96, cell = 2
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' })
  const small = 'rg11b10ufloat-renderable'
  const d = await adapter.requestDevice({ requiredFeatures: adapter.features.has(small) ? [small] : [] })
  d.onuncapturederror = (e) => console.log(e.error.message)
  const format = d.features.has(small) ? 'rg11b10ufloat' : 'rgba16float'
  const make = (format, usage = 16) => d.createTexture({ size: [W, H], format, usage, sampleCount: 4 }).createView()
  const colour = make(format), depth = make('depth32float')
  const flat = d.createTexture({ size: [W, H], format, usage: 16 }).createView()
  const wide = 1024, noise = d.createTexture({ size: [wide, wide], format: 'rgba8unorm', usage: 6 })
  const dots = new Uint8Array(4 * wide * wide)
  for (let i = 0, x = 7; i < dots.length; i++) dots[i] = (x = (x * 48271) % 2147483647) >> 8
  d.queue.writeTexture({ texture: noise }, dots, { bytesPerRow: 4 * wide }, [wide, wide])
  const sampler = d.createSampler({ magFilter: 'linear', minFilter: 'linear', addressModeU: 'repeat', addressModeV: 'repeat' })
  const across = W / cell, down = H / cell, cells = across * down
  const head = `@group(0) @binding(0) var t:texture_2d<f32>;@group(0) @binding(1) var s:sampler;
  struct O{@builtin(position) p:vec4f,@location(0) u:vec2f,@location(1) c:vec3f};
  fn at(i:u32)->vec4f{let c=i/6u;let k=i%6u;let o=vec2f(f32(k==1u||k==2u||k==4u),f32(k==2u||k==4u||k==5u));
   let q=(vec2f(f32(c%${across}u),f32(c/${across}u))+o)/vec2f(${across}.,${down}.);return vec4f(q*2.-1.,.5,1.);}
  fn finish(u:vec2f)->vec3f{var c=vec3f(u,.5);
   LOOKS
   return c;}`
  // 30 looks one after the other, with sums between: as long a chain as a finish of the fair for a dot out of doors.
  const looks = (n) => Array.from({ length: 30 }, (_, i) => `{let x=textureSampleLevel(t,s,c.xy*${(1.7 + 0.013 * n + 0.1 * i).toFixed(3)}+c.z,0.).xyz;c=fract(c*${(1.1 + 0.01 * i + 0.001 * n).toFixed(4)}+x*${(0.6 + 0.02 * i).toFixed(3)});
    c=c+.1*sin(c.yzx*${(3 + i * 0.1).toFixed(2)})*exp(-c.zxy)+sqrt(abs(c.zxy)+.01)*.05;c=normalize(c+.2)*(1.+.1*pow(abs(c.x)+.1,1.3));}`).join('\n')
  const group = d.createBindGroupLayout({ entries: [{ binding: 0, visibility: 3, texture: {} }, { binding: 1, visibility: 3, sampler: {} }] })
  const bound = d.createBindGroup({ layout: group, entries: [{ binding: 0, resource: noise.createView() }, { binding: 1, resource: sampler }] })
  const layout = d.createPipelineLayout({ bindGroupLayouts: [group] })
  const pipes = new Map()
  const pipe = async (n, kind) => {
    const key = kind + n
    if (pipes.has(key)) return pipes.get(key)
    const code = head.replace('LOOKS', looks(n)) + `
    @vertex fn v(@builtin(vertex_index) i:u32)->O{var o:O;o.p=at(i);o.u=o.p.xy*3.;o.c=${kind === 'corners' ? 'finish(o.u)' : 'vec3f(.5)'};return o;}
    @fragment fn f(o:O)->@location(0) vec4f{return vec4f(${kind === 'dots' ? 'finish(o.u)' : 'o.c'},1.);}
    @fragment fn none(){}`
    const module = d.createShaderModule({ code })
    const p = await d.createRenderPipelineAsync({
      layout, vertex: { module, entryPoint: 'v' }, multisample: { count: 4 },
      fragment: kind === 'bare' ? { module, entryPoint: 'none', targets: [] } : { module, entryPoint: 'f', targets: [{ format }] },
      depthStencil: { format: 'depth32float', depthWriteEnabled: kind === 'bare', depthCompare: kind === 'bare' ? 'always' : 'equal' },
    })
    pipes.set(key, p)
    return p
  }
  const index = d.createBuffer({ size: 24 * cells, usage: 24 })
  /** Deals patches of 8 x 8 dots to the groups, by chance or in strips. Gives where each begins. */
  const deal = (many, mixed) => {
    const lists = Array.from({ length: many }, () => [])
    for (let c = 0; c < cells; c++) {
      const x = c % across, y = (c / across) | 0
      const patch = (x >> 2) * 73856093 ^ (y >> 2) * 19349663
      lists[mixed ? ((Math.imul(patch, 0x9e3779b1) >>> 12) % many) : Math.min(many - 1, ((y / down) * many) | 0)].push(c)
    }
    const all = new Uint32Array(6 * cells), begins = []
    let at = 0
    for (const l of lists) { const from = at; for (const c of l) for (let k = 0; k < 6; k++) all[at++] = 6 * c + k; begins.push([from, at - from]) }
    d.queue.writeBuffer(index, 0, all)
    return begins
  }
  const load = { view: depth, depthLoadOp: 'load', depthStoreOp: 'store' }
  const one = (steps) => {
    const e = d.createCommandEncoder()
    const p = e.beginRenderPass({ colorAttachments: [{ view: colour, resolveTarget: flat, loadOp: 'clear', storeOp: 'discard' }], depthStencilAttachment: load })
    p.setBindGroup(0, bound); p.setIndexBuffer(index, 'uint32')
    for (const [q, from, n] of steps) { p.setPipeline(q); p.drawIndexed(n, 1, from) }
    p.end(); d.queue.submit([e.finish()])
  }
  const time = async (steps, n) => { one(steps); await d.queue.onSubmittedWorkDone(); const t = performance.now(); for (let i = 0; i < n; i++) one(steps); await d.queue.onSubmittedWorkDone(); return (performance.now() - t) / n }
  deal(1, true)
  { const e = d.createCommandEncoder(); const p = e.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: depth, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' } })
    p.setPipeline(await pipe(0, 'bare')); p.setBindGroup(0, bound); p.setIndexBuffer(index, 'uint32'); p.drawIndexed(6 * cells); p.end(); d.queue.submit([e.finish()]) }
  const rows = [], n = gpu ? 30 : 2
  // Twice in turn, as a Mac changes its speed by itself.
  for (let round = 0; round < 2; round++)
    for (const [name, kind, own] of [['at dots, each its own program', 'dots', true], ['at dots, one program', 'dots', false], ['at corners, each its own program', 'corners', true], ['one colour, each its own program', 'plain', true]])
      for (const mixed of [true, false]) {
        const row = { what: name, where: mixed ? 'mixed' : 'strips' }
        for (const many of [1, 4, 16, 64, 128]) {
          const begins = deal(many, mixed), steps = []
          for (let i = 0; i < many; i++) if (begins[i][1]) steps.push([await pipe(own ? i : 0, kind), ...begins[i]])
          row[many] = +(await time(steps, n)).toFixed(2)
        }
        rows.push(row)
      }
  return rows
}
