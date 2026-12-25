import * as T from 'three'
import { eastShop, eastPane } from '../src/places/bridge/shops/eastShops.ts'
import { deck, galleryAt, walkable } from '../src/world/model.ts'
import { lens } from './galleryRoof.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
const camera = lens('A45530')
const glass = new T.MeshBasicMaterial()
const bronze = new T.MeshStandardMaterial()
const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry(),
  column = new T.CylinderGeometry(1, 1, 1, 12)
const scene = new T.Scene()
const { piers } = galleryAt(-1, 14)
const half = (piers[1] - piers[0]) / 4
for (const i of [0, 1]) {
  const mid = piers[0] + half * (1 + 2 * i)
  const matrix = new T.Matrix4().makeRotationY(Math.PI / 2).setPosition(14, deck(0, -mid), -mid)
  function put(g, mat, c, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) {
    const mesh = new T.Mesh(g, mat)
    mesh.position.set(x, y, z)
    mesh.rotation.set(rx, ry, rz)
    mesh.scale.set(w, h, d)
    assert.ok(Math.min(w, h, d) > 0)
    mesh.applyMatrix4(matrix)
    scene.add(mesh)
  }
  eastShop(put, { bronze, stone: bronze, stucco: bronze, kiss: [] }, cube, plane, column, i, glass)
}
scene.updateMatrixWorld()
const panes = scene.children.filter((m) => m.material === glass)
function project(o, x, y, z = 0) {
  const p = o.localToWorld(new T.Vector3(x, y, z)).project(camera)
  return [1280 * (1 + p.x), 950 * (1 - p.y)]
}
const arch = scene.children.find((m) => m.geometry.type === 'ExtrudeGeometry')
test('The paired A45530 bays keep the measured opening, arch and transom stations', () => {
  assert.equal(panes.length, 5)
  // Across both transoms, native 2560 x 1900. Allow six pixels for the
  // silver reveal and the steel side bars either side of the glass.
  const edges = [panes[2], panes[4]].flatMap((m) => [-0.5, 0.5].map((x) => project(m, x, 0.5)[0]))
  for (const [i, target] of [1797, 1859, 1876, 1941].entries())
    assert.ok(Math.abs(edges[i] - target) < 6, edges.join())
  const [u, v] = project(arch, 0, 0.46, 0.35)
  assert.ok(Math.hypot(u - 1826, v - 1394) < 7)
  assert.ok(Math.abs(project(arch, 0, 0, 0.35)[1] - 1453) < 6)
  assert.ok(Math.abs(project(panes[2], -0.5, -0.5)[1] - 1320) < 7)
})
test('One vertical reflection plane, solid spandrel and a clear recessed arch', () => {
  for (const pane of panes) assert.ok(Math.abs(pane.position.x - 14 - eastPane) < 1e-6)
  const ray = new T.Raycaster()
  function hits(height) {
    const origin = arch.localToWorld(new T.Vector3(0, height, 1))
    ray.set(origin, new T.Vector3(-1, 0, 0))
    return ray.intersectObject(arch, false)
  }
  assert.equal(hits(0.43).length, 0)
  assert.equal(hits(0.51).length, 1)
  assert.ok(new T.Box3().setFromObject(arch).getSize(new T.Vector3()).x > 0.35)
  for (let z = -piers[0] - 0.25; z >= -piers[1] + 0.25; z += -0.25) {
    assert.ok(!walkable(14.96, z))
    assert.ok(walkable(15.15, z))
  }
  assert.ok(walkable(14.96, -24))
})
