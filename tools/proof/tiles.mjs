// The 128 KB pieces of the card's process on a Mac: are they the room for the triangles of a pass?
// Asahi Linux (drivers/gpu/drm/asahi/buffer.rs): "a heap of 128K blocks", grown to three times what a pass needed,
// "same logic as macOS". If so they follow the FULLEST single pass, not all passes together, and go after some seconds of quiet.
//   node tiles.mjs alone     an empty page draws more and more small triangles, in one pass and in several (about 2 min)
//   node tiles.mjs live      the live page at the door, the court and Moser: pieces beside the triangles of its fullest passes (about 1.5 min)
//   ERROR=2 node tiles.mjs live   the same with shapes off by up to so many dots (0.5), at rest and in motion
//   Without a window, so a locked screen is no hindrance. CHROME=... the browser.
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const live = process.argv[2] === 'live', mac = process.platform === 'darwin'
const site = process.argv[3] ?? 'https://simonlast.org/paris-exposition/?v=tiles&awake'
const path = process.env.CHROME ?? (mac ? (() => { throw new Error("CHROME=<the test browser> is needed") })() : "/opt/pw-browsers/chromium")
const profile = mkdtempSync(join(tmpdir(), 'tiles-')), port = 9477, from = Date.now()
const nap = (ms) => new Promise((done) => setTimeout(done, ms))
// A page on this machine counts as a safe one, which the card needs.
const empty = createServer((_, answer) => answer.setHeader('Content-Type', 'text/html').end('<!doctype html><canvas></canvas>')).listen(0, '127.0.0.1')
await new Promise((done) => empty.on('listening', done))
const chrome = spawn(path, ['--remote-debugging-port=' + port, '--user-data-dir=' + profile, '--no-first-run', '--no-default-browser-check', '--use-mock-keychain', '--password-store=basic', '--window-size=1512,1069', '--enable-unsafe-webgpu',
  '--headless=new', '--force-device-scale-factor=2', ...(mac ? ['--use-angle=metal', '--ignore-gpu-blocklist'] : ['--no-sandbox', ...(process.env.HTTPS_PROXY ? ['--proxy-server=' + process.env.HTTPS_PROXY] : []), '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-angle=swiftshader', '--disable-gpu-watchdog', '--enable-unsafe-swiftshader']), 'about:blank'], { stdio: 'ignore' })
const get = (what) => fetch(`http://127.0.0.1:${port}/json${what}`).then((r) => r.json()).catch(() => undefined)
const open = (url) => new Promise((ready) => {
  const line = new WebSocket(url), wait = new Map()
  let id = 0
  line.onmessage = ({ data }) => { const m = JSON.parse(data); wait.get(m.id)?.(m.result ?? m.error ?? {}); wait.delete(m.id) }
  line.onopen = () => ready((method, params = {}) => new Promise((done) => { wait.set(++id, done); line.send(JSON.stringify({ id, method, params })) }))
})

