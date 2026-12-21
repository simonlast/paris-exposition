import { execFileSync } from 'node:child_process'
import { checkDeckLight } from './riverLight.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { ceilings, evaluateWhole, summary } from './budgets.mjs'
import { matches } from '../src/matches.ts'
import { installProbe, measureInput } from './renderProbe.mjs'

const whole = process.argv.includes('--whole')

const server = process.env.SITE_URL
  ? null
  : await preview({
      base: '/paris-exposition/',
      preview: { host: '127.0.0.1', port: 4211 },
    })
const site = process.env.SITE_URL || server.resolvedUrls.local[0]
const folder = process.env.QA_DIR || '.test/river'
mkdirSync(folder, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  reducedMotion: 'no-preference',
  permissions: ['clipboard-read', 'clipboard-write'],
})
await page.addInitScript(installProbe, whole ? 'whole' : 'passes')
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 300))
})
page.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.url())
})

// From mid-river, looking upstream at the arcades and the south pylon.
const station = '#0,-125,10,7,92,-8,1,-1,explore'
const m = matches.find(({ id }) => id === 'A73764X')
const plate =
  '#' + [m.stop, m.x, m.z, m.y, m.yaw, m.pitch, 0, -1, 'explore'].join(',') + '&match=' + m.id
const downstream = '#0,108,18,7,-95,-12,1,-1,explore'
const shot = (name) => page.locator('#view').screenshot({ path: folder + '/' + name + '.png' })
async function open(hash) {
  await page.goto('about:blank')
  await page.goto(site + hash)
  await page.waitForSelector('#load[hidden]', { state: 'attached' })
  if (hash !== plate) await page.keyboard.press('h')
  else await page.waitForSelector('#fromHere')
  await page.waitForTimeout(450)
}
async function fixedEye(name, animate = false) {
  const first = await shot(name)
  const start = await page.evaluate(() => performance.now())
  await page.waitForTimeout(950)
  const next = await shot(name + '-later')
  if (!animate) {
    assert.ok(first.equals(next), name + ' must stay pixel-identical')
    return
  }
  const idle = await page.evaluate((start) => {
    const frames = window.renderProbe.read().frames.filter((f) => f.time >= start)
    return {
      frames: frames.length,
      refreshes: frames.filter((f) => f.cpu.river !== undefined).length,
      windows: frames.filter((f) => f.cpu.windows !== undefined).length,
    }
  }, start)
  console.log('Stationary river view', idle)
  assert.ok(
    idle.frames >= 16 && idle.refreshes >= 1 && idle.refreshes <= idle.frames / 5 && !idle.windows,
    'Ripples should update more often than the sky reflection, with no window passes',
  )
  const motion = await page.evaluate(
    async (sources) => {
      const c = document.createElement('canvas')
      c.width = 1440
      c.height = 900
      const ctx = c.getContext('2d', { willReadFrequently: true })
      const frames = []
      for (const src of sources) {
        const photo = new Image()
        photo.src = 'data:image/png;base64,' + src
        await photo.decode()
        ctx.drawImage(photo, 0, 0)
        frames.push(ctx.getImageData(0, 0, c.width, c.height).data)
      }
      function change(x, y, w, h) {
        let sum = 0
        for (let j = y; j < y + h; j++)
          for (let i = x; i < x + w; i++) {
            const k = (j * c.width + i) * 4 + 1
            sum += Math.abs(frames[0][k] - frames[1][k])
          }
        return sum / (w * h)
      }
      return {
        reflection: change(260, 515, 670, 88),
        water: change(320, 690, 780, 170),
        pylon: change(1154, 263, 40, 118),
      }
    },
    [first, next].map((p) => p.toString('base64')),
  )
  console.log('Mean absolute change on a 0–255 green channel', motion)
  assert.ok(motion.reflection > 1 && motion.reflection < 42, 'Reflections must ripple without flashing')
  assert.ok(motion.water > 0.35 && motion.water < 32, 'Foreground water must move without flashing')
  assert.ok(motion.pylon < 0.1, 'The pylon must stay fixed')
}

