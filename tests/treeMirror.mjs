// node tests/treeMirror.mjs • Compare the actual off-axis cutout before and after
// a close eye pass against the same tree with its permanent sprays locked open.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({
  cacheDir: '.test/treeMirror/vite',
  server: { host: '127.0.0.1', hmr: false, watch: null },
  optimizeDeps: { exclude: ['three'] },
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/trees.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><link rel="icon" href="data:,">' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'trees.html')
  const { rows, bark, surface } = await page.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { grove, foliageTexture } = await import('/src/foliage.ts')
    const { closeCity, reflectedCity } = await import('/src/kit.ts')
    const renderer = new T.WebGLRenderer()
    const w = 512,
      h = 256,
      target = new T.WebGLRenderTarget(w, h, { samples: 4 })
    renderer.setClearColor(0, 0)
    const scene = new T.Scene()
    const start = performance.now()
    const maps = await foliageTexture(renderer)
    const loaded = performance.now()
    renderer.initTexture(maps.bark)
    const submitted = performance.now()
    const bark = {
      format: maps.bark.format,
      sizes: maps.bark.mipmaps.map((m) => [m.width, m.height]),
      bytes: maps.bark.mipmaps.reduce((n, m) => n + m.data.byteLength, 0),
      repeat: maps.bark.wrapS === T.RepeatWrapping && maps.bark.wrapT === T.RepeatWrapping,
      foliageLoadMs: loaded - start,
      barkSubmitMs: submitted - loaded,
    }
    const advance = grove(scene, maps, [
      { garden: true, x: 0, z: -6.8, width: 0.93, height: 12, angle: 2.56 },
    ])
    const trees = scene.children.slice(),
      core = trees.find((m) => m.castShadow)
    const offsets = core.geometry.attributes.fromStem,
      live = offsets.array.slice()
    const upper = core.geometry.attributes.bend,
      original = upper.array.slice()
    scene.add(new T.AmbientLight(0xffffff, 2))
    // Look obliquely through a window at z=-1. The reflected eye and
    // close eye share a projection so only layer selection can affect it.
    const mirror = new T.PerspectiveCamera()
    mirror.layers.enable(reflectedCity)
    mirror.position.set(1.2, 2.1, 0)
    mirror.projectionMatrix.makePerspective(-1.04, 0.68, 0.89, 0.03, 1, 75)
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
    mirror.updateMatrixWorld()
    // Tight distant projection through the same side of the tree. A
    // permanent upper spray must also keep its wind at long range.
    const far = mirror.clone()
    far.position.z = 46
    far.projectionMatrix.makePerspective(-0.135, 0.09, 0.19, 0.0775, 1, 75)
    far.projectionMatrixInverse.copy(far.projectionMatrix).invert()
    far.updateMatrixWorld()
    const eye = mirror.clone()
    eye.layers.enable(closeCity)
    const clip = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
    )
    const pixels = (camera) => {
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      const bytes = new Uint8Array(4 * w * h)
      renderer.readRenderTargetPixels(target, 0, 0, w, h, bytes)
      return bytes
    }
    const frame = (camera) => pixels(camera).filter((_, i) => i % 4 === 3)
    const difference = (a, b) => a.reduce((n, v, i) => n + Number(v !== b[i]), 0)
    const rows = [0, 3.5].map((time) => {
      advance(time, eye.position, clip)
      const shoots = trees.filter((m) => m.material.map === maps.blades && m.visible)
      const before = frame(mirror)
      const distant = frame(far)
      const detail = frame(eye)
      const after = frame(mirror)
      for (const m of shoots) m.visible = false
      const withoutShoots = frame(eye)
      // Keep the main-eye shader active but hide its optional layers. The
      // change has to be visible to make this a meaningful negative control.
      for (const m of trees) if (m !== core) m.visible = false
      const contracted = frame(eye)
      // Lock only the upper blades first. Preserve W, the flex weight.
      for (let i = 0; i < upper.count; i++) upper.setXYZ(i, 0, 0, 0)
      upper.needsUpdate = true
      const shoulder = frame(eye)
      offsets.array.fill(0)
      offsets.needsUpdate = true
      const full = frame(mirror)
      const farFull = frame(far)
      // Positive control. Collapse only the tagged upper sprays in the
      // mesh itself, verifying they contribute to this projection.
      const position = core.geometry.attributes.position
      const saved = position.array.slice()
      for (let i = 0; i < position.count; i++) {
        position.setXYZ(
          i,
          position.getX(i) - original[i * 4],
          position.getY(i) - original[i * 4 + 1],
          position.getZ(i) - original[i * 4 + 2],
        )
      }
      position.needsUpdate = true
      const clipped = frame(far)
      position.array.set(saved)
      position.needsUpdate = true
      upper.array.set(original)
      upper.needsUpdate = true
      offsets.array.set(live)
      offsets.needsUpdate = true
      return {
        time,
        instances: shoots.reduce((s, m) => s + m.count, 0),
        opaque: full.reduce((n, v) => n + Number(v > 0), 0),
        before: difference(before, full),
        far: difference(distant, farFull),
        farPixels: farFull.reduce((n, v) => n + Number(v > 0), 0),
        upper: difference(contracted, shoulder),
        clipped: difference(clipped, farFull),
        after: difference(after, full),
        sensitive: difference(contracted, full),
        detail: difference(detail, withoutShoots),
      }
    })
    // Check the real shader with a single sun. Flatten just the cuticle,
    // holding coverage, stems, weather, geometry and camera fixed.
    const sun = new T.DirectionalLight(0xffffff, 3)
    sun.position.set(4, 6, 1)
    scene.add(sun)
    advance(0, eye.position, clip)
    const lit = pixels(eye)
    const flat = new T.DataTexture(new Uint8Array([128, 128, 95, 255]), 1, 1)
    flat.needsUpdate = true
    for (const m of trees) if (m.material.map === maps.blades) m.material.normalMap = flat
    const smooth = pixels(eye)
    const surface = {
      size: [maps.surface.image.width, maps.surface.image.height],
      linear: maps.surface.colorSpace === T.NoColorSpace,
      shading: 0,
      alpha: 0,
    }
    for (let i = 0; i < lit.length; i += 4) {
      if (Math.abs(lit[i + 1] - smooth[i + 1]) > 1) surface.shading++
      if (lit[i + 3] !== smooth[i + 3]) surface.alpha++
    }
    return { rows, bark, surface }
  })
  console.log('Tree textures', bark)
  assert.deepEqual(
    bark.sizes,
    Array.from({ length: 11 }, (_, i) => [1024 >> i, 1024 >> i]),
  )
  assert.ok(bark.repeat && bark.bytes > 0 && bark.bytes <= 1400000)
  console.log('Leaf surface', surface)
  assert.deepEqual(surface.size, [512, 512])
  assert.ok(surface.linear && surface.shading > 100)
  assert.equal(surface.alpha, 0)
  console.table(rows)
  assert.deepEqual(errors, [])
  for (const r of rows) {
    assert.ok(r.instances > 0 && r.opaque > 1000 && r.sensitive > 100 && r.detail > 100)
    assert.equal(r.before, 0)
    assert.equal(r.after, 0)
    assert.ok(r.farPixels > 1000)
    assert.equal(r.far, 0)
    assert.equal(r.upper, 0, 'Upper coverage must be independent of LOD pivots')
    assert.ok(r.clipped > 0, 'Upper fan was absent from the control view')
  }
} finally {
  await browser.close()
  await server.close()
}
