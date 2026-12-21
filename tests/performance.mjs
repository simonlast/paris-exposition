import { evaluate, evaluateWhole, summary } from './budgets.mjs'
import { preview } from 'vite'
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { installProbe, measureInput } from './renderProbe.mjs'
const whole = process.argv.includes('--whole')
// Diagnostic only. A control must never overwrite a release profile.
const controls = process.argv.filter((arg) => arg.startsWith('--isolate'))
// Optional, short walks from the same oblique views as visibility.mjs.
// Empty mirrors may submit no GPU work. Measure draws without timer queries.
const options = process.argv.filter((arg) => arg.startsWith('--oblique'))
const oblique = options[0]?.split('=')[1]
if (options.length)
  assert.ok(
    !whole && !controls.length && options.length === 1 && /^--oblique=(west|east)$/.test(options[0]),
    'Use --oblique=west or --oblique=east alone',
  )
const origin = oblique === 'west' ? -7.9 : 4.7
const isolate = oblique ? 'none' : controls[0]?.split('=')[1]
if (controls.length)
  assert.ok(
    !whole &&
      controls.length === 1 &&
      /^--isolate=(contact|scene|windows|river|none)$/.test(controls[0]),
    'Use --isolate=contact|scene|windows|river|none without --whole',
  )
const trace = isolate
  ? oblique
    ? `.test/oblique-${oblique}.json`
    : `.test/isolate-${isolate}.json`
  : whole
    ? '.test/whole-frame.json'
    : '.test/performance.json'
const server = process.env.SITE_URL
  ? null
  : await preview({
      base: '/paris-exposition/',
      preview: { host: '127.0.0.1', port: 4207, strictPort: true },
    })
