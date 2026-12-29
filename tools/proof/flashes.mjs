// Does loading only sharpen the picture, or do shapes, shadows and light change on the way?
//   node tools/proof/flashes.mjs [--url=…] [--only=walk,moser] [--slow=3] [--out=.test/flashes]
// A first visit: from the door ahead on foot, a look behind and back, then leaps to places that were
// never seen. Each picture is held against the finished one from the same spot and hour, after both were blurred until nothing finer than about 24 points is
// left. What still differs is no lack of sharpness: something is missing, has another shape, or stands in another
// light. `off` is how much of the picture that is, in per cent, `flash` the sum over time in per cent seconds, and
// `soft` how much only lacks its fine detail. What moves by itself, such as leaves and water, is measured and
// taken off. The sheets show the worst spots: as it came, finished, and what differs, four times as strong.
import { chromium } from 'playwright'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const option = (name, or) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const url = option('url', 'https://simonlast.org/paris-exposition/'),
  out = option('out', '.test/flashes'),
  only = option('only')?.split(','),
  slow = +option('slow', 1),
  every = +option('every', 250)
const leaps = {
  bridge: '#0,0,14,1.72,0,4,0',
  moser: '#0,183.6,-182.9,1.62,268,-6,0',
  grove: '#0,-96.4,348.84,1.62,316,-4,0',
  fountain: '#0,-1.15,502.5,1.62,0,-4,0',
  air: '#0,0,-120,45,180,-14,1,-1,explore',
}
const wait = (ms) => new Promise((done) => setTimeout(done, ms))

/** In the page, before anything else: keeps pictures as they are handed to the screen, and from where. */
function watching(every) {
  const none = () => {}
  let view
  const probe = (window.renderProbe = {
    ...{ begin: none, end: none, present: none, mark: none, asVisited: true },
    ...{ frame: (now) => void (view = { ...now }) },
  })
  const all = (window.flashes = { shots: [], from: Infinity, probe })
  let asked = false,
    latest
  // Clouds and waves go by the time that each picture is given. A finished one gets that of the picture it is
  // held against, or they would count as something that changed.
  const next = window.requestAnimationFrame.bind(window)
  let given = 0
  window.requestAnimationFrame = (draw) =>
    next((now) => {
      // It gets there from a little before, as what fades or eases goes by the same time.
      given = all.hour ? Math.min(all.hour.at, all.hour.at - all.hour.before + now - all.hour.set) : now
      draw(given)
    })
  const texture = GPUCanvasContext.prototype.getCurrentTexture
  GPUCanvasContext.prototype.getCurrentTexture = function () {
    const { canvas } = this
    if (!asked && canvas.width > 400) {
      asked = true
      // Later the canvas reads as black.
      queueMicrotask(() => {
        asked = false
        const t = performance.now()
        const due = t - (all.shots.at(-1)?.t ?? all.from) >= every || !all.shots.length
        if (all.once) all.once(shotOf(canvas, t))
        else if (t >= all.from && due) all.shots.push(shotOf(canvas, t))
      })
    }
    return texture.call(this)
  }
  const shotOf = (canvas, t) => ({
    ...{ t, view, hour: given },
    map: createImageBitmap(canvas, { resizeWidth: 756, resizeHeight: 492, resizeQuality: 'medium' }),
  })
  /** The next picture. A page at rest draws none, least of all with the hour held, so ask for it. */
  all.next = () =>
    new Promise((done) => {
      all.once = (shot) => ((all.once = undefined), done(shot))
      window.dispatchEvent(new Event('picture'))
    })
  all.quiet = () => {
    const store = probe.joined?.store?.(),
      told = probe.joined?.told?.()
    return !!store && !store.waits() && !(told?.plain > 0)
  }
}

