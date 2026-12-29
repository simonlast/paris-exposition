// How much of a jump is for the sun: the same jumps with and without what the sun's crisp shadows ask for. That is
// the most that shadows stored ahead could win. Works on any build since 55.57, without switches in it.
//   run from a copy of the repository (for playwright): node sunless.mjs --url=http://… [moser esplanade light]
//   [--after=5,15] [--rounds=2] [--ways=as-is,sunless]
// Everything goes to .test/sunless. `shade` in the last line is when the sun last lacked something.
import { chromium } from 'playwright'
import { createServer, connect } from 'node:net'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'

const option = (name, or) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const url = option('url', '').replace(/\/?$/, '/')
const mbits = +option('mbits', 100)
// x, z, height, yaw, pitch.
const spots = {
  moser: [183.6, -182.9, 1.62, 268, -6],
  esplanade: [-0.48, 278.19, 2.03, 210.9, 0],
  light: [0, 97, 2, -134, 0],
}
const asked = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const places = asked.length ? asked : Object.keys(spots)
const hashOf = ([x, z, y, yaw, pitch]) => `#0,${x},${z},${y},${yaw},${pitch},1,-1,explore`
const wait = (ms) => new Promise((done) => setTimeout(done, ms))

// A line of so many megabits, as proof's other tools have it.
let brought = 0,
  free = 0
const slowed = (bytes) => {
  const now = performance.now()
  free = Math.max(free, now) + (bytes * 8) / (mbits * 1000)
  brought += bytes
  return free - now
}
const line = createServer((from) => {
  from.once('data', (head) => {
    const text = head.toString('latin1')
    const [, host, port] = /^CONNECT ([^ :]+):(\d+)/.exec(text) ?? []
    // Plain http, as a server on this machine has.
    const [, plain, at = 80] = /^[A-Z]+ http:\/\/([^/: ]+):?(\d+)?/.exec(text) ?? []
    if (!host && !plain) return from.destroy()
    const to = connect(+(port ?? at), host ?? plain, () =>
      host ? from.write('HTTP/1.1 200 OK\r\n\r\n') : to.write(head),
    )
    from.pipe(to)
    to.on('data', (bytes) => {
      const late = slowed(bytes.length)
      if (late < 4) return from.write(bytes)
      to.pause()
      setTimeout(() => {
        from.write(bytes)
        to.resume()
      }, late)
    })
    to.on('end', () => setTimeout(() => from.end(), Math.max(0, free - performance.now()) + 5))
    from.on('error', () => to.destroy())
    to.on('error', () => from.destroy())
    from.on('close', () => to.destroy())
  })
  from.on('error', () => {})
})
await new Promise((done) => line.listen(0, '127.0.0.1', done))

// Without a card it only shows that these steps run, in a small picture.
const local = '/opt/pw-browsers/chromium',
  cloud = existsSync(local)
async function open(switches, slow) {
  const browser = await chromium.launch({
    ...(cloud ? { executablePath: local } : { channel: 'chromium' }),
    args: cloud
      ? [
          ...['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader'],
          ...['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'],
        ]
      : ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--disable-quic'],
    ...(cloud && { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } }),
    ...(slow &&
      !cloud && {
        proxy: { server: `http://127.0.0.1:${line.address().port}`, bypass: '<-loopback>' },
      }),
  })
  const page = await browser.newPage({
    viewport: cloud ? { width: 504, height: 328 } : { width: 1512, height: 982 },
    deviceScaleFactor: cloud ? 1 : 2,
  })
  page.setDefaultTimeout(300000)
  page.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300)))
  await page.addInitScript(
    ({ switches }) => {
      const none = () => {}
      window.renderProbe = {
        ...{ begin: none, end: none, frame: none, present: none, mark: none, asVisited: true },
        ...switches,
      }
    },
    { switches },
  )
  await page.goto(url + '#0,0,-190,1.62,180,0,0', { waitUntil: 'commit' })
  await page.waitForSelector('#poster.ready', { state: 'attached' })
  await page.click('#poster', { force: true }).catch(() => {})
  await page.waitForSelector('#outlook', { state: 'detached' })
  return { browser, page }
}

