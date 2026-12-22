import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { dumas, dumasZ } from '../src/dumas.ts'
import { workshop } from '../src/boutiques.ts'
import { decorator } from '../src/herbstPlan.ts'
import { deck, places } from '../src/model.ts'

const front = new T.MeshBasicMaterial({ transparent: true })
const rear = front.clone()
const finishes = { glass: { dumas: { material: front } }, secondaryGlass: rear }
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
dumas(put, finishes, cube, new T.PlaneGeometry(), new T.CylinderGeometry())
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
test('Dumas sign has seated bevels and no exposed open edge or flipped face', () => {
  const sign = parts.find((mesh) => mesh.geometry.name.startsWith('IMPRESSIONS'))
  const points = vertices(sign)
  const { index, attributes } = sign.geometry
  const edges = new Set()
  for (let i = 0; i < index.count; i += 3) {
    const ids = [0, 1, 2].map((j) => index.getX(i + j))
    const [a, b, c] = ids.map((j) => points[j])
    const face = T.Triangle.getNormal(a, b, c, new T.Vector3())
    for (const j of ids)
      assert.ok(face.dot(new T.Vector3().fromBufferAttribute(attributes.normal, j)) > 0.5)
    for (const [u, v] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      if (Math.max(u.z, v.z) < -0.04) continue
      const key = (a, b) => a.toArray() + '|' + b.toArray()
      if (!edges.delete(key(v, u))) edges.add(key(u, v))
    }
  }
  assert.equal(edges.size, 0)
  // Maciet 309-20-34, at 2000 × 1734, see research/bridge-survey/dumas.
  const bounds = new T.Box2()
  for (const p of points) {
    const a = 0.178444,
      u = p.x - 1.14859,
      t = 6.93 - p.z
    const k = 3255.456 / (Math.cos(a) * t - Math.sin(a) * u)
    bounds.expandByPoint(
      new T.Vector2(929.842 + k * (Math.cos(a) * u + Math.sin(a) * t), 950.053 + k * (1.691 - p.y)),
    )
  }
  assert.ok(bounds.min.distanceTo(new T.Vector2(310, 228)) < 12)
  assert.ok(bounds.max.distanceTo(new T.Vector2(1733, 410)) < 12)
})

test('Six Dumas samples and four card leaves sit behind the toes and clear the glass', () => {
  const cloth = parts.filter((p) => p.material.map)
  const cards = parts.filter((p) => p.geometry === cube && Math.abs(p.scale.x - 0.136) < 1e-6)
  assert.equal(cards.length, 4)
  assert.equal(cloth.length, 6)
  const contacts = new MeshBVH(cube)
  for (const p of [...cloth, ...cards]) {
    const points = vertices(p)
    const bounds = new T.Box3().setFromPoints(points)
    assert.ok(Math.max(-bounds.min.x, bounds.max.x) < 1.757)
    for (const q of points) assert.ok(q.z < -0.032 - ((1.598 - Math.abs(q.x)) * 0.595) / 1.2 - 0.03)
    if (!p.geometry.name.includes('shoulder')) assert.ok(Math.abs(bounds.min.y - 0.421) < 0.002)
    if (cloth.includes(p))
      for (const card of cards) {
        const local = card.matrixWorld.clone().invert().multiply(p.matrixWorld)
        assert.ok(!contacts.intersectsGeometry(p.geometry, local))
      }
  }
})