/** In the page: what differs between pictures and the finished ones, blurred. `pairs` hold three pictures each. */
async function compare({ limit }) {
  const W = 756,
    H = 492,
    cell = 6,
    [w, h] = [W / cell, H / cell]
  const read = async (map) => {
    const x = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true })
    x.drawImage(await map, 0, 0, W, H)
    const { data } = x.getImageData(0, 0, W, H)
    let cells = new Float32Array(3 * w * h)
    const fine = new Float32Array(w * h)
    for (let y = 0; y < H; y++)
      for (let i = 0; i < W; i++) {
        const at = Math.floor(y / cell) * w + Math.floor(i / cell),
          p = 4 * (y * W + i)
        for (let c = 0; c < 3; c++) cells[3 * at + c] += data[p + c] / cell ** 2
        if (i) fine[at] += Math.abs(data[p + 1] - data[p - 3]) / cell ** 2
      }
    // A cell is 12 points wide, and each takes in its neighbours twice.
    for (let pass = 0; pass < 2; pass++)
      for (const step of [1, w]) {
        const next = new Float32Array(cells.length)
        for (let at = 0; at < w * h; at++) {
          const across = step === 1 ? at % w : Math.floor(at / w),
            last = step === 1 ? w - 1 : h - 1
          const a = across ? at - step : at,
            b = across < last ? at + step : at
          for (let c = 0; c < 3; c++)
            next[3 * at + c] = (cells[3 * a + c] + 2 * cells[3 * at + c] + cells[3 * b + c]) / 4
        }
        cells = next
      }
    return { cells, fine, canvas: x.canvas }
  }
  const apart = (a, b) =>
    Float32Array.from({ length: w * h }, (_, at) => {
      let most = 0
      for (let c = 0; c < 3; c++)
        most = Math.max(most, Math.abs(a.cells[3 * at + c] - b.cells[3 * at + c]))
      return most
    })
  const rows = [],
    spots = new Map(),
    side = 14
  const { pairs } = window.flashes
  for (const [n, { shot, right, again }] of pairs.entries()) {
    const now = await read(shot.map),
      then = await read(right.map),
      other = await read(again.map)
    const noise = apart(then, other),
      off = apart(now, then)
    let [wrong, soft, light] = [0, 0, 0]
    const long = Math.min(1, ((pairs[n + 1]?.shot.t ?? shot.t) - shot.t) / 1000)
    for (let at = 0; at < w * h; at++) {
      light += (now.cells[3 * at + 1] - then.cells[3 * at + 1]) / (w * h)
      const over = off[at] - Math.max(limit, 2 * noise[at])
      if (over <= 0) {
        if (then.fine[at] > 3 && now.fine[at] < 0.7 * then.fine[at]) soft++
        continue
      }
      wrong++
      const spot = Math.floor(Math.floor(at / w) / side) * 100 + Math.floor((at % w) / side)
      const one = spots.get(spot) ?? { spot, sum: 0, most: 0, last: 0 }
      one.sum += over * long
      one.last = n
      spots.set(spot, one)
      one.here = (one.at === n ? one.here : 0) + over
      one.at = n
      if (one.here > one.most) Object.assign(one, { most: one.here, worst: n })
    }
    rows.push({
      s: +((shot.t - window.flashes.began) / 1000).toFixed(2),
      off: +((100 * wrong) / (w * h)).toFixed(2),
      soft: +((100 * soft) / (w * h)).toFixed(2),
      light: +light.toFixed(1),
      long,
    })
  }
  const worst = [...spots.values()].sort((a, b) => b.sum - a.sum).slice(0, 6)
  const size = side * cell,
    zoom = 3,
    wide = size * zoom
  const sheet = new OffscreenCanvas(3 * wide + 12, Math.max(1, worst.length) * (wide + 6)).getContext(
    '2d',
  )
  for (const [row, { spot, worst: n }] of worst.entries()) {
    const x = (spot % 100) * size,
      y = Math.floor(spot / 100) * size,
      { shot, right } = pairs[n]
    const [a, b] = [await shot.map, await right.map]
    sheet.drawImage(a, x, y, size, size, 0, row * (wide + 6), wide, wide)
    sheet.drawImage(b, x, y, size, size, wide + 6, row * (wide + 6), wide, wide)
    const [p, q] = [await read(shot.map), await read(right.map)],
      off = apart(p, q)
    for (let cy = 0; cy < side; cy++)
      for (let cx = 0; cx < side; cx++) {
        const v = Math.min(255, 4 * (off[(y / cell + cy) * w + x / cell + cx] ?? 0))
        sheet.fillStyle = `rgb(${v},${v},${v})`
        const dot = cell * zoom
        sheet.fillRect(2 * (wide + 6) + cx * dot, row * (wide + 6) + cy * dot, dot, dot)
      }
  }
  const encode = async (canvas) => {
    const bytes = new Uint8Array(
      await (await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.9 })).arrayBuffer(),
    )
    let text = ''
    for (let i = 0; i < bytes.length; i += 32768)
      text += String.fromCharCode(...bytes.subarray(i, i + 32768))
    return btoa(text)
  }
  const most = rows.reduce((best, { off }, i) => (off > rows[best].off ? i : best), 0)
  const whole = new OffscreenCanvas(2 * W + 6, H).getContext('2d')
  whole.drawImage(await pairs[most].shot.map, 0, 0)
  whole.drawImage(await pairs[most].right.map, W + 6, 0)
  const told = {
    rows,
    spots: worst.map(({ spot, sum, worst: n, last }) => ({
      ...{ x: ((spot % 100) * size) / W, y: (Math.floor(spot / 100) * size) / H },
      ...{ sum: Math.round(sum), worstAt: rows[n].s, until: rows[last].s },
    })),
    sheet: await encode(sheet.canvas),
    whole: await encode(whole.canvas),
  }
  for (const { shot, right, again } of pairs)
    for (const { map } of [shot, right, again]) void map.then((one) => one.close())
  return told
}

