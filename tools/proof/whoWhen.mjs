// Who gets the line after a jump, second by second, and how rough the eye's picture still is.
//   node who-when.mjs [--url=…] [--after=4000] [--to=0,183.6,-182.9,1.62,268,-6,1,-1,explore] [--long=25000] [--switches='{"together":true}'] [--stills=folder]
// Copy it into .test/ of a repo with Playwright, as returns.mjs. One visit, 45 seconds.
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
const option = (name, or) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const url = option('url', 'https://simonlast.org/paris-exposition/').replace(/\/?$/, '/')
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(local) ? { executablePath: local } : { channel: 'chromium' }),
  args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--disable-quic'],
})
const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 })
page.on('pageerror', (e) => console.log('ERR', e.message))
await page.addInitScript((switches) => {
  window.renderProbe = { begin() {}, end() {}, frame() {}, present() {}, mark() {}, ...switches }
}, JSON.parse(option('switches', '{}')))
await page.goto(url + '#0,0,-190,1.62,180,0,0', { waitUntil: 'commit' })
await page.waitForSelector('#poster.ready', { state: 'attached', timeout: 400_000 })
await page.click('#poster', { force: true }).catch(() => {})
await page.waitForSelector('#outlook', { state: 'detached', timeout: 300_000 })
await page.waitForTimeout(+option('after', 4000))
const long = +option('long', 25000)
const log = page.evaluate(
  async ({ to, long }) => {
    const { joined } = window.renderProbe,
      store = joined.store(),
      log = []
    store.counts = {}
    location.hash = '#' + to
    const t = performance.now()
    for (let next = 0; performance.now() - t < long;) {
      await new Promise((done) => setTimeout(done, 20))
      const n = performance.now() - t
      if (n < next) continue
      next = n + (n < 5000 ? 480 : 980)
      const e = joined.told() ?? {}
      const sent = Object.entries(store.counts).map(([who, { sent }]) => `${who} ${Math.round(sent / 1e6)}`)
      const q = store.queue()
      log.push(
        `${(n / 1000).toFixed(1)} s | rough ${((100 * e.rough) / e.seen).toFixed(1)} % | plain ${((100 * e.plain) / e.seen).toFixed(1)} % | MB ${sent.join(', ')} | asked ${q.asked}, on the line ${q.away} | picture ${e.frame} missed ${e.missed} | given up ${store.forgotten} | strain ${store.strain.toFixed(2)} wide ${store.wide?.toFixed(1)} around ${Math.round((store.around ?? 0) / 1e6)} | ${store.waiting ? JSON.stringify(store.waiting()) : ''}`,
      )
    }
    return log
  },
  { to: option('to', '0,183.6,-182.9,1.62,268,-6,1,-1,explore'), long },
)
const folder = option('stills', '')
if (folder)
  for (const [i, wait] of [1000, 2000, 2000, 5000].entries()) {
    await page.waitForTimeout(wait)
    await page.screenshot({ path: `${folder}/${['1s', '3s', '5s', '10s'][i]}.jpg`, type: 'jpeg', quality: 92 })
  }
console.log((await log).join('\n'))
await browser.close()
