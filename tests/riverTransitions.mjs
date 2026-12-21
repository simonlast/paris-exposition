// Two fresh worlds follow identical camera transitions at fixed time.
// Compare every pixel, including window captures that outlive a river update.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({
  server: { host: '127.0.0.1', hmr: false },
  logLevel: 'error',
  plugins: [
    {
      name: 'river-control',
      enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('/src/world.ts')) return
        const guard = '!riverBehindDeck(camera, true)'
        assert.ok(code.includes(guard) && code.includes('return draw'), 'River test hooks changed')
        return code
          .replace(guard, `(location.search === '?full' || ${guard})`)
          .replace('return draw', 'return Object.assign(draw, { water })')
      },
    },
  ],
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const full = await capture('?full')
  const reduced = await capture('')
  const rows = reduced.map(({ view, river, calls, triangles, seen, hash }, i) => ({
    view,
    river,
    control: full[i].river,
    saved: full[i].calls - calls,
    triangles: full[i].triangles - triangles,
    exact: hash === full[i].hash,
    seen,
  }))
  console.table(rows)
  for (const row of rows) assert.ok(row.exact, 'Changed pixels at ' + row.view)
  assert.ok(
    rows.slice(0, 5).every((r) => !r.river && r.saved > 0),
    'No reduction on the DELZA footway',
  )
  assert.ok(
    rows.slice(1, 5).every((r) => !r.seen),
    'Water visible through a window while backing up',
  )
  for (const view of ['11.25,0,0,17', '10.79,3.94,-2.2,5', '14.31,1.02,-155,5']) {
    const row = rows.find((r) => r.view === view)
    assert.ok(row?.control && !row.river && row.saved > 0, 'Missing opaque sill comparison at ' + view)
  }
  for (const view of ['-5.5,-1.65,15.78,6', '5.34,-2.14,157.77,6', '5.56,1.34,193.77,6']) {
    const row = rows.find((r) => r.view === view)
    assert.ok(row?.control && !row.river && row.saved > 0, 'Missing orbit savings at ' + view)
  }
  const exposed = rows.find((r) => r.view === '14.14,2.98,-189,5')
  assert.ok(
    exposed?.river && exposed.seen.includes('scene'),
    'Exposed water behind the railing disappeared',
  )
  assert.ok(rows.at(-1).river && rows.at(-1).seen.includes('scene'), 'Open river control missing')
} finally {
  await browser.close()
  await server.close()
}

async function capture(query) {
  const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/river-control.html*', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<canvas style="width:1512px;height:982px"></canvas>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'river-control.html' + query)
  const rows = await page.evaluate(walk)
  await page.close()
  assert.deepEqual(errors, [])
  return rows
}

async function walk() {
  let frame, stage
  window.renderProbe = {
    frame() {
      frame = { river: false }
    },
    begin(name) {
      stage = name
      if (name === 'river') frame.river = true
    },
    end() {},
    present(calls, triangles) {
      Object.assign(frame, { calls, triangles })
    },
  }
  const canvas = document.querySelector('canvas')
  const { world } = await import('/src/world.ts')
  const draw = await world(canvas)
  const gl = canvas.getContext('webgl2')
  // A passing sample means the water was visible to this camera. Cube
  // captures can see it even when the footway hides it from the eye.
  const type = gl.ANY_SAMPLES_PASSED,
    pending = []
  draw.water.onBeforeRender = () => {
    const q = gl.createQuery()
    pending.push({ q, stage })
    gl.beginQuery(type, q)
  }
  draw.water.onAfterRender = () => gl.endQuery(type)
  const start = [11.25, -3.7]
  const route = [
    start,
    [11.25, -3.5],
    [11.25, -2.5],
    [11.25, -1],
    [11.25, -0.3],
    [11.25, 0],
    start,
    [11.25, 0, 0, 0],
    start,
    [8.48, 0, 2, 0],
    start,
    [0, 0],
    [-11.25, 3.7, 180],
    [-11.25, 1, 180],
    [-11.25, -1, 180],
    [-11.25, 3.7, 180],
    [-5.5, -1.65, 15.78, 6],
    [-1.12, -5.68, 78.44, 6],
    [5.34, -2.14, 157.77, 6],
    [5.56, 1.34, 193.77, 6],
    [34.7, 100, 175],
    start,
    [15, 0, 80, -10],
    [10.79, 3.94, -2.2, 5],
    [14.31, 1.02, -155, 5],
    [14.14, 2.98, -189, 5],
    start,
    [-103, 10, 92, -8, 7],
  ]
  const rows = []
  for (const [x, z, yaw = 0, pitch = 17, y = 1.72] of route) {
    draw({ x, z, yaw, pitch, y }, 0)
    const pixels = new Uint8Array(canvas.width * canvas.height * 4)
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    if (!pixels.some((v, i) => i % 4 === 1 && v > 35)) throw Error('Empty frame')
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', pixels)).join(',')
    const seen = [],
      until = performance.now() + 3000
    for (const { q, stage } of pending) {
      while (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) {
        if (performance.now() > until) throw Error('Water query timed out')
        await new Promise((resolve) => setTimeout(resolve, 2))
      }
      if (gl.getQueryParameter(q, gl.QUERY_RESULT)) seen.push(stage)
      gl.deleteQuery(q)
    }
    pending.length = 0
    if (gl.getError()) throw Error('WebGL error')
    rows.push({ ...frame, view: [x, z, yaw, pitch].join(','), hash, seen: seen.join(' ') })
  }
  return rows
}
