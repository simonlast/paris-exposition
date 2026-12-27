// An isolated plane cannot cast a contact shadow on itself. Use a real
// depth resolve, an off-axis lens and a projecting block as a positive control.
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright'

const server = await createServer({ server: { host: '127.0.0.1', port: 4252, hmr: false, watch: null } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/plane.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><html></html>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'plane.html')
  const result = await page.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { contactPass } = await import('/src/renderer/contact.ts')
    const draw = contactPass(),
      renderer = new T.WebGLRenderer()
    const w = 960,
      h = 720
    renderer.setSize(w, h)
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(52, w / h, 0.12, 2500)
    camera.projectionMatrix.elements[9] = 0.08
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    const grey = new T.MeshBasicMaterial({ color: 0x888888, side: T.DoubleSide })
    const wall = new T.Mesh(new T.PlaneGeometry(500, 500), grey)
    scene.add(wall)
    const gl = renderer.getContext(),
      buf = new Uint8Array(200 * 260 * 4)
    function range(strength) {
      draw(renderer, scene, camera, strength)
      gl.readPixels(380, 230, 200, 260, gl.RGBA, gl.UNSIGNED_BYTE, buf)
      let lo = 255,
        hi = 0
      for (let i = 0; i < buf.length; i += 4) {
        lo = Math.min(lo, buf[i])
        hi = Math.max(hi, buf[i])
      }
      return { lo, hi }
    }
    const rows = []
    for (const [distance, angle] of [
      [1, 0],
      [0.42, 72],
      [3, 74],
      [10, 71],
      [16, 73],
    ]) {
      wall.position.z = -distance
      wall.rotation.set(0.157, (angle * Math.PI) / 180, 0.19)
      const bare = range(0)
      rows.push({ distance, angle, ...range(1), from: bare.lo, to: bare.hi })
    }
    wall.rotation.set(0, 0, 0)
    wall.position.z = -3
    const block = new T.Mesh(new T.BoxGeometry(0.28, 0.5, 0.025), grey)
    block.position.z = -2.9875
    scene.add(block)
    const flat = range(0),
      corner = range(1)
    // Fillets as wide as a pixel, as on the halls of Sèvres. The shade may darken the wall, but
    // must not draw arcs on it: means over more than a fillet and its strip stay alike.
    scene.remove(block)
    const reeds = new T.InstancedMesh(new T.BoxGeometry(0.015, 40, 0.022), grey, 400)
    for (let i = 0; i < 400; i++)
      reeds.setMatrixAt(i, new T.Matrix4().makeTranslation((i - 200) * 0.083, 0, 0))
    wall.position.z = 0
    const reeded = new T.Group().add(wall, reeds)
    reeded.position.z = -14
    reeded.rotation.y = 0.7
    scene.add(reeded)
    range(1)
    const means = []
    for (let y = 0; y < 13; y++)
      for (let x = 0; x < 10; x++) {
        let sum = 0
        for (let k = 0; k < 400; k++)
          sum += buf[4 * ((20 * y + Math.floor(k / 20)) * 200 + 20 * x + (k % 20))]
        means.push(sum / 400)
      }
    return { rows, flat, corner, arcs: Math.max(...means) - Math.min(...means) }
  })
  console.table(result.rows)
  console.log('Contact shading', result.flat, result.corner, 'arcs', result.arcs)
  assert.deepEqual(errors, [])
  assert.ok(result.flat.lo > 100 && result.flat.hi < 200)
  for (const row of result.rows) assert.ok(row.lo >= row.from - 1 && row.hi <= row.to + 1)
  assert.ok(result.arcs < 3.5)
  assert.ok(result.corner.lo < result.flat.lo - 12)
} finally {
  await browser.close()
  await server.close()
}
