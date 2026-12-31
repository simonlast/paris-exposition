// The card's process holds some 17,000 pieces of 128 KB that nobody asked for (Mac). What makes them?
//   node pieces.mjs alone     an empty page makes one kind of thing after the other, and counts the pieces after each (1 to 2 min)
//   node pieces.mjs live      the live page: pieces every 3 s from the opening on, beside how many of each thing are there (1 to 2 min)
//   ONLY=<part of a name> only those trials. CHROME=... the browser. Nothing of Playwright is needed.
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const live = process.argv[2] === 'live', mac = process.platform === 'darwin'
const site = process.argv[3] ?? 'https://simonlast.org/paris-exposition/?v=pieces'
const path = process.env.CHROME ?? (mac ? (() => { throw new Error('CHROME=<the test browser> is needed') })() : '/opt/pw-browsers/chromium')
const profile = mkdtempSync(join(tmpdir(), 'pieces-')), port = 9466, from = Date.now()
const nap = (ms) => new Promise((done) => setTimeout(done, ms))
// A page on this machine counts as a safe one, which the card needs.
const empty = createServer((_, answer) => answer.setHeader('Content-Type', 'text/html').end('<!doctype html><canvas></canvas>')).listen(0, '127.0.0.1')
await new Promise((done) => empty.on('listening', done))
const chrome = spawn(path, ['--remote-debugging-port=' + port, '--user-data-dir=' + profile, '--no-first-run', '--no-default-browser-check', '--use-mock-keychain', '--password-store=basic', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-features=CalculateNativeWinOcclusion', '--window-size=1512,1069', '--enable-unsafe-webgpu',
  ...(mac ? [] : ['--headless', '--no-sandbox', '--force-device-scale-factor=2', ...(process.env.HTTPS_PROXY ? ['--proxy-server=' + process.env.HTTPS_PROXY] : []), '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-angle=swiftshader', '--disable-gpu-watchdog', '--enable-unsafe-swiftshader']), 'about:blank'], { stdio: 'ignore' })
