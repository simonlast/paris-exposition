// What still gets better after somebody has arrived, and because of what.
//   node tools/proof/improves.mjs [--url=…] [--at='#5,60.0513,511.5421,1.62,293.6904,-8,0,-1,explore'] [--after=5]
//   [--mbits=100] [--switches='{"unheld":true}'] [--out=.test/improves]
// Opens the door, leaps there `after` seconds later on a line of so many megabits, and watches for 25 s. Then the
// same in a second visit, with all that the first one kept. Told for each half second: how much of the picture differs
// from the last one (share of dots off by more than 16 of 255, and `soft`, the share of cells that have less than 70 %
// of their fine detail), what came over the line by kind, what went to the card, and what is still asked for.
// Then for each thing that goes on by itself when it was last at work.
import { chromium } from 'playwright'
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { connect, createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const option = (name, or) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const url = option('url', 'https://simonlast.org/paris-exposition/'),
  at = option('at', '#5,60.0513,511.5421,1.62,293.6904,-8,0,-1,explore'),
  out = option('out', '.test/improves'),
  after = +option('after', 5),
  mbits = +option('mbits', 100),
  switches = JSON.parse(option('switches', '{}'))
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
const moments = [0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 24, 25]

// A line of so many megabits, as the other tools have it.
let free = 0
const line = createServer((from) => {
  from.once('data', (head) => {
    const text = head.toString('latin1')
    const [, host, port] = /^CONNECT ([^ :]+):(\d+)/.exec(text) ?? []
    const [, plain, plainPort = 80] = /^[A-Z]+ http:\/\/([^/: ]+):?(\d+)?/.exec(text) ?? []
    if (!host && !plain) return from.destroy()
    const to = connect(+(port ?? plainPort), host ?? plain, () =>
      host ? from.write('HTTP/1.1 200 OK\r\n\r\n') : to.write(head),
    )
    from.pipe(to)
    to.on('data', (bytes) => {
      const now = performance.now()
      free = Math.max(free, now) + (bytes.length * 8) / (mbits * 1000)
      if (free - now < 4) return from.write(bytes)
      to.pause()
      setTimeout(() => {
        from.write(bytes)
        to.resume()
      }, free - now)
    })
    to.on('end', () => setTimeout(() => from.end(), Math.max(0, free - performance.now()) + 5))
    from.on('error', () => to.destroy())
    to.on('error', () => from.destroy())
    from.on('close', () => to.destroy())
  })
  from.on('error', () => {})
})
await new Promise((done) => line.listen(0, '127.0.0.1', done))

const local = '/opt/pw-browsers/chromium',
  cloud = existsSync(local)
const profile = mkdtempSync(join(tmpdir(), 'improves-'))
mkdirSync(out, { recursive: true })

function watching(switches) {
  const none = () => {}
  window.renderProbe = {
    begin: none,
    end: none,
    frame: none,
    present: none,
    mark: none,
    asVisited: true,
    ...switches,
  }
  const seen = (window.seen = { from: Infinity, card: [], passes: [], shots: [], wanted: [] })
  const note = (what, bytes) => seen.card.push([performance.now(), what, bytes])
  const { writeBuffer, writeTexture, copyExternalImageToTexture } = GPUQueue.prototype
  const long = (data, size) => size ?? data.byteLength
  GPUQueue.prototype.writeBuffer = function (to, start, data, from, size) {
    if (to.size > 4e6)
      note(
        to.label ? 'shapes: ' + to.label : 'shapes',
        long(data, size && size * (data.BYTES_PER_ELEMENT ?? 1)),
      )
    return writeBuffer.apply(this, arguments)
  }
  const told = ({ texture, mipLevel = 0 }) =>
    `picture ${texture.width >> mipLevel}x${texture.height >> mipLevel} ${texture.format}`
  GPUQueue.prototype.writeTexture = function (to, data) {
    note(told(to), data.byteLength)
    return writeTexture.apply(this, arguments)
  }
  GPUQueue.prototype.copyExternalImageToTexture = function (from, to, size) {
    note(told(to), 4 * (size.width ?? size[0]) * (size.height ?? size[1] ?? 1))
    return copyExternalImageToTexture.apply(this, arguments)
  }
  for (const kind of ['beginRenderPass', 'beginComputePass']) {
    const begin = GPUCommandEncoder.prototype[kind]
    GPUCommandEncoder.prototype[kind] = function (what) {
      const view = what?.colorAttachments?.[0]?.view ?? what?.depthStencilAttachment?.view
      seen.passes.push([performance.now(), what?.label || view?.label || kind.slice(5)])
      return begin.apply(this, arguments)
    }
  }
  // Right after a picture was handed to the screen: later the canvas reads as black. A page at rest draws
  // nothing more, so the last one is kept, and it is the picture once nothing came for 40 ms.
  let latest, asked = false
  const give = (t) => {
    while (latest && seen.wanted.length && seen.wanted[0] <= t) {
      latest.used = true
      seen.shots.push({ s: (seen.wanted.shift() - seen.from) / 1000, dots: latest.dots, map: latest.map })
    }
  }
  const texture = GPUCanvasContext.prototype.getCurrentTexture
  GPUCanvasContext.prototype.getCurrentTexture = function () {
    const c = this.canvas
    if (!asked && c.width > 400 && seen.from < Infinity) {
      asked = true
      queueMicrotask(() => {
        asked = false
        const old = latest
        latest = { t: performance.now(), dots: c.width * c.height, map: createImageBitmap(c) }
        if (old && !old.used) void old.map.then((b) => b.close())
        give(latest.t)
      })
    }
    return texture.call(this)
  }
  const look = () => {
    requestAnimationFrame(look)
    if (latest && performance.now() - latest.t > 40) give(performance.now())
  }
  requestAnimationFrame(look)
}
/** In the page: compares all pictures with the last, and adds up what was at work. */
async function told(moments) {
  const { from, card, passes, shots } = window.seen
  const W = 1512,
    H = 982,
    cell = 16
  const greys = []
  for (const { map } of shots) {
    const x = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true })
    x.drawImage(await map, 0, 0, W, H)
    const { data } = x.getImageData(0, 0, W, H)
    greys.push(
      Float32Array.from(
        { length: W * H },
        (_, i) => 0.3 * data[4 * i] + 0.59 * data[4 * i + 1] + 0.11 * data[4 * i + 2],
      ),
    )
  }
  const fine = (g) => {
    const all = new Float32Array(Math.floor(W / cell) * Math.floor(H / cell))
    for (let y = 1; y < Math.floor(H / cell) * cell; y++)
      for (let x = 1; x < Math.floor(W / cell) * cell; x++)
        all[Math.floor(y / cell) * Math.floor(W / cell) + Math.floor(x / cell)] +=
          Math.abs(g[y * W + x] - g[y * W + x - 1]) + Math.abs(g[y * W + x] - g[y * W + x - W])
    return all
  }
  const end = greys.at(-1),
    sharp = fine(end)
  const pictures = shots.map(({ s, dots }, i) => {
    let off = 0
    for (let k = 0; k < end.length; k++) off += Math.abs(greys[i][k] - end[k]) > 16
    const now = fine(greys[i])
    let soft = 0
    now.forEach((v, k) => (soft += sharp[k] > 2 * cell * cell && v < 0.7 * sharp[k]))
    return {
      s,
      dots,
      off: +((100 * off) / end.length).toFixed(2),
      soft: +((100 * soft) / now.length).toFixed(2),
    }
  })
  const net = performance.getEntriesByType('resource').flatMap((e) => {
    if (e.responseEnd < from) return []
    const kind = /\.bin/.test(e.name)
      ? 'shapes'
      : /\.(webp|ktx2|jpg|png|avif)/.test(e.name)
        ? 'pictures'
        : /light/.test(e.name)
          ? 'light'
          : 'rest'
    return [[e.responseEnd, kind, e.encodedBodySize]]
  })
  const sum = (list, a, b) => {
    const all = {}
    for (const [t, what, bytes = 1] of list)
      if (t >= from + a * 1000 && t < from + b * 1000) all[what] = (all[what] ?? 0) + bytes / 1e6
    return Object.fromEntries(
      Object.entries(all)
        .map(([k, v]) => [k, +v.toFixed(1)])
        .filter(([, v]) => v),
    )
  }
  const big = (what) => (what.startsWith('picture') ? 'pictures' : 'shapes')
  const rows = pictures.map((one, i) => {
    const a = i ? pictures[i - 1].s : 0
    return {
      ...one,
      line: sum(net, a, one.s),
      card: sum(
        card.map(([t, w, b]) => [t, big(w), b]),
        a,
        one.s,
      ),
    }
  })
  const lasts = (list) => {
    const all = {}
    for (const [t, what, bytes = 0] of list) {
      if (t < from) continue
      const one = (all[what] ??= { first: +((t - from) / 1000).toFixed(2), last: 0, times: 0, MB: 0 })
      one.last = +((t - from) / 1000).toFixed(2)
      one.times++
      one.MB += bytes / 1e6
    }
    return Object.entries(all)
      .map(([what, one]) => ({ what, ...one, MB: +one.MB.toFixed(1) }))
      .sort((a, b) => a.last - b.last)
  }
  return {
    rows,
    asks: window.seen.asks,
    line: lasts(net),
    card: lasts(card),
    passes: lasts(passes),
    moments,
  }
}

