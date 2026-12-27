// What holds the page while it opens: every stretch in which it could not answer, and the code
// that ran then. On a Mac it takes the real card. Without one, nothing is drawn (tools/pretend.js),
// so only the page's own work counts there.
//   MARQUETRY=1 npx vite build --minify false --outDir .test/plain
//   node tools/proof/holds.mjs [--dir=.test/plain] [--least=150] [--visits=1] [--after=0] [--save=x]
// `after` goes on for so many seconds once the poster can be clicked. A second visit finds the
// files and shaders of the first. `save` writes the whole record, for Chrome's own tools. Names are those of the code only in a build without minify.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { preview } from 'vite'

const option = (name, value) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? value
const least = Number(option('least', 150))
const card = process.platform === 'darwin'
const server = await preview({
  base: './',
  logLevel: 'error',
  build: { outDir: option('dir', '.test/plain') },
  preview: { host: '127.0.0.1', port: 0, headers: { 'Cache-Control': 'public, max-age=14400' } },
})
const profile = await mkdtemp(join(tmpdir(), 'holds-'))
const path = '/opt/pw-browsers/chromium'

function watch() {
  window.tasks = []
  // When each part of the opening began and how long it took.
  const none = () => {},
    open = []
  window.stages = []
  window.renderProbe = {
    begin: (name) => open.push([name, performance.now()]),
    end() {
      const [name, from] = open.pop() ?? []
      if (name && !window.stages.some(([other]) => other === name))
        window.stages.push([name, from, performance.now() - from])
    },
    frame: none,
    present: none,
    // A moment, as something ends that runs beside the rest.
    mark: (name) => window.stages.push([name, performance.now(), 0]),
  }
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) window.tasks.push([e.startTime, e.duration])
  }).observe({ type: 'longtask', buffered: true })
}
// Where a stretch went: the functions that took most by themselves, and those below which most lies.
function told({ nodes, samples, timeDeltas, startTime }, stretches, zero) {
  const byId = new Map(nodes.map((node) => [node.id, node]))
  for (const node of nodes) for (const id of node.children ?? []) byId.get(id).parent = node
  const nameOf = ({ callFrame: f }) =>
    `${f.functionName || '(no name)'} ${f.url
      .split('/')
      .at(-1)
      .replace(/-[\w-]{8}\.js.*/, '')}:${f.lineNumber + 1}`
  const parts = stretches.map(([from, long]) => ({ from, long, own: new Map(), under: new Map() }))
  let at = startTime,
    k = 0
  samples.forEach((id, i) => {
    at += timeDeltas[i]
    const ms = at / 1000 - zero
    while (k < parts.length && ms > parts[k].from + parts[k].long) k++
    const part = parts[k]
    if (!part || ms < part.from) return
    const took = (timeDeltas[i + 1] ?? 0) / 1000
    const add = (map, name) => map.set(name, (map.get(name) ?? 0) + took)
    add(part.own, nameOf(byId.get(id)))
    const names = new Set()
    for (let node = byId.get(id); node?.parent; node = node.parent) names.add(nameOf(node))
    for (const name of names) add(part.under, name)
  })
  const top = (map, many) =>
    [...map]
      .sort((a, b) => b[1] - a[1])
      .slice(0, many)
      .filter(([, ms]) => ms > least / 10)
      .map(([name, ms]) => `${Math.round(ms)} ${name}`)
      .join(', ')
  for (const { from, long, own, under } of parts)
    console.log(
      `${(from / 1000).toFixed(1)} s, held for ${Math.round(long)} ms\n   own: ${top(own, 6)}\n   under: ${top(under, 16)}`,
    )
}

try {
  for (let visit = 1; visit <= Number(option('visits', 1)); visit++) {
    const context = await chromium.launchPersistentContext(profile, {
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: card ? 2 : 1,
      ...(card ? { channel: 'chromium' } : {}),
      ...(existsSync(path) ? { executablePath: path } : {}),
      args: card
        ? []
        : [
            '--enable-unsafe-webgpu',
            '--enable-features=Vulkan',
            '--use-webgpu-adapter=swiftshader',
            '--use-angle=swiftshader',
            '--enable-unsafe-swiftshader',
            '--disable-gpu-watchdog',
          ],
    })
    const page = await context.newPage()
    page.setDefaultTimeout(900000)
    page.on('pageerror', (e) => console.error(e.message))
    await page.addInitScript(watch)
    if (!card) {
      const [pretend] = readFileSync('tools/pretend.js', 'utf8').split('// Nor does anyone')
      await page.addInitScript({
        content: `${pretend};for (const name of ['writeTexture','copyExternalImageToTexture']) GPUQueue.prototype[name] = none
          window.renderProbe.unseen = true`,
      })
    }
    const cdp = await context.newCDPSession(page)
    await cdp.send('Profiler.enable')
    await cdp.send('Profiler.setSamplingInterval', { interval: 1000 })
    await page.goto(server.resolvedUrls.local[0], { waitUntil: 'commit' })
    await cdp.send('Profiler.start')
    await page.waitForSelector('#poster.ready', { state: 'attached' })
    // First one looks about in pictures, and walks once the scene has taken their place.
    const looks = await page.evaluate(() => performance.now())
    await page.waitForSelector('#outlook', { state: 'detached' })
    const ready = await page.evaluate(() => performance.now())
    await page.waitForTimeout(1000 * Number(option('after', 0)) + 100)
    const [tasks, now, stages] = await page.evaluate(() => [
      window.tasks,
      performance.now(),
      window.stages,
    ])
    const { profile: found } = await cdp.send('Profiler.stop')
    if (option('save')) writeFileSync(`${option('save')}-${visit}.cpuprofile`, JSON.stringify(found))
    const all = tasks.reduce((sum, [, long]) => sum + long, 0)
    console.log(
      `visit ${visit}: looks about after ${(looks / 1000).toFixed(1)} s, walks after ${(ready / 1000).toFixed(1)} s, held for ${(all / 1000).toFixed(1)} s in ${tasks.length} stretches over 50 ms`,
    )
    const seconds = (ms) => (ms / 1000).toFixed(1)
    console.log(
      stages
        .filter(([, , long]) => !long || long > 100)
        .sort((a, b) => a[1] - b[1])
        .map(([name, from, long]) => `${seconds(from)} s ${name} ${long ? seconds(long) : ''}`)
        .join('\n'),
    )
    // Both clocks run alike. The page read its own just before the profile ended.
    told(
      found,
      tasks.filter(([, long]) => long >= least),
      found.endTime / 1000 - now,
    )
    await context.close()
  }
} finally {
  await rm(profile, { recursive: true, force: true })
}
process.exit()
