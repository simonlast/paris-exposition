// What does light cost worked out once for each triangle by the card's computing part, against once a corner and once a dot?
// The same finish, triangles of 2, 4.5, 8, 18 and 32 dots, that cover the whole picture. The colour lies in a list that the corners read.
//   node onceEach.mjs [--gpu]     stands alone, opens no site. About a minute.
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
writeFileSync('onceEach.json', JSON.stringify(rows, null, 1))
await browser.close()

async function trial({ gpu }) {
  const all = []
  for (const cell of gpu ? [2, 3, 4, 6, 8] : [2, 4]) all.push(...(await one(cell)))
  return all
  async function one(cell) {
  const W = gpu ? 1368 : 168, H = gpu ? 888 : 96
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
  const cellsAll = across * down
  const list = d.createBuffer({ size: 4 * 2 * cellsAll, usage: 128 })
  const group = d.createBindGroupLayout({ entries: [{ binding: 0, visibility: 7, texture: {} }, { binding: 1, visibility: 7, sampler: {} }] })
  const reads = d.createBindGroupLayout({ entries: [{ binding: 0, visibility: 1, buffer: { type: 'read-only-storage' } }] })
  const writes = d.createBindGroupLayout({ entries: [{ binding: 0, visibility: 4, buffer: { type: 'storage' } }] })
  const bound = d.createBindGroup({ layout: group, entries: [{ binding: 0, resource: noise.createView() }, { binding: 1, resource: sampler }] })
  const read = d.createBindGroup({ layout: reads, entries: [{ binding: 0, resource: { buffer: list } }] })
  const write = d.createBindGroup({ layout: writes, entries: [{ binding: 0, resource: { buffer: list } }] })
  const layout = d.createPipelineLayout({ bindGroupLayouts: [group, reads] })
  const finish = head.replace('LOOKS', looks(0))
  const pipe = (kind) => {
    const code = finish + (kind === 'once' ? '@group(1) @binding(0) var<storage,read> list:array<u32>;' : '') + `
    struct P{@builtin(position) p:vec4f,@location(0) u:vec2f,@location(1) ${kind === 'once' ? '@interpolate(flat,either) ' : ''}c:vec3f};
    @vertex fn v(@builtin(vertex_index) i:u32)->P{var o:P;o.p=at(i);o.u=o.p.xy*3.;o.c=${kind === 'corners' ? 'finish(o.u)' : kind === 'once' ? 'unpack4x8unorm(list[i/3u]).xyz' : 'vec3f(.5)'};return o;}
    @fragment fn f(o:P)->@location(0) vec4f{return vec4f(${kind === 'dots' ? 'finish(o.u)' : 'o.c'},1.);}
    @fragment fn none(){}`
    const module = d.createShaderModule({ code })
    return d.createRenderPipelineAsync({
      layout, vertex: { module, entryPoint: 'v' }, multisample: { count: 4 },
      fragment: kind === 'bare' ? { module, entryPoint: 'none', targets: [] } : { module, entryPoint: 'f', targets: [{ format }] },
      depthStencil: { format: 'depth32float', depthWriteEnabled: kind === 'bare', depthCompare: kind === 'bare' ? 'always' : 'equal' },
    })
  }
  const worker = await d.createComputePipelineAsync({ layout: d.createPipelineLayout({ bindGroupLayouts: [group, writes] }), compute: { entryPoint: 'main', module: d.createShaderModule({ code: finish + `
    @group(1) @binding(0) var<storage,read_write> list:array<u32>;
    @compute @workgroup_size(64) fn main(@builtin(global_invocation_id) g:vec3u){
     let n=g.x+g.y*${64 * 1024}u;if(n>=${2 * cellsAll}u){return;}
     let m=(at(3u*n)+at(3u*n+1u)+at(3u*n+2u)).xy/3.;list[n]=pack4x8unorm(vec4f(finish(m*3.),1.));}` }) } })
  const load = { view: depth, depthLoadOp: 'load', depthStoreOp: 'store' }
  const draw = (q, works) => {
    const e = d.createCommandEncoder()
    if (works) { const c = e.beginComputePass(); c.setPipeline(worker); c.setBindGroup(0, bound); c.setBindGroup(1, write); const n = Math.ceil((2 * cellsAll) / 64); c.dispatchWorkgroups(Math.min(n, 1024), Math.ceil(n / 1024)); c.end() }
    if (q) { const p = e.beginRenderPass({ colorAttachments: [{ view: colour, resolveTarget: flat, loadOp: 'clear', storeOp: 'discard' }], depthStencilAttachment: load })
      p.setBindGroup(0, bound); p.setBindGroup(1, read); p.setPipeline(q); p.draw(6 * cellsAll); p.end() }
    d.queue.submit([e.finish()])
  }
  const time = async (q, works, n) => { draw(q, works); await d.queue.onSubmittedWorkDone(); const t = performance.now(); for (let i = 0; i < n; i++) draw(q, works); await d.queue.onSubmittedWorkDone(); return (performance.now() - t) / n }
  { const e = d.createCommandEncoder(); const p = e.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: depth, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' } })
    p.setPipeline(await pipe('bare')); p.setBindGroup(0, bound); p.setBindGroup(1, read); p.draw(6 * cellsAll); p.end(); d.queue.submit([e.finish()]) }
  const pipes = {}; for (const k of ['dots', 'corners', 'once', 'plain']) pipes[k] = await pipe(k)
  const n = gpu ? 40 : 2, row = { 'dots a triangle': (cell * cell) / 2, 'thousand triangles': Math.round((2 * cellsAll) / 1000) }, got = {}
  for (let round = 0; round < 3; round++) for (const [name, q, w] of [['once a dot', pipes.dots], ['once a corner', pipes.corners], ['once a triangle', pipes.once, true], ['of that computing', undefined, true], ['one colour', pipes.plain]]) (got[name] ??= []).push(await time(q, w, n))
  for (const [k, l] of Object.entries(got)) row[k] = +l.sort((x, y) => x - y)[1].toFixed(2)
  d.destroy()
  return [row]
  }
}
