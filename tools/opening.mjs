// How long a visitor waits, from the address to the walk, in the published build.
//   npm run build && node tools/opening.mjs [--gpu] [--mbit=100] [--visits=3]
// Each visit is a new browser on one profile: the first has empty caches, the
// others find the files and the compiled shaders of the last. A visit waits for
// the poster to say Enter, clicks, and flies up and off at once, which is when
// anything still missing would show. Times are in seconds from the address.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const option = (name, value) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? value
const gpu = process.argv.includes('--gpu')
const speed = (Number(option('mbit', 100)) * 1e6) / 8
const local = '/opt/pw-browsers/chromium'
const server = await preview({
  base: '/paris-exposition/',
  logLevel: 'error',
  // The host lets a browser keep files for four hours.
  preview: { host: '127.0.0.1', port: 0, headers: { 'Cache-Control': 'public, max-age=14400' } },
})
const site = server.resolvedUrls.local[0]
const profile = await mkdtemp(join(tmpdir(), 'opening-'))
const visits = []
const begun = Date.now()
const say = (what) => console.error(`${Math.round((Date.now() - begun) / 1000)} s: ${what}`)

function watch() {
  const seen = (window.opening = { stages: [], tasks: [], uploads: [], frames: [], marks: {} })
  const now = () => performance.now()
  const open = []
  window.renderProbe = {
    begin: (name) => open.push([name, now()]),
    mark(part) {
      const [name, , last] = open.at(-1)
      const start = last ?? open.at(-1)[1]
      open.at(-1)[2] = now()
      seen.stages.push([name + ' / ' + part, start, now()])
    },
    end() {
      const [name, start] = open.pop()
      // Later frames use the same names.
      if (!seen.marks.drawn) seen.stages.push([name, start, now()])
    },
    frame() {
      seen.marks.first ??= now()
    },
    present: () => (seen.marks.drawn ??= now()),
  }
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) seen.tasks.push([e.startTime, e.duration])
  }).observe({ type: 'longtask', buffered: true })
  // What goes to the card, and when.
  const gl = WebGL2RenderingContext.prototype
  const size = (a) => (typeof a === 'number' ? a : (a?.byteLength ?? (a ? a.width * a.height * 4 : 0)))
  const count = (kind, bytes) => seen.uploads.push([kind, now(), bytes || 0])
  for (const [name, kind, at] of [
    ['bufferData', 'shapes', 1],
    ['bufferSubData', 'shapes', 2],
    ['texImage2D', 'pictures', -1],
    ['texSubImage2D', 'pictures', -1],
    ['compressedTexSubImage2D', 'pictures', -1],
    ['compressedTexImage2D', 'pictures', -1],
    ['texSubImage3D', 'pictures', -1],
    ['compressedTexSubImage3D', 'pictures', -1],
    ['linkProgram', 'shaders', undefined],
  ]) {
    const call = gl[name]
    gl[name] = function (...args) {
      const given = at === undefined ? 0 : args.at(at)
      count(kind, given && typeof given === 'object' ? size(given) : at === 1 ? size(given) : 0)
      return call.apply(this, args)
    }
  }
  const tick = () => {
    seen.frames.push(now())
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  const started = new MutationObserver(() => {
    if (document.querySelector('#poster')?.classList.contains('ready')) {
      seen.marks.looks ??= now()
      // Until then the pictures of the view all round hang before the scene.
      if (document.querySelector('#outlook')) return
      seen.marks.ready ??= now()
      started.disconnect()
    }
  })
  started.observe(document, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['class'],
  })
}

try {
  for (let visit = 0; visit < Number(option('visits', gpu ? 3 : 2)); visit++) {
    const context = await chromium.launchPersistentContext(profile, {
      // In software only the order of things counts.
      viewport: gpu ? { width: 1440, height: 900 } : { width: 480, height: 300 },
      ...(gpu ? { channel: 'chromium' } : {}),
      ...(existsSync(local) ? { executablePath: local } : {}),
      args: gpu
        ? ['--use-angle=metal', '--ignore-gpu-blocklist']
        : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    })
    const page = await context.newPage()
    page.setDefaultTimeout(400000)
    page.on('pageerror', (e) => console.error(e.message))
    await page.addInitScript(watch)
    // Not the workers: they fetch only their own code.
    const cdp = await context.newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 20,
      downloadThroughput: speed,
      uploadThroughput: speed,
    })
    await page.goto(site, { waitUntil: 'commit' })
    await page.waitForSelector('#poster.ready')
    await page.waitForSelector('#outlook', { state: 'detached' })
    say('ready')
    const clicked = await page.evaluate(() => performance.now())
    await page.click('#poster')
    const walking = await page.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => done(performance.now()))),
        ),
    )
    say('walking')
    // Up and over the fair, then down again far from the start.
    for (let i = 0; i < 12; i++) {
      await page.mouse.wheel(0, 300)
      await page.waitForTimeout(100)
    }
    say('up')
    await page.keyboard.down('w')
    await page.waitForTimeout(gpu ? 6000 : 1500)
    await page.keyboard.up('w')
    await page.mouse.click(240, 200)
    await page.waitForTimeout(gpu ? 12000 : 1500)
    say('away')
    const seen = await page.evaluate(() => {
      const files = performance.getEntriesByType('resource')
      return {
        ...window.opening,
        paint: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
        files: files.map((f) => [
          f.name.split('/').pop().split('?')[0],
          f.startTime,
          f.responseEnd,
          f.transferSize,
          f.decodedBodySize,
        ]),
        heap: performance.memory?.usedJSHeapSize,
      }
    })
    visits.push({ ...seen, clicked, walking })
    await context.close()
  }
} finally {
  await server.close()
  await rm(profile, { recursive: true, force: true })
}
mkdirSync('.test/opening', { recursive: true })
writeFileSync('.test/opening/visits.json', JSON.stringify(visits))

