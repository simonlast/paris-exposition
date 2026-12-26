import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { dumas, dumasZ } from '../src/places/bridge/shops/dumas.ts'
import { dumasLens } from '../src/places/bridge/shops/dumasPlan.ts'
import { dumasStock } from '../tools/storefront/stock.mjs'
import { workshop } from '../src/places/bridge/shops/boutiques.ts'
import { decorator } from '../src/places/bridge/shops/herbstPlan.ts'
import { deck, places } from '../src/world/model.ts'

const front = new T.MeshBasicMaterial({ transparent: true })
const rear = front.clone()
const finishes = { glass: { dumas: { material: front } }, secondaryGlass: rear, dumas: dumasStock }
const parts = []
const frame = new T.Matrix4()
function put(g, mat, _color, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) {
  const mesh = new T.Mesh(g, mat)
  mesh.position.set(x, y, z)
  mesh.scale.set(w, h, d)
  mesh.rotation.set(rx, ry, rz)
  mesh.applyMatrix4(frame)
  mesh.updateMatrixWorld()
  parts.push(mesh)
}
const cube = new T.BoxGeometry()
dumas(put, finishes, cube, new T.PlaneGeometry())
// Put the street backing into the same shop-local frame.
const row = places.find((p) => p.kind === 'shops' && p.x > 0 && Math.abs(p.z - dumasZ) < p.d / 2)
frame
  .makeRotationY(Math.PI / 2)
  .setPosition(row.z - dumasZ, deck(0, row.z) - deck(0, dumasZ), 8.5 - row.x)
frame.scale(new T.Vector3(1, 0.82, 1))
workshop(put, finishes).core(row, 0, [
  [decorator.z, 1.74],
  [dumasZ, 1.6],
])

test('ES4 has two separate glazed ends, splayed cheeks and an open line to the parapet', () => {
  for (const x of [-0.15, 0.09, -0.84, 0.79]) {
    const ray = new T.Raycaster(new T.Vector3(x, 1.91, 1), new T.Vector3(0, 0, -1))
    const hits = ray.intersectObjects(parts)
    assert.equal(hits.length, 2, 'line through ' + x)
    assert.equal(hits[0].object.material, front)
    assert.equal(hits[1].object.material, rear)
    const depth = 0.627 - (Math.max(0, Math.abs(x) - 0.398) * 0.595) / 1.2
    assert.ok(Math.abs(hits[0].point.z + depth) < 0.001)
    assert.ok(Math.abs(hits[1].point.z + 5.51) < 0.001)
  }
})

function vertices(mesh) {
  const p = mesh.geometry.attributes.position
  return Array.from({ length: p.count }, (_, i) =>
    new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld),
  )
}
// Camera of Maciet 309-20-34, 2000 x 1734.
function plate(p) {
  const { x, y, z, yaw, f, cx, cy } = dumasLens
  const u = p.x - x,
    t = z - p.z
  const k = f / (Math.cos(yaw) * t - Math.sin(yaw) * u)
  return new T.Vector2(cx + k * (Math.cos(yaw) * u + Math.sin(yaw) * t), cy + k * (y - p.y))
}
const baked = (finish) => vertices(parts.find((mesh) => mesh.geometry.name === 'Dumas · ' + finish))

test('The letters of IMPRESSIONS PAUL DUMAS fill the plate from edge to edge', () => {
  const sign = baked('goods').filter((p) => p.y > 2.8 && p.y < 3.25 && p.z < -0.02)
  assert.ok(sign.length > 5000)
  const bounds = new T.Box2().setFromPoints(sign.map(plate))
  assert.ok(bounds.min.distanceTo(new T.Vector2(310, 228)) < 14)
  assert.ok(bounds.max.distanceTo(new T.Vector2(1733, 410)) < 14)
  // Every strip stands in front of the pebbled ground.
  assert.ok(sign.every((p) => p.z > -0.041))
})

test('Skirts and gowns fall where the plate has them, on the boards and clear of the panes', () => {
  const cloth = baked('cloth').filter((p) => p.z < 0 && p.z > -2)
  for (const p of cloth) {
    assert.ok(Math.abs(p.x) < 1.84)
    assert.ok(p.y > 0.42)
    assert.ok(p.z < -0.032 - Math.min(0.595, ((1.598 - Math.abs(p.x)) * 0.595) / 1.2) - 0.02)
  }
  // Left and right edge of each piece at one height, in the plate.
  for (const [y, left, right, z0, z1] of [
    [1300, 296, 450, -0.8, -0.2],
    [1270, 631, 788, -1.1, -0.6],
    [1316, 1341, 1543, -1.2, -0.65],
    [1240, 458, 598, -1.6, -1.3],
    [1140, 1559, 1716, -1.56, -1.3],
  ]) {
    const x = cloth
      .filter((p) => p.z > z0 && p.z < z1)
      .map(plate)
      .filter((q) => Math.abs(q.y - y) < 9 && q.x > left - 40 && q.x < right + 40)
      .map((q) => q.x)
    assert.ok(Math.abs(Math.min(...x) - left) < 16, `left at ${y}: ${Math.min(...x)}`)
    assert.ok(Math.abs(Math.max(...x) - right) < 16, `right at ${y}: ${Math.max(...x)}`)
  }
  // Something stands on each pair of boards.
  for (const s of [-1, 1]) assert.ok(cloth.some((p) => p.x * s > 0 && p.y < 0.43))
})
