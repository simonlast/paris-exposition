// Alternate a single WebGL fence with uninstrumented starts. No GPU timer queries.
// npm run build && node tests/startMotion.mjs 3 > .test/first-motion.ndjson
import { preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const server = process.env.SITE_URL
  ? null
  : await preview({
      base: '/paris-exposition/',
      preview: { host: '127.0.0.1', port: 4246, strictPort: true },
      logLevel: 'error',
    })
const url = new URL(process.env.SITE_URL || server.resolvedUrls.local[0])
url.hash = '0,0,21,1.72,0,4,0,-1,explore'
const pairs = Number(process.argv[2] || 3)
assert(Number.isInteger(pairs) && pairs > 0)
const idle = Number(process.env.IDLE || 650)
assert(idle >= 0 && Number.isFinite(idle))

function install(fenceEnabled) {
  const report = (window.inputStudy = { fenceEnabled, events: [], samples: [], frames: [] })
  const now = () => performance.now()
  let gl,
    previous,
    pending,
    armed = false,
    last,
    observer
  if (PerformanceObserver.supportedEntryTypes.includes('event')) {
    observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntriesByName('keydown')) {
        if (!report.key || Math.abs(entry.startTime - report.key.stamp) > 1) continue
        report.events.push(entry.toJSON())
      }
    })
    observer.observe({ type: 'event', durationThreshold: 16 })
  }
  report.eventTimingAvailable = !!observer
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.code !== 'KeyW' || e.repeat || !e.isTrusted || report.key) return
      report.key = {
        stamp: e.timeStamp,
        received: now(),
        shift: e.shiftKey,
        visible: document.visibilityState,
      }
      report.baseline = previous
      report.lastCallback = last
      armed = true
    },
    { capture: true },
  )
  window.addEventListener(
    'keyup',
    (e) => {
      if (e.code === 'KeyW') report.release = now()
    },
    { capture: true },
  )
  function tick(t) {
    last = [t, now()]
    if (armed) report.samples.push(last)
    if (report.samples.length < 13) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  function latch() {
    const t = now(),
      sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    if (!sync) throw Error('Fence allocation failed')
    gl.flush()
    const f = (report.fence = { start: t, flush: now(), pendingChecks: 0 })
    function poll() {
      const before = now()
      const status = gl.clientWaitSync(sync, 0, 0)
      if (status === gl.TIMEOUT_EXPIRED) {
        f.lastPending = before
        f.pendingChecks++
        setTimeout(poll, 1)
        return
      }
      f.observed = now()
      gl.deleteSync(sync)
      if (status === gl.WAIT_FAILED) throw Error('Fence poll failed')
    }
    setTimeout(poll, 1)
  }
  window.renderProbe = {
    begin(stage, context) {
      if (context) gl ??= context
    },
    end() {},
    frame(v) {
      const time = now()
      pending = { time, x: v.x, z: v.z, yaw: v.yaw }
    },
    present(calls, triangles) {
      const frame = { ...pending, submitted: now(), calls, triangles }
      if (!armed) {
        previous = frame
        return
      }
      if (report.frames.length < 13) report.frames.push(frame)
      if (!report.first && report.baseline.z - frame.z > 1e-6) {
        report.first = frame
        if (fenceEnabled) latch()
      }
    },
  }
}

const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (let i = 0; i < pairs; i++)
    for (const fenced of i % 2 ? [true, false] : [false, true]) {
      const page = await browser.newPage({
        viewport: { width: 1440, height: 932 },
        deviceScaleFactor: 2,
      })
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (e) => {
        if (e.type() === 'error') errors.push(e.text().slice(0, 400))
      })
      try {
        await page.addInitScript(install, fenced)
        await page.goto(url.href)
        await page.waitForSelector('#load[hidden]', { state: 'attached', timeout: 15000 })
        await page.waitForTimeout(idle)
        await page.keyboard.down('Shift')
        await page.mouse.move(740, 490)
        await page.mouse.down()
        await page.keyboard.down('w')
        // No Playwright evaluations or polling inside the 700 ms window.
        await page.waitForTimeout(810)
        await page.keyboard.up('w')
        await page.mouse.up()
        await page.keyboard.up('Shift')
        await page.waitForTimeout(280)
        const d = await page.evaluate(() => {
          const canvas = document.querySelector('#view')
          const gl = canvas.getContext('webgl2')
          const ext = gl.getExtension('WEBGL_debug_renderer_info')
          return {
            ...window.inputStudy,
            url: location.href,
            size: [canvas.width, canvas.height],
            gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
            chrome: navigator.userAgent,
          }
        })
        assert.deepEqual(errors, [])
        assert(d.key?.shift && d.key.visible === 'visible' && d.release > d.key.received)
        assert(d.baseline && Math.abs(d.baseline.z - 21) < 1e-5 && Math.abs(d.baseline.x) < 1e-5)
        assert(d.first && d.first.z < 21 && d.first.time >= d.key.received)
        assert(d.samples.length === 13 && d.frames.length > 0)
        assert(!fenced || d.fence?.observed >= d.first.submitted)
        const gaps = (xs) => xs.slice(1).map((x, j) => +(x - xs[j]).toFixed(2))
        const delta = (v) => (v == null ? null : +(v - d.key.received).toFixed(2))
        const row = {
          pair: i + 1,
          idle,
          fenced,
          eventToListenerMs: -delta(d.key.stamp),
          priorMs: -delta(d.baseline.time),
          firstDrawMs: delta(d.first.time),
          firstSubmitMs: delta(d.first.submitted),
          lastPendingMs: delta(d.fence?.lastPending),
          observedMs: delta(d.fence?.observed),
          eventMs: d.events[0]?.duration ?? null,
          rafFirstMs: delta(d.samples[0][1]),
          rafGaps: gaps(d.samples.map((v) => v[0])),
          actualGaps: gaps(d.samples.map((v) => v[1])),
          drawGaps: gaps(d.frames.map((x) => x.time)),
        }
        console.log(JSON.stringify({ row, detail: d }))
        console.error(JSON.stringify(row))
      } finally {
        await page.close()
      }
    }
} finally {
  await browser.close()
  await server?.close()
}
