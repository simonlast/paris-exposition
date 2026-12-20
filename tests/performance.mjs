import { evaluate, evaluateWhole, summary } from './budgets.mjs'
import { preview } from 'vite'
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { installProbe } from './renderProbe.mjs'
const whole = process.argv.includes('--whole')
// Diagnostic only. A control must never overwrite a release profile.
const controls = process.argv.filter((arg) => arg.startsWith('--isolate'))
const isolate = controls[0]?.split('=')[1]
if (controls.length)
  assert.ok(
    !whole &&
      controls.length === 1 &&
      /^--isolate=(contact|scene|windows|river|none)$/.test(controls[0]),
    'Use --isolate=contact|scene|windows|river|none without --whole',
  )
const trace = isolate
  ? `.test/isolate-${isolate}.json`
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
  await page.goto(site + '#1,11.25,5.75,1.72,0,14,0,-1,explore')
  await page.waitForSelector('#load[hidden]', { state: 'attached', timeout: 15000 })
  await page.waitForTimeout(800)
  // Time from the actual input events. Awaiting Playwright between a
  // timestamp and keydown can include an idle frame with cached mirrors.
  await page.evaluate(() => {
    const gl = document.getElementById('view').getContext('webgl2')
    window.addEventListener(
      'keydown',
      () => {
        window.walkStart = performance.now()
      },
      { once: true },
    )
    window.addEventListener(
      'keyup',
      () => {
        window.walkEnd = performance.now()
        // Submit once after the final frame, then poll without stalling the GPU.
        // The observed completion includes browser scheduling and polling delay.
        const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
        if (!fence) throw Error('Unable to create the walk completion fence')
        gl.flush()
        function poll() {
          const status = gl.clientWaitSync(fence, 0, 0)
          if (status === gl.TIMEOUT_EXPIRED) {
            setTimeout(poll, 1)
            return
          }
          gl.deleteSync(fence)
          if (status === gl.WAIT_FAILED) throw Error('Walk completion fence failed')
          window.walkCompleted = performance.now()
        }
        setTimeout(poll, 1)
      },
      { once: true },
    )
  })
  await page.keyboard.down('w')
  await page.waitForTimeout(2780)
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
  const report = await page.evaluate(() => ({
    ...window.renderProbe.read(),
    start: window.walkStart,
    end: window.walkEnd,
    completed: window.walkCompleted,
  }))
  await page.click('#share')
  await page.waitForFunction(() => document.querySelector('#toast').textContent === 'View link copied')
  const link = await page.evaluate(() => navigator.clipboard.readText())
  if (isolate) report.diagnostic = isolate
  report.camera = link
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
  assert.ok(x === 11.25 && z < -4, 'Camera must traverse the passage')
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
    isolate ? 'Diagnostic only, ' + isolate : whole ? 'Completed workload' : 'Drawn frames',
    fps.toFixed(2),
    'fps,',
    (5.75 - z).toFixed(2),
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
  assert.ok(end - start >= 2500 && walk.length >= 100, 'Incomplete traversal')
  const expected = stage === 'none' ? [] : [stage]
  for (const frame of walk) assert.deepEqual(Object.keys(frame.gpu), expected)
  const timing = {
    'frame interval': summary(walk.slice(1).map((f, i) => f.time - walk[i].time)),
    'CPU submit': summary(walk.map((f) => f.submit)),
    'draw calls': summary(walk.map((f) => f.calls)),
    triangles: summary(walk.map((f) => f.triangles)),
  }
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
