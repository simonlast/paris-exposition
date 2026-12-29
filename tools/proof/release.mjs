// Whether a version may go live, beside the one that is. One command that runs by itself and ends in YES or NO.
//   npm run check:release -- --made=<folder of a build, or address> --live=<the same for the live version>
//        [--only=visits,film,pace] [--places=gate,moser] [--out=.test/release] [--size=1512x982] [--ratio=2]
// 1. visits: new visitors and reloads in a row. No fault, no stop, one can walk, the door opens as soon as live.
// 2. film: a walk and leaps, each picture beside the finished one from the same spot (flashes.mjs). What vanishes, or changes
//    its shape, shadow or light counts, and what only lacks sharpness doesn't. Its worst moments lie in <out>/film.
// 3. pace: the pictures really drawn while one walks, turns and flies, in turns: made, live, live, made.
// 4. memory: the peak of all the browser's programs together, read in those visits.
// Before and after it all it looks whether the page runs at full speed, as a locked screen spoils every number.
// Ends with 0 for yes, 1 for no and 2 when nothing can be said. What the numbers mean: docs/release-check.md
import { chromium } from 'playwright'
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as judge from './verdict.js'

const option = (name, or) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const parts = option('only', 'visits,film,pace').split(',')
const some = option('places')?.split(',')
const out = option('out', '.test/release')
const [width, height] = option('size', '1512x982').split('x').map(Number)
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
const asked = {
  made: option('made', 'dist'),
  live: option('live', 'https://simonlast.org/paris-exposition/'),
}
mkdirSync(join(out, 'film'), { recursive: true })

const servers = []
async function served(where) {
  if (/^https?:/.test(where)) return where
  if (!existsSync(join(where, 'index.html'))) throw Error(`${where} holds no build`)
  const { preview } = await import('vite')
  const one = await preview({
    configFile: false,
    build: { outDir: where },
    preview: { port: 0 },
    logLevel: 'error',
  })
  servers.push(one)
  return one.resolvedUrls.local[0]
}
const sites = { made: await served(asked.made), live: await served(asked.live) }

const local = '/opt/pw-browsers/chromium',
  software = existsSync(local)
// Waits so many times as long, for a slow computer or a test.
const speed = +option('patience', 1)
const browsers = new Set(),
  children = new Set()
/** A new visitor in a browser of their own, whose cache is empty. */
async function visitor(which) {
  const home = mkdtempSync(join(tmpdir(), 'release-'))
  const context = await chromium.launchPersistentContext(home, {
    ...(software ? { executablePath: local } : { channel: 'chromium' }),
    viewport: { width, height },
    deviceScaleFactor: +option('ratio', 2),
    // Playwright adds the switches that keep a covered window at full speed.
    args: [
      '--enable-unsafe-webgpu',
      '--ignore-gpu-blocklist',
      ...(software ? [] : ['--use-angle=metal']),
    ],
  })
  const page = context.pages()[0] ?? (await context.newPage())
  page.setDefaultTimeout(180_000)
  await page.addInitScript({ path: join(import.meta.dirname, 'releasePage.js') })
  const one = { which, home, context, page, faults: [], leaves: false, turns: 0 }
  const fault = (text) => one.faults.length < 20 && one.faults.push(text.slice(0, 300))
  page.on('crash', () => fault('the page crashed'))
  page.on('pageerror', (e) => fault(e.message))
  page.on('console', (m) => {
    // A file that is missing is told by the server's answer, with its name.
    if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) fault(m.text())
    else if (m.type() === 'warning' && /webgpu|gpu|destroyed|invalid|lost/i.test(m.text()))
      fault(m.text())
  })
  page.on(
    'response',
    (r) => r.status() >= 400 && !/favicon/.test(r.url()) && fault(`${r.status()} for ${r.url()}`),
  )
  page.on('framenavigated', (f) => {
    if (f !== page.mainFrame() || one.leaves || new URL(f.url()).hash) return
    if (++one.turns > 1) fault('the page started again by itself')
  })
  browsers.add(one)
  one.close = async () => {
    browsers.delete(one)
    await context.close().catch(() => {})
    rmSync(home, { recursive: true, force: true, maxRetries: 5 })
  }
  return one
}
const pose = (page) => page.evaluate(() => ({ ...release.view }))
/** Opens the page or loads it anew, goes in and tells when. */
async function enters(one, again) {
  const { page } = one
  const begun = performance.now()
  const since = () => (performance.now() - begun) / 1000
  one.faults.length = one.turns = 0
  const told = { door: NaN, shown: NaN }
  try {
    if (again) await page.reload({ waitUntil: 'commit' })
    else await page.goto(sites[one.which], { waitUntil: 'commit' })
    // An error text takes the place of the poster.
    const refused = page.waitForFunction(() => {
      const text = document.querySelector('#load')
      return document.querySelector('#poster.gone') && text && !text.hidden && text.textContent
    })
    refused.catch(() => {})
    const stops = refused.then(async (text) => {
      throw Error(`the page says: ${await text.jsonValue()}`)
    })
    stops.catch(() => {})
    await Promise.race([page.waitForSelector('#poster.ready'), stops])
    told.door = since()
    // A page loaded anew goes in by itself, so there may be nothing left to press.
    await page.click('#poster', { force: true, timeout: 3000 }).catch(() => {})
    await Promise.race([page.waitForSelector('#outlook', { state: 'detached' }), stops])
    told.shown = since()
  } catch (e) {
    one.faults.push(e.message.split('\n')[0])
  }
  return told
}