for (const visit of ['first', 'later']) {
  const context = await chromium.launchPersistentContext(profile, {
    ...(cloud ? { executablePath: local } : { channel: 'chromium' }),
    args: cloud
      ? [
          '--enable-unsafe-webgpu',
          '--enable-features=Vulkan',
          '--use-webgpu-adapter=swiftshader',
          '--use-angle=swiftshader',
          '--enable-unsafe-swiftshader',
          '--disable-gpu-watchdog',
        ]
      : ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--disable-quic'],
    proxy: cloud
      ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' }
      : { server: `http://127.0.0.1:${line.address().port}`, bypass: '<-loopback>' },
    viewport: cloud ? { width: 504, height: 328 } : { width: 1512, height: 982 },
    deviceScaleFactor: cloud ? 1 : 2,
  })
  const page = context.pages()[0] ?? (await context.newPage())
  page.setDefaultTimeout(400000)
  page.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 200)))
  page.on('console', (m) => m.type() === 'error' && console.log('ERR', m.text().slice(0, 200)))
  await page.addInitScript(() => performance.setResourceTimingBufferSize(50000))
  await page.addInitScript(watching, switches)
  await page.goto(url, { waitUntil: 'commit' })
  await page.waitForSelector('#poster.ready', { state: 'attached' })
  await page.click('#poster', { force: true }).catch(() => {})
  await page.waitForSelector('#outlook', { state: 'detached' })
  await wait(after * 1000)
  await page.evaluate(
    async ({ at, moments }) => {
      const { seen } = window
      const from = (seen.from = performance.now())
      seen.wanted = moments.map((s) => from + 1000 * s)
      seen.asks = []
      location.hash = at
      while (performance.now() - from < 1000 * moments.at(-1) + 1500) {
        await new Promise((done) => setTimeout(done, 100))
        const { joined } = window.renderProbe
        const told = joined?.told?.(),
          queue = joined?.store?.()?.queue?.()
        seen.asks.push([
          +((performance.now() - from) / 1000).toFixed(1),
          told ? +((100 * told.rough) / told.seen).toFixed(1) : null,
          told ? +((100 * told.plain) / told.seen).toFixed(1) : null,
          queue ? queue.asked + queue.away + queue.came : null,
          joined?.shadeLacks?.() ? 1 : 0,
        ])
      }
    },
    { at, moments },
  )
  const all = await page.evaluate(told, moments)
  await page.screenshot({ path: `${out}/${visit}.png` })
  await context.close()
  writeFileSync(`${out}/${visit}.json`, JSON.stringify(all))
  console.log(`\n${visit} visit, ${after} s after the door, ${at}`)
  console.log(
    's, dots (million), off %, soft %, MB over the line, MB to the card, shapes wrong / plainly wrong % and still asked for',
  )
  for (const row of all.rows) {
    const now = all.asks.findLast(([s]) => s <= row.s) ?? []
    console.log(
      [
        row.s,
        (row.dots / 1e6).toFixed(1),
        row.off,
        row.soft,
        JSON.stringify(row.line),
        JSON.stringify(row.card),
        now.slice(1).join('/'),
      ].join('  '),
    )
  }
  console.log('Last at work (s): what, times, MB. What runs in every picture ends with the watching.')
  for (const list of ['line', 'card', 'passes'])
    console.log(
      ` ${list}: ` +
        all[list]
          .slice(-40)
          .map(({ what, last, times, MB }) => `${last} ${what} ${times}x${MB ? ` ${MB}` : ''}`)
          .join(' | '),
    )
}
line.close()
process.exit()
