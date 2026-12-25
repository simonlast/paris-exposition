import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { createServer } from 'vite'
import { displays } from '../tools/storefront/stock.mjs'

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
  // The drawing of the shop signs is never read here.
  const pen = new Proxy({}, { get: () => () => {}, set: () => true })
  globalThis.document ??= { createElement: () => ({ getContext: () => pen }) }
  const load = (file) => server.ssrLoadModule('/src/' + file + '.ts')
  const { streetMaterials } = await load('kit/streetMaterials')
  const { street } = await load('places/bridge/street')
  const { atOnce } = await load('marquetry/turns')
  const { supports, covered, renderStatic } = await load('renderer/staticBatches')
  const scene = new T.Scene()
  const coats = { scans: new T.Texture(), wear: new T.Texture() }
  atOnce(street(scene, await streetMaterials(Promise.resolve(coats), displays)))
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
  // The last northeast pair repeats the short field of the other three runs.
  assert.equal(cut, 24)
  checkOpposite(scene, panels, supports, walls, covered, renderStatic)
  checkRooms(scene)
})

// The solid middle of a row once stood inside the rooms of Pleyel and Gants
// Alexandre, and hid their backs behind a blank wall.
function checkRooms(scene) {
  const solid = [],
    size = new T.Vector3(),
    at = new T.Matrix4(),
    p = new T.Vector3()
  const each = (o, use) => {
    for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
      at.identity()
      if (o.isInstancedMesh) o.getMatrixAt(i, at)
      use(at.premultiply(o.matrixWorld))
    }
  }
  scene.traverse((o) => {
    if (o.geometry?.type !== 'BoxGeometry') return
    each(o, (m) => {
      size.setFromMatrixScale(m)
      if (Math.min(size.x, size.z) < 1.2 || size.y < 2 || size.y > 7) return
      solid.push(
        o.geometry.boundingBox?.clone() ??
          new T.Box3().setFromBufferAttribute(o.geometry.attributes.position),
      )
      solid.at(-1).applyMatrix4(m).expandByScalar(-0.03)
    })
  })
  assert.ok(solid.length > 30)
  for (const shop of ['Alexandre', 'Pleyel', 'Becker', 'Weil', 'MAX', 'Batik', 'Reine']) {
    let all = 0,
      hidden = 0
    scene.traverse((o) => {
      if (!o.geometry?.name.startsWith(shop)) return
      const { position } = o.geometry.attributes
      const step = Math.max(1, Math.floor(position.count / 2000))
      each(o, (m) => {
        for (let k = 0; k < position.count; k += step) {
          p.fromBufferAttribute(position, k).applyMatrix4(m)
          all++
          if (solid.some((b) => b.containsPoint(p))) hidden++
        }
      })
    })
    assert.ok(all > 500, `No goods of ${shop}`)
    assert.ok(hidden < all * 0.02, `${shop}: ${hidden} of ${all} points stand in a wall`)
  }
}

function checkOpposite(scene, panels, supports, walls, covered, renderStatic) {
  // Require the same submitted opaque wall instance between the camera
  // and every projected corner, including the short casts and arch cuts.
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  for (const layer of [1, 2, 3]) eye.layers.enable(layer)
  const ray = new T.Raycaster()
  ray.layers.mask = eye.layers.mask
  const clip = new T.Matrix4()
  const view = new T.Frustum()
  let checked = 0
  for (const [x, z, yaw] of [
    [-125, 10, 92],
    [-106, 10.66, 92],
    [-88, 11.29, 92],
    [108, 18, -95],
  ]) {
    eye.position.set(x, 7, z)
    eye.rotation.set((-8 * Math.PI) / 180, (-yaw * Math.PI) / 180, 0, 'YXZ')
    eye.updateMatrixWorld()
    view.setFromProjectionMatrix(clip.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse))
    const renderer = {
      shadowMap: { needsUpdate: false, autoUpdate: false },
      render() {
        const drawn = walls.filter(
          (o) => o.visible && o.layers.test(eye.layers) && view.intersectsObject(o),
        )
        for (const o of drawn) o.onBeforeRender(renderer, scene, eye)
        for (const mesh of panels) {
          const backing = supports.get(mesh)
          const { min, max } = backing.footprint
          // Only near-row walls hiding far-row reliefs are new.
          if (
            mesh.visible ||
            min.x * x >= 0 ||
            covered(backing, eye, view.planes[5]) ||
            !view.intersectsBox(backing.footprint)
          )
            continue
          let common
          for (const u of [min.x, max.x])
            for (const v of [min.y, max.y])
              for (const w of [min.z, max.z]) {
                const d = new T.Vector3(u, v, w).sub(eye.position)
                ray.far = d.length() - 0.05
                ray.set(eye.position, d.normalize())
                const hits = ray
                  .intersectObjects(drawn, false)
                  .map((h) => h.object.id + '/' + h.instanceId)
                common = common ? common.filter((id) => hits.includes(id)) : hits
              }
          assert.ok(common.length, 'Uncovered opposite cast ' + [x, min.z])
          checked++
        }
        for (const o of drawn) o.onAfterRender()
      },
    }
    renderStatic(renderer, scene, eye)
    assert.ok(panels.every((mesh) => mesh.visible))
  }
  assert.ok(checked >= 6, 'No opposite spandrels tested')
}
