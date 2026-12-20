// Real keyboard input with a continuous drag on the actual game canvas.
// Keep the whole-frame query open over all mirrors and the final resolve.
import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { installProbe } from './renderProbe.mjs'
import { summary } from './budgets.mjs'
const server = process.env.SITE_URL
  ? null
  : await preview({ base: '/paris-exposition/', preview: { host: '127.0.0.1', port: 4246 } })
const site = process.env.SITE_URL || server.resolvedUrls.local[0]
const folder = process.env.QA_DIR || '.test/motion'
mkdirSync(folder, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const results = [],
  errors = []
try {
  for (const [name, pose, key, turn] of [
    ['backwards', '1,11.25,-3.7,1.72,0,17,0', 's', 0],
    ['avenue', '0,0,21,1.72,0,4,0', 'w', 0],
    ['crossing', '0,15.9,0,1.72,-90,5,0', 'w', 530],
    ['river', '0,-103,10,7,92,-8,1', 'w', 190],
    ['garden', '0,0,94,1.72,176,6,0', 'w', 340],
  ]) {
    if (process.argv[2] && name !== process.argv[2]) continue
    const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await page.addInitScript(installProbe, 'whole')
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
    await page.waitForTimeout(280)
    const data = await page.evaluate(() => {
      const c = document.querySelector('#view')
      return {
        size: [c.width, c.height],
        start,
        end,
        samples,
        linkChecks,
        shadersDuringWalk,
        ...window.renderProbe.read(),
      }
    })
    writeFileSync(folder + '/' + name + '.json', JSON.stringify({ url, ...data }))
    const f = data.frames.filter((v) => v.time >= data.start && v.time < data.end)
    const gaps = f.slice(1).map((p, i) => p.time - f[i].time)
    const timing = summary(gaps)
    const r = (v) => Math.round(v * 10) / 10
    const row = {
      name,
      size: data.size.join('×'),
      linkChecks: data.linkChecks,
      shaders: data.shadersDuringWalk.length,
      shadowCompiles: data.shadersDuringWalk.filter((s) => s === 'MeshDepthMaterial').length,
      fps: r((1000 * gaps.length) / (f.at(-1).time - f[0].time)),
      p95: r(timing.p95),
      p99: r(timing.p99),
      worst: r(timing.max),
      missed: gaps.filter((x) => x > 25).length,
      submit: r(summary(f.map((p) => p.submit)).p95),
      gpu: r(summary(f.map((p) => p.gpu.frame)).p50),
      gpu95: r(summary(f.map((p) => p.gpu.frame)).p95),
      calls: summary(f.map((p) => p.calls)).p95,
      triM: r(summary(f.map((p) => p.triangles)).p95 / 1e6),
    }
    results.push(row)
    console.log(row)
    await page.close()
  }
  console.table(results)
  assert.deepEqual(errors, [])
  assert.ok(results.length > 0)
  for (const row of results)
    assert.equal(row.linkChecks, 0, 'synchronous program check while moving on ' + row.name)
  for (const row of results)
    assert.equal(row.shaders, 0, 'shader compilation while moving on ' + row.name)
  for (const row of results)
    assert.ok(row.fps >= 57 && row.p95 <= 21 && row.p99 <= 34, row.name + ' missed motion budgets')
} finally {
  await browser.close()
  await server?.close()
}
