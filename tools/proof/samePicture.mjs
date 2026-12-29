// Is it the same picture while one turns, when one stops, and when one comes back? As a visitor sees it:
//   node tools/proof/samePicture.mjs [--url=…] [--only=pool,moser] [--switches='{"walkPixels":8300000}'] [--out=.test/same]
//   [--swap='moving={dots:24e5,ratio:1.5}=>moving={dots:83e5,ratio:3}'] changes the page's script on its way in.
// Real drags of the mouse and real keys, 1512 x 982 at 2 dots a point, everything loaded first.
// The still picture before is the measure. Told for each moment: dots of the picture, how much of the fine
// detail is kept (middle of all cells of 32 dots, 1 = as still), the share of cells that lost over 30 % of it,
// and the share of dots off by more than 16 of 255. "still again" is the noise: water and leaves move.
// About a minute a place. Exit code 1 where a picture in motion or on return is not the same.
import { chromium } from 'playwright'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const option = (name, or) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const url = option('url', 'https://simonlast.org/paris-exposition/'), out = option('out', '.test/same')
const only = option('only')?.split(','), switches = JSON.parse(option('switches', '{}')), swaps = process.argv.filter((a) => a.startsWith('--swap=')).map((a) => a.slice(7).split('=>'))
if (option('swaps')) swaps.push(...JSON.parse(readFileSync(option('swaps'), 'utf8')))
const places = {
  pool: '#5,60.0513,511.5421,1.62,293.6904,-8,0,-1,explore', // Simon, 29 December
  moser: '#0,183.6,-182.9,1.62,268,-6,0',
  entrance: '#0,0,150,1.62,180,3,0',
  grove: '#0,-96.4,348.84,1.62,316,-4,0',
  fountain: '#0,-1.15,502.5,1.62,0,-4,0',
  ...(option('at') ? { at: option('at') } : {}),
}
mkdirSync(out, { recursive: true })
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(local) ? { executablePath: local } : { channel: 'chromium' }),
  headless: !process.argv.includes('--window'),
  args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 })
