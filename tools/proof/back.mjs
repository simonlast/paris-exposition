// Whether the picture is the same after looking away and back:
//   node tools/proof/back.mjs --url=<a published version> [--at=13,0,1.72,-90,5] [--out=.test/back]
// Drags the view aside and back to the very same dot, three times, as a visitor does. Each picture after
// coming back is held against the one before. What moves by itself, water and flags, is left out: it differs
// between two pictures at rest as well. Then all of it again with every dot of the screen in motion too,
// which tells what the change in dots does and what is left without it.
// For each moment: the share of dots, in percent, that differ by more than 12 and by more than 40 of 255.
import { chromium } from 'playwright'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'

const option = (name, value) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? value
const url = option('url')
if (!url) throw Error('--url= is missing')
const at = option('at', '13,0,1.72,-90,5')
const out = option('out', '.test/back')
mkdirSync(out, { recursive: true })
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(local) ? { executablePath: local } : { channel: 'chromium' }),
  args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'],
})
const moments = [0, 30, 60, 100, 150, 200, 300, 500, 1000, 2000, 3500]
const all = {}
for (const dots of ['as it is', 'all in motion']) {
  const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 })
  page.setDefaultTimeout(400000)
  page.on('pageerror', (e) => console.error(e.message))
  // `walkPixels` is how many dots there are, moving and at rest.
  if (dots !== 'as it is')
    await page.addInitScript(() => {
      window.renderProbe = {
        ...Object.fromEntries(['begin', 'end', 'frame', 'present'].map((name) => [name, () => {}])),
        asVisited: true,
        walkPixels: 1512 * 982 * 4,
      }
    })
  await page.goto(url, { waitUntil: 'commit' })
  await page.waitForSelector('#poster.ready')
  await page.click('#poster')
  await page.waitForSelector('#outlook', { state: 'detached' })
  await page.waitForTimeout(5000)
  await page.evaluate((hash) => (location.hash = hash), `#0,${at},0`)
  await page.waitForTimeout(15000)
  await page.evaluate(() => {
    const scene = [...document.querySelectorAll('canvas')].sort((a, b) => b.width - a.width)[0]
    window.shots = {}
    // Always as large as the screen, as the browser shows it.
    const [w, h] = [2 * innerWidth, 2 * innerHeight]
    window.shoot = (name) =>
      new Promise((done) =>
        requestAnimationFrame(async () => {
          const size = [scene.width, scene.height]
          const taken = await createImageBitmap(scene)
          window.shots[name] = { taken, size, at: performance.now() }
          done()
        }),
      )
    const flat = ({ taken }) => {
      const paint = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })
      paint.drawImage(taken, 0, 0, w, h)
      return paint.getImageData(0, 0, w, h).data
    }
    const off = (a, b, i) =>
      Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]))
    window.held = (names, first, second) => {
      const [a, b] = [flat(window.shots[first]), flat(window.shots[second])]
      const rows = {}
      for (const name of names) {
        const c = flat(window.shots[name])
        let still = 0,
          some = 0,
          much = 0
        for (let i = 0; i < c.length; i += 4) {
          if (off(a, b, i) > 6) continue
          still++
          const d = off(a, c, i)
          if (d > 12) some++
          if (d > 40) much++
        }
        const { size } = window.shots[name]
        rows[name] = [
          size.join(' x '),
          +((100 * some) / still).toFixed(3),
          +((100 * much) / still).toFixed(3),
        ]
      }
      return rows
    }
    window.kept = async (name) => {
      const o = new OffscreenCanvas(w, h)
      o.getContext('2d').drawImage(window.shots[name].taken, 0, 0, w, h)
      const file = await o.convertToBlob({ type: 'image/jpeg', quality: 0.95 })
      const read = new FileReader()
      return new Promise((done) => {
        read.onload = () => done(read.result.split(',')[1])
        read.readAsDataURL(file)
      })
    }
  })
  const [x, y, far] = [1300, 500, 1000]
  const rows = (all[dots] = [])
  for (let turn = 0; turn < 3; turn++) {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.waitForTimeout(2500)
    await page.evaluate(() => window.shoot('before'))
    await page.waitForTimeout(1500)
    await page.evaluate(() => window.shoot('again'))
    await page.mouse.move(x - far, y, { steps: 60 })
    await page.waitForTimeout(3000)
    await page.mouse.move(x, y, { steps: 60 })
    await page.evaluate(async (moments) => {
      const from = performance.now()
      for (const ms of moments) {
        const left = ms - (performance.now() - from)
        if (left > 0) await new Promise((done) => setTimeout(done, left))
        await window.shoot(`${ms} ms`)
      }
    }, moments)
    await page.mouse.up()
    const names = moments.map((ms) => `${ms} ms`)
    rows.push(await page.evaluate((names) => window.held(names, 'before', 'again'), names))
    console.log(dots, 'turn', turn + 1, JSON.stringify(rows.at(-1)))
    if (turn === 1)
      for (const name of ['before', '30 ms', '300 ms', '3500 ms'])
        writeFileSync(
          `${out}/${dots === 'as it is' ? 'live' : 'all'}-${name.replace(' ', '')}.jpg`,
          Buffer.from(await page.evaluate((name) => window.kept(name), name), 'base64'),
        )
  }
  await page.close()
}
writeFileSync(`${out}/back.json`, JSON.stringify({ url, at, all }, null, 1))
await browser.close()
