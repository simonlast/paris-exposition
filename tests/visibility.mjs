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
        if (id.endsWith('/src/renderer/staticBatches.ts'))
          source = source
            .replace(
              'if (!renderer.shadowMap.needsUpdate',
              'if (window.maskEnabled && !renderer.shadowMap.needsUpdate',
            )
            .replace(
              'walls.hiddenCast(backing.footprint)',
              'walls.hiddenCast(backing.footprint) && ++window.hiddenCastCount',
            )
            .replace(
              'covered(backing, camera, view.planes[5])',
              'covered(backing, camera, view.planes[5]) && (backing.bounds.max.x >= 0 || ++window.westCasts)',
            )
        if (id.endsWith('/src/streetMaterials.ts'))
          return source
            .replace(
              'hidden: behindDelzaReturn,',
              'hidden: (eye,bounds) => !(window.transomVisible = !window.maskEnabled || !behindDelzaReturn(eye,bounds)),',
            )
            .replace(
              'if (rect === null) {',
              'if (rect === null && window.maskEnabled) { window.emptyRows++',
            )
        if (id.endsWith('/src/renderer/vestibule.ts'))
          return source
            .replace('!behindJamb(eye, bounds)', '(!window.maskEnabled || !behindJamb(eye, bounds))')
            .replace(
              'renderer.render(scene, mirror)',
              'renderer.render(scene, mirror);window.rearCapture=true',
            )
        if (id.endsWith('/src/renderer/paneMask.ts'))
          return source
            .replace('if (rect)', 'if (rect && window.maskEnabled)')
            .replace('mesh.onBeforeRender =', 'window.batches.push(mesh);mesh.onBeforeRender =')
            .replace('clipped = true', 'clipped = true;window.castSkips++')
        if (id.endsWith('/src/world.ts'))
          return source
            .replace('!riverBehindBank(camera)', '(!window.maskEnabled || !riverBehindBank(camera))')
            .replace(
              '!riverBehindDeck(camera, true)',
              '(!window.maskEnabled || !riverBehindDeck(camera, true))',
            )
            .replace(
              'eyeOccluders(scene, camera, frustum)?.hidden',
              'window.maskEnabled ? eyeOccluders(scene, camera, frustum)?.hidden : undefined',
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
  const inland = [
    { x: -9.38, y: 1.62, z: -174, yaw: 180, pitch: 15 },
    { x: -22.15, y: 1.62, z: -170, yaw: 180, pitch: 13 },
    { x: 8.75, y: 1.62, z: 149, yaw: 0, pitch: -4 },
  ]
  const cams = [
    { x: 17.1, y: 1.72, z: -10.5, yaw: -44, pitch: 3 },
    { x: 18.1, y: 1.72, z: -23, yaw: -154, pitch: 7 },
    ...[5.75, 0, -5.38].map((z) => ({ x: 11.25, y: 1.72, z, yaw: 0, pitch: 14 })),
    ...[-3.7, -2, -0.5, 0].map((z) => ({ x: 11.25, z, y: 1.72, yaw: 0, pitch: 17 })),
    ...[21, 14, 4, 0, -4, -14, -21].map((z) => ({ x: 0, y: 1.72, z, yaw: 0, pitch: 4 })),
    ...[3, -3, 5, -5].map((x) => ({ x, y: 1.72, z: 4, yaw: 180, pitch: -6 })),
    ...[-7.9, 4.7].map((x) => ({ x, y: 1.72, z: 0, yaw: 60, pitch: -3 })),
    ...inland,
    // Oblique reveals, through the glass and either side of the inner
    // and outer mirror plane cutoffs. Keep all existing full-frame views.
    { x: -7.4, y: 1.72, z: 24, yaw: -75, pitch: 4 },
    { x: -4.6, y: 1.72, z: 8, yaw: -155, pitch: -2 },
    { x: 15.9, y: 1.72, z: 0, yaw: -90, pitch: 5 },
    { x: -7.5, y: 1.72, z: 19.5, yaw: -117, pitch: 4 },
    { x: 7.5, y: 1.72, z: -17, yaw: 80, pitch: 0 },
    // The near shop walls cover distant fine foliage at these bearings.
    ...[4.2, 12, 15.1].flatMap((z) => [-18, 0, 18].map((yaw) => ({ x: 0, y: 1.72, z, yaw, pitch: 4 }))),
    ...[8.48, 8.5].map((x) => ({ x, y: 1.72, z: -12, yaw: 8, pitch: 5 })),
    ...[14.5, 14.52].map((x) => ({ x, y: 1.72, z: -12, yaw: -18, pitch: 3 })),
    { x: 8.48, y: 1.72, z: 0, yaw: 170, pitch: 23 },
    { x: -33, y: -3.7, z: 63.45, yaw: 91, pitch: 9 },
    // Sweep both grazing limits of the DELZA upper pane.
    ...[-100, 100].flatMap((x) =>
      [-0.02, 0.02].map((offset) => ({
        x,
        y: 7,
        z: -8.215 + (0.425 * (Math.abs(x - 11.25) + 1.59)) / 3.54 + offset,
        yaw: x < 0 ? 95 : -95,
        pitch: -4,
      })),
    ),
    { x: -81, y: 7, z: 0.75, yaw: 74, pitch: -8 },
    ...[-125, -103, 108].map((x) => ({ x, y: 7, z: 10, yaw: x < 0 ? 92 : -95, pitch: -8 })),
    { x: -36.4, y: 4.62, z: 30.94, yaw: 86, pitch: 1 },
    { x: -88, y: 7, z: 11, yaw: 92, pitch: -8 },
    { x: -160, y: 5, z: -44, yaw: 111, pitch: -7 },
    { x: 135, y: 9, z: -28, yaw: -116, pitch: -3 },
    { x: 11.25, y: 1.72, z: -3.7, yaw: 24, pitch: 17 },
    { x: 6.76, y: 1.72, z: 6.42, yaw: 24, pitch: 17 },
    // First, middle and last high-relief instances and the return.
    ...[109.3, 117.7, 126.1].map((z) => ({ x: 54.75, z, y: 1.62, yaw: 90, pitch: 34 })),
    { x: 55.7, y: 1.62, z: 134.2, yaw: 62, pitch: 42 },
    { x: 54.2, y: 1.62, z: 104.5, yaw: 120, pitch: 21 },
    ...matches.filter((m) =>
      ['A45530', 'A47195', '751', 'A73764X', 'A45587S', 'A47152S'].includes(m.id),
    ),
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
    function resetCounters() {
      window.hiddenCastCount = window.emptyRows = window.castSkips = window.westCasts = 0
    }
    resetCounters()
    const draw = await world(canvas)
    const leaves = window.testScene.getObjectByName('Terminal leaves')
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
      resetCounters()
      window.transomVisible = false
      window.rearCapture = false
      window.hasRiver = false
      draw(cam, 0, lens)
      const pixels = new Uint8Array(canvas.width * canvas.height * 4)
      gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      if (gl.getError() !== 0 || !pixels.some((v, i) => i % 4 === 1 && v > 35))
        throw Error('Bad frame capture')
      return {
        ...count,
        pixels,
        west: window.westCasts,
        across: window.hiddenCastCount,
        leaves: leaves.count,
        casts: window.castSkips,
        transom: window.transomVisible,
        rear: window.rearCapture,
        river: window.hasRiver,
        emptyRows: window.emptyRows,
      }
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
        west: b.west - a.west,
        across: b.across - a.across,
        leaves: a.leaves - b.leaves,
        casts: b.casts - a.casts,
        transom: !a.transom ? 'off' : b.transom ? 'visible' : 'occluded',
        rear: !a.rear ? 'off' : b.rear ? 'visible' : 'occluded',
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
  const avenue = results.find((r) => r.pass === 'views' && r.camera === '0,12,0')
  assert.ok(
    results.some((r) => r.pass === 'views' && r.camera === '-125,10,92' && r.across >= 2),
    'No far reliefs hidden by the opposite gallery',
  )
  assert.ok(avenue.leaves > 0, 'No leaves behind shop walls')
  assert.ok(avenue.west > 0, 'No western casts hidden by their own wall')
  assert.ok(
    results.some((r) => r.pass === 'views' && r.emptyRows > 0),
    'No empty mirrors tested',
  )
  assert.ok(
    results.some((r) => r.pass === 'views' && r.riverSaved),
    'Full river control did not run',
  )
  assert.ok(
    results.some((r) => r.pass === 'views' && r.camera === '0,21,0' && r.casts > 0),
    'Avenue sample did not exercise pane rejection for static meshes',
  )
  assert.equal(
    results.find((r) => r.pass === 'views' && r.camera === '-81,0.75,74')?.transom,
    'occluded',
  )
  const rear = (camera) => results.find((r) => r.camera === camera && r.pass === 'views')?.rear
  for (const { x, z, yaw } of inland) {
    const key = [x, z, yaw].join(',')
    assert.ok(results.find((r) => r.camera === key && r.pass === 'views')?.riverSaved, key)
  }
  assert.equal(rear('-9.38,-174,180'), 'occluded')
  assert.equal(rear('-7.4,24,-75'), 'occluded')
  assert.equal(rear('-4.6,8,-155'), 'occluded')
  assert.equal(rear('-7.5,19.5,-117'), 'visible')
  assert.equal(rear('15.9,0,-90'), 'visible')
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
