import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { createServer } from 'vite'
import { linaStock } from '../tools/linaStock.mjs'

// Follow the submitted indices only. The cropped reliefs share unused rows
// with the full grid. Every point in the fold interpolates these endpoints.
function drawn(g, matrix) {
  const { position, collapse, target } = g.attributes
  const { start, count } = g.drawRange
  const box = new T.Box3()
  const seen = new Uint8Array(position.count)
  const p = new T.Vector3()
  for (const i of g.index.array.subarray(start, start + count)) {
    if (seen[i]) continue
    seen[i] = 1
    p.fromBufferAttribute(position, i)
    box.expandByPoint(p.applyMatrix4(matrix))
    if (target.getW(i) < 0.001) continue
    p.fromBufferAttribute(position, i)
    p.y += collapse.getX(i)
    p.z += collapse.getY(i)
    box.expandByPoint(p.applyMatrix4(matrix))
  }
  assert.ok(!box.isEmpty())
  return box
}

test('Gallery reliefs stay inside solid backings across both cuts and the fold', async (t) => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    plugins: [
      {
        name: 'inspect-backing',
        enforce: 'pre',
        transform(code, id) {
          if (id.endsWith('/src/renderer/staticBatches.ts'))
            return code + '\nexport { supports, covered }'
        },
      },
    ],
  })
  t.after(() => server.close())
  t.mock.method(T.TextureLoader.prototype, 'loadAsync', async () => new T.Texture())
  const load = (file) => server.ssrLoadModule('/src/' + file + '.ts')
  const { streetMaterials } = await load('streetMaterials')
  const { street } = await load('street')
  const { supports, covered } = await load('renderer/staticBatches')
  const scene = new T.Scene()
  street(scene, await streetMaterials(Promise.resolve(linaStock)))
  scene.updateMatrixWorld()
  const backed = scene.children.filter((mesh) => supports.has(mesh))
  const panels = backed.filter((mesh) => mesh.castShadow)
  assert.equal(backed.length, 2 * panels.length)
  const walls = scene.children.filter(
    (o) => o.geometry?.type === 'ExtrudeGeometry' && o.material.depthWrite && !o.material.transparent,
  )
  assert.equal(panels.length, 36)
  let cut = 0
  for (const mesh of panels) {
    const support = supports.get(mesh)
    const { wall, face, inverse } = support
    const frame = inverse.clone().invert()
    const coarse = scene.children.find((o) => o !== mesh && o.instanceMatrix === mesh.instanceMatrix)
    assert.ok(coarse)
    assert.equal(supports.get(coarse), support)
    if (Number.isFinite(mesh.geometry.drawRange.count)) cut++
    const matrix = new T.Matrix4()
    mesh.getMatrixAt(0, matrix)
    matrix.premultiply(inverse)
    for (const g of [mesh.geometry, coarse.geometry]) assert.ok(face.containsBox(drawn(g, matrix)))

    // Probe both skins of the actual opaque extrusion at all four corners.
    for (const x of [wall.min.x, wall.max.x])
      for (const y of [wall.min.y, wall.max.y]) {
        for (const side of [-1, 1]) {
          const p = new T.Vector3(x, y, side === 1 ? 0 : wall.min.z).applyMatrix4(frame)
          const dir = new T.Vector3(0, 0, -side).transformDirection(frame)
          const ray = new T.Raycaster(p.addScaledVector(dir, -0.25), dir, 0.2499, 0.2501)
          for (const panel of [mesh, coarse]) {
            ray.layers.mask = panel.layers.mask
            assert.ok(ray.intersectObjects(walls, false).length)
          }
        }
      }
    const c = new T.PerspectiveCamera(55, 1.3, 0.12, 100)
    const centre = wall.getCenter(new T.Vector3())
    c.position.copy(centre).setZ(-5).applyMatrix4(frame)
    c.lookAt(centre.setZ(0).applyMatrix4(frame))
    c.updateMatrixWorld()
    for (const near of [0.12, 5]) {
      c.near = near
      c.updateProjectionMatrix()
      const view = new T.Frustum().setFromProjectionMatrix(
        new T.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse),
      )
      assert.equal(covered(support, c, view.planes[5]), near === 0.12)
    }
  }
  assert.equal(cut, 20)
})