const get = (what) => fetch(`http://127.0.0.1:${port}/json${what}`).then((r) => r.json()).catch(() => undefined)
const open = (url) => new Promise((ready) => {
  const line = new WebSocket(url), wait = new Map()
  let id = 0
  line.onmessage = ({ data }) => { const m = JSON.parse(data); wait.get(m.id)?.(m.result ?? m.error ?? {}); wait.delete(m.id) }
  line.onopen = () => ready((method, params = {}) => new Promise((done) => { wait.set(++id, done); line.send(JSON.stringify({ id, method, params })) }))
})
// How many things there are now: made, less those that were given back or that nobody holds any more.
const tally = `(() => {
  const n = (window.things = {}), gone = new FinalizationRegistry((k) => n[k]--)
  const count = (P, f, k) => { const own = P[f]; P[f] = function (...a) { const out = own.apply(this, a); n[k] = (n[k] ?? 0) + 1; if (out instanceof Promise) out.then((o) => gone.register(o, k), () => {}); else if (out) gone.register(out, k); return out } }
  const D = GPUDevice.prototype
  for (const [f, k] of [['createRenderPipeline','programs'],['createRenderPipelineAsync','programs'],['createComputePipeline','computePrograms'],['createComputePipelineAsync','computePrograms'],['createShaderModule','texts'],['createBindGroup','groups'],['createBuffer','buffers'],['createTexture','textures'],['createSampler','samplers'],['createQuerySet','querySets']]) count(D, f, k)
  count(GPURenderBundleEncoder.prototype, 'finish', 'bundles')
  const every = (P, f, k) => { const own = P[f]; P[f] = function (...a) { n[k] = (n[k] ?? 0) + 1; return own.apply(this, a) } }
  every(GPUQueue.prototype, 'submit', 'submitsSoFar'); every(GPUQueue.prototype, 'writeBuffer', 'writesSoFar'); every(GPUQueue.prototype, 'writeTexture', 'pictureWritesSoFar'); every(GPUCommandEncoder.prototype, 'beginRenderPass', 'passesSoFar'); every(GPUCommandEncoder.prototype, 'beginComputePass', 'computePassesSoFar')
  for (const P of [GPURenderPassEncoder.prototype, GPURenderBundleEncoder.prototype]) for (const f of ['drawIndirect','drawIndexedIndirect']) every(P, f, 'indirectDrawsSoFar')
})()`
// One kind of thing at a time. Each keeps what it made, so that what is counted is what it costs to hold.
const trials = `(async () => {
  const a = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }), d = await a.requestDevice(), q = d.queue, keep = (window.keep = [])
  const target = d.createTexture({ size: [16, 16], format: 'rgba8unorm', usage: 17 }), view = target.createView()
  const code = (i, long) => 'struct U { a: vec4f }; @group(0) @binding(0) var<uniform> u: U; @vertex fn v(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(f32(i & 1u) * ' + (1 + i / 1e4) + ', f32(i >> 1u), 0.5, 1) + u.a * 1e-6; } @fragment fn f(@builtin(position) p: vec4f) -> @location(0) vec4f { var c = p; ' + Array.from({ length: long }, (_, k) => 'c = sin(c * ' + (1 + k + i / 1e3) + ') + c.yzwx * u.a;').join('') + ' return c; }'
  const layout = d.createBindGroupLayout({ entries: [{ binding: 0, visibility: 3, buffer: {} }] }), laid = d.createPipelineLayout({ bindGroupLayouts: [layout] })
  const pipe = (i, long) => { const module = d.createShaderModule({ code: code(i, long) }); return d.createRenderPipelineAsync({ layout: laid, vertex: { module }, fragment: { module, targets: [{ format: 'rgba8unorm' }] } }) }
  const uni = d.createBuffer({ size: 256, usage: 72 }), group = d.createBindGroup({ layout, entries: [{ binding: 0, resource: { buffer: uni } }] })
  const base = await pipe(9999, 4), done = () => q.onSubmittedWorkDone()
  const pass = (e) => e.beginRenderPass({ colorAttachments: [{ view, loadOp: 'load', storeOp: 'store' }] })
  const ready = (e) => { e.setPipeline(base); e.setBindGroup(0, group) }
  const args = d.createBuffer({ size: 16 * 4000, usage: 256 | 8 }); q.writeBuffer(args, 0, new Uint32Array(16000).fill(0))
  const bundle = (n, how) => { const e = d.createRenderBundleEncoder({ colorFormats: ['rgba8unorm'] }); ready(e); for (let i = 0; i < n; i++) how(e, i); return e.finish() }
  const plain = (e) => e.draw(3), indirect = (e, i) => e.drawIndirect(args, 16 * (i % 4000))
  const pictures = async (n, how) => { for (let i = 0; i < n; i++) { const e = d.createCommandEncoder(); how(e); q.submit([e.finish()]); if (i % 3 === 2) await done() } await done() }
  window.trials = {
    'nothing': async () => {},
    '300 small programs': async () => { keep.push(await Promise.all(Array.from({ length: 300 }, (_, i) => pipe(i, 4)))) },
    '100 long programs': async () => { keep.push(await Promise.all(Array.from({ length: 100 }, (_, i) => pipe(1000 + i, 400)))) },
    'all of these drawn once': async () => { await pictures(1, (e) => { const p = pass(e); p.setBindGroup(0, group); for (const one of keep.flat()) if (one instanceof GPURenderPipeline) { p.setPipeline(one); p.draw(3) } p.end() }) },
    '5,000 groups': async () => { keep.push(Array.from({ length: 5000 }, () => d.createBindGroup({ layout, entries: [{ binding: 0, resource: { buffer: uni } }] }))) },
    '5,000 small buffers': async () => { keep.push(Array.from({ length: 5000 }, () => { const b = d.createBuffer({ size: 256, usage: 72 }); q.writeBuffer(b, 0, new Uint8Array(256)); return b })); await done() },
    '2,000 pictures of 64 dots': async () => { keep.push(Array.from({ length: 2000 }, () => { const t = d.createTexture({ size: [64, 64], format: 'rgba8unorm', usage: 6 }); q.writeTexture({ texture: t }, new Uint8Array(16384), { bytesPerRow: 256 }, [64, 64]); return t })); await done() },
    '3,000 bundles of 20 draws, not drawn': async () => { keep.push(Array.from({ length: 3000 }, () => bundle(20, plain))) },
    '3,000 bundles of 20 indirect draws, not drawn': async () => { keep.push((window.some = Array.from({ length: 3000 }, () => bundle(20, indirect)))) },
    'those drawn in 30 pictures': async () => { await pictures(30, (e) => { const p = pass(e); p.executeBundles(window.some); p.end() }) },
    '30 pictures of 5,000 draws': async () => { await pictures(30, (e) => { const p = pass(e); ready(p); for (let i = 0; i < 5000; i++) { p.setBindGroup(0, group); p.draw(3) } p.end() }) },
    '30 pictures of 5,000 indirect draws': async () => { await pictures(30, (e) => { const p = pass(e); ready(p); for (let i = 0; i < 5000; i++) indirect(p, i); p.end() }) },
    '30 pictures of 300 passes': async () => { await pictures(30, (e) => { for (let k = 0; k < 300; k++) { const p = pass(e); ready(p); p.draw(3); p.end() } }) },
    '2,000 submits': async () => { await pictures(2000, (e) => { const p = pass(e); ready(p); p.draw(3); p.end() }) },
    '20,000 small writes': async () => { for (let i = 0; i < 20000; i++) q.writeBuffer(uni, 0, new Uint8Array(256)); await done() },
    '300 MB of writes': async () => { const b = d.createBuffer({ size: 1 << 22, usage: 72 }), x = new Uint8Array(1 << 22); for (let i = 0; i < 75; i++) { q.writeBuffer(b, 0, x); if (i % 5 === 4) await done() } },
    '500 readings': async () => { for (let i = 0; i < 500; i++) { const b = d.createBuffer({ size: 65536, usage: 9 }); const e = d.createCommandEncoder(); e.clearBuffer(b); q.submit([e.finish()]); await b.mapAsync(1); b.unmap(); b.destroy() } },
    'ten seconds of rest': () => new Promise((r) => setTimeout(r, 10000)),
  }
  return Object.keys(window.trials)
})()`
/** Pieces of the card's process that aren't marked as graphics: how many of which size. */
function pieces(pid) {
  if (!mac) return { n: 0, MB: 0 }
  const text = execFileSync('footprint', ['-v', String(pid)], { encoding: 'utf8', maxBuffer: 1e9 })
  const rows = text.split('\n').filter((line) => /Owned physical footprint \(unmapped\)(?! *\(graphics\))/.test(line))
  const sizes = {}
  let MB = 0
  for (const row of rows) {
    const [, many, unit] = /([\d.]+) ([KMG])B/.exec(row) ?? []
    if (!many || /\(graphics\)/.test(row)) continue
    const size = many * { K: 1 / 1024, M: 1, G: 1024 }[unit]
    if (size > 2) continue // the sum of all in one line
    sizes[many + unit] = (sizes[many + unit] ?? 0) + 1
    MB += size
  }
  const most = Object.entries(sizes).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${n} of ${k}B`).join(', ')
  return { n: rows.length, MB: Math.round(MB), most }
}
const say = (...all) => console.log(String(Math.round((Date.now() - from) / 1000)).padStart(4), ...all)
try {
  let about
  while (!about && Date.now() - from < 3e4) { await nap(300); about = await get('/version') }
  const system = await open(about.webSocketDebuggerUrl)
  const page = await open((await get('')).find(({ type }) => type === 'page').webSocketDebuggerUrl)
  await page('Page.enable')
  const is = async (expression) => {
    const { result, exceptionDetails } = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (exceptionDetails) say('page:', String(exceptionDetails.exception?.description ?? exceptionDetails.text).slice(0, 300))
    return result?.value
  }
  const card = async () => (await system('SystemInfo.getProcessInfo')).processInfo.find(({ type }) => type === 'GPU').id
  if (live) {
    let source = tally
    if (!mac && existsSync('tools/pretend.js')) source = readFileSync('tools/pretend.js', 'utf8').split('// Nor does anyone')[0] + ';' + tally + `;for (const name of ['writeTexture','copyExternalImageToTexture']) GPUQueue.prototype[name]=()=>{};window.renderProbe={queued:0,unseen:true,begin(){},end(){},frame(){},present(){},mark(){}}`
    await page('Page.addScriptToEvaluateOnNewDocument', { source })
    await page('Page.navigate', { url: site + '#0,0,-190,1.62,180,0,0' })
    let opened = 0
    while (Date.now() - from < 2.4e5 && !(opened && Date.now() - opened > (mac ? 70 : 20) * 1000)) {
      await nap(3000)
      if (!opened) {
        await is(`document.querySelector('#poster.ready')?.click()`)
        if (await is(`!!window.things && document.readyState === 'complete' && !document.querySelector('#outlook') && !document.querySelector('#poster')`)) { opened = Date.now(); say('the door is open') }
      }
      say(JSON.stringify(pieces(await card())), JSON.stringify(await is('window.things')))
    }
  } else {
    await page('Page.navigate', { url: `http://127.0.0.1:${empty.address().port}/` })
    await nap(1000)
    const names = await is(trials)
    for (const name of (names ?? []).filter((name) => name.includes(process.env.ONLY ?? ''))) {
      await is(`window.trials[${JSON.stringify(name)}]()`)
      const at = pieces(await card())
      await nap(1500)
      say(name.padEnd(48), JSON.stringify(at), 'then', JSON.stringify(pieces(await card())))
    }
  }
} finally {
  chrome.kill()
  empty.close()
  await nap(1500)
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 })
}
process.exit()