const alone = `(async () => {
  const a = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }), d = await a.requestDevice(), q = d.queue
  d.addEventListener('uncapturederror', (e) => (window.wrong ??= e.error.message))
  const size = [2048, 2048], view = d.createTexture({ size, format: 'rgba8unorm', usage: 16 }).createView(), deep = d.createTexture({ size, format: 'depth32float', usage: 16 }).createView()
  // Triangle n lies in a grid of 1448 x 1448, about one and a half dots wide. Many lie on each other.
  const code = (handed, aside, away) => 'struct O { @builtin(position) p: vec4f, @location(0) @interpolate(flat) id: u32,' + Array.from({ length: handed }, (_, k) => '@location(' + (k + 1) + ') v' + k + ': vec4f,').join('') + '}; @vertex fn v(@builtin(vertex_index) i: u32) -> O { let t = (i / 3u) % 2096704u; let c = i % 3u; var o: O; let at = (vec2f(f32(t % 1448u), f32(t / 1448u)) + vec2f(f32(c & 1u), f32(c >> 1u))) / 724. - 1.; o.p = vec4f(at' + (aside ? ' + 5.' : '') + ', fract(f32(i / 3u) * .001), 1.); o.id = i;' + Array.from({ length: handed }, (_, k) => 'o.v' + k + ' = o.p * ' + (k + 2) + '.;').join('') + ' return o; } @fragment fn f(o: O) -> @location(0) vec4f { return vec4f(f32(o.id & 255u) / 255.)' + Array.from({ length: handed }, (_, k) => ' + o.v' + k + ' * 1e-3').join('') + '; }'
  const pipe = (handed = 0, aside = false, away = false) => { const module = d.createShaderModule({ code: code(handed, aside) }); return d.createRenderPipelineAsync({ layout: 'auto', vertex: { module }, fragment: { module, targets: [{ format: 'rgba8unorm' }] }, primitive: { cullMode: away ? 'front' : 'none', frontFace: 'ccw' }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' } }) }
  const small = await pipe(), wide = await pipe(4), aside = await pipe(0, true), away = await pipe(0, false, true)
  window.draw = async (how, millions, passes, pictures = 8) => {
    const one = { small, wide, aside, away }[how]
    for (let i = 0; i < pictures; i++) {
      const e = d.createCommandEncoder()
      for (let k = 0; k < passes; k++) {
        const p = e.beginRenderPass({ colorAttachments: [{ view, loadOp: k ? 'load' : 'clear', storeOp: 'store' }], depthStencilAttachment: { view: deep, depthLoadOp: k ? 'load' : 'clear', depthStoreOp: 'store', depthClearValue: 1 } })
        p.setPipeline(one)
        // A million at a time, as a page does.
        for (let left = Math.round(millions * 1e6 / passes); left > 0; left -= 1e6) p.draw(3 * Math.min(left, 1e6))
        p.end()
      }
      q.submit([e.finish()])
      await q.onSubmittedWorkDone()
    }
    return window.wrong
  }
  return true
})()`
// Counts the triangles of each pass of the page by what the card itself wrote down for its draws.
const counting = `(() => {
  const D = GPUDevice.prototype, E = GPUCommandEncoder.prototype, R = GPURenderPassEncoder.prototype, B = GPURenderBundleEncoder.prototype
  const said = (window.said = { passes: {}, sampled: 0 }), views = new WeakMap(), draws = new WeakMap(), of = new WeakMap(), taken = new WeakMap(), names = new WeakMap()
  const over = (P, f, make) => { const own = P[f]; P[f] = make(own) }
  over(D, 'createBuffer', (own) => function (x) { return own.call(this, x.usage & 256 && !(x.usage & 3) ? { ...x, usage: x.usage | 4 } : x) })
  over(GPUTexture.prototype, 'createView', (own) => function (...a) { const v = own.apply(this, a); views.set(v, this); return v })
  over(D, 'createCommandEncoder', (own) => function (...a) { const e = own.apply(this, a); of.set(e, this); return e })
  const named = (x) => { const list = [...(x.colorAttachments ?? []), x.depthStencilAttachment && { view: x.depthStencilAttachment.view }].filter(Boolean).map(({ view }) => view instanceof GPUTexture ? view : views.get(view)).filter(Boolean); return list.length ? list[0].width + 'x' + list[0].height + ' ' + list.map((t) => t.format + (t.sampleCount > 1 ? 'x' + t.sampleCount : '')).join('+') : 'unknown' }
  for (const P of [R, B]) {
    for (const f of ['draw', 'drawIndexed']) over(P, f, (own) => function (n, many = 1, ...a) { const l = draws.get(this) ?? { direct: 0, list: [] }; l.direct += (n * many) / 3; draws.set(this, l); return own.call(this, n, many, ...a) })
    for (const f of ['drawIndirect', 'drawIndexedIndirect']) over(P, f, (own) => function (b, at) { const l = draws.get(this) ?? { direct: 0, list: [] }; l.list.push([b, at]); draws.set(this, l); return own.call(this, b, at) })
  }
  over(B, 'finish', (own) => function (...a) { const out = own.apply(this, a); draws.set(out, draws.get(this) ?? { direct: 0, list: [] }); return out })
  over(R, 'executeBundles', (own) => function (all) { const l = draws.get(this) ?? { direct: 0, list: [] }; all = [...all]; for (const b of all) { const m = draws.get(b); if (m) { l.direct += m.direct; for (const x of m.list) l.list.push(x) } } draws.set(this, l); return own.call(this, all) })
  over(E, 'beginRenderPass', (own) => function (x) { const p = own.call(this, x); names.set(p, [named(x), this]); return p })
  const copy = E.copyBufferToBuffer, make = D.createBuffer
  let under = 0
  over(R, 'end', (own) => function () {
    own.call(this)
    const [name, e] = names.get(this) ?? [], l = draws.get(this)
    if (!l || !e || under > 6 || performance.now() % 1500 > 120) return
    const device = of.get(e), t = taken.get(e) ?? []
    const list = l.list.filter(([b]) => b.usage & 4)
    const to = list.length ? make.call(device, { size: 8 * list.length, usage: 9 }) : null
    list.forEach(([b, at], i) => copy.call(e, b, at, to, 8 * i, 8))
    t.push([name, l.direct, to, l.list.length - list.length]); taken.set(e, t); if (to) under++
  })
  over(E, 'finish', (own) => function (...a) { const c = own.apply(this, a), t = taken.get(this); if (t) taken.set(c, t); return c })
  over(GPUQueue.prototype, 'submit', (own) => function (all) {
    all = [...all]; own.call(this, all)
    for (const c of all) for (const [name, direct, to, missed] of taken.get(c) ?? []) {
      const add = (n) => { const x = (said.passes[name] ??= [0, 0, 0]); x[0] = Math.max(x[0], n); x[1]++; x[2] += missed; said.sampled++ }
      if (!to) { add(direct); continue }
      to.mapAsync(1).then(() => { const w = new Uint32Array(to.getMappedRange()); let n = direct; for (let i = 0; i < w.length; i += 2) n += (w[i] * w[i + 1]) / 3; add(n); to.destroy(); under-- }, () => under--)
    }
  })
})()`
/** Pieces of the card's process that aren't marked as graphics, as the plain list of footprint adds them up. */
function pieces(pid) {
  if (!mac) return { n: 0, MB: 0 }
  const text = execFileSync('footprint', [String(pid)], { encoding: 'utf8', maxBuffer: 1e9 })
  const row = text.split('\n').find((line) => /Owned physical footprint \(unmapped\)\s*$/.test(line)) ?? ''
  const [, many, unit] = /^\s*([\d.]+) *([KMG]?)B/.exec(row) ?? []
  const n = +(/(\d+)\s+Owned/.exec(row)?.[1] ?? 0)
  const whole = /phys_footprint: *([\d.]+) *([KMG])B/.exec(text)
  return { n, MB: Math.round((many ?? 0) * ({ K: 1e-3, M: 1, G: 1024 }[unit] ?? 0)), ...(whole && { all: whole[1] + whole[2] + 'B' }) }
}
const say = (...all) => console.log(String(Math.round((Date.now() - from) / 1000)).padStart(4), ...all)
try {
  let about
  while (!about && Date.now() - from < 3e4) { await nap(300); about = await get('/version') }
  const system = await open(about.webSocketDebuggerUrl)
  const page = await open((await get('')).find(({ type }) => type === 'page').webSocketDebuggerUrl)
  await page('Page.enable')
  await page('Emulation.setDeviceMetricsOverride', { width: 1512, height: 982, deviceScaleFactor: 2, mobile: false })
  const is = async (expression) => {
    const { result, exceptionDetails } = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (exceptionDetails) say('page:', String(exceptionDetails.exception?.description ?? exceptionDetails.text).slice(0, 300))
    return result?.value
  }
  const card = async () => (await system('SystemInfo.getProcessInfo')).processInfo.find(({ type }) => type === 'GPU').id
  if (live) {
    let source = counting
    if (!mac && existsSync('tools/pretend.js')) source = readFileSync('tools/pretend.js', 'utf8').split('// Nor does anyone')[0] + ';' + counting + `;for (const name of ['writeTexture','copyExternalImageToTexture']) GPUQueue.prototype[name]=()=>{};window.renderProbe={queued:0,unseen:true,begin(){},end(){},frame(){},present(){},mark(){}}`
    if (process.env.ERROR) source += `;window.renderProbe = { begin() {}, end() {}, frame() {}, present() {}, mark() {}, ...window.renderProbe, error: ${+process.env.ERROR} }`
    await page('Page.addScriptToEvaluateOnNewDocument', { source })
    await page('Page.navigate', { url: site + '#0,0,-190,1.62,180,0,0' })
    const watch = async (name, seconds, until) => {
      await is('said.passes = {}, said.sampled = 0')
      let most = { n: 0, MB: 0 }
      const begun = Date.now()
      while (Date.now() - begun < seconds * 1000 && !(until && (await until()))) {
        await nap(700)
        const now = pieces(await card())
        if (now.n > most.n) most = now
      }
      const { passes, sampled } = (await is('said')) ?? {}
      say(name, 'most', JSON.stringify(most), 'end', JSON.stringify(pieces(await card())), 'passes looked at', sampled)
      for (const [pass, [n, times, missed]] of Object.entries(passes ?? {}).sort((a, b) => b[1][0] - a[1][0]).slice(0, 5)) console.log('       ', (n / 1e6).toFixed(2), 'million triangles at most in', pass, `(${times} times${missed ? `, ${missed} draws not read` : ''})`)
    }
    await watch('opening', 120, async () => {
      await is(`(() => { const p = document.querySelector('#poster.ready'); if (p && !window.wentIn) { window.wentIn = 1; p.click() } })()`)
      return is(`!!window.wentIn && !document.querySelector('#outlook')`)
    })
    const stay = mac ? 12 : 5
    await watch('door', stay)
    for (const [name, place] of [['court', '0,-1.15,533.8,1.62,180,-12,0,-1,explore'], ['bridge', '0,30,-60,1.62,0,0,0'], ['entrance again', '0,0,-190,1.62,180,0,0']]) {
      await is(`location.hash = '${place}'`)
      await watch(name, stay)
    }
  } else {
    await page('Page.navigate', { url: `http://127.0.0.1:${empty.address().port}/` })
    await nap(1000)
    await is(alone)
    const part = mac ? 1 : 0.01
    const trial = async (name, how, millions, passes, rests = true) => {
      if (rests && mac) for (let k = 0; k < 20 && pieces(await card()).n > 200; k++) await nap(1000)
      const before = pieces(await card()).n
      let over = false, most = { n: 0 }
      const drawing = is(`draw('${how}', ${millions * part}, ${passes})`).then((wrong) => { over = true; if (wrong) say('card:', wrong) })
      while (!over) { const now = pieces(await card()); if (now.n > most.n) most = now; await nap(150) }
      await drawing
      const now = pieces(await card())
      if (now.n > most.n) most = now
      say(name.padEnd(52), 'pieces before', before, 'at most', JSON.stringify(most))
    }
    await trial('1 million small triangles, one pass', 'small', 1, 1)
    await trial('4 million, one pass', 'small', 4, 1, false)
    await trial('16 million, one pass', 'small', 16, 1, false)
    await trial('16 million in four passes', 'small', 16, 4)
    await trial('16 million that hand on four vec4 more', 'wide', 16, 1)
    await trial('16 million out of view', 'aside', 16, 1)
    await trial('16 million that face away', 'away', 16, 1)
  }
} finally {
  chrome.kill()
  empty.close()
  await nap(1500)
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 })
}
process.exit()
