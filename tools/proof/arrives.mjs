// What still changes to the eye after somebody has arrived, when, where in the picture, and what was at work then.
//   node tools/proof/arrives.mjs [--url=…] [--at='#5,60.0513,511.5421,1.62,293.6904,-8,0,-1,explore']
//   [--ways=open,again] [--mbits=100] [--switches='{}'] [--out=.test/arrives]
// `open` goes straight to that address, twice in one profile (a first and a later visit), and counts from the open
// door. `again` leaps there, waits 25 s, leaps 100 m off, waits 8 s and leaps back, so that all shapes are there: it
// counts from that last leap. Each writes stills (NAME-0.25.jpg …) and NAME-last.jpg, a map of the picture: blue
// where a cell was right within 1 s, green 2, yellow 4, orange 8, red later. Grey is what moves by itself.
// (From stretch/tools/improves.mjs, which only leaps.)
import { chromium } from 'playwright'
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { connect, createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const option = (name, or) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const url = option('url', 'https://simonlast.org/paris-exposition/'),
  at = option('at', '#5,60.0513,511.5421,1.62,293.6904,-8,0,-1,explore'),
  out = option('out', '.test/arrives'),
  mbits = +option('mbits', 100),
  switches = JSON.parse(option('switches', '{}'))
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
const moments = [0.25, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 23, 24, 25]
const ways = option('ways', 'open,again').split(',')

// A line of so many megabits, as the other tools have it.
let free = 0
// A plain server knows only paths, not whole addresses.
const own = (bytes) => {
  const text = bytes.toString('latin1')
  return /^[A-Z]+ http:\/\//.test(text)
    ? Buffer.from(text.replace(/^([A-Z]+) http:\/\/[^/ ]+/, '$1 '), 'latin1')
    : bytes
}
const line = createServer((from) => {
  from.once('data', (head) => {
    const text = head.toString('latin1')
    const [, host, port] = /^CONNECT ([^ :]+):(\d+)/.exec(text) ?? []
    const [, plain, plainPort = 80] = /^[A-Z]+ http:\/\/([^/: ]+):?(\d+)?/.exec(text) ?? []
    if (!host && !plain) return from.destroy()
    const to = connect(+(port ?? plainPort), host ?? plain, () =>
      host ? from.write('HTTP/1.1 200 OK\r\n\r\n') : to.write(own(head)),
    )
    if (host) from.pipe(to)
    else {
      from.on('data', (bytes) => to.write(own(bytes)))
      from.on('end', () => to.end())
    }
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
const profile = mkdtempSync(join(tmpdir(), 'arrives-'))
mkdirSync(out, { recursive: true })

function watching(switches) {
  const none = () => {}
  window.renderProbe = {
    begin: none,
    end: none,
    frame: none,
    present: none,
    mark: (what) => window.seen?.marks.push([performance.now(), what]),
    asVisited: true,
    ...switches,
  }
  const seen = (window.seen = { from: Infinity, card: [], passes: [], shots: [], wanted: [], marks: [] })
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
  // Only the picture just drawn can be read, right after it was handed to the card: a frame later it is blank.
  let drawn
  const take = GPUCanvasContext.prototype.getCurrentTexture,
    hand = GPUQueue.prototype.submit
  GPUCanvasContext.prototype.getCurrentTexture = function () {
    if (this.canvas.width > 400) drawn = this.canvas
    return take.apply(this, arguments)
  }
  GPUQueue.prototype.submit = function () {
    hand.apply(this, arguments)
    const t = performance.now(),
      c = drawn
    if (!c) return
    drawn = undefined
    if (seen.wanted.length && seen.wanted[0] <= t) {
      const when = seen.wanted.shift()
      seen.shots.push({ s: (when - seen.from) / 1000, dots: c.width * c.height, map: createImageBitmap(c) })
    }
  }
}
/** In the page: compares all pictures with the last, and adds up what was at work. */
async function told(moments) {
  const { from, card, passes, shots, marks } = window.seen
  const W = 1512,
    H = 982,
    cell = 16
  const greys = [],
    stills = []
  for (const { map } of shots) {
    const x = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true })
    x.drawImage(await map, 0, 0, W, H)
    const { data } = x.getImageData(0, 0, W, H)
    const blob = await x.canvas.convertToBlob({ type: 'image/jpeg', quality: 0.85 })
    const bytes = new Uint8Array(await blob.arrayBuffer())
    let text = ''
    for (let i = 0; i < bytes.length; i += 8192)
      text += String.fromCharCode(...bytes.subarray(i, i + 8192))
    stills.push(btoa(text))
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
  // The shade of each cell, apart from its detail.
  const wide = Math.floor(W / cell),
    high = Math.floor(H / cell)
  const shadeOf = (g) => {
    const all = new Float32Array(wide * high)
    for (let y = 0; y < high * cell; y++)
      for (let x = 0; x < wide * cell; x++)
        all[Math.floor(y / cell) * wide + Math.floor(x / cell)] += g[y * W + x] / cell ** 2
    return all
  }
  const shadeEnd = shadeOf(end)
  // What goes on moving at the very end, seconds after anything could still arrive: leaves, water, clouds.
  const restless = new Uint8Array(wide * high)
  for (const i of [-3, -2]) {
    const shade = shadeOf(greys.at(i)),
      detail = fine(greys.at(i))
    restless.forEach((_, k) => {
      if (
        Math.abs(shade[k] - shadeEnd[k]) > 2 ||
        Math.abs(detail[k] - sharp[k]) > 0.2 * sharp[k] + cell * cell
      )
        restless[k] = 1
    })
  }
  const lastOff = new Float32Array(wide * high)
  const pictures = shots.map(({ s, dots }, i) => {
    let off = 0
    for (let k = 0; k < end.length; k++) off += Math.abs(greys[i][k] - end[k]) > 16
    const now = fine(greys[i])
    let soft = 0
    let shaded = 0
    const shade = shadeOf(greys[i])
    now.forEach((v, k) => {
      if (restless[k]) return
      const blurs = sharp[k] > 2 * cell * cell && v < 0.7 * sharp[k],
        darker = Math.abs(shade[k] - shadeEnd[k]) > 4
      soft += blurs
      shaded += darker
      if (blurs || darker) lastOff[k] = s
    })
    return {
      s,
      dots,
      off: +((100 * off) / end.length).toFixed(2),
      soft: +((100 * soft) / now.length).toFixed(2),
      shaded: +((100 * shaded) / now.length).toFixed(2),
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
  const map = new OffscreenCanvas(W, H).getContext('2d')
  map.drawImage(await shots.at(-1).map, 0, 0, W, H)
  lastOff.forEach((s, k) => {
    const colour = restless[k]
      ? 'rgba(128,128,128,.6)'
      : s <= 1
        ? 'rgba(0,60,255,.25)'
        : s <= 2
          ? 'rgba(0,200,0,.5)'
          : s <= 4
            ? 'rgba(255,240,0,.6)'
            : s <= 8
              ? 'rgba(255,140,0,.65)'
              : 'rgba(255,0,0,.65)'
    map.fillStyle = colour
    map.fillRect((k % wide) * cell, Math.floor(k / wide) * cell, cell, cell)
  })
  const drawn = new Uint8Array(
    await (await map.canvas.convertToBlob({ type: 'image/jpeg', quality: 0.85 })).arrayBuffer(),
  )
  let last = ''
  for (let i = 0; i < drawn.length; i += 8192)
    last += String.fromCharCode(...drawn.subarray(i, i + 8192))
  return {
    stills,
    last: btoa(last),
    restless: +((100 * restless.reduce((a, b) => a + b, 0)) / restless.length).toFixed(1),
    marks: marks.map(([t, what]) => [+((t - from) / 1000).toFixed(2), what]),
    rows,
    asks: window.seen.asks,
    line: lasts(net),
    card: lasts(card),
    passes: lasts(passes),
    moments,
  }
}

const visits = ways.flatMap((way) => (way === 'open' ? ['first', 'later'] : [way]))
for (const visit of visits) {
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
  const straight = visit !== 'again'
  await page.goto(url + (straight ? at : ''), { waitUntil: 'commit' })
  await page.waitForSelector('#poster.ready', { state: 'attached' })
  await page.click('#poster', { force: true }).catch(() => {})
  await page.waitForSelector('#outlook', { state: 'detached' })
  const leap = (hash) => page.evaluate((hash) => void (location.hash = hash), hash)
  if (!straight) {
    await wait(5000)
    await leap(at)
    await wait(25000)
    const away = at.slice(1).split(',')
    away[2] = +away[2] + (+away[2] > 0 ? -100 : 100)
    await leap('#' + away.join(','))
    await wait(8000)
  }
  await page.evaluate(
    async ({ at, moments, straight }) => {
      const { seen } = window
      const from = (seen.from = performance.now())
      seen.wanted = moments.map((s) => from + 1000 * s)
      seen.asks = []
      if (!straight) location.hash = at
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
    { at, moments, straight },
  )
  const all = await page.evaluate(told, moments)
  await page.screenshot({ path: `${out}/${visit}.png` })
  await context.close()
  all.stills.forEach((still, i) =>
    writeFileSync(`${out}/${visit}-${all.rows[i].s}.jpg`, Buffer.from(still, 'base64')),
  )
  writeFileSync(`${out}/${visit}-last.jpg`, Buffer.from(all.last, 'base64'))
  delete all.stills
  delete all.last
  writeFileSync(`${out}/${visit}.json`, JSON.stringify(all))
  console.log(`\n${visit}, ${at}, ${all.restless} % of the picture moves by itself`)
  console.log(all.marks.map(([s, what]) => `${s} ${what}`).join(' | '))
  console.log(
    's, dots (million), off %, soft %, other shade %, MB over the line, MB to the card, shapes wrong / plainly wrong % and still asked for',
  )
  for (const row of all.rows) {
    const now = all.asks.findLast(([s]) => s <= row.s) ?? []
    console.log(
      [
        row.s,
        (row.dots / 1e6).toFixed(1),
        row.off,
        row.soft,
        row.shaded,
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
