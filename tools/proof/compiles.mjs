// How long the card takes over each program of a first visit, and what decides when the last one is ready.
//   copy into tools/proof, then: node tools/proof/compiles.mjs --url=http://localhost:... [--order=.test/compiles.json]
// Without --order it writes .test/compiles.json: for each way of drawing when it was asked for and how long it
// took. With --order the same file has them asked for in another order, the longest first.
import { chromium } from 'playwright'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const option = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const url = option('url'), order = option('order')
const local = '/opt/pw-browsers/chromium'
mkdirSync('.test', { recursive: true })
// A browser of its own, so that the card knows nothing from before.
const browser = await chromium.launch({
  ...(existsSync(local) ? { executablePath: local } : { channel: 'chromium' }),
  args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 })
page.setDefaultTimeout(180000)
page.on('pageerror', (e) => console.error(e.message))
await page.addInitScript(() => {
  const none = () => {}
  window.marks = []
  window.renderProbe = { begin: none, end: none, frame: none, present: none, asVisited: true, mark: (name) => window.marks.push([Math.round(performance.now()), name]) }
  const all = (window.compiles = [])
  const texts = new WeakMap()
  const { createShaderModule } = GPUDevice.prototype
  GPUDevice.prototype.createShaderModule = function (d) {
    const made = createShaderModule.call(this, d)
    texts.set(made, d.code)
    return made
  }
  // A mark of a text that stays the same from visit to visit.
  const mark = (code = '') => {
    let sum = 0x811c9dc5
    for (let i = 0; i < code.length; i++) sum = Math.imul(sum ^ code.charCodeAt(i), 0x01000193)
    return code.length + ':' + (sum >>> 0).toString(36)
  }
  for (const [name, kind] of [['createRenderPipelineAsync', 'draw'], ['createComputePipelineAsync', 'compute'], ['createRenderPipeline', 'draw at once'], ['createComputePipeline', 'compute at once']]) {
    const make = GPUDevice.prototype[name]
    GPUDevice.prototype[name] = function (d) {
      const one = { kind, label: d.label, vertex: mark(texts.get(d.vertex?.module)), fragment: mark(texts.get((d.fragment ?? d.compute)?.module)), samples: d.multisample?.count, targets: d.fragment?.targets?.map((t) => t.format).join(), from: performance.now() }
      all.push(one)
      const made = make.call(this, d)
      const over = () => void (one.to = performance.now())
      if (made.then) made.then(over, over)
      else over()
      return made
    }
  }
})
if (order) {
  const took = JSON.parse(readFileSync(order)).compiles.filter(({ kind }) => kind === 'draw')
  await page.route(/shaders-[0-9a-f]+-.*\.json/, async (route) => {
    const answer = await route.fetch()
    const told = await answer.json()
    // The file asks in its own order, which is the one in which the first visit wrote them down.
    if (told.ahead?.ways?.length >= 100 && !told.ahead.door) {
      const long = told.ahead.ways.map((way, i) => ({ way, ms: took[i] ? took[i].to - took[i].from : 0 }))
      if (took.length < long.length) console.log(`only ${took.length} of ${long.length} are known`)
      told.ahead.ways = long.sort((a, b) => b.ms - a.ms).map(({ way }) => way)
    }
    await route.fulfill({ response: answer, json: told })
  })
}
await page.goto(url, { waitUntil: 'commit' })
await page.waitForSelector('#poster.ready')
await page.click('#poster')
await page.waitForSelector('#outlook', { state: 'detached' })
await page.waitForTimeout(500)
const { compiles, marks } = await page.evaluate(() => ({ compiles: window.compiles, marks: window.marks }))
const made = marks.find(([, m]) => m === 'ways to draw made')?.[0]
const before = compiles.filter((c) => c.to && c.from < made)
const s = (ms) => (ms / 1000).toFixed(2)
console.log(`asked from ${s(Math.min(...before.map((c) => c.from)))} s on, all made at ${s(made)} s, ${before.length} programs`)
for (const kind of new Set(before.map((c) => c.kind))) {
  const some = before.filter((c) => c.kind === kind).map((c) => c.to - c.from).sort((a, b) => a - b)
  console.log(kind, some.length, 'middle', Math.round(some[some.length >> 1]), 'ms, nine in ten under', Math.round(some[Math.floor(some.length * 0.9)]), 'ms, longest', Math.round(some.at(-1)))
}
console.log('how many are done by each second:', Array.from({ length: Math.ceil(made / 1000) + 1 }, (_, t) => before.filter((c) => c.to <= t * 1000).length).join(' '))
console.log('the last ten: from, took, letters of its shaders')
for (const c of [...before].sort((a, b) => b.to - a.to).slice(0, 10)) console.log(s(c.from), Math.round(c.to - c.from), c.kind, c.vertex, c.fragment, c.label ?? '')
if (!order) writeFileSync('.test/compiles.json', JSON.stringify({ url, compiles, marks }))
else writeFileSync('.test/compiles-ordered.json', JSON.stringify({ url, compiles, marks }))
await browser.close()
