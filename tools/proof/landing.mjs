// What makes the first pictures after a jump late, the page or the card:
//   node tools/proof/landing.mjs --url=<a published version> [--at='grove:-96.4,348.84,1.62,316,-4'] [--out=.test/landing.json]
// Jumps from the entrance to each place three times. In the first the page alone is timed, picture by picture:
// how long after the last one it came, and how long the page worked for it, in the picture's own call and in
// timers and messages between two. Then the card's passes are timed, right after landing and a second later, and once
// more at rest. The timed card is slower than a visitor's, so compare its columns with each other only.
import { chromium } from 'playwright'
import { existsSync, writeFileSync } from 'node:fs'
import { installPasses } from './passes.js'

const option = (name, value) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? value
const url = option('url')
if (!url) throw Error('--url= is missing')
const places = process.argv.filter((a) => a.startsWith('--at=')).map((a) => a.slice(5).split(':'))
if (!places.length)
  places.push(['grove', '-96.4,348.84,1.62,316,-4'], ['moser', '183.6,-182.9,1.62,268,-6'])
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(local) ? { executablePath: local } : { channel: 'chromium' }),
  args: [
    '--enable-unsafe-webgpu',
    '--use-angle=metal',
    '--ignore-gpu-blocklist',
    '--enable-webgpu-developer-features',
  ],
})
const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 })
page.setDefaultTimeout(400000)
page.on('pageerror', (e) => console.error(e.message))
await page.addInitScript(installPasses)
await page.addInitScript(() => {
  // The page's own work since the last picture, in the calls of pictures and in all others.
  let drew = 0,
    other = 0,
    within = 0
  const timed = (call, picture) =>
    function (...a) {
      if (within++) {
        try {
          return call.apply(this, a)
        } finally {
          within--
        }
      }
      const from = performance.now()
      try {
        return call.apply(this, a)
      } finally {
        within--
        if (picture) drew += performance.now() - from
        else other += performance.now() - from
      }
    }
  const ask = window.requestAnimationFrame
  window.requestAnimationFrame = (call) => ask.call(window, timed(call, true))
  const later = window.setTimeout
  window.setTimeout = (call, ...a) =>
    later.call(window, typeof call === 'function' ? timed(call, false) : call, ...a)
  for (const of of [Worker, MessagePort]) {
    const heard = Object.getOwnPropertyDescriptor(of.prototype, 'onmessage')
    Object.defineProperty(of.prototype, 'onmessage', {
      ...heard,
      set(call) {
        heard.set.call(this, call && timed(call, false))
      },
    })
  }
  let picture = 0
  window.proofStage = () => String(picture)
  const count = () => {
    picture++
    ask.call(window, count)
  }
  ask.call(window, count)
  const next = () => new Promise((done) => ask.call(window, done))
  window.landingPage = async (hash, seconds) => {
    const rows = []
    await next()
    location.hash = hash
    let last = performance.now()
    const from = last
    drew = other = 0
    while (last - from < 1000 * seconds) {
      await next()
      const now = performance.now()
      rows.push([now - from, now - last, drew, other].map((v) => +v.toFixed(1)))
      drew = other = 0
      last = now
    }
    return rows
  }
  /** The card's time by pass, a picture on average, from so many seconds after a jump on. */
  window.landingCard = async (hash, after, pictures) => {
    if (hash) location.hash = hash
    await new Promise((done) => later.call(window, done, 1000 * after))
    const passes = await window.proofPasses(async () => {
      for (let i = 0; i < pictures; i++) await next()
    })
    // The list of passes ends at 2048, so it may be told of fewer.
    const told = new Set((passes ?? []).map(({ name }) => name.split(',')[0])).size
    const sums = {}
    for (const { name, own } of passes ?? []) {
      const called = name.replace(/^\d+, /, '')
      sums[called] = (sums[called] ?? 0) + own / told
    }
    return { sums, pictures: told }
  }
})
await page.goto(url, { waitUntil: 'commit' })
await page.waitForSelector('#poster.ready')
await page.click('#poster')
await page.waitForSelector('#outlook', { state: 'detached' })
await page.waitForTimeout(20000)
const home = '#0,0,150,1.62,180,3,0'
const goHome = () =>
  page.evaluate((hash) => {
    location.hash = hash
    return new Promise((done) => setTimeout(done, 12000))
  }, home)
const results = {}
for (const [name, at] of places) {
  const hash = `#0,${at},0`
  await goHome()
  const rows = await page.evaluate(([hash]) => window.landingPage(hash, 3), [hash])
  const many = rows.length,
    mean = (k) => (rows.reduce((sum, row) => sum + row[k], 0) / many).toFixed(1)
  console.log(
    `\n${name}: ${many} pictures in 3 s, ${((100 * rows.filter((r) => r[1] <= 33.4).length) / many).toFixed(0)} % within 33 ms, longest ${Math.max(...rows.map((r) => r[1]))}`,
  )
  console.log(`  a picture on average ${mean(1)} ms, page: drawing ${mean(2)}, all else ${mean(3)}`)
  console.log('  ms since the jump: gap (drawing + else)')
  console.log(
    '  ' +
      rows
        .map(([at, gap, drew, other]) => `${at | 0}: ${gap | 0} (${drew | 0}+${other | 0})`)
        .join('  '),
  )
  const card = {}
  for (const [when, after] of [
    ['landing', 0],
    ['1 s later', 1],
  ]) {
    await goHome()
    card[when] = await page.evaluate(
      ([hash, after]) => window.landingCard(hash, after, 25),
      [hash, after],
    )
  }
  await page.waitForTimeout(12000)
  card['at rest'] = await page.evaluate(() => window.landingCard('', 0, 25))
  const names = [...new Set(Object.values(card).flatMap(({ sums }) => Object.keys(sums)))]
  const of = (when, pass) => card[when].sums[pass] ?? 0
  names.sort((a, b) => of('landing', b) - of('at rest', b) - of('landing', a) + of('at rest', a))
  console.log('  card, ms a picture: ' + Object.keys(card).join(' | '))
  const total = (when) => Object.values(card[when].sums).reduce((a, b) => a + b, 0)
  console.log(
    `    all: ${Object.keys(card)
      .map((when) => total(when).toFixed(1))
      .join(' | ')}`,
  )
  for (const pass of names) {
    const all = Object.keys(card).map((when) => of(when, pass))
    if (Math.max(...all) >= 0.3) console.log(`    ${pass}: ${all.map((v) => v.toFixed(1)).join(' | ')}`)
  }
  results[name] = { rows, card }
}
writeFileSync(option('out', '.test/landing.json'), JSON.stringify(results))
await browser.close()
