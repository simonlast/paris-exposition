// What a comparison waits for that is opened right after the door of a first visit, on a line of 100 Mbit/s.
//   copy into tools/proof, then: node tools/proof/afterDoorWho.mjs --url=https://... [A46160 A45530] [--mbits=100]
// Prints what the photograph waited for and until when, in seconds from the click, and what shared the
// line. All of it goes to .test/after-door-<photograph>.json.
//   --who also tells each second who asks the store for how many MB, and what the view still lacks.
//   --deaf=around,ahead,close,sun,mirror has these ask in vain from the click until the photograph shows.
import { chromium } from 'playwright'
import { createServer, connect } from 'node:net'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
const option = (name, value) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? value
const asked = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const ids = asked.length ? asked : ['A46160', 'A45530']
const site = option('url'), mbits = +option('mbits', 100)
const who = process.argv.includes('--who') || !!option('deaf'), deaf = (option('deaf') ?? '').split(',').filter(Boolean)
let brought = 0
const line = createServer((from) => {
  from.once('data', (head) => {
    const [, host, port] = /^CONNECT ([^ :]+):(\d+)/.exec(head) ?? []
    if (!host) return from.destroy()
    const to = connect(+port, host, () => from.write('HTTP/1.1 200 OK\r\n\r\n'))
    from.pipe(to)
    to.on('data', (bytes) => {
      brought += bytes.length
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
    for (const [one, other] of [
      [from, to],
      [to, from],
    ])
      one.on('error', () => other.destroy())
    from.on('close', () => to.destroy())
  })
  from.on('error', () => {})
})
let free = 0
await new Promise((done) => line.listen(0, '127.0.0.1', done))
const local = '/opt/pw-browsers/chromium'
mkdirSync('.test', { recursive: true })
for (const id of ids) {
  // A browser of its own each time, so that nothing is known from before.
  const browser = await chromium.launch({
    ...(existsSync(local) ? { executablePath: local } : { channel: 'chromium' }),
    args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--disable-quic'],
    proxy: { server: `http://127.0.0.1:${line.address().port}` },
  })
  const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 })
  page.setDefaultTimeout(120000)
  page.on('pageerror', (e) => console.error(e.message))
  await page.addInitScript(() => {
    const none = () => {}
    window.marks = []
    window.renderProbe = {
      begin: none, end: none, frame: none, present: none, asVisited: true,
      mark: (name) => window.marks.push([performance.now(), name]),
    }
  })
  const begun = Date.now(), requests = []
  const now = () => Date.now() - begun
  page.context().on('request', (q) => requests.push({ q, from: now() }))
  const ends = (q) => { const r = requests.find((r) => r.q === q); if (r) r.to = now() }
  page.context().on('requestfinished', ends)
  page.context().on('requestfailed', ends)
  await page.goto(site, { waitUntil: 'commit' })
  await page.waitForSelector('#poster.ready')
  await page.click('#poster')
  await page.waitForSelector('#outlook', { state: 'detached' })
  const door = now()
  await page.click('#archiveBtn')
  const tile = page.locator(`.tile[data-photo="${id}"]`)
  while (!(await tile.count())) {
    await page.locator('#credits').scrollIntoViewIfNeeded()
    await page.waitForTimeout(100)
  }
  await tile.scrollIntoViewIfNeeded()
  const click = now()
  const at = await page.evaluate(() => performance.now())
  if (who) await page.evaluate((deaf) => {
    const joined = window.renderProbe.joined, store = joined.store(), t0 = performance.now()
    const steps = new Map(), rows = (window.askedBy = { asks: [], told: [] })
    const ids = new Map()
    // The page asks through this object, so whoever listens here hears all of them.
    const ask = store.ask
    store.ask = (shape, step, by, name = 'view') => {
      if (!store.deaf.has(name)) {
        if (!ids.has(shape)) ids.set(shape, ids.size)
        const key = ids.get(shape) + ' ' + step
        let one = steps.get(key)
        if (!one && !shape.here?.[step]) steps.set(key, (one = { shape, step, at: performance.now() - t0, bytes: shape.bytes?.[step] ?? 0, by: {} }))
        if (one && !(one.by[name]?.[1] >= by)) one.by[name] = [one.by[name]?.[0] ?? performance.now() - t0, by]
      }
      return ask(shape, step, by, name)
    }
    for (const name of deaf) store.deaf.add(name)
    const shows = () => window.marks.some(([t, s]) => t > t0 && s === 'photograph shows')
    let open = false
    const timer = setInterval(() => {
      const t = performance.now() - t0
      for (const one of steps.values()) if (one.here === undefined && one.shape.here?.[one.step]) one.here = t
      const { rough, plain, seen, missed } = joined.told() ?? {}
      rows.told.push([Math.round(t), rough, plain, seen, missed, store.strain, store.sent])
      if (!open && shows()) {
        open = true
        for (const name of deaf) store.deaf.delete(name)
      }
      if (t > 25000) clearInterval(timer)
    }, 250)
    window.asksOver = () => ({ told: rows.told, asks: [...steps.values()].map(({ at, bytes, by, here }) => [Math.round(at), bytes, by, here && Math.round(here)]) })
  }, deaf)
  await tile.click()
  for (let i = 0; i < 150; i++) {
    await page.waitForTimeout(200)
    if (await page.evaluate((at) => marks.some(([t, s]) => t > at && s === 'photograph shows'), at)) break
  }
  await page.screenshot({ path: `.test/after-door-${id}${deaf.length ? '-deaf' : ''}.jpg`, quality: 92, type: 'jpeg' })
  await page.waitForTimeout(1500)
  const marks = (await page.evaluate(() => marks)).map(([t, s]) => [Math.round(t - at), s])
  const rows = []
  for (const { q, from, to } of requests) {
    const range = /bytes=(\d+)-(\d*)/.exec(q.headers().range ?? '')
    const long = to ? await q.response().then((r) => r?.headerValue('content-length')).catch(() => 0) : 0
    rows.push({ from: from - click, to: to && to - click, range: range?.[0], bytes: +(long ?? 0), url: q.url() })
  }
  const asks = who ? await page.evaluate(() => window.asksOver()) : undefined
  if (asks) {
    console.log('seconds: share that is too rough, MB sent; MB that came by whoever misses it most')
    for (let s = 0; s < 16; s++) {
      const told = asks.told.find(([t]) => t >= s * 1000), by = {}
      if (!told) break
      for (const [, bytes, names, here] of asks.asks) {
        if (!(here >= s * 1000 && here < (s + 1) * 1000)) continue
        const name = names.view ? 'view' : Object.entries(names).sort((a, b) => b[1][1] - a[1][1])[0]?.[0]
        by[name] = (by[name] ?? 0) + bytes / 1e6
      }
      console.log(s, (told[1] / told[3] || 0).toFixed(3), (told[6] / 1e6).toFixed(0), Object.entries(by).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', '))
    }
  }
  writeFileSync(`.test/after-door-${id}${deaf.length ? '-deaf' : ''}.json`, JSON.stringify({ site, id, door, click, marks, rows, asks }))
  console.log(`\n${id}: door ${door / 1000} s, click ${(click - door) / 1000} s after it`)
  for (const [t, s] of marks) if (/photograph/.test(s)) console.log((t / 1000).toFixed(1), s)
  console.log('on the line after the click, largest first: from, to, MB')
  const after = rows.filter((r) => !r.to || r.to > 0).sort((a, b) => b.bytes - a.bytes)
  for (const r of after.slice(0, 15))
    console.log((r.from / 1000).toFixed(1), r.to ? (r.to / 1000).toFixed(1) : 'never', (r.bytes / 1e6).toFixed(2), r.url.split('/').pop().slice(0, 50))
  await browser.close()
}
line.close()
process.exit(0)
