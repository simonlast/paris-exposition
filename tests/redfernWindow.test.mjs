import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { comparisonViews } from '../src/matches.ts'
import { deck, groundHeight, redfernSite } from '../src/model.ts'
import { redfernWindow } from '../src/redfernWindow.ts'
import { gown, mannequin } from '../src/westStock.ts'

const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const m = Object.fromEntries(['stone', 'bronze', 'relief'].map((k) => [k, new T.MeshBasicMaterial()]))
m.glass = { redfern: { material: new T.MeshBasicMaterial() } }
const parts = []
redfernWindow(
  (shape, material, c, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) => {
    assert.ok(material && Math.min(w, h, d) > 0 && Number.isFinite(c))
    const mesh = new T.Mesh(shape, material)
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    mesh.rotation.set(rx, ry, rz)
    mesh.updateMatrixWorld()
    parts.push(mesh)
  },
  m,
  cube,
  plane,
)
const bounds = (p) => new T.Box3().setFromObject(p, true)
const ray = new T.Raycaster()
function hits(x, y) {
  ray.set(new T.Vector3(x, y, 1), new T.Vector3(0, 0, -1))
  return ray.intersectObjects(parts, false)
}
test('Redfern · clear flanks and opening, solid hinge carriers to underside of roller header', () => {
  for (const x of [-2.42, -1.32, 0, 1.42, 2.51])
    for (const y of [0.46, 1.41, 2.239, 3.244])
      assert.equal(hits(x, y)[0].object.material, m.glass.redfern.material)
  for (const s of [-1, 1]) {
    const bearer = parts.find(
      (p) => p.material === m.bronze && p.position.x === s * 2.29 && p.scale.y >= 3.39,
    )
    const b = bounds(bearer)
    for (const y of [0.001, 2.24, 3.389])
      for (const dx of [-0.037, 0.037]) assert.ok(b.containsPoint(new T.Vector3(s * 2.29 + dx, y, 0)))
    for (const y of [0.14, 1.62, 3.382]) assert.equal(hits(s * 2.749, y)[0].object.material, m.bronze)
    assert.equal(hits(s * 0.44, 2.32)[0].object.material, m.bronze)
  }
  assert.equal(hits(0.348, 1.18)[0].object.material, m.bronze)
})
test('June · tall pale dress left, shorter hat and low fabrics right, all seated behind glazing', () => {
  const dress = parts.find((o) => o.geometry === gown),
    hat = parts.find((o) => o.geometry === mannequin)
  const rolls = parts.filter((o) => o.geometry.name === 'Redfern · bolt' && o.scale.y > 0.1)
  assert.ok(
    dress.position.x < -0.6 && hat.position.x > 0.7 && bounds(dress).max.y > bounds(hat).max.y + 0.33,
  )
  assert.equal(rolls.length, 3)
  const supports = parts.filter((o) => o.geometry === cube)
  for (const o of [dress, hat, ...rolls]) {
    const b = bounds(o)
    assert.ok(
      b.max.z < -0.08 && b.min.z > -1.36 && Math.min(Math.abs(b.min.x), Math.abs(b.max.x)) > 0.48,
    )
    ray.set(new T.Vector3(o.position.x, b.min.y + 0.01, o.position.z), new T.Vector3(0, -1, 0))
    const [contact] = ray.intersectObjects(supports, false)
    assert.ok(contact && Math.abs(contact.distance - 0.01) < 1e-6)
  }
  for (const [o, y] of [
    [dress, 1.74],
    [hat, 1.22],
  ]) {
    const result = hits(o.position.x, y)
    assert.equal(result[0].object.geometry, plane)
    assert.equal(result[1].object, o)
  }
})
test('Redfern · complete rear closure, bounds and incremental storage using existing studio stock', () => {
  const envelope = new T.Box3(
    new T.Vector3(-2.75001, -0.015, -1.55001),
    new T.Vector3(2.75001, 3.39001, 0.13),
  )
  let bytes = parts.length * 76
  const shapes = new Set()
  for (const o of parts) {
    assert.ok(envelope.containsBox(bounds(o)), o.geometry.name)
    if (o.geometry !== mannequin && o.geometry !== gown) shapes.add(o.geometry)
  }
  for (const g of shapes)
    bytes +=
      g.index.array.byteLength + Object.values(g.attributes).reduce((s, v) => s + v.array.byteLength, 0)
  assert.ok(bytes <= 21000, String(bytes))
  for (let x = -2.74; x < 2.75; x += 0.085)
    for (const y of [0.2, 1.32, 2.21, 3.31]) {
      assert.ok(hits(x, y).some((hit) => hit.point.z < -1.48 && hit.object.geometry === cube))
    }
})

// Project the photographed distribution of pale shapes, independent of
// any foreground lamp. These rays do not identify the actual merchandise.
test('A45593S · upper left and low right accents fall on the observed axes', () => {
  const v = comparisonViews.find((v) => v.id === 'A45593S')
  const camera = new T.PerspectiveCamera(v.fov, v.aspect, 0.1, 550)
  camera.position.set(v.x, v.eye + groundHeight(v.x, v.z), v.z)
  camera.rotation.set(
    (v.pitch * Math.PI) / 180,
    (-v.yaw * Math.PI) / 180,
    ((v.roll || 0) * Math.PI) / 180,
    'YXZ',
  )
  camera.projectionMatrix.elements[9] = v.shift * 2
  camera.updateMatrixWorld()
  function check(p, y, u, v) {
    const q = p.position
      .clone()
      .setY(y)
      .add(new T.Vector3(redfernSite.x, deck(0, redfernSite.z), redfernSite.z))
      .project(camera)
    const x = 1280 * (1 + q.x),
      pY = 950 * (1 - q.y)
    assert.ok(Math.abs(x - u) < 12 && Math.abs(pY - v) < 15, [x, pY].join(','))
  }
  const dress = parts.find((o) => o.geometry === gown)
  check(dress, (bounds(dress).min.y + bounds(dress).max.y) / 2, 482, 1332)
  const fabric = parts.find((o) => o.geometry === cube && o.position.z === -0.49 && o.position.y > 0.6)
  check(fabric, fabric.position.y, 537, 1350)
  const accents = parts.filter((o) => o.material === m.bronze && o.position.z === -0.692)
  assert.equal(accents.length, 2)
  for (const cheek of accents) check(cheek, cheek.position.y, cheek.position.x < 0 ? 463 : 554, 1321)
})
