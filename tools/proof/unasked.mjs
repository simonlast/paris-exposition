// What the card's process holds that the page never asked for: 1.1 to 1.4 GB in some 9,000 pieces. Is it the programs?
// Opens the fair as a new visitor, waits until all rests, and then has the card make every program of the page a
// second time (with a function renamed, or the card would take the first one), then the bind groups. What each step
// adds, by kind of memory, is what the first set costs.
//   node unasked.mjs [address]    from the repository, about 2 min, in Chrome with a window. CHROME=<path> for another.
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
const { chromium } = createRequire(process.cwd() + '/')('playwright')
const url = process.argv[2] ?? 'https://simonlast.org/paris-exposition/?v=unasked'
const here = process.platform !== 'darwin'
const browser = await chromium.launch({
  headless: here,
  ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chromium' }),
  ...(here ? { proxy: { server: process.env.HTTPS_PROXY } } : {}),
  args: here ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-angle=swiftshader', '--disable-gpu-watchdog', '--enable-unsafe-swiftshader'] : ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 })
page.setDefaultTimeout(0)
if (here) {
  await page.addInitScript({ path: 'tools/pretend.js' })
  await page.addInitScript(() => { const n = () => {}; window.renderProbe = { queued: 0, unseen: true, begin: n, end: n, frame: n, present: n, mark: n } })
}
await page.addInitScript(() => {
  const P = GPUDevice.prototype, codes = new WeakMap()
  const all = (window.all = { programs: [], groups: [], bundles: 0, kept: [] })
  const module = P.createShaderModule
  P.createShaderModule = function (d) { const m = module.call(this, d); codes.set(m, d); return m }
  for (const n of ['createRenderPipeline', 'createComputePipeline']) for (const way of ['', 'Async']) {
    const f = P[n + way]
    P[n + way] = function (d) { all.programs.push([this, n, { ...d }]); return f.call(this, d) }
  }
  const group = P.createBindGroup
  P.createBindGroup = function (d) { const g = group.call(this, d); if (all.groups.length < 5000) all.groups.push([this, d]); return g }
  const finish = GPURenderBundleEncoder.prototype.finish
  GPURenderBundleEncoder.prototype.finish = function (...a) { all.bundles++; return finish.apply(this, a) }
  window.again = async () => {
    const twin = new Map()
    const other = (dev, m) => {
      if (twin.has(m)) return twin.get(m)
      const d = codes.get(m)
      if (!d) return m
      const names = [...d.code.matchAll(/(@\w+(?:\([^)]*\))?\s*)*\bfn\s+(\w+)/g)].filter((x) => !x[1]).map((x) => x[2])
      let code = d.code
      for (const name of names.slice(0, 3)) code = code.replace(new RegExp(`\\b${name}\\b`, 'g'), name + '_twin')
      const made = module.call(dev, { ...d, code })
      twin.set(m, made)
      return made
    }
    let done = 0, bad = 0
    const seen = new Set()
    for (const [dev, n, d] of all.programs) {
      const e = { ...d }
      for (const s of ['vertex', 'fragment', 'compute']) if (e[s]) e[s] = { ...e[s], module: other(dev, e[s].module) }
      await P[n + 'Async'].call(dev, e).then((p) => { all.kept.push(p); done++ }, (x) => { bad++; seen.add(String(x.message).slice(0, 120)) })
    }
    return { done, bad, seen: [...seen].slice(0, 3) }
  }
  window.moreGroups = () => { let n = 0; for (const [dev, d] of all.groups) try { all.kept.push(group.call(dev, d)); n++ } catch {} return n }
})
const cdp = await browser.newBrowserCDPSession()
const kinds = async () => {
  if (here) return 'no footprint here'
  const { processInfo } = await cdp.send('SystemInfo.getProcessInfo')
  const card = processInfo.find(({ type }) => type === 'GPU').id
  const text = execFileSync('footprint', [String(card)], { encoding: 'utf8', maxBuffer: 1e9 })
  return text.split('\n').filter((l) => /^\s*[\d.]+ (MB|GB)/.test(l)).slice(0, 7).map((l) => l.trim().replace(/\s+/g, ' ')).join('\n  ')
}
const say = async (what) => console.log(`${what}\n  ${await kinds()}`)
const wait = (s) => page.waitForTimeout(s * 1000)
await page.goto(url + '#0,0,-190,1.62,180,0,0', { waitUntil: 'commit' })
await page.waitForSelector('#poster.ready', { state: 'attached' })
await page.click('#poster', { force: true }).catch(() => {})
await page.waitForSelector('#outlook', { state: 'detached' })
await wait(here ? 5 : 60)
await say('at rest: ' + JSON.stringify(await page.evaluate(() => ({ programs: all.programs.length, bundles: all.bundles }))))
await wait(10)
await say('10 s later, nothing done')
const before = await page.evaluate(() => all.programs.length)
console.log(before, 'programs again', JSON.stringify(await page.evaluate(() => again())))
await wait(5)
await say('all programs twice')
console.log('bind groups again', await page.evaluate(() => moreGroups()))
await wait(5)
await say('5,000 more bind groups')
await browser.close()