async function fly() {
  // Force fresh mirror passes. Idle frames reuse the previous reflection.
  await page.keyboard.down('w')
  await page.waitForTimeout(320)
  await page.evaluate(measureInput, true)
  await page.waitForTimeout(2750)
  await page.keyboard.up('w')
  await page.waitForFunction(
    (last) =>
      window.walkCompleted &&
      window.renderProbe
        .read()
        .frames.every(
          (f) => f.time < window.walkStart || f.time >= window.walkEnd || f.gpu[last] !== undefined,
        ),
    whole ? 'frame' : 'contact',
    { timeout: 4000 },
  )
  const report = await page.evaluate(() => ({
    ...window.renderProbe.read(),
    start: window.walkStart,
    end: window.walkEnd,
    completed: window.walkCompleted,
  }))
  await page.keyboard.press('h')
  await page.click('#share')
  await page.waitForFunction(() => document.querySelector('#toast').textContent === 'View link copied')
  const camera = await page.evaluate(() => navigator.clipboard.readText())
  const x = Number(new URL(camera).hash.split(',')[1])
  assert.ok(x > -94 && x < -80, 'The camera must fly upstream over the water')
  assert.ok(!report.disjoint, 'GPU timer reset')
  const { start, end, completed } = report
  const frames = report.frames.filter((f) => f.time >= start && f.time < end)
  assert.ok(frames.length >= 100, 'Too few rendered frames on the river')
  const { fps, timing, failures } = whole ? evaluateWhole(report, 'River flight') : passes(frames)
  const completion = {
    frames: frames.length,
    inputMs: end - start,
    drainMs: completed - end,
    fps: (1000 * frames.length) / (completed - start),
  }
  const build = execFileSync('git', ['rev-parse', '--short=12', 'HEAD'], { encoding: 'utf8' }).trim()
  const trace = {
    site,
    camera,
    route: station,
    build,
    start,
    end,
    completed,
    completion,
    fps,
    timing,
    failures,
    disjoint: report.disjoint,
    pending: report.pending,
    frames,
  }
  writeFileSync(folder + (whole ? '/whole-frame.json' : '/timing.json'), JSON.stringify(trace, null, 2))
  console.log(camera, whole ? 'Completed workload' : 'Drawn frames', fps.toFixed(2) + ' fps')
  console.log('Observed through GPU fence', completion)
  console.table(
    Object.fromEntries(
      Object.entries(timing).map(([name, t]) => [
        name,
        { count: t.count, p50: +t.p50.toFixed(2), p95: +t.p95.toFixed(2), p99: +t.p99.toFixed(2) },
      ]),
    ),
  )
  return { fps, timing, failures }
}

function passes(frames) {
  const fps = (1000 * (frames.length - 1)) / (frames.at(-1).time - frames[0].time)
  const timing = {
    'frame interval': summary(frames.slice(1).map((f, i) => f.time - frames[i].time)),
    'CPU submit': summary(frames.map((f) => f.submit)),
    'CPU river': summary(frames.map((f) => f.cpu.river)),
    'GPU river': summary(frames.map((f) => f.gpu.river)),
    'GPU scene': summary(frames.map((f) => f.gpu.scene)),
    'GPU contact': summary(frames.map((f) => f.gpu.contact)),
    'GPU pass sum': summary(frames.map((f) => Object.values(f.gpu).reduce((a, b) => a + b, 0))),
  }
  return { fps, timing }
}

// Evaluate budgets after every route, so a slow flight cannot mask a
// broken downstream view, reduced-motion setting or frozen photograph.
function checkFlight({ fps, timing }) {
  assert.ok(fps >= 57, 'River flight below 57 fps')
  assert.ok(timing['GPU river'].p50 > 0 && timing['GPU scene'].p50 > 0, 'Missing GPU samples')
  // The full span fills the reflection here. Its scene and mirror budgets
  // differ from the narrow shop approach. The overall frame target is shared.
  const limits = {
    ...ceilings,
    'CPU river': { p95: 2.5 },
    'GPU river': { p50: 4.5, p95: 7 },
    'GPU scene': { p50: 10, p95: 14 },
  }
  for (const [pass, times] of Object.entries(timing))
    for (const [stat, limit] of Object.entries(limits[pass]))
      assert.ok(times[stat] <= limit, pass + ' ' + stat + ' exceeded ' + limit + ' ms')
}
try {
  await open(station)
  await fixedEye('seine', true)
  const flight = await fly()
  await open(downstream)
  await shot('downstream')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(station)
  await fixedEye('reduced')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await open(plate)
  assert.match(await page.getAttribute('#original', 'src'), /A73764X/)
  await fixedEye('A73764X')
  if (!whole) await checkDeckLight(page)
  assert.deepEqual(errors, [])
  console.log('Seine motion, downstream, reduced motion and static A73764X passed')
  if (whole) assert.deepEqual(flight.failures, [])
  else checkFlight(flight)
} finally {
  await browser.close()
  await server?.close()
}