const site = process.env.SITE_URL || server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  permissions: ['clipboard-read', 'clipboard-write'],
})
await page.addInitScript(installProbe, isolate || (whole ? 'whole' : 'passes'))
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 300))
})
try {
  const hash = oblique
    ? `#1,${origin},0,1.72,60,-3,0,-1,explore`
    : '#1,11.25,5.75,1.72,0,14,0,-1,explore'
  await page.goto(site + hash)
  await page.waitForSelector('#load[hidden]', { state: 'attached', timeout: 15000 })
  await page.waitForTimeout(800)
  // Time from the actual input events. Awaiting Playwright between a
  // timestamp and keydown can include an idle frame with cached mirrors.
  await page.keyboard.down('Shift')
  await page.evaluate(measureInput)
  await page.keyboard.down('w')
  await page.waitForTimeout(oblique ? 800 : 2780)
  await page.keyboard.up('w')
  await page.waitForFunction(
    ({ whole, isolate }) => {
      const { frames } = window.renderProbe.read()
      if (!window.walkCompleted) return false
      if (isolate)
        return (
          isolate === 'none' ||
          frames.every(
            (f) =>
              f.time < window.walkStart ||
              f.time >= window.walkEnd ||
              f.cpu[isolate] === undefined ||
              f.gpu[isolate] !== undefined,
          )
        )
      const last = whole ? 'frame' : 'contact'
      return frames.every((f) => f.time >= window.walkEnd || f.gpu[last] !== undefined)
    },
    { whole, isolate },
    { timeout: 4000 },
  )
  await page.keyboard.up('Shift')
  const report = await page.evaluate(() => ({
    ...window.renderProbe.read(),
    start: window.walkStart,
    end: window.walkEnd,
    completed: window.walkCompleted,
  }))
  await page.click('#share')
  await page.waitForFunction(() => document.querySelector('#toast').textContent === 'View link copied')
  const link = await page.evaluate(() => navigator.clipboard.readText())
  if (isolate) report.diagnostic = oblique ? `oblique-${oblique}` : isolate
  report.camera = link
  report.route = hash
  report.build = execFileSync('git', ['rev-parse', '--short=12', 'HEAD'], { encoding: 'utf8' }).trim()
  report.site = site
  report.deployedRevision = new URL(link).hash.split('&build=')[1]?.split('&')[0]
  if (new URL(site).searchParams.has('v'))
    assert.equal(report.deployedRevision, new URL(site).searchParams.get('v'))
  report.renderer = await page.evaluate(() => {
    const gl = document.getElementById('view').getContext('webgl2')
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  })
  const [x, z] = new URL(link).hash.slice(1).split(',').slice(1, 3).map(Number)
  const distance = oblique ? Math.hypot(x - origin, z) : 5.75 - z
  if (oblique)
    assert.ok(
      distance > 2.6 && x > origin && x < 8.49 && Math.abs(x - origin + z * Math.sqrt(3)) < 0.05,
      'Oblique walk must stay on the expected ray inside the row bounds',
    )
  else assert.ok(x === 11.25 && z < -4, 'Camera must traverse the passage')
  assert.deepEqual(errors, [])
  mkdirSync('.test', { recursive: true })
  // Preserve incomplete queries and skipped stages when evaluation fails.
  writeFileSync(trace, JSON.stringify(report))
  const { startup, timing, fps, failures } = isolate
    ? diagnose(report, isolate)
    : whole
      ? evaluateWhole(report)
      : evaluate(report)
  // Same [keydown, keyup) frames in both modes. Only evaluateWhole gates on
  // completed fps. The pass budget still uses its existing inter-frame rate.
  const completion = {
    frames: timing['draw calls'].count,
    inputMs: report.end - report.start,
    drainMs: report.completed - report.end,
    fps: (1000 * timing['draw calls'].count) / (report.completed - report.start),
  }
  writeFileSync(trace, JSON.stringify({ ...report, timing, fps, failures, completion }, null, 2))
  const rounded = (row) =>
    Object.fromEntries(Object.entries(row).map(([key, n]) => [key, +n.toFixed(2)]))
  console.log(report.renderer)
  console.log('Startup (ms)', rounded(startup))
  console.log('Observed through GPU fence', rounded(completion))
  console.log(
    isolate ? 'Diagnostic only, ' + report.diagnostic : whole ? 'Completed workload' : 'Drawn frames',
    fps.toFixed(2),
    'fps,',
    distance.toFixed(2),
    'm',
  )
  console.table(Object.fromEntries(Object.entries(timing).map(([key, row]) => [key, rounded(row)])))
  console.log('Trace saved in', trace)
  if (!isolate) assert.deepEqual(failures, [])
} finally {
  await browser.close()
  await server?.close()
}

// Compare observer overhead on the same traversal. No synthetic timings for
// unqueried stages, no pass/fail result and no changes to release budgets.
function diagnose({ frames, startup, start, end, completed, disjoint }, stage) {
  assert.ok(!disjoint && Number.isFinite(completed) && completed >= end, 'Invalid GPU timing')
  const walk = frames.filter((f) => f.time >= start && f.time < end)
  if (oblique) assert.ok(end - start >= 700 && walk.length >= 20, 'Incomplete oblique walk')
  else assert.ok(end - start >= 2500 && walk.length >= 100, 'Incomplete traversal')
  const expected = stage === 'none' ? [] : [stage]
  for (const frame of walk) assert.deepEqual(Object.keys(frame.gpu), expected)
  const timing = {
    'frame interval': summary(walk.slice(1).map((f, i) => f.time - walk[i].time)),
    'CPU submit': summary(walk.map((f) => f.submit)),
    'draw calls': summary(walk.map((f) => f.calls)),
    triangles: summary(walk.map((f) => f.triangles)),
  }
  if (oblique) timing['CPU street mirrors'] = summary(walk.map((f) => f.cpu['street mirrors']))
  if (stage !== 'none') {
    timing['CPU ' + stage] = summary(walk.map((f) => f.cpu[stage]))
    const samples = walk.map((f) => f.gpu[stage])
    assert.ok(
      samples.every((ms) => ms > 0),
      'Invalid isolated GPU query',
    )
    timing['GPU ' + stage] = summary(samples)
  }
  return { startup, timing, fps: (walk.length * 1000) / (completed - start) }
}
