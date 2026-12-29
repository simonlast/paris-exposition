// Every picture of a sideways walk, at the size it was drawn, to see what jumps in mirrors from one to the next:
//   node tools/proof/sideways.mjs [--url=…] [--only=cecil,windows,pool] [--seconds=2] [--key=a] [--switches='{…}'] [--swap='…=>…'] [--out=.test/sideways]
// The key is held for so many seconds, then one second at rest. Writes NAME/000.jpg and on, and NAME.json with
// ms since the key, dots, and where one stood before and after. The first picture is the one at rest before.
import { chromium } from 'playwright'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const option = (name, or) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const url = option('url', 'https://simonlast.org/paris-exposition/'), out = option('out', '.test/sideways')
const only = option('only')?.split(','), seconds = +option('seconds', 2), key = option('key', 'a')
const switches = JSON.parse(option('switches', '{}')), swaps = process.argv.filter((a) => a.startsWith('--swap=')).map((a) => a.slice(7).split('=>'))
if (option('swaps')) swaps.push(...JSON.parse(readFileSync(option('swaps'), 'utf8')))
const places = {
  cecil: '#0,4.8007,32.2146,1.62,73.0166,1.8026,0,-1,explore', // Simon, 29 December
  windows: '#0,0,10,1.62,90,0,0,-1,explore',
  pool: '#5,60.0513,511.5421,1.62,293.6904,-8,0,-1,explore', // Simon, 29 December
}
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(local) ? { executablePath: local } : { channel: 'chromium' }),
  headless: !process.argv.includes('--window'),
  args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 })
page.setDefaultTimeout(400000)
page.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 200)))
if (swaps.length)
  await page.route(/\.js(\?|$)/, async (route) => {
    const answer = await route.fetch(), text = await answer.text()
    let body = text
    for (const [was, now] of swaps)
      if (body.includes(was)) {
        console.log('swapped', body.split(was).length - 1, 'times in', route.request().url().split('/').pop(), JSON.stringify(was.slice(0, 50)))
        body = body.replaceAll(was, () => now)
      }
    await route.fulfill({ response: answer, body })
  })
await page.addInitScript((switches) => {
  if (Object.keys(switches).length) window.renderProbe = { begin() {}, end() {}, frame() {}, present() {}, mark() {}, ...switches }
  const film = (window.film = { shots: [], on: false, down: 0 })
  addEventListener('keydown', () => (film.down ||= performance.now()), true)
  // Right after a picture was handed to the screen: later the canvas reads as black.
  const texture = GPUCanvasContext.prototype.getCurrentTexture
  let asked = false
  GPUCanvasContext.prototype.getCurrentTexture = function () {
    const canvas = this.canvas
    if (!asked && film.on && canvas.width > 900) {
      asked = true
      queueMicrotask(() => {
        asked = false
        const shot = { t: performance.now(), w: canvas.width, h: canvas.height }
        film.shots.push(shot)
        shot.ready = createImageBitmap(canvas).then((b) => (shot.bitmap = b))
      })
    }
    return texture.call(this)
  }
  film.picture = async (i) => {
    const { bitmap, ready, w, h } = film.shots[i]
    const c = new OffscreenCanvas(w, h)
    c.getContext('2d').drawImage(bitmap ?? (await ready), 0, 0)
    film.shots[i].bitmap?.close()
    const bytes = new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: 0.93 })).arrayBuffer())
    let text = ''
    for (let k = 0; k < bytes.length; k += 32768) text += String.fromCharCode(...bytes.subarray(k, k + 32768))
    return btoa(text)
  }
}, switches)
await page.goto(url, { waitUntil: 'commit' })
await page.waitForSelector('#poster.ready')
await page.click('#poster')
await page.waitForSelector('#outlook', { state: 'detached' })
await page.waitForTimeout(8000)
for (const [name, hash] of Object.entries(places)) {
  if (only && !only.includes(name)) continue
  await page.evaluate((hash) => { location.hash = hash }, hash)
  await page.waitForTimeout(15000)
  await page.evaluate(() => Object.assign(window.film, { shots: [], down: 0, on: true }))
  await page.waitForTimeout(100)
  await page.keyboard.down(key)
  await page.waitForTimeout(1000 * seconds)
  await page.keyboard.up(key)
  await page.waitForTimeout(1000)
  const shots = await page.evaluate(() => { const f = window.film; f.on = false; return f.shots.map(({ t, w, h }) => [Math.round(t - f.down), w, h]) })
  await page.waitForTimeout(1500)
  const after = await page.evaluate(() => location.hash)
  mkdirSync(`${out}/${name}`, { recursive: true })
  for (let i = 0; i < shots.length; i++)
    writeFileSync(`${out}/${name}/${String(i).padStart(3, '0')}.jpg`, Buffer.from(await page.evaluate((i) => window.film.picture(i), i), 'base64'))
  writeFileSync(`${out}/${name}.json`, JSON.stringify({ before: hash, after, key, seconds, shots }))
  const walked = shots.filter(([t]) => t > 0 && t < 1000 * seconds)
  console.log(`${name}: ${shots.length} pictures, ${walked.length} while walking, sizes ${[...new Set(shots.map(([, w, h]) => w + 'x' + h))].join(' ')}\n  from ${hash}\n  to   ${after}`)
}
await browser.close()