// How the page's clock compares with this program's. The same work in both, best of five.
const work = () => {
  let best = Infinity
  for (let n = 0; n < 5; n++) {
    const from = performance.now()
    let v = 1
    for (let i = 1; i < 3e7; i++) v = (v * 16807 + i) % 2147483647
    best = Math.min(best, performance.now() - from + (v === 0 ? 1 : 0))
  }
  return best
}
async function rightSetting() {
  const one = await visitor('made')
  try {
    await one.page.goto('about:blank')
    // The system slows a covered window only after a few seconds.
    await wait(4000)
    const here = work()
    const page = await one.page.evaluate(`(${work})()`)
    const pictures = await one.page.evaluate(async () => {
      const from = performance.now()
      for (let i = 0; i < 90; i++) await new Promise(requestAnimationFrame)
      return 90_000 / (performance.now() - from)
    })
    const hidden = await one.page.evaluate(() => document.hidden)
    return { page, here, pictures, hidden }
  } finally {
    await one.close()
  }
}

/** The peak of memory so far, in GB: the browser's programs, each with its own peak where the system keeps it. */
function peak(home) {
  const list = execFileSync('ps', ['-axo', 'pid=,ppid=,rss=,command='], {
    encoding: 'utf8',
    maxBuffer: 1e8,
  })
    .split('\n')
    .map((line) => /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(.*)/.exec(line))
    .filter(Boolean)
    .map(([, pid, parent, kB, command]) => ({ pid, parent, GB: kB / 1048576, command }))
  const ours = new Set(list.filter(({ command }) => command.includes(home)).map(({ pid }) => pid))
  for (let more = true; more;) {
    more = false
    for (const { pid, parent } of list) if (ours.has(parent) && !ours.has(pid)) more = !!ours.add(pid)
  }
  let sum = 0
  for (const { pid, GB } of list.filter(({ pid }) => ours.has(pid))) {
    let own = GB
    if (process.platform === 'darwin')
      try {
        const told = execFileSync('footprint', ['-f', 'bytes', '-p', pid], {
          encoding: 'utf8',
          timeout: 20_000,
        })
        const bytes = /phys_footprint_peak:\s*(\d+)/.exec(told)?.[1]
        if (bytes) own = bytes / 2 ** 30
      } catch {
        // It ended meanwhile.
      }
    sum += own
  }
  return sum
}

const results = { asked, at: new Date().toISOString(), size: [width, height] }
const no = []
const keep = () => writeFileSync(join(out, 'results.json'), JSON.stringify({ ...results, no }, null, 1))
const tell = (text) => console.log(`${new Date().toISOString().slice(11, 19)}  ${text}`)
async function look(when) {
  const told = await rightSetting()
  const wrong = judge.setting(told)
  results[`setting ${when}`] = { ...told, wrong }
  keep()
  if (!wrong.length) return
  console.log(`NOTHING CAN BE SAID: ${wrong.join(', ')}`)
  await end(2)
}
async function end(code) {
  for (const one of children) one.kill()
  for (const one of browsers) await one.close()
  for (const one of servers) await new Promise((done) => one.httpServer.close(done) ?? done())
  process.exit(code)
}
process.on('SIGINT', () => end(2))

// 1. Visits. New visitors take turns, and each loads the page twice more.
const visits = { made: [], live: [] }
async function visit(one, kind) {
  const told = { kind, ...(await enters(one, kind === 'reload')), faults: [], dark: false, walked: 0 }
  if (!one.faults.length) {
    const { page } = one
    const from = await pose(page)
    await page.keyboard.down('w')
    await wait(2000 * speed)
    await page.keyboard.up('w')
    const to = await pose(page)
    told.walked = Math.hypot(to.x - from.x, to.z - from.z) || 0
    await wait(4000 * speed)
    told.dark = await dark(page)
  }
  told.faults = [...one.faults]
  visits[one.which].push(told)
  tell(
    `${one.which} ${kind}: door ${told.door.toFixed(1)} s, scene ${told.shown.toFixed(1)} s, walked ${told.walked.toFixed(1)} m${told.faults.length ? ', ' + told.faults[0] : ''}`,
  )
}
const helper = await chromium.launch(software ? { executablePath: local } : { channel: 'chromium' })
const desk = await helper.newPage()
async function dark(page) {
  const data = (await page.screenshot({ type: 'jpeg', quality: 60 })).toString('base64')
  return desk.evaluate(async (data) => {
    const image = await createImageBitmap(await (await fetch('data:image/jpeg;base64,' + data)).blob())
    const c = new OffscreenCanvas(48, 32).getContext('2d')
    c.drawImage(image, 0, 0, 48, 32)
    const all = [...c.getImageData(0, 0, 48, 32).data].filter((_, i) => i % 4 === 1)
    const mean = all.reduce((n, v) => n + v, 0) / all.length
    return mean < 25 || Math.max(...all) - Math.min(...all) < 25
  }, data)
}

