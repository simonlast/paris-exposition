// Diagnostic only. Hold the world clock still, replay the same poses
// in fresh worlds, and count work submitted by perspective cameras.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({
  logLevel: 'error',
  cacheDir: '.test/rail-savings/vite',
  server: { host: '127.0.0.1', watch: null, hmr: false },
  plugins: [
    {
      name: 'rail-control',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('/src/bridgeIron.ts')) {
          const gate = 'h <= 2.1 ? 16 : 14'
          assert.ok(code.includes(gate), 'Iron web gate changed')
          return code.replace(gate, '(!globalThis.deckOnly && h <= 2.1) ? 16 : 14')
        }
        if (id.endsWith('/src/world.ts')) {
          const gate = 'riverBehindDeck(camera, true)'
          assert.ok(code.includes(gate) && code.includes('return draw'), 'Water gate changed')
          return code
            .replace(gate, 'riverBehindDeck(camera, !globalThis.deckOnly)')
            .replace('return draw', 'return Object.assign(draw, {renderer, reflection})')
        }
      },
    },
  ],
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const baseline = await run(true),
    trial = await run(false)
  const rows = []
  for (const path of Object.keys(baseline)) {
    const a = baseline[path],
      b = trial[path]
    assert.equal(a.length, b.length)
    for (const [i, c] of a.entries()) {
      assert.equal(c.hash, b[i].hash, path + ' framebuffer ' + i)
      assert.ok(c.tris >= b[i].tris && c.calls >= b[i].calls, path + ' increase ' + i)
    }
    const sum = (list, k) => list.reduce((v, c) => v + c[k], 0)
    const water = sum(a, 'river') - sum(b, 'river')
    if (path === 'open') assert.equal(sum(b, 'river'), b.length, 'Open water missing')
    else assert.ok(water > 0, 'No river savings on ' + path)
    if (path === 'crossing')
      assert.ok(a[0].tris > b[0].tris && a[0].river === b[0].river, 'Web control missing')
    const mean = (list, k) => Math.round(sum(list, k) / a.length)
    rows.push({
      path,
      exact: a.length,
      beforeCalls: mean(a, 'calls'),
      afterCalls: mean(b, 'calls'),
      beforeTriangles: mean(a, 'tris'),
      afterTriangles: mean(b, 'tris'),
      beforeRivers: sum(a, 'river'),
      afterRivers: sum(b, 'river'),
    })
  }
  console.table(rows)
} finally {
  await browser.close()
  await server.close()
}

async function run(deckOnly) {
  const page = await browser.newPage({ viewport: { width: 1569, height: 1019 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/savings.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<canvas style="width:1569px;height:1019px"></canvas>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'savings.html')
  const rows = await page.evaluate(sample, deckOnly)
  await page.close()
  assert.deepEqual(errors, [])
  return rows
}

async function sample(deckOnly) {
  globalThis.deckOnly = deckOnly
  const { walkStep, rad } = await import('/src/model.ts')
  const canvas = document.querySelector('canvas')
  const draw = await (await import('/src/world.ts')).world(canvas)
  const { renderer, reflection } = draw,
    gl = renderer.getContext()
  let frame
  const submit = renderer.renderBufferDirect
  renderer.renderBufferDirect = function (camera, ...args) {
    const start = renderer.info.render.triangles
    submit.call(this, camera, ...args)
    const tris = renderer.info.render.triangles - start
    if (frame && camera.isPerspectiveCamera && tris > 0) {
      frame.tris += tris
      frame.calls++
      if (camera === reflection) frame.river = 1
    }
  }
  const pixels = new Uint8Array(1569 * 1019 * 4)
  async function capture(pose) {
    draw({ ...pose, x: pose.x + 0.01 }, 1500)
    frame = { tris: 0, calls: 0, river: 0 }
    draw(pose, 1500)
    if (canvas.width !== 1569 || canvas.height !== 1019 || !frame.calls) throw Error('Invalid view')
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    if (gl.getError() || !pixels.some((x, i) => i % 4 === 1 && x > 35))
      throw Error('Invalid framebuffer')
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', pixels))).join(',')
    const record = { ...frame, hash }
    frame = null
    return record
  }
  const crossing = [],
    approach = [],
    open = []
  const p = { x: 15.9, z: 0, y: 1.72, pitch: 5 }
  for (let i = 0; i <= 240; i++) {
    const yaw = -90 - 530 * 0.19 * Math.sin((i * 1.4) / 60)
    crossing.push(await capture({ ...p, yaw }))
    walkStep(p, (4 / 60) * Math.sin(yaw * rad), (-4 / 60) * Math.cos(yaw * rad))
  }
  for (let i = 0; i <= 168; i++)
    approach.push(await capture({ x: 11.25, z: 5.75 - i / 16, y: 1.72, yaw: 0, pitch: 14 }))
  for (const [x, z, y, yaw, pitch] of [
    [15, 0, 1.72, 80, -10],
    [14.14, 2.98, 1.72, -189, 5],
    [-103, 10, 7, 92, -8],
  ])
    open.push(await capture({ x, z, y, yaw, pitch }))
  return { crossing, approach, open }
}
