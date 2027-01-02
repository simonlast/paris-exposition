// What a visitor sees while zooming into the scene beside a photograph. It opens a comparison, turns
// the wheel in, waits, turns it out again, and films both.
//   npm run build && node tools/proof/zoomed.mjs [A46160 …] [--dist=dist] [--out=folder] [--seconds=6]
//   node tools/proof/zoomed.mjs --url=https://…    the published site
// Once the wheel rests nothing should change but the sharpness, once and softly. `after` counts the
// pictures that change more than half a percent of the dots then, `light` is the largest leap of the
// mean brightness from one picture to the next, `rests` when the last change was, in seconds, and
// `sizes` how often the scene changed its number of dots.
import { chromium } from 'playwright'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { preview } from 'vite'

const option = (name, value) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? value
const asked = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const ids = asked.length ? asked : ['A46160', 'A45553', 'A45420S']
const out = option('out', '.test/zoomed')
const seconds = +option('seconds', 6)
const served = option('url')
  ? undefined
  : await preview({ build: { outDir: option('dist', 'dist') }, preview: { port: 0 }, logLevel: 'error' })
const site = option('url', served?.resolvedUrls.local[0])
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(local) ? { executablePath: local } : { channel: 'chromium' }),
  args: ['--enable-unsafe-webgpu', '--use-angle=' + option('angle', 'metal'), '--ignore-gpu-blocklist'],
})
const rows = []
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
  const judge = await browser.newPage()
  page.setDefaultTimeout(1500_000)
  page.on('pageerror', (e) => console.error(e.message))
  const cast = await page.context().newCDPSession(page)
  let frames = []
  cast.on('Page.screencastFrame', ({ data, sessionId }) => {
    frames.push({ at: performance.now(), data })
    void cast.send('Page.screencastFrameAck', { sessionId })
  })
  for (const [n, id] of ids.entries()) {
    const hash = `#0,0,94,29,0,0,1,-1,comparisons&match=${id}`
    if (n) await page.evaluate((to) => (location.hash = to), hash)
    else await page.goto(site + hash, { waitUntil: 'commit' })
    await page.waitForSelector(`#pair[data-photo="${id}"]`)
    await page.waitForFunction(() => !document.body.classList.contains('unready'))
    await page.waitForTimeout(seconds * 1000)
    const at = await page.locator('#view').boundingBox()
    await page.evaluate(() => {
      window.sizes = 0
      window.watch ??= new MutationObserver((all) => (window.sizes += all.length > 0))
      window.watch.observe(document.getElementById('view'), { attributeFilter: ['width', 'height'] })
    })
    await page.mouse.move(at.x + at.width * 0.4, at.y + at.height * 0.45)
    for (const way of ['in', 'out']) {
      frames = []
      await cast.send('Page.startScreencast', { format: 'jpeg', quality: 85 })
      const begun = performance.now()
      for (let i = 0; i < 12; i++) {
        await page.mouse.wheel(0, way === 'in' ? -50 : 50)
        await page.waitForTimeout(40)
      }
      const ended = performance.now()
      await page.waitForTimeout(seconds * 1000)
      await cast.send('Page.stopScreencast')
      const told = []
      await judge.evaluate(() => delete window.before)
      for (const { data } of frames)
        told.push(
          await judge.evaluate(
            async ({ data, at }) => {
              const image = await createImageBitmap(
                await (await fetch('data:image/jpeg;base64,' + data)).blob(),
              )
              const canvas = new OffscreenCanvas(480, Math.round((480 * at.height) / at.width))
              const c = canvas.getContext('2d', { willReadFrequently: true })
              const scale = image.width / 1440
              const part = [at.x + 2, at.y + 2, at.width - 4, at.height - 4].map((n) => n * scale)
              c.drawImage(image, ...part, 0, 0, canvas.width, canvas.height)
              const dots = c.getImageData(0, 0, canvas.width, canvas.height).data
              let light = 0,
                off = 0
              for (let i = 1; i < dots.length; i += 4) {
                light += dots[i]
                if (window.before && Math.abs(dots[i] - window.before[i]) > 16) off++
              }
              window.before = dots
              return { light: light / (dots.length / 4), moved: off / (dots.length / 4) }
            },
            { data, at },
          ),
        )
      const folder = join(out, id + '-' + way)
      mkdirSync(folder, { recursive: true })
      const list = told.map((one, i) => ({ ...one, at: (frames[i].at - begun) / 1000, i }))
      for (const { at, i } of list)
        writeFileSync(join(folder, at.toFixed(2).padStart(6, '0') + '.jpg'), frames[i].data, 'base64')
      const after = list.filter(({ at, moved }) => at > (ended - begun) / 1000 + 0.1 && moved > 0.005)
      rows.push({
        photograph: id,
        way,
        pictures: list.length,
        after: after.length,
        light: +Math.max(
          0,
          ...list.slice(1).map((one, i) => Math.abs(one.light - list[i].light)),
        ).toFixed(1),
        rests: +Math.max(0, (after.at(-1)?.at ?? 0) - (ended - begun) / 1000).toFixed(1),
        sizes: await page.evaluate(() => window.sizes),
      })
      await page.evaluate(() => (window.sizes = 0))
    }
  }
} finally {
  await browser.close()
  await served?.close()
}
console.table(rows)
console.log(`Pictures in ${out}`)
process.exit()