const s = (ms) => (ms === undefined ? undefined : +(ms / 1000).toFixed(2))
const mb = (bytes) => +(bytes / 1e6).toFixed(1)
const name = (_, i) => (i ? `return ${i}` : 'first visit')
const rows = (make) => Object.fromEntries(visits.map((v, i) => [name(v, i), make(v)]))
console.log(`\nSeconds from the address, on ${option('mbit', 100)} Mbit/s`)
console.table(
  rows((v) => {
    const before = v.files.filter((f) => f[1] < v.marks.first)
    const late = v.uploads.filter((u) => u[1] > v.marks.drawn)
    return {
      'poster shows': s(v.paint),
      'last file needed': s(Math.max(...before.map((f) => f[2]))),
      'drawing starts': s(v.marks.first),
      'looks about': s(v.marks.looks),
      'scene is there': s(v.marks.ready),
      'click to walking': s(v.walking - v.clicked),
      'last upload': s(Math.max(...v.uploads.map((u) => u[1]))),
      'MB sent for it': mb(before.reduce((n, f) => n + f[3], 0)),
      'MB sent later': mb(v.files.reduce((n, f) => n + f[3], 0) - before.reduce((n, f) => n + f[3], 0)),
      'shaders before':
        v.uploads.filter((u) => u[0] === 'shaders').length -
        late.filter((u) => u[0] === 'shaders').length,
      'shaders later': late.filter((u) => u[0] === 'shaders').length,
      'MB shapes to the card': mb(
        v.uploads.filter((u) => u[0] === 'shapes').reduce((n, u) => n + u[2], 0),
      ),
      'MB in memory': mb(v.heap ?? 0),
    }
  }),
)
console.log('Stages, seconds: from and how long')
const stages = [...new Set(visits.flatMap((v) => v.stages.map((x) => x[0])))]
console.table(
  Object.fromEntries(
    stages.map((stage) => [
      stage,
      Object.fromEntries(
        visits.flatMap((v, i) => {
          const found = v.stages.find((x) => x[0] === stage)
          return found
            ? [
                [name(v, i) + ', at', s(found[1])],
                [name(v, i) + ', takes', s(found[2] - found[1])],
              ]
            : []
        }),
      ),
    ]),
  ),
)
console.log('After Enter: how long the picture stood still, ms, when over 60')
visits.forEach((v, i) => {
  const gaps = v.frames
    .slice(1)
    .map((t, k) => [t, t - v.frames[k]])
    .filter(([t, gap]) => t > v.clicked && gap > 60)
  console.log(
    `${name(v, i)}: ${gaps.length} times. Longest: ` +
      gaps
        .sort((a, b) => b[1] - a[1])
        .slice(0, 12)
        .map(([t, gap]) => `${Math.round(gap)} (at +${s(t - v.clicked)})`)
        .join(', '),
  )
})
// One line for tools/openings.mjs. Machines differ, so it also says how long this one
// takes for work that never changes.
const yard = performance.now()
Float64Array.from({ length: 6e6 }, (_, i) => Math.sin(i) * 1e6).sort()
console.log(
  'OPENING ' +
    JSON.stringify({
      machine: Math.round(performance.now() - yard),
      visits: visits.map((v) => ({
        enter: s(v.marks.ready),
        still: s(v.walking - v.clicked),
        MB: mb(v.files.filter((f) => f[1] < v.marks.first).reduce((n, f) => n + f[3], 0)),
      })),
    }),
)
console.log('Largest files')
console.table(
  visits[0].files
    .sort((a, b) => b[3] - a[3])
    .slice(0, 25)
    .map(([file, from, to, sent, whole]) => ({
      file,
      from: s(from),
      to: s(to),
      MB: mb(sent),
      'MB unpacked': mb(whole),
    })),
)
