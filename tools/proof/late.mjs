// What makes a picture late while one walks through a published site: the page's own drawing, other work that
// held the page when the picture was due, or the card? Walks as a visitor does and sorts every late picture.
//   node tools/proof/late.mjs --url=https://… [--gpu] [--ratio=2] [--only=Moser] [--out=.test/late]
// Without --gpu there is no card and nothing is drawn. That tries the script, its times mean nothing.
import { chromium } from 'playwright'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const option = (name, or) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const gpu = process.argv.includes('--gpu')
const url = option('url'),
  out = option('out', '.test/late')
if (!url) throw Error('--url= is missing')
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  headless: !gpu,
  ...(gpu ? { channel: 'chrome' } : {}),
  ...(existsSync(local) ? { executablePath: local } : {}),
  args: gpu
    ? ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--start-fullscreen']
    : [
        '--enable-unsafe-webgpu',
        '--enable-features=Vulkan',
        '--use-webgpu-adapter=swiftshader',
        '--use-angle=swiftshader',
        '--disable-gpu-watchdog',
        '--enable-unsafe-swiftshader',
      ],
  ...(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}),
})
mkdirSync(out, { recursive: true })
const page = await browser.newPage({
  viewport: { width: 1512, height: 982 },
  deviceScaleFactor: +option('ratio', 2),
})
page.on('pageerror', (e) => console.log(e.message))
if (!gpu) {
  const [pretend] = readFileSync('tools/pretend.js', 'utf8').split('// Nor does anyone')
  const none =
    "for (const name of ['writeTexture', 'copyExternalImageToTexture']) GPUQueue.prototype[name] = none"
  await page.addInitScript({
    content: `window.renderProbe={unseen:true,begin(){},end(){},frame(){},present(){},mark(){}};${pretend};${none}`,
  })
}
// Notes for each picture: when it was due, when the page began it, and when it was done with it.
await page.addInitScript(() => {
  const ask = window.requestAnimationFrame.bind(window),
    notes = (window.notes = [])
  window.requestAnimationFrame = (draw) =>
    ask((due) => {
      const began = performance.now()
      draw(due)
      const ended = performance.now()
      const last = notes.at(-1)
      if (last?.[0] === due) last[2] = ended
      else notes.push([due, began, ended])
    })
})
// Who did what, each millisecond, on the clock of the page.
const cdp = await page.context().newCDPSession(page)
await cdp.send('Profiler.enable')
await cdp.send('Profiler.setSamplingInterval', { interval: 1000 })
/** When the page was opened, on the clock of the profile. */
async function zeroOf() {
  const { metrics } = await cdp.send('Performance.getMetrics')
  return (
    1000 * metrics.find((m) => m.name === 'Timestamp').value -
    (await page.evaluate(() => performance.now()))
  )
}
await cdp.send('Performance.enable')
/** The work between two moments by who began it and who was at it, the longest first. */
function workOf({ nodes, samples, timeDeltas, startTime }) {
  const of = new Map(nodes.map((n) => [n.id, n]))
  for (const n of nodes) for (const child of n.children ?? []) of.get(child).parent = n
  const name = ({ callFrame: { functionName, url, lineNumber, columnNumber } }) =>
    `${functionName || '·'} ${url.split('/').pop()}:${lineNumber}:${columnNumber}`
  let at = startTime
  const did = samples.map((id, i) => {
    at += timeDeltas[i]
    const line = []
    for (let n = of.get(id); n?.parent; n = n.parent) line.unshift(name(n))
    return { at: at / 1000, line }
  })
  /** Milliseconds in each function together with all that it calls, the longest first. */
  const calls = (from, to) => {
    const sums = {}
    for (const { at, line } of did)
      if (at >= from && at < to && !/^\((idle|program)/.test(line[0]))
        for (const one of new Set(line)) sums[one] = (sums[one] ?? 0) + 1
    return Object.entries(sums).sort((a, b) => b[1] - a[1])
  }
  const between = (from, to) => {
    const sums = {}
    for (const { at, line } of did)
      if (at >= from && at < to && !/^\((idle|program)/.test(line[0])) {
        const key = [...line.slice(0, 3), ...(line.length > 3 ? [line.at(-1)] : [])].join(' > ')
        sums[key] = (sums[key] ?? 0) + 1
      }
    return Object.entries(sums).sort((a, b) => b[1] - a[1])
  }
  return { between, calls }
}
/** Seconds that each kind of process has worked since it began. The page's own holds its workers too. */
const whole = await browser.newBrowserCDPSession()
async function worked() {
  const { processInfo } = await whole.send('SystemInfo.getProcessInfo')
  const sums = {}
  for (const { type, cpuTime } of processInfo) sums[type] = (sums[type] ?? 0) + cpuTime
  return sums
}
const wait = (ms) => new Promise((done) => setTimeout(done, ms))

const ways = [
  // Name, x, z, yaw, the key held, and seconds to wait before it. Short waits meet a place that still arrives.
  ['entrance', 0, -190, 180, 'w', 10],
  ['bridge, arriving', 0, 60, 0, 'w', 0.3],
  ['bridge, there', 0, 60, 0, 'w', 10],
  ['Moser, arriving', 183.6, -190, 180, 'w', 0.3],
  ['Moser, there', 183.6, -190, 180, 'w', 10],
  ['avenue, arriving', 218, -116, 269, 'w', 0.3],
  ['avenue, there', 218, -116, 269, 'w', 10],
  // The first one again. If it takes less of the page's time now, what goes on behind the open door costs the rest.
  ['entrance, later', 0, -190, 180, 'w', 10],
]
await page.goto(url.replace(/\/?$/, '/') + '#0,0,400,1.62,180,0,0', { waitUntil: 'commit' })
await page.waitForSelector('#poster.ready', { state: 'attached', timeout: 300_000 })
await page.click('#poster', { force: true }).catch(() => {})
await page.waitForSelector('#outlook', { state: 'detached', timeout: 300_000 })
console.log('The fair is open')
await wait(10_000)
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1] ?? 0
const rows = [],
  kept = {},
  causes = {},
  usually = {}
for (const [name, x, z, yaw, key, before] of ways.filter(([name]) =>
  name.startsWith(option('only', '')),
)) {
  // A leap from far away, so that a place which should arrive does.
  if (name.endsWith('arriving') || name.startsWith('entrance')) {
    await page.evaluate(() => (location.hash = '#0,0,400,1.62,180,0,0'))
    await wait(6000)
  }
  await page.evaluate((h) => (location.hash = h), `#0,${x},${z},1.62,${yaw},0,0`)
  await wait(before * 1000)
  await page.evaluate(() => void (window.notes.length = 0))
  await cdp.send('Profiler.start')
  const sofar = await worked()
  await page.keyboard.down(key)
  await wait(6000)
  await page.keyboard.up(key)
  const then = await worked()
  const notes = (kept[name] = await page.evaluate(() => window.notes.splice(0)))
  if (new Set(notes.map(([due]) => due)).size < 30) throw Error('Hardly a picture was drawn')
  const { profile } = await cdp.send('Profiler.stop')
  const { between, calls } = workOf(profile)
  // The profile counts from when the machine started, the page from when it was opened.
  const zero = await zeroOf()
  const usual = middle(notes.map(([, began, ended]) => ended - began))
  if (usual < 0.5) throw Error('Nothing was drawn: did the fair open?')
  const row = { name, pictures: notes.length, 'usual drawing ms': +usual.toFixed(1), late: 0 }
  Object.assign(row, { 'drawing as usual, too long': 0, 'more in the drawing than usual': 0 })
  Object.assign(row, { 'page held by other work': 0, card: 0, 'worst ms': 0 })
  const blame = {}
  for (let i = 1; i < notes.length; i++) {
    const [due, began] = notes[i],
      [was, start, done] = notes[i - 1]
    const gap = due - was
    row['worst ms'] = Math.max(row['worst ms'], +gap.toFixed(1))
    // The profile itself holds the page as it begins.
    if (gap <= 20 || due - notes[0][0] < 500) continue
    row.late++
    for (const [who, ms] of between(zero + was, zero + due)) blame[who] = (blame[who] ?? 0) + ms
    // The picture before took the page past this one's turn, or something else did, or neither.
    const took = done - start
    // A long picture also makes the next one begin late, so its own length is looked at first.
    if (took > 14 && took > usual + 4) row['more in the drawing than usual']++
    else if (took > 14) row['drawing as usual, too long']++
    else if (start - was > 4 || began - due > 4) row['page held by other work']++
    else row.card++
  }
  // Every function in an ordinary picture, to hold a place that arrives against one that is there.
  const [first, last] = [zero + notes[0][0], zero + notes.at(-1)[2]]
  usually[name] = calls(first, last)
    .slice(0, 160)
    .map(([who, ms]) => [who, +(ms / notes.length).toFixed(3)])
  for (const type in then)
    row[`${type}, of one core`] = +((then[type] - (sofar[type] ?? 0)) / 6).toFixed(2)
  rows.push(row)
  const worst = Object.entries(blame)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
  causes[name] = worst
  console.log(name + ', in late pictures:')
  for (const [who, ms] of worst) console.log(String(ms).padStart(6) + ' ms  ' + who)
}
console.table(rows)
writeFileSync(join(out, 'late.json'), JSON.stringify({ rows, causes, usually, kept }))
await browser.close()
