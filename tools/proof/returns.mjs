// What holds a leap up, the first time and on a return: the file, unpacking, the card, or the page?
//   node returns.mjs --stretch=tools/proof/stretch.json [--url=…] [--only=A45549S,A45619S] > returns.txt
// --switches='{"untimed":true}' sets switches of renderProbe.
// Copy it into .test/ of a repo with Playwright. Visits all 20 places, then goes back to them. 3 minutes.
// Each line: ms after the leap | rough % | plain % | MB on the card | pieces asked, answered | MB before the card |
// mean ms a picture | longest. A place waits for the file until 'complete', for unpacking while answers lag behind,
// for the card while much lies before it, and for the page when none of these.
import { existsSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright'
const option = (name, or) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const url = option('url', 'https://simonlast.org/paris-exposition/').replace(/\/?$/, '/')
const only = option('only', '')
const all = JSON.parse(readFileSync(option('stretch', 'tools/proof/stretch.json'), 'utf8')).photographs
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(local) ? { executablePath: local } : { channel: 'chromium' }),
  args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--disable-quic'],
})
const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 })
page.on('pageerror', (e) => console.log('ERR', e.message))
page.on('console', (m) => m.type() === 'error' && console.log('ERR', m.text().slice(0, 200)))
await page.addInitScript((switches) => {
  window.renderProbe = { begin() {}, end() {}, frame() {}, present() {}, mark() {}, ...switches }
  const told = (window.leapNotes = { log: [], asked: 0, answered: 0, pictures: [] })
  const note = (...a) => told.log.push([performance.now(), a.join(' ')])
  const post = Worker.prototype.postMessage
  Worker.prototype.postMessage = function (m, ...rest) {
    if (m && typeof m === 'object') {
      if ('place' in m) note('file asked')
      if ('rush' in m) note('rush')
      if ('cut' in m || ('step' in m && 'shape' in m)) told.asked++
      if (!this.noted) {
        this.noted = true
        this.addEventListener('message', ({ data: d }) => {
          if (!d || typeof d !== 'object') return
          if ('complete' in d) note('complete')
          else if ('there' in d) note('all there')
          else if ('steps' in d) note('file begins')
          else if ('id' in d) told.answered++
        })
      }
    }
    return post.call(this, m, ...rest)
  }
  let last = 0
  const tick = (now) => {
    told.pictures.push(now - last)
    last = now
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}, JSON.parse(option('switches', '{}')))
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
await page.goto(url + '#0,0,-190,1.62,180,0,0', { waitUntil: 'commit' })
await page.waitForSelector('#poster.ready', { state: 'attached', timeout: 400_000 })
await page.click('#poster', { force: true }).catch(() => {})
await page.waitForSelector('#outlook', { state: 'detached', timeout: 300_000 })
await wait(5000)
const go = (o, ms) =>
  page.evaluate(
    async ({ o, ms }) => {
      const { joined } = window.renderProbe,
        store = joined.store(),
        notes = window.leapNotes
      const card = document.querySelector('canvas#view')
      const gl = card.getContext('webgl2')
      const behind = () => gl?.getExtension?.('MARQUETRY_card')?.behind?.()
      Object.assign(notes, { log: [], asked: 0, answered: 0, pictures: [] })
      const before = store.sent,
        t = performance.now()
      location.hash = '#' + [o.stop ?? 0, o.x, o.z, o.y, o.yaw, o.pitch, 1, -1, 'explore'].join(',')
      const line = []
      for (let next = 50; performance.now() - t < ms;) {
        await new Promise((done) => setTimeout(done, 10))
        const n = performance.now() - t
        if (n < next) continue
        next = n + (n < 2000 ? 90 : 490)
        const e = joined.told() ?? {}
        const some = notes.pictures.splice(0)
        line.push(
          [
            Math.round(n),
            ((100 * e.rough) / e.seen).toFixed(1),
            ((100 * e.plain) / e.seen).toFixed(1),
            Math.round((store.sent - before) / 1e6),
            `${notes.asked},${notes.answered}`,
            behind() === undefined ? '-' : Math.round(behind() / 1e6),
            Math.round(some.reduce((a, b) => a + b, 0) / (some.length || 1)),
            Math.round(Math.max(0, ...some)),
          ].join(' | '),
        )
      }
      return { log: notes.log.map(([at, what]) => `${Math.round(at - t)} ${what}`).join(', '), line, used: Math.round(store.used / 1e6) }
    },
    { o, ms },
  )
for (const round of ['first time', 'again'])
  for (const o of all) {
    const r = await go(o, round === 'again' ? 4000 : 5000)
    if (only && !only.split(',').includes(o.id)) continue
    console.log(`== ${o.id}, ${round}, store ${r.used} MB: ${r.log}\n   ` + r.line.join('\n   '))
  }
await browser.close()