const local = '/opt/pw-browsers/chromium',
  cloud = existsSync(local)
const software =
  '--enable-features=Vulkan --use-webgpu-adapter=swiftshader --use-angle=swiftshader --enable-unsafe-swiftshader --disable-gpu-watchdog'
mkdirSync(out, { recursive: true })
const profile = mkdtempSync(join(tmpdir(), 'flashes-'))
const context = await chromium.launchPersistentContext(profile, {
  ...(cloud ? { executablePath: local } : { channel: 'chromium' }),
  headless: !process.argv.includes('--window'),
  args: [
    '--enable-unsafe-webgpu',
    ...(cloud ? software.split(' ') : ['--use-angle=metal', '--ignore-gpu-blocklist']),
  ],
  ...(cloud &&
    process.env.HTTPS_PROXY && {
      proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' },
    }),
  viewport: cloud ? { width: 504, height: 328 } : { width: 1512, height: 982 },
  deviceScaleFactor: cloud ? 1 : 2,
})
const page = context.pages()[0] ?? (await context.newPage())
page.setDefaultTimeout(600000)
page.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 200)))
page.on('console', (m) => m.type() === 'error' && console.log('ERR', m.text().slice(0, 200)))
await page.addInitScript(watching, every)
// Slowed only while it is watched: left on through the finished pictures, it hung the browser three times in four.
const driver = await context.newCDPSession(page)
const slowed = (rate) => slow > 1 && driver.send('Emulation.setCPUThrottlingRate', { rate })
await slowed(slow)

const begin = async () => {
  await slowed(slow)
  await page.evaluate(() => {
    flashes.hour = flashes.probe.queued = undefined
    flashes.shots = []
    flashes.began = flashes.from = performance.now()
  })
}
const end = async () => {
  await page.evaluate(() => void (flashes.from = Infinity))
  await slowed(1)
}
let side = 0
/**
 * The finished picture of where one is now, at the hour of a picture that it is held against, and the same a
 * little later. `there` tells that all of it has come already.
 */
