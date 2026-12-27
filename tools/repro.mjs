// Replays a shared state against this checkout. Never navigate to a supplied host.
// Negative check: npm run repro -- '#0,19,58,1.72,90,0,0,-1,explore'
// The lamp blocks this position. Expect exit 1 and the coordinates in report.json.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { stops } from '../src/world/model.ts'
import { findMatch } from '../src/archive/matches.ts'

const args = process.argv.slice(2)
const target = args.find((a) => !a.startsWith('--')) || '1'
const headed = args.includes('--open')
const stop = stops[Number(target) - 1]
if (!stop && !target.includes('#'))
  throw Error('Pass a quoted view link or a stop number from 1 to ' + stops.length)
const hash = stop
  ? '#' +
    [
      Number(target) - 1,
      stop.x,
      stop.z,
      stop.y > 3 ? stop.y : 1.72,
      stop.yaw,
      stop.pitch,
      +(stop.y > 3),
      -1,
      'explore',
    ].join(',')
  : target.slice(target.indexOf('#'))
const params = new URLSearchParams(hash.split('&').slice(1).join('&'))
const [width, height, deviceScaleFactor, touch] = (params.get('vp') || '1440x900x1x0')
  .split('x')
  .map(Number)
if (!(
  width >= 1 &&
  width <= 8192 &&
  height >= 1 &&
  height <= 8192 &&
  deviceScaleFactor > 0 &&
  deviceScaleFactor <= 5 &&
  width * height * deviceScaleFactor ** 2 <= 36000000
))
  throw Error('Unsupported viewport size')
const dir = '.test/repro'
mkdirSync(dir, { recursive: true })
const current = execFileSync('git', ['rev-parse', '--short=12', 'HEAD'], { encoding: 'utf8' }).trim()
const report = {
  hash,
  current,
  reported: params.get('build'),
  viewport: { width, height },
  deviceScaleFactor,
  touch: !!touch,
  errors: [],
}
console.log('Replaying', report.reported || 'preset', 'on', current, width + '×' + height)
const server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 4218 } })
let browser
try {
  await server.listen()
  // The normal UI opens the overview for an invalid bookmark. A reproduction
  // must reject it instead, including a walk now blocked by revised geometry.
  const { parseBookmark } = await server.ssrLoadModule('/src/app/bookmark.ts')
  const requested = parseBookmark(hash)
  if (!requested) {
    const fields = hash.split('&')[0].split(',')
    if (fields[6] === '0') {
      fields[6] = '1'
      if (parseBookmark(fields.join(',')))
        throw Error(`Walking position (${fields[1]}, ${fields[2]}) is blocked in ${current}`)
    }
    throw Error('Invalid bookmark in this checkout: ' + hash)
  }
  const id = requested.options.get('match')
  const match = findMatch(id)
  if (id !== null && (!match || requested.screen !== 'explore'))
    throw Error('Invalid historical camera: ' + id)
  browser = await chromium.launch({
    channel: 'chrome',
    headless: !headed,
    args: ['--enable-unsafe-swiftshader'],
  })
  const context = await browser.newContext({
    viewport: report.viewport,
    hasTouch: !!touch,
    isMobile: !!touch,
    deviceScaleFactor,
  })
  await context.tracing.start({ screenshots: true, snapshots: true, sources: true })
  const page = await context.newPage()
  page.on('pageerror', (e) => report.errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') report.errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) report.errors.push(r.status() + ' ' + r.url())
  })
  try {
    await page.goto(server.resolvedUrls.local[0] + hash)
    await page.waitForSelector('#load[hidden]', { state: 'attached', timeout: 15000 })
    await page.waitForSelector('#query', { state: 'attached' })
    // Read the application's current state without writing to the clipboard.
    report.restored = await page.evaluate(() => {
      document.getElementById('guide').click()
      const feedback = new URL(document.getElementById('feedback').href)
      document.getElementById('closeHelp').click()
      return feedback.searchParams.get('body').match(/^View: (.+)$/m)?.[1]
    })
    const actual = report.restored && parseBookmark(new URL(report.restored).hash)
    // A matched plate follows the current calibration, even for older links.
    const expected = match || requested.view
    if (
      !actual ||
      actual.index !== (match?.stop ?? requested.index) ||
      actual.screen !== requested.screen ||
      actual.air !== (match ? false : requested.air) ||
      actual.options.get('match') !== id ||
      Object.keys(requested.view).some((key) => {
        const value = key === 'yaw' ? expected[key] % 360 : expected[key]
        return actual.view[key] !== +value.toFixed(4)
      })
    )
      throw Error(`Bookmark did not restore the requested camera. Received ${report.restored}`)
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(
        [...document.images]
          .filter(
            (i) =>
              i.currentSrc &&
              i.getBoundingClientRect().height &&
              i.getBoundingClientRect().top < innerHeight,
          )
          .map((i) => i.decode()),
      )
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
    report.title = await page.textContent('#title')
    console.log(report.title)
    if (headed) {
      console.log('Inspect the view, then press Enter here to finish recording.')
      await new Promise((resolve) => process.stdin.once('data', resolve))
      process.stdin.pause()
    }
  } finally {
    if (!page.isClosed()) await page.screenshot({ path: dir + '/view.png' })
    await context.tracing.stop({ path: dir + '/trace.zip' })
  }
  if (report.errors.length) {
    console.error(report.errors)
    process.exitCode = 1
  }
} catch (error) {
  report.errors.push(error.message)
  console.error(error.message)
  process.exitCode = 1
} finally {
  writeFileSync(dir + '/report.json', JSON.stringify(report, null, 2))
  console.log(dir + '/report.json' + (report.restored ? ' · npx playwright show-trace .test/repro/trace.zip' : ''))
  await browser?.close()
  await server.close()
}
