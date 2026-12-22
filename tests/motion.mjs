// Real keyboard input with a continuous drag on the actual game canvas.
// Keep the whole-frame query open over all mirrors and the final resolve.
import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { installProbe, measureInput } from './renderProbe.mjs'
import { groundHeight, pomoneFront } from '../src/model.ts'
import { summary } from './budgets.mjs'
import { orbitPose, duration, period, preflight, measureLaps, checkLap } from './orbit.mjs'
import { mainPanel, macState, showWindow, inspectWindow, checkDisplay } from './display.mjs'
const headed = process.env.M5_HEADED === '1'
if (headed)
  assert.ok(['--m5', '--soak'].includes(process.argv[2]), 'Use M5_HEADED=1 with --m5 or --soak')
const panel = headed ? mainPanel() : undefined
const soak = process.argv[2] === '--soak'
if (soak) preflight()
const sweep = process.argv[2] === '--sweep'
const rounded = (row) =>
  Object.fromEntries(
    Object.entries(row).map(([k, v]) => [k, typeof v === 'number' ? Number(v.toFixed(2)) : v]),
  )
const machine = soak || sweep || process.argv[2] === '--m5'
const route = soak ? 'orbit' : process.argv[machine ? 3 : 2]
// Opt in to the same sight line with the opposite physical traversal. Keep
// the ordinary sweep unchanged. Save positions for tools/shadowPacing.mjs.
const avenueReturn = process.argv[2] === '--m5' && route === 'avenueReturn'
// A single named tree pass can be replayed with the same inputs as the suite.
const treeRoutes = [
  ['underPomone', '0,55.4,99.5,1.62,180,43,0', 'w', 0],
  ['galleryTree', '0,61.25,80.5,1.62,180,43,0', 'w', 0],
  ['pastPrimavera', '0,-40.5,101,1.62,-90,34,0', 'w', 0],
  // Strafe along the aisle. Keep the fine wire, flower heads and
  // two clipped crowns in view through the middle of the pass.
  ['pomoneAisle', '0,14.2,105.8,1.62,180,0,0', 'a', 0],
]
// Cross both faceted windows from opposite sides of the street.
const caseRoutes = [
  ['acropole', '1,5.68,-32.5,1.62,90,-6,0', 'd', 0],
  ['becker', '1,-5.35,24.6,1.62,-90,-6,0', 'd', 0],
]
// Include the full bank crossing proof, grazing SIEGEL and a new
// non-instanced shadow caster entering the garden during motion.
const bankRoutes = [
  ['porteWest', '0,-9.38,-174,1.62,180,15,0', 'w', 0],
  ['clockWalk', '0,-22.15,-184,1.62,180,14.2,0', 'w', 0],
  ['lambert', '0,8.75,165,1.62,0,-4,0', 'w', 0],
]
const shopStations = new Map([
  ['redfernRiver', 59.825],
  ['redfernAvenue', 59.825],
  ['enamel', -24.7],
  ['simultaneStreet', -14.96],
  ['simultaneRiver', -14.96],
])
const districtRoutes = [
  ['redfernRiver', '1,-17.38,51.45,1.62,90,5,0', 'd', 0],
  ['redfernAvenue', '1,-4.52,51.45,1.62,-90,6,0', 'a', 0],
  ['redfernFront', '1,-19.68,70.94,1.62,0,10,0', 'd', 0],
  ['enamel', '1,17.38,-32.5,1.62,-90,6,0', 'a', 0],
  ['simultaneStreet', '1,-4.52,-23.35,1.62,-90,5,0', 'a', 0],
  ['simultaneRiver', '1,-17.38,-23.35,1.62,90,4,0', 'd', 0],
  ['northFurs', '1,5.58,-29.25,1.62,90,6,0', 'a', 0],
  ['westFurs', '1,-5.56,-42,1.62,-90,5,0', 'a', 0],
  ['ceramics', '1,17.2,26.04,1.62,-90,6,0', 'a', 0],
  ['dumas', '1,5.68,17.4,1.62,90,-4,0', 'd', 0],
  ['clichy', '0,38.4,183.5,1.62,0,3,0', 'w', 0],
  ['southSteps', '0,39,208.1,1.62,90,5,0', 'w', 0],
  ['southArcade', '0,58.45,201,1.62,180,0,0', 'w', 0],
]
const suites = { canopy: treeRoutes, cases: caseRoutes, banks: bankRoutes, district: districtRoutes }
const selected = Object.entries(suites).find(
  ([suite, rows]) => route === suite || rows.some(([name]) => name === route),
)
const emulated = machine ? { width: 1440, height: 932 } : { width: 1512, height: 982 }
const server = process.env.SITE_URL
  ? null
  : await preview({ base: '/paris-exposition/', preview: { host: '127.0.0.1', port: 4246 } })