async function finished(hour, there) {
  const before = there ? 150 : 1500
  await page.evaluate(
    ({ at, before }) => {
      flashes.hour = { at, before, set: performance.now() }
      // Otherwise some pictures get their time from elsewhere (main.ts).
      flashes.probe.queued = 0
    },
    { at: hour, before },
  )
  if (!there)
    await page.waitForFunction(() => flashes.quiet(), undefined, { timeout: 6000 }).catch(() => {})
  await wait(before + (there ? 250 : 500))
  const take = async () => {
    const shot = page.evaluateHandle(() => flashes.next())
    await page.mouse.move(300 + (side = 1 - side), 200)
    return shot
  }
  const right = await take()
  await wait(there ? 100 : 700)
  return [right, await take()]
}
/** Drags the view round by so many degrees in about a second, in strokes that fit any window. */
async function turn(degrees) {
  const strokes = 4,
    moves = 12,
    wide = -degrees / 0.19 / strokes
  for (let s = 0; s < strokes; s++) {
    await page.mouse.move(250 - wide / 2, 200)
    await page.mouse.down()
    for (let i = 1; i <= moves; i++) {
      await page.mouse.move(250 - wide / 2 + (wide * i) / moves, 200)
      await wait(16)
    }
    await page.mouse.up()
  }
}
const all = {}
async function tell(name) {
  const { rows, spots, sheet, whole } = await page.evaluate(compare, { limit: 8 })
  const flash = +rows.reduce((sum, { off, long }) => sum + off * long, 0).toFixed(1)
  all[name] = { flash, rows, spots }
  writeFileSync(join(out, `${name}-spots.jpg`), Buffer.from(sheet, 'base64'))
  writeFileSync(join(out, `${name}-worst.jpg`), Buffer.from(whole, 'base64'))
  console.log(`\n${name}: flash ${flash}`)
  console.log(' s: off %, only soft %, lighter by')
  console.log(' ' + rows.map(({ s, off, soft, light }) => `${s}: ${off}, ${soft}, ${light}`).join(' | '))
  for (const { x, y, sum, worstAt, until } of spots)
    console.log(
      ` spot ${x.toFixed(2)}, ${y.toFixed(2)} of the picture: ${sum}, worst at ${worstAt} s, until ${until} s`,
    )
}

await page.goto(url, { waitUntil: 'commit' })
await page.waitForSelector('#poster.ready', { state: 'attached' })
await page.click('#poster', { force: true }).catch(() => {})
await page.waitForSelector('#outlook', { state: 'detached' })
if (!only || only.includes('walk')) {
  await begin()
  await wait(500)
  await page.keyboard.down('w')
  await wait(+option('walk', 7000))
  await page.keyboard.up('w')
  await wait(1500)
  // Look behind and back again: nothing may be lost by it.
  for (const way of [180, -180]) {
    await turn(way)
    await wait(1500)
  }
  await end()
  // The same spots again, once everything is there.
  const shots = await page.evaluate(() => flashes.shots.map(({ view, hour }) => ({ ...view, hour })))
  await page.evaluate(() => (flashes.pairs = []))
  let before
  for (const [n, { x, z, y, yaw, pitch, hour }] of shots.entries()) {
    const at = `#0,${[x, z, y, yaw, pitch].map((v) => +v.toFixed(4)).join(',')},0`
    if (at !== before) {
      await page.evaluate((at) => void (location.hash = at), at)
      await wait(500)
    }
    const held = await finished(hour, at === before)
    before = at
    await page.evaluate(
      ([n, right, again]) => void flashes.pairs.push({ shot: flashes.shots[n], right, again }),
      [n, ...held],
    )
  }
  await tell('walk')
}
for (const [name, at] of Object.entries({ ...leaps, ...(option('at') ? { at: option('at') } : {}) })) {
  if (only && !only.includes(name)) continue
  await begin()
  await page.evaluate((at) => void (location.hash = at), at)
  await wait(+option('watch', 9000))
  await end()
  // Before the leap the old place is still on screen.
  const there = await page.evaluate(() => {
    const { x, z } = flashes.shots.at(-1).view
    flashes.pairs = []
    flashes.shots = flashes.shots.filter(({ view: v }) => v && Math.hypot(v.x - x, v.z - z) < 0.5)
    return flashes.shots.map(({ hour }) => hour)
  })
  for (const [n, hour] of there.entries())
    await page.evaluate(
      ([n, right, again]) => void flashes.pairs.push({ shot: flashes.shots[n], right, again }),
      [n, ...(await finished(hour, n > 0))],
    )
  await tell(name)
}
writeFileSync(join(out, 'flashes.json'), JSON.stringify(all, null, 1))
await context.close()
rmSync(profile, { recursive: true, force: true })