async function jump(place, way, round, after) {
  const { browser, page } = await open(cloud ? { queued: 0 } : {}, true)
  await page.waitForTimeout(after * 1000)
  await page.evaluate(
    ({ hash, sunless, long }) => {
      const { joined } = window.renderProbe,
        store = joined.store()
      store.counts = {}
      if (sunless) for (const who of ['sun', 'cast', 'map in parts']) store.deaf.add(who)
      const rows = (window.rows = []),
        begun = performance.now()
      let last = begun,
        longest = 0,
        pictures = 0,
        late = 0
      const tick = (now) => {
        const took = now - last
        last = now
        pictures++
        longest = Math.max(longest, took)
        if (took > 20) late++
        const ms = now - begun
        if (ms - (rows.at(-1)?.ms ?? -Infinity) >= 100) {
          const { rough = 0, plain = 0, seen = 0, missed = 0 } = joined.told() ?? {}
          rows.push({
            ms: Math.round(ms),
            ...{ rough, plain, seen, missed },
            shade: +(joined.shadeLacks?.() ?? store.brings?.('sun') ?? 0),
            ...{ longest: Math.round(longest), pictures, late },
            queue: store.queue(),
            ...store.waiting?.(),
            sent: Object.fromEntries(
              Object.entries(store.counts).map(([who, { sent }]) => [who, +(sent / 1e6).toFixed(1)]),
            ),
            gone: store.forgotten,
            strain: +store.strain.toFixed(2),
            wide: +store.wide.toFixed(1),
          })
          longest = pictures = late = 0
        }
        if (ms < long) requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
      location.hash = hash
    },
    { hash: hashOf(spots[place]), sunless: way === 'sunless', long: +option('long', 26000) },
  )
  const from = performance.now(),
    first = brought,
    onLine = []
  const clock = setInterval(
    () => onLine.push([Math.round(performance.now() - from), brought - first]),
    100,
  )
  for (const at of [1000, 3000, 5000]) {
    await wait(Math.max(0, at - (performance.now() - from)))
    await page.screenshot({
      path: `.test/sunless/${place}-${way}${after}-${round}-${at / 1000}s.jpg`,
      type: 'jpeg',
      quality: 92,
    })
  }
  await wait(+option('long', 26000) + 300 - (performance.now() - from))
  clearInterval(clock)
  const rows = await page.evaluate(() => window.rows)
  await browser.close()
  writeFileSync(`.test/sunless/${place}-${way}${after}-${round}.json`, JSON.stringify({ rows, onLine }))
  // Since when fewer than one in 500 pieces in view were too rough, and none came back.
  const since = (is) => {
    const bad = rows.findLastIndex((row) => !row.seen || !is(row))
    return bad === rows.length - 1 ? '-' : (rows[bad + 1].ms / 1000).toFixed(1)
  }
  const lineAt = (ms) => onLine.findLast(([at]) => at <= ms)?.[1] ?? 0
  // What the picture waits for in each tenth of a second in which it is unfinished.
  const why = { line: 0, readers: 0, card: 0, order: 0 }
  for (const [i, row] of rows.entries()) {
    if (!i || row.rough <= 0.002 * row.seen) continue
    const { ms, queue } = row,
      took = ms - rows[i - 1].ms
    const mbit = ((lineAt(ms) - lineAt(ms - 300)) * 8) / 3e5
    const eye = (row.waits?.eye ?? 0) + (row.comes?.eye ?? 0)
    why[
      row.waits && !eye && !queue.came
        ? 'order'
        : mbit > 0.8 * mbits
          ? 'line'
          : queue.came > 20
            ? 'card'
            : 'readers'
    ] += took / 1000
  }
  const end = rows.at(-1)
  console.log(
    `${place} ${way} ${after} s after the door, ${round}: nothing plain after ${since((r) => r.plain <= 0.002 * r.seen)} s, nothing rough after ${since((r) => r.rough <= 0.002 * r.seen)} s, shade whole after ${since((r) => !r.shade)} s, ` +
      `${(first / 1e6).toFixed(0)} MB before the jump, ${(lineAt(1e9) / 1e6).toFixed(0)} after it (${[1, 3, 5, 10].map((s) => (lineAt(1000 * s) / 1e6).toFixed(0)).join(', ')} at 1, 3, 5, 10 s), ` +
      `to the card ${JSON.stringify(end.sent)}, seconds waited for ${JSON.stringify(Object.fromEntries(Object.entries(why).map(([k, v]) => [k, +v.toFixed(1)])))}, ` +
      `pictures over 20 ms ${rows.reduce((sum, r) => sum + r.late, 0)}, longest ${Math.max(...rows.map((r) => r.longest))} ms`,
  )
}

{
  mkdirSync('.test/sunless', { recursive: true })
  for (let round = 1; round <= +option('rounds', 2); round++)
    for (const place of places)
      for (const way of option('ways', 'as-is,sunless').split(','))
        for (const after of option('after', '5').split(',')) await jump(place, way, round, +after)
}
line.close()
process.exit()
