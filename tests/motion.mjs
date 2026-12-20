// Real keyboard input with a continuous drag on the actual game canvas.
// Keep the whole-frame query open over all mirrors and the final resolve.
import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { installProbe, measureInput } from './renderProbe.mjs'
import { summary } from './budgets.mjs'
const sweep = process.argv[2] === '--sweep'
const rounded = (row) =>
  Object.fromEntries(
    Object.entries(row).map(([k, v]) => [k, typeof v === 'number' ? Number(v.toFixed(2)) : v]),
  )
const machine = sweep || process.argv[2] === '--m5'
const route = process.argv[machine ? 3 : 2]
const viewport = machine ? { width: 1440, height: 932 } : { width: 1512, height: 982 }
const server = process.env.SITE_URL
  ? null
  : await preview({ base: '/paris-exposition/', preview: { host: '127.0.0.1', port: 4246 } })
const site = process.env.SITE_URL || server.resolvedUrls.local[0]
const folder = process.env.QA_DIR || (machine ? '.test/m5' : '.test/motion')
mkdirSync(folder, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const results = [],
  errors = []
try {
  for (const pixels of sweep ? [1600000, 0, 2880 * 1864] : [0]) {
    for (const [name, pose, key, turn] of [
      ['backwards', '1,11.25,-3.7,1.72,0,17,0', 's', 0],
      ['diagonal', '1,11.25,-3.7,1.72,24,17,0', 's', 0],
      ['avenue', '0,0,21,1.72,0,4,0', 'w', 0],
      ['crossing', '0,15.9,0,1.72,-90,5,0', 'w', 530],
      ['river', '0,-103,10,7,92,-8,1', 'w', 190],
      ['garden', '0,0,94,1.72,176,6,0', 'w', 340],
    ]) {
      if (route && name !== route) continue
      const page = await browser.newPage({ viewport, deviceScaleFactor: 2 })
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text())
      })
      await page.addInitScript(installProbe, { mode: 'whole', walkPixels: pixels || undefined })
      await page.addInitScript(() => {
        const gl = WebGL2RenderingContext.prototype
        const shaderSource = gl.shaderSource
        // Linked programs can still make synchronous driver calls on first use.
        const programLog = gl.getProgramInfoLog
        window.linkChecks = 0
        gl.getProgramInfoLog = function (program) {
          if (window.start && !window.end) window.linkChecks++
          return programLog.call(this, program)
        }
        window.shadersDuringWalk = []
        gl.shaderSource = function (shader, source) {
          if (window.start && !window.end) {
            window.shadersDuringWalk.push(source.match(/#define SHADER_TYPE (\w+)/)?.[1] ?? 'unknown')
          }
          return shaderSource.call(this, shader, source)
        }
      })
      const url = site + '#' + pose + ',-1,explore'
      await page.goto(url)
      await page.waitForSelector('#load[hidden]', { state: 'attached' })
      await page.waitForTimeout(650)
      const gpu =
        machine &&
        (await page.evaluate(() => {
          const gl = document.querySelector('#view').getContext('webgl2')
          return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
        }))
      if (machine) assert.match(gpu, /Apple M5\b/)
      await page.evaluate(measureInput)
      await page.evaluate(() => {
        window.locationChanges = []
        new MutationObserver(() => window.locationChanges.push(performance.now())).observe(
          document.querySelector('#title'),
          { childList: true },
        )
      })
      await page.mouse.move(740, 490)
      await page.mouse.down()
      await page.evaluate(() =>
        window.addEventListener('keydown', () => (window.start = performance.now()), { once: true }),
      )
      await page.keyboard.down(key)
      await page.evaluate(async (x) => {
        const c = document.querySelector('#view')
        const samples = []
        while (performance.now() - window.start < 4200) {
          const t = await new Promise(requestAnimationFrame)
          samples.push(t)
          if (x)
            c.dispatchEvent(
              new PointerEvent('pointermove', {
                pointerId: 1,
                clientX: 740 + x * Math.sin((t - window.start) * 0.0014),
                clientY: 490,
                buttons: 1,
              }),
            )
        }
        window.samples = samples
        window.end = performance.now()
      }, turn)
      await page.keyboard.up(key)
      await page.mouse.up()
      await page.waitForFunction(() => window.walkCompleted > 0)
      await page.waitForTimeout(280)
      const data = await page.evaluate(() => {
        const c = document.querySelector('#view')
        return {
          locationChanges,
          walkStart,
          walkEnd,
          walkCompleted,
          size: [c.width, c.height],
          start,
          end,
          samples,
          linkChecks,
          shadersDuringWalk,
          ...window.renderProbe.read(),
        }
      })
      // Exercise the actual bookmark encoder after timing, without
      // overwriting the user's clipboard.
      const finalPose = await page.evaluate(async () => {
        const saved = new Promise((resolve) => {
          navigator.clipboard.writeText = async (s) => resolve(s)
        })
        document.querySelector('#share').click()
        return new URL(await saved).hash.slice(1).split(',').slice(1, 6).map(Number)
      })
      const label = machine ? name + '-' + (pixels || 'shipping') : name
      writeFileSync(
        folder + '/' + label + '.json',
        JSON.stringify({ url, finalPose, gpu, chrome: browser.version(), viewport, pixels, ...data }),
      )
      assert.equal(data.disjoint, false)
      if (machine)
        assert.ok(
          Math.abs(data.size[0] * data.size[1] - (pixels || 2400000)) < 5000,
          'sweep resolution was not applied',
        )
      const f = data.frames.filter((v) => v.time >= data.start && v.time < data.end)
      const movement = f.filter((x) => 'street mirrors' in x.cpu).length / f.length
      const [, originX, originZ] = pose.split(',').map(Number)
      const distance = Math.hypot(finalPose[0] - originX, finalPose[1] - originZ)
      if (name === 'backwards') {
        // The original 0° departure reaches the opposite wall after 9.6 m.
        assert.ok(Math.abs(distance - 9.6) < 0.15 && Math.abs(finalPose[0] - originX) < 0.01)
      } else {
        assert.ok(movement >= 0.95 && distance > 1, name + ' stalled along route')
        const yawDelta = finalPose[3] - Number(pose.split(',')[4])
        if (turn) assert.ok(Math.abs(((yawDelta + 540) % 360) - 180) > 5, name + ' did not turn')
        if (name === 'diagonal')
          assert.ok(distance >= 16.5 && distance < 17.3, 'Incomplete diagonal departure')
      }
      const gaps = f.slice(1).map((p, i) => p.time - f[i].time)
      const timing = summary(gaps)
      const r = (v) => Math.round(v * 10) / 10
      const completed = data.frames.filter((x) => x.time >= data.walkStart && x.time < data.walkEnd)
      const cadence = data.samples.slice(1).map((x, i) => x - data.samples[i])
      const gpuTimes = summary(f.map((p) => p.gpu.frame))
      assert.ok(gpuTimes.p50 > 0, 'GPU timer did not advance')
      const row = {
        metres: distance,
        moving: 100 * movement,
        name: label,
        completed: (1000 * completed.length) / (data.walkCompleted - data.walkStart),
        drain: data.walkCompleted - data.walkEnd,
        rafWorst: Math.max(...cadence),
        rafLate: cadence.filter((x) => x > 25).length,
        size: data.size.join('×'),
        linkChecks: data.linkChecks,
        shaders: data.shadersDuringWalk.length,
        shadowCompiles: data.shadersDuringWalk.filter((s) => s === 'MeshDepthMaterial').length,
        fps: (1000 * gaps.length) / (f.at(-1).time - f[0].time),
        p95: timing.p95,
        p99: timing.p99,
        worst: timing.max,
        missed: gaps.filter((x) => x > 25).length,
        submit: summary(f.map((p) => p.submit)).p95,
        gpu: gpuTimes.p50,
        gpu95: gpuTimes.p95,
        calls: summary(f.map((p) => p.calls)).p95,
        triM: summary(f.map((p) => p.triangles)).p95 / 1e6,
      }
      const stalls = gaps.flatMap((duration, i) => {
        if (duration <= 25) return []
        const prev = f[i],
          next = f[i + 1]
        const title = data.locationChanges.some((t) => t >= prev.time && t < next.time)
        return [
          {
            afterMs: r(prev.time - data.start),
            duration: r(duration),
            title,
            submit: r(prev.submit),
            gpu: r(prev.gpu.frame),
            calls: prev.calls,
          },
        ]
      })
      if (stalls.length) console.table(stalls.slice(0, 5))
      results.push(row)
      console.log(rounded(row))
      await page.close()
    }
  }
  console.table(results.map(rounded))
  assert.deepEqual(errors, [])
  assert.ok(results.length > 0)
  for (const row of results)
    assert.equal(row.linkChecks, 0, 'synchronous program check while moving on ' + row.name)
  for (const row of results)
    assert.equal(row.shaders, 0, 'shader compilation while moving on ' + row.name)
  // Stress rows describe the headroom at higher sample counts. Only the
  // shipping configuration has to pass. Never drop a failing shipping row.
  for (const row of results.filter((x) => !machine || x.name.endsWith('-shipping'))) {
    if (machine)
      assert.ok(
        row.completed >= 57 && row.rafLate <= 2 && row.worst <= 50 && row.gpu95 <= 16.67,
        row.name + ' missed M5 budget',
      )
    assert.ok(row.fps >= 57 && row.p95 <= 21 && row.p99 <= 34, row.name + ' missed motion budgets')
  }
} finally {
  await browser.close()
  await server?.close()
}
