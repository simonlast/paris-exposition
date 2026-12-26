// node tests/treeStability.mjs • walk distance with no wind and a fixed projection
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const out = resolve(process.env.QA_DIR || '.test/treeStability')
mkdirSync(out, { recursive: true })
const server = await createServer({
  cacheDir: resolve(out, 'vite'),
  server: { host: '127.0.0.1', hmr: false, watch: null },
  optimizeDeps: { exclude: ['three'] },
  logLevel: 'error',
})
const browser = await chromium.launch({ channel: 'chrome' })
try {
  await server.listen()
  const page = await browser.newPage()
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/tree.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><link rel="icon" href="data:,">' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'tree.html')
  const rows = await page.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { grove, foliageTexture } = await import('/src/plants/foliage.ts')
    const { closeCity } = await import('/src/kit/kit.ts')
    const renderer = new T.WebGLRenderer()
    const maps = await foliageTexture(renderer)
    renderer.setClearColor(0, 0)
    const ppm = 32,
      w = 12 * ppm,
      h = 14 * ppm
    const target = new T.WebGLRenderTarget(w, h, { samples: 4 })
    const data = new Uint8Array(4 * w * h)
    if (renderer.capabilities.maxSamples < 4) throw Error('Need 4x MSAA')
    // The orthographic window always sees the whole tree. Include the branches
    // behind a close eye as well. No crop, dolly magnification or wind.
    const eye = new T.OrthographicCamera(-6, 6, 14 - 1.62, -1.62, -10, 75)
    eye.layers.enable(closeCity)
    const clip = new T.Frustum(),
      matrix = new T.Matrix4()
    const rows = []
    const shift = { value: 0 }
    const samples = [true, false].flatMap((garden) =>
      [0.48, 2.56, 4.89].map((angle, form) => ({ garden, angle, form })),
    )
    for (const { garden, angle, form } of samples) {
      const scene = new T.Scene()
      const { atOnce } = await import('/src/marquetry/turns.ts')
      const advance = atOnce(
        grove(scene, maps, [{ garden, x: 0, z: 0, width: 0.93, height: 12, angle }]),
      )
      // Write 1 to green for each surviving sample. Looking at alpha
      // directly would square a partial alpha-to-coverage transition.
      // Red counts visible fragments over 2 cm from their modelled position.
      for (const mat of new Set(scene.children.map((m) => m.material))) {
        const setup = mat.onBeforeCompile
        mat.onBeforeCompile = function (shader, renderer) {
          setup.call(this, shader, renderer)
          shader.uniforms.testShift = shift
          const varying = 'varying vec3 moved;\n'
          const project = '#include <project_vertex>',
            output = '#include <opaque_fragment>'
          if (!shader.vertexShader.includes(project) || !shader.fragmentShader.includes(output))
            throw Error('Probe insertion failed')
          shader.vertexShader =
            varying +
            'uniform float testShift;\n' +
            shader.vertexShader.replace(
              project,
              'transformed.y+=testShift; moved=mat3(modelMatrix*instanceMatrix)*(transformed-position);\n' +
                project,
            )
          shader.fragmentShader =
            varying +
            shader.fragmentShader.replace(
              output,
              output + '\n gl_FragColor.rgb=vec3(step(.02,length(moved)),1.,0.);',
            )
        }
      }
      for (const side of [0, 1, 2, 3]) {
        const dx = [0, 1, 0, -1][side],
          dz = [1, 0, -1, 0][side]
        const capture = (distance, lock = distance, perspective = false) => {
          const camera = perspective
            ? new T.PerspectiveCamera((2 * Math.atan(7 / distance) * 180) / Math.PI, w / h, 0.1, 85)
            : eye
          camera.layers.enable(closeCity)
          camera.matrixWorldAutoUpdate = true
          camera.position.set(dx * distance, 1.62, dz * distance)
          camera.lookAt(0, perspective ? (distance < 20 ? 4.8 : 7) : 1.62, 0)
          camera.updateMatrixWorld()
          clip.setFromProjectionMatrix(
            matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
          )
          // Locked control. Leave the real projection and view matrices intact,
          // overriding only the distance input to CPU selection and shader LOD.
          camera.matrixWorldAutoUpdate = false
          const lod = new T.Vector3(dx * lock, 1.62, dz * lock)
          camera.matrixWorld.setPosition(lod)
          advance(0, lod, clip)
          renderer.setRenderTarget(target)
          renderer.render(scene, camera)
          renderer.setRenderTarget(null)
          renderer.readRenderTargetPixels(target, 0, 0, w, h, data)
          const a = new Uint8Array(w * h)
          let drift = 0
          for (let i = 0; i < a.length; i++) {
            a[i] = data[4 * i + 1]
            drift += data[4 * i]
          }
          a.drift = drift / 255
          return a
        }
        // A synthetic 6 cm displacement must be detected at the far eye.
        if (side === 0) {
          shift.value = 0.06
          if (capture(51).drift < 10000) throw Error('Insensitive position control')
          shift.value = 0
        }
        function measure(a, b) {
          let rise = 0,
            fall = 0,
            total = 0,
            above = 0,
            delta = 0
          const cells = new Int32Array(12 * 14)
          for (let i = 0; i < a.length; i++) {
            total += a[i]
            const d = b[i] - a[i]
            if (i >= 7 * ppm * w) {
              above += a[i]
              delta += Math.abs(d)
            }
            if (!d) continue
            if (d > 0) rise += d
            else fall -= d
            cells[12 * Math.floor(i / (w * ppm)) + Math.floor((i % w) / ppm)] += d
          }
          if (total < 4 * ppm * ppm * 255 || above < 1 * ppm * ppm * 255) throw Error('Missing crown')
          return {
            drift: b.drift,
            area: total / (ppm * ppm * 255),
            flux: (100 * (rise + fall)) / total,
            high: (100 * delta) / above,
            local: (100 * Math.max(...cells.map(Math.abs))) / (ppm * ppm * 255),
          }
        }
        for (const [lo, hi] of [
          [2, 21],
          [21, 51],
        ]) {
          const near = lo === 2
          const first = capture(lo)
          let last = first,
            travel = 0
          const row = {
            garden,
            form,
            side,
            near,
            step: 0,
            at: 0,
            local: 0,
            high: 0,
            drift: first.drift,
            parallax: 0,
            excess: 0,
          }
          for (let d = lo + 0.25; d <= hi; d += 0.25) {
            const current = capture(d)
            const m = measure(last, current)
            if (m.area < 24 || m.area > 65) throw Error('Unexpected crown area ' + m.area)
            travel += m.area * m.flux
            if (m.flux > row.step) {
              row.step = m.flux
              row.at = d
            }
            row.high = Math.max(row.high, m.high)
            row.local = Math.max(row.local, m.local)
            row.drift = Math.max(row.drift, m.drift)
            last = current
          }
          const endpoints = measure(first, last)
          // Each pixel gets one monotone change for free. Count the extra
          // out-and-back distance once, in percent of starting projected area.
          row.reversal = (travel / endpoints.area - endpoints.flux) / 2
          row.total = endpoints.flux
          row.locked = measure(first, capture(hi, lo)).flux
          for (const d of near ? [3, 5, 7, 9, 11, 13, 15] : [29, 34, 37, 42, 46]) {
            const old = capture(d, d, true)
            const freeze = capture(d + 0.25, d, true)
            const next = capture(d + 0.25, d + 0.25, true)
            row.parallax = Math.max(row.parallax, measure(old, freeze).flux)
            row.excess = Math.max(row.excess, measure(freeze, next).flux)
            row.drift = Math.max(row.drift, old.drift, freeze.drift, next.drift)
          }
          rows.push(row)
        }
      }
    }
    if (renderer.getContext().getError()) throw Error('WebGL error')
    return rows
  })
  writeFileSync(resolve(out, 'sweep.json'), JSON.stringify(rows))
  assert.deepEqual(errors, [])
  console.table(
    rows.map((r) =>
      Object.fromEntries(
        Object.entries(r).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(3) : v]),
      ),
    ),
  )
  assert.equal(rows.length, 48)
  // Measure occupied-area exchange across 25 cm and the full travel range.
  for (const r of rows) {
    const id = [r.garden ? 'garden' : 'park', r.form, r.side, r.near ? 'near' : 'far'].join(' ')
    assert.equal(r.drift, 0, id + ' visible displacement')
    assert.ok(r.locked < 0.01, id + ' unstable locked projection')
    assert.ok(r.parallax > (r.near ? 5 : 0.1), id + ' missing perspective movement')
    // Small steps can still accumulate into a disappearing crown.
    assert.ok(r.total < 0.01, id + ' cumulative change ' + r.total)
    assert.ok(r.step < 0.01, id + ' peak at ' + r.at)
    assert.ok(r.high < 0.9 && r.local < 6, id + ' upper crown or square-metre coverage jump')
    assert.ok(r.reversal < (r.near ? 8 : 3), id + ' excessive repeated change')
    assert.ok(r.excess < (r.near ? 1.8 : 0.8), id + ' change beyond perspective')
  }
} finally {
  await browser.close()
  await server.close()
}