const site = process.env.SITE_URL || server.resolvedUrls.local[0]
const folder = process.env.QA_DIR || (headed ? '.test/m5-headed' : machine ? '.test/m5' : '.test/motion')
mkdirSync(folder, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: !headed,
  args: headed ? ['--start-maximized'] : [],
})
let orbitLaps = []
const results = [],
  errors = []
try {
  for (const pixels of sweep ? [1600000, 0, 2880 * 1864] : [0]) {
    for (const [name, pose, key, turn] of [
      ...(selected
        ? selected[1]
        : [
            ...(soak ? [['orbit', orbitPose, 'w', 0]] : []),
            ['backwards', '1,11.25,-3.7,1.72,0,17,0', 's', 0],
            ['diagonal', '1,11.25,-3.7,1.72,24,17,0', 's', 0],
            ['avenue', '0,0,21,1.72,0,4,0', 'w', 0],
            // Sweep past the new shop on the avenue. Shift+A and the
            // captured look drag trace 100° of a 9.63 m radius arc.
            ...(route === 'herbst' ? [['herbst', '0,6.23,28.43,1.62,40,1,0', 'a', 0]] : []),
            // Cross three gallery bays with the carved canopies overhead.
            ...(route === 'gallery' ? [['gallery', '0,54.75,109.3,1.62,90,34,0', 'd', 0]] : []),
            ...(route === 'pomoneClimb'
              ? [['pomoneClimb', '0,23.425554,99.565554,1.62,135,10,0', 'w', 0]]
              : []),
            ...(route === 'pomoneDescend'
              ? [['pomoneDescend', '0,35.354445,111.494445,1.62,135,10,0', 's', 0]]
              : []),
            ...(avenueReturn ? [['avenueReturn', '0,0,4.2,1.72,0,4,0', 's', 0]] : []),
            ['crossing', '0,15.9,0,1.72,-90,5,0', 'w', 530],
            ['river', '0,-103,10,7,92,-8,1', 'w', 190],
            ['garden', '0,0,94,1.72,176,6,0', 'w', 340],
          ]),
    ]) {
      if (route && selected?.[0] !== route && name !== route) continue
      const page = await browser.newPage(
        headed ? { viewport: null } : { viewport: emulated, deviceScaleFactor: 2 },
      )
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text())
      })
      await page.addInitScript(installProbe, {
        mode: 'whole',
        walkPixels: pixels || undefined,
        capturePose:
          shopStations.has(name) ||
          name === 'redfernFront' ||
          soak ||
          name === 'herbst' ||
          avenueReturn ||
          (machine && route === 'avenue'),
      })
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
      const pid = headed ? await showWindow(page) : undefined
      await page.waitForTimeout(650)
      const display = headed
        ? { panel, before: macState(pid), begin: await page.evaluate(inspectWindow, true) }
        : undefined
      if (display) assert.ok(display.before.chrome, 'Test window was not foregrounded')
      const viewport = display?.begin.viewport ?? emulated
      const gpu =
        machine &&
        (await page.evaluate(() => {
          const gl = document.querySelector('#view').getContext('webgl2')
          return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
        }))
      if (machine) assert.match(gpu, /Apple M5\b/)
      // Arm the timer on actual movement. The river route is a flight.
      const onFoot = pose.split(',')[6] === '0'
      if (onFoot) await page.keyboard.down('Shift')
      await page.evaluate(measureInput)
      await page.evaluate(() => {
        window.locationChanges = []
        new MutationObserver(() => window.locationChanges.push(performance.now())).observe(
          document.querySelector('#captions'),
          { childList: true, subtree: true, attributes: true, attributeFilter: ['id'] },
        )
      })
      await page.mouse.move(740, 490)
      await page.mouse.down()
      await page.evaluate(() =>
        window.addEventListener('keydown', () => (window.start = performance.now()), { once: true }),
      )
      await page.keyboard.down(key)
      await page.evaluate(
        async ({ x, lap, ms }) => {
          const c = document.querySelector('#view')
          const samples = []
          while (performance.now() - window.start < ms) {
            const t = await new Promise(requestAnimationFrame)
            samples.push(t)
            // Continuing a captured drag outside the canvas leaves the
            // application in charge of yaw, speed, ground and collisions.
            if (x || lap)
              c.dispatchEvent(
                new PointerEvent('pointermove', {
                  pointerId: 1,
                  clientX: lap
                    ? 740 - (360 / 0.19) * (Math.max(0, t - window.start) / lap)
                    : 740 + x * Math.sin((t - window.start) * 0.0014),
                  clientY: 490,
                  buttons: 1,
                }),
              )
          }
          window.samples = samples
          window.end = performance.now()
        },
        {
          x: turn,
          lap: soak ? period : name === 'herbst' ? (4200 * 360) / 100 : 0,
          ms: soak ? duration : 4200,
        },
      )
      await page.keyboard.up(key)
      await page.mouse.up()
      await page.waitForFunction(() => window.walkCompleted > 0)
      if (onFoot) await page.keyboard.up('Shift')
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
      if (display) {
        display.end = await page.evaluate(inspectWindow, false)
        display.after = macState(pid)
        console.log(display)
      }
      // Exercise the actual bookmark encoder after timing, without
      // overwriting the user's clipboard.
      const finalPose = await page.evaluate(async () => {
        const saved = new Promise((resolve) => {
          navigator.clipboard.writeText = async (s) => resolve(s)
          setTimeout(() => resolve(''), 2500)
        })
        document.querySelector('#share').click()
        return new URL(await saved).hash.slice(1).split(',').slice(1, 6).map(Number)
      })
      const label = machine ? name + '-' + (pixels || 'shipping') : name
      writeFileSync(
        folder + '/' + label + '.json',
        JSON.stringify({
          url,
          finalPose,
          gpu,
          chrome: browser.version(),
          viewport,
          display,
          pixels,
          ...data,
        }),
      )
      if (display) checkDisplay(display)
      assert.equal(data.disjoint, false)
      if (machine)
        assert.ok(
          Math.abs(data.size[0] * data.size[1] - (pixels || 2400000)) < 5000,
          'sweep resolution was not applied',
        )
      let travelled = 0
      if (soak) {
        const laps = measureLaps(data)
        writeFileSync(folder + '/orbit-laps.json', JSON.stringify(laps, null, 2))
        console.table(laps.map(rounded))
        orbitLaps = laps
        travelled = laps.reduce((total, lap) => total + lap.metres, 0)
      }
      assert.ok(
        data.walkStart <= data.start &&
          data.end <= data.walkEnd &&
          data.walkEnd <= data.walkCompleted &&
          Number.isFinite(data.walkCompleted),
        'Invalid input or completion times',
      )
      const f = data.frames.filter((v) => v.time >= data.walkStart && v.time < data.walkEnd)
      assert.ok(
        f.length && f.every((v) => v.gpu.frame > 0 && Object.keys(v.gpu).length === 1),
        'Missing whole-frame GPU observation',
      )
      const movement = f.filter((x) => 'street mirrors' in x.cpu).length / f.length
      const [, originX, originZ] = pose.split(',').map(Number)
      const distance = Math.hypot(finalPose[0] - originX, finalPose[1] - originZ)
      if (name === 'backwards') {
        // The original 0° departure reaches the opposite wall after 9.6 m.
        assert.ok(Math.abs(distance - 9.6) < 0.15 && Math.abs(finalPose[0] - originX) < 0.01)
      } else {
        assert.ok(movement >= 0.95, name + ' stalled along route')
        if (soak) assert.ok(distance < 0.4 && travelled > 287, 'Orbit failed to close')
        else assert.ok(distance > 1, name + ' stalled along route')
        const yawDelta = finalPose[3] - Number(pose.split(',')[4])
        if (turn) assert.ok(Math.abs(((yawDelta + 540) % 360) - 180) > 5, name + ' did not turn')
        if (districtRoutes.some(([id]) => id === name)) {
          assert.ok(distance >= 16.5 && distance < 17.3, name + ' incomplete route')
          if (name === 'redfernFront')
            assert.ok(
              f.some(({ pose: [x, z] }) => Math.abs(x + 11.9) < 0.08 && Math.abs(z - originZ) < 0.01),
              'missed bank window',
            )
          const station = shopStations.get(name)
          if (station !== undefined)
            assert.ok(
              f.some(({ pose: [x, z] }) => Math.abs(z - station) < 0.08 && Math.abs(x - originX) < 0.01),
              name + ' missed glazing',
            )
          if (name === 'southSteps' || name === 'southArcade')
            assert.equal(groundHeight(finalPose[0], finalPose[1]), 0.8)
        }
        if (name === 'diagonal')
          assert.ok(distance >= 16.5 && distance < 17.3, 'Incomplete diagonal departure')
        if (name === 'pomoneClimb' || name === 'pomoneDescend') {
          assert.ok(distance >= 16.5 && distance < 17.3, name + ' incomplete stair crossing')
          assert.equal(
            groundHeight(finalPose[0], finalPose[1]),
            name === 'pomoneClimb' ? pomoneFront.landing : 0,
          )
        }
        if (name === 'herbst') {
          assert.ok(
            Math.hypot(finalPose[0] - 6.23, finalPose[1] - 13.69) < 0.4 && Math.abs(yawDelta - 100) < 2,
            'Incomplete turn past Herbst',
          )
          // The optical axis passes the aperture near the plate 37 station.
          assert.ok(
            f.some(
              ({ pose: [x, z, yaw] }) =>
                Math.hypot(x - 2.795, z - 21.13) < 0.4 && Math.abs(yaw - 90) < 2,
            ),
            'Missed the view through the Herbst window',
          )
        }
        if (name === 'gallery')
          assert.ok(
            Math.abs(finalPose[1] - 126.1) < 0.3 && Math.abs(finalPose[0] - 54.75) < 0.01,
            'Incomplete traverse under the gallery capitals',
          )
        if (name === 'acropole' || name === 'becker') {
          const endZ = name === 'acropole' ? -15.7 : 7.8
          assert.ok(
            Math.abs(finalPose[1] - endZ) < 0.3 && Math.abs(finalPose[0] - originX) < 0.01,
            'Incomplete window traverse',
          )
        }
        if (avenueReturn)
          assert.ok(
            Math.abs(finalPose[0]) < 0.01 && Math.abs(finalPose[1] - 21) < 0.3,
            'Did not back up the avenue to the original starting point',
          )
      }
      const gaps = f.slice(1).map((p, i) => p.time - f[i].time)
      const timing = summary(gaps)
      const r = (v) => Math.round(v * 10) / 10
      const cadence = data.samples.slice(1).map((x, i) => x - data.samples[i])
      const gpuTimes = summary(f.map((p) => p.gpu.frame))
      assert.ok(gpuTimes.p50 > 0, 'GPU timer did not advance')
      const row = {
        metres: soak ? travelled : distance,
        moving: 100 * movement,
        name: label,
        completed: (1000 * f.length) / (data.walkCompleted - data.walkStart),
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
            afterMs: r(prev.time - data.walkStart),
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
  orbitLaps.forEach(checkLap)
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
        row.completed >= 57 &&
          row.rafLate <= (soak ? Math.floor((2 * duration) / 4200) : 2) &&
          row.worst <= 50 &&
          row.gpu95 <= 16.67,
        row.name + ' missed M5 budget',
      )
    assert.ok(row.fps >= 57 && row.p95 <= 21 && row.p99 <= 34, row.name + ' missed motion budgets')
  }
} finally {
  await browser.close()
  await server?.close()
}
