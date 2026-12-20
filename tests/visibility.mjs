// Compare each frozen view to a fresh world transform traversal with
// untrimmed batches. Only this server instruments the scene and draw hooks.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { matches } from '../src/matches.ts'
const server = await createServer({
  server: { host: '127.0.0.1', hmr: false, port: 4241 },
  logLevel: 'error',
  plugins: [
    {
      name: 'measure-visibility',
      enforce: 'pre',
      transform(source, id) {
        if (id.endsWith('/src/streetMaterials.ts'))
          return source.replace(
            'if (rect === null) {',
            'if (rect === null && window.maskEnabled) { window.emptyRows++',
          )
        if (id.endsWith('/src/renderer/paneMask.ts'))
          return source.replace('if (rect)', 'if (rect && window.maskEnabled)')
        if (id.endsWith('/src/world.ts'))
          return source
            .replace(
              '!riverBehindDeck(camera, true)',
              '(!window.maskEnabled || !riverBehindDeck(camera, true))',
            )
            .replace(
              'scene.matrixWorldAutoUpdate = false',
              'window.refreshDepth = () => { renderer.shadowMap.needsUpdate = true };' +
                'window.testScene = scene;scene.matrixWorldAutoUpdate = false',
            )
        if (id.endsWith('/src/renderer/staticBatches.ts') || id.endsWith('/src/renderer/groundRows.ts'))
          return source.replace(
            'mesh.onBeforeRender =',
            'window.batches.push(mesh);mesh.onBeforeRender =',
          )
      },
    },
  ],
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/visibility.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<canvas style="width:1440px;height:900px"></canvas>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'visibility.html')
  const cams = [
    { x: 17.1, y: 1.72, z: -10.5, yaw: -44, pitch: 3 },
    { x: 18.1, y: 1.72, z: -23, yaw: -154, pitch: 7 },
    ...[5.75, 0, -5.38].map((z) => ({ x: 11.25, y: 1.72, z, yaw: 0, pitch: 14 })),
    ...[-3.7, -2, -0.5, 0].map((z) => ({ x: 11.25, z, y: 1.72, yaw: 0, pitch: 17 })),
    ...[21, 14, 4, 0, -4, -14, -21].map((z) => ({ x: 0, y: 1.72, z, yaw: 0, pitch: 4 })),
    ...[3, -3, 5, -5].map((x) => ({ x, y: 1.72, z: 4, yaw: 180, pitch: -6 })),
    ...[-7.9, 4.7].map((x) => ({ x, y: 1.72, z: 0, yaw: 60, pitch: -3 })),
    { x: 8.48, y: 1.72, z: 0, yaw: 170, pitch: 23 },
    { x: -33, y: -3.7, z: 63.45, yaw: 91, pitch: 9 },
    ...[-125, -103, 108].map((x) => ({ x, y: 7, z: 10, yaw: x < 0 ? 92 : -95, pitch: -8 })),
    { x: -88, y: 7, z: 11, yaw: 92, pitch: -8 },
    ...matches.filter((m) => ['A45530', 'A47195', '751', 'A73764X'].includes(m.id)),
    ...[-90, 90].map((yaw) => ({ x: 0, z: 0, y: 1.72, yaw, pitch: 4 })),
  ]
  const results = await page.evaluate(async (cameras) => {
    window.batches = []
    window.emptyRows = 0
    let count
    window.renderProbe = {
      frame() {},
      begin(stage) {
        if (stage === 'river') window.hasRiver = true
      },
      end() {},
      present(c, t) {
        count = { calls: c, triangles: t }
      },
    }
    const canvas = document.querySelector('canvas')
    const { world } = await import('/src/world.ts')
    const draw = await world(canvas)
    const gl = canvas.getContext('webgl2')
    const hooks = window.batches.map((m) => m.onBeforeRender)
    const shadowHooks = window.batches.map((m) => m.onBeforeShadow)
    const empty = () => {}
    function capture(cam, enabled, depth = false) {
      window.maskEnabled = depth || enabled
      window.testScene.matrixWorldAutoUpdate = !window.maskEnabled
      window.batches.forEach((mesh, i) => {
        mesh.onBeforeRender = window.maskEnabled ? hooks[i] : empty
        mesh.onBeforeShadow = depth && !enabled ? empty : shadowHooks[i]
      })
      const lens = cam.id ? cam : undefined
      // Force a fresh mirror and LOD pass on both sides.
      draw({ ...cam, x: cam.x + 0.001 }, 0, lens)
      // The eye nudge alone will reuse the same cached sun tile.
      if (depth) window.refreshDepth()
      window.emptyRows = 0
      window.hasRiver = false
      draw(cam, 0, lens)
      const pixels = new Uint8Array(canvas.width * canvas.height * 4)
      gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      if (gl.getError() !== 0 || !pixels.some((v, i) => i % 4 === 1 && v > 35))
        throw Error('Bad frame capture')
      return { ...count, pixels, river: window.hasRiver, emptyRows: window.emptyRows }
    }
    function compare(cam, depth) {
      const b = capture(cam, true, depth),
        a = capture(cam, false, depth)
      let mismatch = 0
      for (let i = 0; i < a.pixels.length; i += 4)
        if (
          a.pixels[i] !== b.pixels[i] ||
          a.pixels[i + 1] !== b.pixels[i + 1] ||
          a.pixels[i + 2] !== b.pixels[i + 2]
        )
          mismatch++
      return {
        camera: cam.id || [cam.x, cam.z, cam.yaw].join(','),
        riverSaved: a.river && !b.river,
        pass: depth ? 'sun' : 'views',
        mismatch,
        emptyRows: b.emptyRows,
        baseline: a.triangles,
        skipped: a.triangles - b.triangles,
        drawsSaved: a.calls - b.calls,
      }
    }
    // Check cached shadows first. A forced update at the new camera
    // could otherwise conceal a stale transform. Then isolate depth.
    return [...cameras.map((c) => compare(c, false)), ...cameras.map((c) => compare(c, true))]
  }, cams)
  console.table(results)
  assert.deepEqual(errors, [])
  assert.ok(
    results.some((r) => r.pass === 'views' && r.emptyRows > 0),
    'No empty mirrors tested',
  )
  assert.ok(
    results.some((r) => r.pass === 'views' && r.riverSaved),
    'Full river control did not run',
  )
  for (const view of results) {
    assert.equal(view.mismatch, 0, 'Visible changes at ' + view.camera)
    assert.ok(view.skipped >= 0 && view.drawsSaved >= 0)
  }
  assert.ok(
    results.slice(0, 5).every((r) => r.skipped > 100000),
    'No meaningful reduction on the east walk or DELZA approach',
  )
  assert.ok(
    results.some((r) => r.pass === 'sun' && r.skipped > 100000),
    'No measurable reduction when refreshing the sun map',
  )
} finally {
  await browser.close()
  await server.close()
}
