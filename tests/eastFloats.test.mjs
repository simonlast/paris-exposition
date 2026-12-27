import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { lens } from './galleryRoof.mjs'
import { eastFloats } from '../src/places/quays/eastFloats.ts'
import { waterLevel } from '../src/archive/surveys/bridgeSurvey.ts'

// Upstream lens from research/bridge-survey/rol750.md. Set absolute
// eye height since there is no matching public walk at this station.
const rol = lens({
  x: 219.56,
  eye: 0,
  z: -101.6,
  yaw: -116.097,
  pitch: -0.125,
  roll: -2.513,
  fov: 38.195,
  shift: -0.05555,
  aspect: 8488 / 6138,
})
rol.position.y = -2.13
rol.updateMatrixWorld()
const scene = new T.Scene()
const mesh = eastFloats(scene)
scene.updateMatrixWorld()
const { position, color } = mesh.geometry.attributes
const rows = [[], []]
for (let i = 0; i < position.count; i++) {
  const p = mesh.localToWorld(new T.Vector3().fromBufferAttribute(position, i))
  rows[+(p.x > 60)].push(p)
}

test('Vedovelli · Boyer diameters and stepped body in 750', () => {
  assert.ok(position.count / 3 < 8000)
  assert.equal(scene.children.length, 1)
  for (const [j, points] of rows.entries()) {
    const { min, max } = new T.Box3().setFromPoints(points)
    assert.ok(min.y < waterLevel && max.y > waterLevel + 4 && max.y < waterLevel + 5)
    assert.ok(Math.abs(max.x - min.x - 7) < 0.001)
    const at = (level) => points.filter((p) => Math.abs(p.y - waterLevel - level) < 0.003)
    const top = new T.Box3().setFromPoints(at(4.57))
    assert.ok(Math.abs(top.max.x - top.min.x - 5) < 0.12)
    function footprint(level) {
      const xs = at(level).map((p) => 4244 * (1 + p.clone().project(rol).x))
      return [Math.min(...xs), Math.max(...xs)]
    }
    const [a, b] = footprint(0.59)
    const [c, d] = footprint(1.58)
    // The inferred dark edge near the bridge is uncertain to about
    // 0.35 m. Use both endpoints of each diameter, no fitted image shift.
    const [left, right, lip, tip] = j ? [1137, 1467, 1153, 1443] : [2195, 2460, 2210, 2432]
    assert.ok(Math.abs(a - left) < 13 && Math.abs(b - right) < 13, 'lower rim')
    assert.ok(Math.abs(c - lip) < 16 && Math.abs(d - tip) < 16, 'upper rim')
    assert.ok(Math.abs((d - c) / (b - a) - 0.846) < 0.023, 'upper to lower ratio')
  }
})

test('A73764X · light apertures on both slopes separated by the cylindrical drum', () => {
  const camera = lens('A73764X'),
    ray = new T.Raycaster()
  function first(x, y) {
    ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - (2 * y) / 1899), camera)
    const hit = ray.intersectObject(mesh)[0]
    if (!hit || hit.point.y < waterLevel) return
    return { near: hit.point.x < 55, pale: hit.face.normal.y > 0.5 && color.getX(hit.face.a) > 0.28 }
  }
  const count = (y) => {
    let total = 0
    for (let x = 1285; x <= 1340; x++) {
      const hit = first(x, y)
      if (hit?.near && hit.pale) total++
    }
    return total
  }
  // Known systematic water-line departure in May of about 9 px.
  // Compare the bands with that allowance, without shifting the camera.
  assert.ok(Math.max(...[1074, 1079, 1082].map(count)) >= 20)
  assert.equal(count(1089), 0)
  assert.ok(count(1099) >= 34)
  for (const y of [1075, 1089, 1099, 1108]) assert.equal(first(1248, y), undefined)
  assert.ok(first(1260, 1100)?.near)
  assert.ok(first(1310, 1108)?.near && !first(1310, 1115))
})

test('Buoy fronts · continuous outward band with integrated lettering and recessed panes', () => {
  const area = [0, 0],
    lettering = [0, 0],
    glass = [0, 0]
  for (let i = 0; i < position.count; i += 3) {
    const pts = [0, 1, 2].map((j) => new T.Vector3().fromBufferAttribute(position, i + j))
    const j = +(pts[0].x > 55),
      x = j ? 73.51 : 38.02
    const face = new T.Triangle(...pts),
      size = face.getArea(),
      normal = face.getNormal(new T.Vector3())
    assert.ok(size > 1e-7, 'Degenerate triangle')
    const radial = face.getMidpoint(new T.Vector3()).sub(new T.Vector3(x, 0, 42.12))
    radial.y = 0
    if (normal.y > 0.5 && color.getX(i) > 0.28) {
      assert.ok(normal.dot(radial) > 0)
      glass[j] += size
    }
    if (
      pts.some(
        (p) =>
          p.y < 0.95999 || p.y > 1.51001 || Math.abs(Math.hypot(p.x - x, p.z - 42.12) - 2.98) > 0.019,
      )
    )
      continue
    assert.ok(normal.dot(radial) > 2.94 && Math.abs(normal.y) < 0.001, 'Band winding')
    area[j] += size
    if (color.getX(i) > 0.25) lettering[j] += size
  }
  const expected = 2 * 2.98 * Math.sin(Math.PI / 28) * 28 * 0.55
  for (const j of [0, 1]) {
    assert.ok(Math.abs(area[j] - expected) < 0.001, 'Open seam or doubled overlay')
    assert.ok(lettering[j] > 0.15 && lettering[j] < 0.6, 'Lost lettering')
    assert.ok(glass[j] > 8 && glass[j] < 16, 'Lost glazing')
  }
})