// 2. Film, by flashes.mjs. The live version is filmed once and remembered, as long as it stays the same.
async function filmed(which) {
  const site = sites[which]
  const tool = join(import.meta.dirname, 'flashes.mjs')
  // Films compare only if the same tool made them.
  const version = createHash('sha256')
    .update(await (await fetch(site)).text())
    .update(readFileSync(tool))
    .digest('hex')
    .slice(0, 12)
  const folder = join(out, 'film', which === 'live' ? `live ${version}` : 'made')
  const file = join(folder, 'flashes.json')
  if (which === 'live' && existsSync(file)) return JSON.parse(readFileSync(file))
  rmSync(folder, { recursive: true, force: true })
  const child = spawn(process.execPath, [tool, `--url=${site}`, `--out=${folder}`], { stdio: 'inherit' })
  children.add(child)
  const code = await new Promise((done) => child.on('close', done))
  children.delete(child)
  if (code) throw Error(`the film of ${which} stopped`)
  return JSON.parse(readFileSync(file))
}

// 3. Pace: name, place, how one moves there.
const places = [
  ['gate', '0.4,-215,1.62,180,3,0,-1', 'walk'],
  ['bridge', '0,60,1.62,0,0,0,-1', 'walk'],
  ['moser', '183.6,-182.9,1.62,268,-6,0,-1', 'walk'],
  ['moser turning', '183.6,-182.9,1.62,268,-6,0,-1', 'turn'],
  ['court', '-1.15,533.8,1.62,180,-12,0,-1', 'walk'],
  ['court turning', '-1.15,533.8,1.62,180,-12,0,-1', 'turn'],
  ['flight', '0.4,-250,45,180,-14,1,-1', 'walk'],
]
async function walks(page) {
  await page.keyboard.down('w')
  return () => page.keyboard.up('w')
}
/** Drags the view to and fro, as a hand does. */
async function turns(page) {
  const [x, y] = [width / 2, height / 2]
  await page.mouse.move(x, y)
  await page.mouse.down()
  let on = true
  const moves = (async () => {
    for (let n = 0; on; n++) {
      const along = n % 160
      await page.mouse.move(x + 6 * (along < 80 ? along : 160 - along), y)
      await wait(16)
    }
  })()
  return async () => {
    on = false
    await moves
    await page.mouse.up()
  }
}
async function paced(which, told) {
  const one = await visitor(which)
  try {
    const { page } = one
    await enters(one)
    for (const [name, at, how] of places) {
      if (one.faults.length) break
      if (some && !some.includes(name.split(' ')[0])) continue
      await page.evaluate((hash) => void (location.hash = hash), `#0,${at},explore`)
      await wait(9000 * speed)
      const stop = how === 'walk' ? await walks(page) : await turns(page)
      await wait(500)
      ;(told[name] ??= []).push(await page.evaluate((s) => release.pace(s), 5 * speed))
      await stop()
    }
    const GB = peak(one.home)
    results.memory[which].push(GB)
    tell(
      `${which}: ${Object.entries(told)
        .map(([name, list]) => `${name} ${(1000 / list.at(-1).ms).toFixed(0)}`)
        .join(', ')} pictures a second, memory ${GB.toFixed(1)} GB at the peak`,
    )
  } finally {
    keep()
    await one.close()
  }
  return one.faults
}

try {
  await look('before')
  if (parts.includes('visits')) {
    results.visits = visits
    for (const which of ['made', 'live', 'made', 'live', 'made']) {
      const one = await visitor(which)
      for (const kind of ['first', 'reload', 'reload']) await visit(one, kind)
      await one.close()
      keep()
    }
    no.push(...judge.visits(visits.made, visits.live))
  }
  if (parts.includes('film')) {
    results.film = { live: await filmed('live'), made: await filmed('made') }
    no.push(...judge.film(results.film.made, results.film.live))
  }
  if (parts.includes('pace')) {
    results.pace = { made: {}, live: {} }
    results.memory = { made: [], live: [] }
    for (const which of ['made', 'live', 'live', 'made']) {
      const faults = await paced(which, results.pace[which])
      if (which === 'made') no.push(...faults.map((fault) => `walking: ${fault}`))
    }
    no.push(
      ...judge.pace(results.pace.made, results.pace.live),
      ...judge.memory(results.memory.made, results.memory.live),
    )
  }
  await look('after')
} catch (e) {
  console.error(e)
  console.log('NOTHING CAN BE SAID: the check itself stopped')
  await helper.close()
  await end(2)
}
keep()
await helper.close()
console.log(no.length ? `NO\n${[...new Set(no)].map((why) => `  ${why}`).join('\n')}` : 'YES')
if (parts.includes('film')) console.log(`Look at the worst moments of the film in ${join(out, 'film')}`)
await end(no.length ? 1 : 0)