page.setDefaultTimeout(400000)
page.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 200)))
page.on('console', (m) => m.type() === 'error' && console.log('ERR', m.text().slice(0, 200)))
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
  const same = (window.same = { shots: {}, wanted: [], sizes: [] })
  const ask = window.requestAnimationFrame
  let canvas
  const big = () => canvas?.isConnected && canvas.width > 900 ? canvas : (canvas = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0])
  // The picture is taken right after it was handed to the screen: later the canvas reads as black. A page at rest
  // draws nothing more, so the last one is kept, and it is the picture once nothing came for 40 ms.
  let latest
  const give = (t) => {
    while (latest && same.wanted.length && same.wanted[0].at <= t) {
      const { name } = same.wanted.shift(), from = latest
      const shot = (same.shots[name] = { dots: from.w * from.h, w: from.w, h: from.h, t: performance.now() })
      from.used = true
      shot.ready = from.ready.then((b) => void (shot.bitmap = b))
    }
  }
  const texture = GPUCanvasContext.prototype.getCurrentTexture
  let asked = false
  GPUCanvasContext.prototype.getCurrentTexture = function () {
    if (!asked && this.canvas === big()) {
      asked = true
      queueMicrotask(() => {
        asked = false
        const c = big(), t = performance.now(), old = latest
        if (same.watch) same.sizes.push([t, c.width * c.height])
        latest = { w: c.width, h: c.height, t, ready: createImageBitmap(c) }
        if (old && !old.used) void old.ready.then((b) => b.close())
        give(t)
      })
    }
    return texture.call(this)
  }
  const look = () => { ask.call(window, look); if (latest && performance.now() - latest.t > 40) give(performance.now()) }
  ask.call(window, look)
  same.next = () => new Promise((d) => ask.call(window, d))
  same.want = (list) => {
    const from = performance.now()
    for (const [name, ms] of list) same.wanted.push({ name, at: from + ms })
    same.wanted.sort((a, b) => a.at - b.at)
    // A page at rest may draw nothing more: then what stands there is the picture.
    same.last = from + Math.max(...list.map(([, ms]) => ms))
  }
  const W = 3024, H = 1964, cell = 32
  const read = async (shot) => {
    await shot.ready
    const c = new OffscreenCanvas(W, H), x = c.getContext('2d', { willReadFrequently: true })
    x.imageSmoothingQuality = 'low'
    x.drawImage(shot.bitmap, 0, 0, W, H)
    const { data } = x.getImageData(0, 0, W, H), grey = new Float32Array(W * H)
    for (let i = 0; i < grey.length; i++) grey[i] = 0.3 * data[4 * i] + 0.59 * data[4 * i + 1] + 0.11 * data[4 * i + 2]
    const wide = Math.floor(W / cell), high = Math.floor(H / cell), fine = new Float32Array(wide * high)
    for (let y = 1; y < high * cell - 1; y++)
      for (let i = 1; i < wide * cell - 1; i++) {
        const p = y * W + i
        fine[((y / cell) | 0) * wide + ((i / cell) | 0)] += Math.abs(4 * grey[p] - grey[p - 1] - grey[p + 1] - grey[p - W] - grey[p + W])
      }
    return { grey, fine, wide, high, canvas: c }
  }
  same.tell = async (name, against) => {
    const a = await read(same.shots[against]), b = await read(same.shots[name])
    let off = 0
    for (let i = 0; i < a.grey.length; i++) if (Math.abs(a.grey[i] - b.grey[i]) > 16) off++
    const third = (from, to) => {
      const kept = []
      for (let i = Math.floor(from * a.high) * a.wide; i < Math.floor(to * a.high) * a.wide; i++) if (a.fine[i] > 3 * cell * cell) kept.push(b.fine[i] / a.fine[i])
      kept.sort((p, q) => p - q)
      return kept.length ? { kept: +kept[kept.length >> 1].toFixed(2), lost: +((100 * kept.filter((k) => k < 0.7).length) / kept.length).toFixed(0) } : null
    }
    return { dots: +(same.shots[name].dots / 1e6).toFixed(2), late: Math.round(same.shots[name].t - (same.from ?? same.shots[name].t)), ...third(0, 1), lower: third(0.55, 1), off: +((100 * off) / a.grey.length).toFixed(1) }
  }
  same.picture = async (name) => {
    const { canvas } = await read(same.shots[name])
    const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.92 })).arrayBuffer())
    let text = ''
    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768))
    return btoa(text)
  }
}, switches)
await page.goto(url, { waitUntil: 'commit' })
await page.waitForSelector('#poster.ready')
await page.click('#poster')
await page.waitForSelector('#outlook', { state: 'detached' })
await page.waitForTimeout(8000)
const next = () => page.evaluate(() => window.same.next())
const want = (list) => page.evaluate((list) => window.same.want(list), list)
/** Waits for all pictures that were asked for. Resting pages draw little, so a still one may come later. */
const got = (names) => page.waitForFunction((names) => names.every((n) => window.same.shots[n]?.bitmap), names, { timeout: 30000 })
const X = 756, Y = 640
const drag = async (from, to, pictures) => {
  for (let i = 1; i <= pictures; i++) {
    await page.mouse.move(X + from + ((to - from) * i) / pictures, Y)
    await next()
  }
}
const after = [0, 50, 100, 150, 200, 300, 500, 1000, 2000, 4000]
const all = {}
let bad = 0
for (const [name, hash] of Object.entries(places)) {
  if (only && !only.includes(name)) continue
  await page.evaluate((hash) => { window.same.shots = {}; location.hash = hash }, hash)
  await page.mouse.move(X, Y)
  await page.waitForTimeout(15000)
  await want([['still', 0], ['still again', 1500]])
  await got(['still', 'still again'])
  const rows = {}, tell = async (shot, against = 'still') => (rows[shot] = await page.evaluate(([a, b]) => window.same.tell(a, b), [shot, against]))
  await tell('still again')
  // Past it, turning steadily. The one picture of these that fits best is the same view in motion.
  await page.mouse.down()
  await drag(0, -300, 30)
  await drag(-300, -20, 28)
  const passing = []
  for (let i = -2; i <= 5; i++) {
    await page.mouse.move(X + 10 * i, Y)
    passing.push('turning ' + i)
    await want([['turning ' + i, 0]])
    await next()
  }
  await drag(60, 300, 24)
  await got(passing)
  let best
  for (const shot of passing) {
    const row = await page.evaluate(([a]) => window.same.tell(a, 'still'), [shot])
    if (!best || row.off < best.off) best = { ...row, shot }
  }
  rows['turning past it'] = best
  await drag(300, 0, 30)
  await page.waitForTimeout(3000)
  // Away and back, stopping where one was.
  for (const [how, hold] of [['back after 1 s', 1000], ['back after 8 s', 8000]]) {
    await drag(0, 700, 30)
    await page.waitForTimeout(hold)
    await drag(700, 0, 30)
    await page.evaluate(() => (window.same.from = performance.now()))
    const names = after.map((ms) => [`${how}, ${ms} ms`, ms])
    await want(names)
    await got(names.map(([n]) => n))
    for (const [n] of names) await tell(n)
  }
  await page.mouse.up()
  // Walking, and stopping: the measure is what stands there 5 s later.
  await page.evaluate(() => { window.same.sizes = []; window.same.watch = true })
  await page.keyboard.down('w')
  await page.waitForTimeout(1400)
  await want([['walking', 0]])
  await got(['walking'])
  await page.keyboard.up('w')
  await page.evaluate(() => (window.same.from = performance.now()))
  const stops = after.map((ms) => [`stopped, ${ms} ms`, ms]).concat([['settled', 6000]])
  await want(stops)
  await got(stops.map(([n]) => n))
  for (const n of ['walking', ...stops.map(([n]) => n)]) if (n !== 'settled') await tell(n, 'settled')
  const sizes = await page.evaluate(() => { window.same.watch = false; return window.same.sizes.map(([, d]) => d) })
  all[name] = { rows, dotsWhileWalking: [...new Set(sizes)] }
  console.log(`\n${name}  ${hash}`)
  console.log('moment                      M dots  detail kept  cells lost %  lower part kept, lost  dots off %')
  for (const [n, r] of Object.entries(rows))
    console.log(`${n.padEnd(28)}${String(r.dots).padStart(5)}${String(r.kept).padStart(12)}${String(r.lost).padStart(13)}${`${r.lower?.kept ?? '-'}, ${r.lower?.lost ?? '-'}`.padStart(20)}${String(r.off).padStart(14)}`)
  const noise = rows['still again']
  const fails = Object.entries(rows).filter(([n, r]) => n !== 'still again' && r.kept < noise.kept - 0.08)
  console.log(fails.length ? `NOT THE SAME: ${fails.map(([n]) => n).join('; ')}` : 'the same picture throughout')
  bad += fails.length
  for (const [n, shot] of [['still', 'still'], ['turning', best.shot], ['back-0', 'back after 1 s, 0 ms'], ['back-300', 'back after 1 s, 300 ms'], ['back-1000', 'back after 1 s, 1000 ms'], ['walking', 'walking'], ['stopped-300', 'stopped, 300 ms'], ['stopped-1000', 'stopped, 1000 ms'], ['settled', 'settled']])
    writeFileSync(`${out}/${name}-${n}.jpg`, Buffer.from(await page.evaluate((s) => window.same.picture(s), shot), 'base64'))
}
writeFileSync(`${out}/same.json`, JSON.stringify(all, null, 1))
await browser.close()
process.exit(bad ? 1 : 0)
