// What a visitor sees while a comparison opens: films the picture beside the photograph from the
// click until it rests, and tells how often and how much it changed.
//   MARQUETRY=1 npm run build && node tools/proof/opened.mjs [A46160 …] [--dist=dist] [--out=folder]
//   node tools/proof/opened.mjs --url=https://…    the published site
// It opens each photograph from the archive, one after the other. `first` is when something shows
// that is no spinner, `rests` when the last change was. `jumps` counts changes in between that move
// more than half a percent of the dots, and `light` is the largest leap of the mean brightness.
// Below stands what each photograph waited for and until when, in seconds from the click, and what came
// over the line meanwhile. A site from before 26 December 2026 doesn't tell the first.
import { chromium } from 'playwright'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { preview } from 'vite'

const option = (name, value) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? value
const asked = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const ids = asked.length ? asked : ['A46160', 'A45553', 'A45420S']
const out = option('out', '.test/opened')
const seconds = +option('seconds', 30)
const served = option('url')
  ? undefined
  : await preview({ build: { outDir: option('dist', 'dist') }, preview: { port: 0 }, logLevel: 'error' })
const site = option('url', served?.resolvedUrls.local[0])
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(local) ? { executablePath: local } : { channel: 'chromium' }),
  args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'],
})
const rows = [],
  waits = []
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const judge = await browser.newPage()
  page.setDefaultTimeout(400000)
  await page.addInitScript(() => {
    const none = () => {}
    window.marks = []
    window.renderProbe = {
      begin: none,
      end: none,
      frame: none,
      present: none,
      mark: (name) => window.marks.push([performance.now(), name]),
    }
    new PerformanceObserver((list) => {
      for (const { startTime, duration } of list.getEntries())
        window.marks.push([startTime, `the page stood still for ${Math.round(duration)} ms`])
    }).observe({ type: 'longtask', buffered: true })
    performance.setResourceTimingBufferSize(20000)
  })
  page.on('pageerror', (e) => console.error(e.message))
  await page.goto(site, { waitUntil: 'commit' })
  await page.waitForSelector('#poster.ready')
  // Until then the pictures of the view all round hang before the scene.
  await page.waitForSelector('#outlook', { state: 'detached' })
  await page.click('#poster')
  await page.waitForTimeout(3000)
  const cast = await page.context().newCDPSession(page)
  let frames = []
  cast.on('Page.screencastFrame', ({ data, sessionId }) => {
    frames.push({ at: performance.now(), data })
    void cast.send('Page.screencastFrameAck', { sessionId })
  })
  for (const id of ids) {
    await page.click('#archiveBtn')
    const tile = page.locator(`.tile[data-photo="${id}"]`)
    // The wall grows as one scrolls.
    while (!(await tile.count())) {
      await page.locator('#credits').scrollIntoViewIfNeeded()
      await page.waitForTimeout(200)
    }
    await tile.scrollIntoViewIfNeeded()
    await tile.hover()
    await page.waitForTimeout(400)
    frames = []
    await cast.send('Page.startScreencast', { format: 'jpeg', quality: 80 })
    const begun = performance.now()
    await page.evaluate(() => {
      window.marks.length = 0
      performance.clearResourceTimings()
      window.clicked = performance.now()
    })
    await tile.click()
    await page.click('#comparePhoto')
    await page.waitForTimeout(seconds * 1000)
    await cast.send('Page.stopScreencast')
    const at = await page.locator('#view').boundingBox()
    await judge.evaluate(() => delete window.before)
    // The browser can't take all pictures at once.
    const told = []
    for (let i = 0; i < frames.length; i += 15)
      told.push(
        ...(await judge.evaluate(
          async ({ frames, at }) => {
            const canvas = new OffscreenCanvas(480, Math.round((480 * at.height) / at.width))
            const c = canvas.getContext('2d', { willReadFrequently: true })
            const all = []
            let before = window.before
            for (const data of frames) {
              const image = await createImageBitmap(
                await (await fetch('data:image/jpeg;base64,' + data)).blob(),
              )
              const scale = image.width / 1440
              c.drawImage(
                image,
                ...[at.x + 2, at.y + 2, at.width - 4, at.height - 4].map((n) => n * scale),
                0,
                0,
                canvas.width,
                canvas.height,
              )
              const dots = c.getImageData(0, 0, canvas.width, canvas.height).data
              let light = 0,
                off = 0,
                low = 255,
                high = 0
              for (let i = 1; i < dots.length; i += 4) {
                light += dots[i]
                low = Math.min(low, dots[i])
                high = Math.max(high, dots[i])
                if (before && Math.abs(dots[i] - before[i]) > 16) off++
              }
              const many = dots.length / 4
              // Beside a photograph that waits there is only a ring on plain ground.
              const dark = light / many < 40 && high - low < 200
              all.push({ light: light / many, moved: off / many, waits: dark })
              before = dots
            }
            window.before = before
            return all
          },
          { frames: frames.slice(i, i + 15).map(({ data }) => data), at },
        )),
      )
    const list = told.map((one, i) => ({ ...one, at: (frames[i].at - begun) / 1000 }))
    // The archive shows until the click has done its work.
    const start = Math.max(
      0,
      list.findIndex(({ at }) => at > 0.1),
    )
    const first = list.findIndex(({ waits }, i) => i >= start && !waits)
    const seen = list.slice(Math.max(0, first) + 1)
    // It fades in, which is one change.
    const faded = (list[first]?.at ?? 0) + 0.6
    const changes = seen.filter(({ moved, at }) => moved > 0.005 && at > faded)
    mkdirSync(join(out, id), { recursive: true })
    list.forEach(({ moved, at }, i) => {
      if (i >= start - 1 && (moved > 0.002 || i === list.length - 1))
        writeFileSync(join(out, id, at.toFixed(2).padStart(6, '0') + '.jpg'), frames[i].data, 'base64')
    })
    const leaps = seen.map(({ light, at }, i) =>
      at > faded ? Math.abs(light - list[first + i].light) : 0,
    )
    rows.push({
      photograph: id,
      first: first < 0 ? '–' : +list[first].at.toFixed(1),
      rests: +(changes.at(-1)?.at ?? list[first]?.at ?? NaN).toFixed(1),
      jumps: changes.length,
      light: +Math.max(0, ...leaps).toFixed(1),
    })
    waits.push([
      id,
      ...(await page.evaluate(() => {
        const at = (ms) => ((ms - window.clicked) / 1000).toFixed(2).padStart(6)
        const files = performance.getEntriesByType('resource')
        const kinds = new Map()
        for (const { name, responseEnd, encodedBodySize } of files) {
          const { hostname, pathname } = new URL(name)
          const kind = hostname + pathname.replace(/[^/]*$/, '')
          const all = kinds.get(kind) ?? { many: 0, bytes: 0, last: 0 }
          all.many++
          all.bytes += encodedBodySize
          all.last = Math.max(all.last, responseEnd)
          kinds.set(kind, all)
        }
        return [
          ...window.marks.map(([ms, name]) => `${at(ms)}  ${name}`),
          ...[...kinds].map(
            ([kind, { many, bytes, last }]) =>
              `${at(last)}  the last of ${many} from ${kind}, ${(bytes / 1e6).toFixed(1)} MB`,
          ),
        ]
      })),
    ])
    await page.click('#closePair')
    await page.click('#closePhoto')
  }
} finally {
  await browser.close()
  await served?.close()
}
console.table(rows)
for (const [id, ...lines] of waits) console.log([id, ...lines].join('\n  '))
console.log(`Pictures in ${out}`)
process.exit()
