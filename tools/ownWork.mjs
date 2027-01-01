// What the page itself does while one walks, by function, in a container without a graphics card.
// The card is a pretend one (pretend.js), so its own time is not in it, and all takes about three
// times as long as on the Mac mini. It is for comparing two versions, and for finding what is dear.
//   node tools/ownWork.mjs [pictures=600] [metres before the end=1800] [--asks=40] [--of=<function>]
//     [--at=183.6,-182.9,268] [--garbage] [--calm]
// As the pretend card misses nothing, so many steps of shapes are asked for in each picture by
// chance, with a full store. --of lists only what happens inside one function. The profile stays in
// .test/ownWork.cpuprofile. --at walks to and fro at one place instead, 7 m long, given as x, z and
// yaw. --garbage tells who
// makes what the browser has to clear up again, instead of times. Needs the shapes of makeLibrary.mjs.
import { readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { root } from './library.mjs'

process.env.MARQUETRY = '1'
process.env.WITHOUT_WAYS = '1'
process.env.WITHOUT_SHADE = '1'
const numbers = process.argv.slice(2).filter((a) => /^\d+$/.test(a))
const [many = 600, metres = 1800] = numbers.map(Number)
const inside = process.argv.find((a) => a.startsWith('--of='))?.slice(5)
const asks = Number(process.argv.find((a) => a.startsWith('--asks='))?.slice(7) ?? 40)
const at = process.argv
  .find((a) => a.startsWith('--at='))
  ?.slice(5)
  .split(',')
  .map(Number)
const query = process.argv.includes('--calm') ? '&calm' : ''
const begun = Date.now()
const say = (text) => console.log(`${((Date.now() - begun) / 1000).toFixed(0)} s: ${text}`)
const server = await createServer({
  root,
  logLevel: 'error',
  cacheDir: '.test/library',
  server: { host: 'localhost', hmr: false, watch: null },
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium',
  args: [
    '--enable-unsafe-webgpu',
    '--enable-features=Vulkan',
    '--use-webgpu-adapter=swiftshader',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--disable-gpu-watchdog',
  ],
})
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
page.setDefaultTimeout(0)
page.on('pageerror', (e) => say('error: ' + e.message))
await page.addInitScript({ content: readFileSync(root + '/tools/pretend.js', 'utf8') })
await page.route('**/walk.html*', (r) =>
  r.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><canvas id="view" style="width:1280px;height:800px"></canvas>',
  }),
)
await page.goto(server.resolvedUrls.local[0] + 'walk.html?gpu&core=new' + query)
page.on('console', (m) => m.text().startsWith('store') && say(m.text()))
await page.evaluate(
  ([m, asks, at]) => import('/tools/ownWorkPage.js').then((page) => page.ready(m, 0.27, asks, at)),
  [metres, asks, at],
)
say('open')
const cdp = await page.context().newCDPSession(page)
if (process.argv.includes('--garbage')) {
  await cdp.send('HeapProfiler.startSampling', {
    samplingInterval: 131072,
    includeObjectsCollectedByMajorGC: true,
    includeObjectsCollectedByMinorGC: true,
  })
  await page.evaluate((n) => window.walk(n), many)
  const { profile } = await cdp.send('HeapProfiler.stopSampling')
  const by = new Map()
  const visit = ({ callFrame: { functionName, lineNumber, url }, selfSize, children }, way) => {
    const file = url.split('/').pop().split('?')[0]
    const name = `${functionName || 'line ' + (lineNumber + 1)} (${file})`
    // Who called what belongs to nobody in particular.
    const whole = file ? name : `${name} < ${way}`
    by.set(whole, (by.get(whole) ?? 0) + selfSize / 1024 / many)
    for (const child of children) visit(child, name)
  }
  visit(profile.head, '')
  const list = [...by].sort((a, b) => b[1] - a[1])
  console.log(`KB a picture: ${list.reduce((n, [, kb]) => n + kb, 0).toFixed(0)}`)
  for (const [one, kb] of list.slice(0, 50)) console.log(kb.toFixed(1).padStart(8), one)
  await browser.close()
  await server.close()
  process.exit()
}
await cdp.send('Profiler.enable')
await cdp.send('Profiler.setSamplingInterval', { interval: 200 })
await cdp.send('Profiler.start')
const told = await page.evaluate((n) => window.walk(n), many)
const { profile } = await cdp.send('Profiler.stop')
writeFileSync('.test/ownWork.cpuprofile', JSON.stringify(profile))
say(JSON.stringify(told))

const nodes = new Map(profile.nodes.map((n) => [n.id, n]))
for (const n of profile.nodes) for (const c of n.children ?? []) nodes.get(c).parent = n
const name = ({ callFrame: { functionName, lineNumber, url } }) =>
  `${functionName || 'line ' + (lineNumber + 1)} (${url.split('/').pop().split('?')[0]})`
const self = new Map(),
  whole = new Map()
const add = (map, key, ms) => map.set(key, (map.get(key) ?? 0) + ms / many)
profile.samples.forEach((id, i) => {
  const ms = profile.timeDeltas[i] / 1000
  const way = []
  for (let n = nodes.get(id); n; n = n.parent) way.push(name(n))
  if (inside && !way.some((n) => n.startsWith(inside))) return
  add(self, way[0], ms)
  for (const n of new Set(way)) add(whole, n, ms)
})
const list = (title, map, most) => {
  console.log('\n' + title)
  const rows = [...map].sort((a, b) => b[1] - a[1]).slice(0, most)
  for (const [key, ms] of rows) console.log(ms.toFixed(2).padStart(7), key)
}
list('ms a picture, each function alone', self, 40)
list('ms a picture, with all it calls', whole, 60)
await browser.close()
process.exit()
