// What a comparison waits for that is opened right after the door of a first visit, on a line of 100 Mbit/s.
//   copy into tools/proof, then: node tools/proof/afterDoor.mjs --url=https://... [A46160 A45530] [--mbits=100]
// Prints what the photograph waited for and until when, in seconds from the click, and what shared the
// line. All of it goes to .test/after-door-<photograph>.json.
import { chromium } from 'playwright'
import { createServer, connect } from 'node:net'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
const option = (name, value) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? value
const asked = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const ids = asked.length ? asked : ['A46160', 'A45530']
const site = option('url'), mbits = +option('mbits', 100)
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
  await tile.click()
  for (let i = 0; i < 150; i++) {
    await page.waitForTimeout(200)
    if (await page.evaluate((at) => marks.some(([t, s]) => t > at && s === 'photograph shows'), at)) break
  }
  await page.waitForTimeout(1500)
  const marks = (await page.evaluate(() => marks)).map(([t, s]) => [Math.round(t - at), s])
  const rows = []
  for (const { q, from, to } of requests) {
    const range = /bytes=(\d+)-(\d*)/.exec(q.headers().range ?? '')
    const long = to ? await q.response().then((r) => r?.headerValue('content-length')).catch(() => 0) : 0
    rows.push({ from: from - click, to: to && to - click, range: range?.[0], bytes: +(long ?? 0), url: q.url() })
  }
  writeFileSync(`.test/after-door-${id}.json`, JSON.stringify({ site, id, door, click, marks, rows }))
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
