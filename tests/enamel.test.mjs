import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { enamel, enamelName } from '../src/enamel.ts'
const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const material = () => new T.MeshBasicMaterial()
const finishes = {
  stone: material(),
  bronze: material(),
  ceramic: material(),
  secondaryGlass: material(),
}
const parts = []
enamel(
  (shape, material, c, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) => {
    assert.ok(material && Math.min(w, h, d) > 0 && Number.isFinite(c))
    const obj = new T.Mesh(shape, material)
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    obj.rotation.set(rx, ry, rz)
    obj.updateMatrixWorld()
    parts.push(obj)
  },
  finishes,
  cube,
  plane,
)
const ray = new T.Raycaster()
function first(x, y, items = parts) {
  ray.set(new T.Vector3(x, y, 1), new T.Vector3(0, 0, -1))
  return ray.intersectObjects(items, false)[0]?.object
}

test('XVII · six enamel bays, clipped dark door at left and one uninterrupted case on the right', () => {
  const diamond = 'Enamel · clipped lozenge'
  for (const [x, y] of [
    [-1.19, 0.84],
    [-1.18, 2.31],
    [-0.84, 1.56],
    [-1.55, 1.59],
  ])
    assert.equal(first(x, y).geometry.name, diamond)
  for (const x of [-1.415, -0.963])
    for (const y of [0.84, 2.31]) assert.equal(first(x, y).geometry, cube)
  assert.equal(first(-0.724, 1.32).material, finishes.bronze)
  const glazing = parts.filter((o) => o.geometry === plane)
  assert.equal(glazing.length, 1)
  assert.equal(glazing[0].material, finishes.secondaryGlass)
  for (const x of [-0.49, 0.1, 0.7, 1.62])
    for (const y of [0.72, 1.23, 2.44]) assert.equal(first(x, y), glazing[0])
  for (const x of [-1.189, -0.5945, 0, 0.5945, 1.189]) {
    assert.equal(first(x, 2.714).material, finishes.bronze)
    assert.equal(first(x + 0.082, 2.714).material, finishes.ceramic)
  }
})

test('Magne fascia · twelve street-facing letters and both acute marks with clear negative spaces', () => {
  const at = (x, y) => first(((x - 825) * 3.567) / 1650, 2.978 + 0.00214 * y).geometry
  for (const [x, y] of [
    [226, 18],
    [326, 48],
    [424, 9],
    [550, 6],
    [701, 30],
    [801, 24],
    [918, 20],
    [1018, 74],
    [1056, 16],
    [1178, 6],
    [1290, 50],
    [1397, 90],
    [745, 103],
    [1292, 103],
  ]) {
    assert.equal(at(x, y), enamelName, x + ' ' + y)
  }
  for (const [x, y] of [
    [259, 15],
    [374, 75],
    [466, 70],
    [641, 48],
    [843, 14],
    [952, 57],
    [1104, 45],
    [1291, 24],
    [1358, 33],
  ])
    assert.equal(at(x, y), cube, x + ' ' + y)
})

test('Canisters, open bowls, dishes and jars seat on the stepped metalwork, clear of one another', () => {
  const ware = parts.filter((o) =>
    /^Enamel · (jar|canister|urn|dish|footed bowl)$/.test(o.geometry.name),
  )
  assert.equal(ware.length, 21)
  const frame = parts.filter((o) => o.geometry === cube)
  const heights = new Map()
  for (const obj of ware) {
    const { x, y, z } = obj.position
    heights.set(y, 1 + (heights.get(y) ?? 0))
    const r = obj.scale.x
    assert.ok(z + r < -0.035 && x - r > -0.564 && x + r < 1.74)
    for (const offset of [-0.22, 0.22]) {
      ray.set(new T.Vector3(x + r * offset, y + 0.002, z), new T.Vector3(0, -1, 0))
      const [hit] = ray.intersectObjects(frame, false)
      assert.ok(hit && Math.abs(hit.distance - 0.002) < 1e-5)
    }
    for (const other of ware)
      if (obj !== other && y === other.position.y)
        assert.ok(obj.position.distanceTo(other.position) > r + other.scale.x)
  }
  assert.deepEqual(
    [...heights].sort((a, b) => a[0] - b[0]).map(([_, n]) => n),
    [12, 5, 2, 2],
  )
})

test('ENRiver3 fits the north return and shares shapes within 100 kB', () => {
  let bytes = parts.length * 76
  for (const g of new Set(parts.map((o) => o.geometry)))
    bytes +=
      g.index.array.byteLength + Object.values(g.attributes).reduce((n, v) => n + v.array.byteLength, 0)
  assert.ok(bytes <= 100000, bytes)
  const bounds = new T.Box3(new T.Vector3(-1.7841, 0.2299, -1.5601), new T.Vector3(1.7841, 3.7001, 0.1))
  for (const o of parts)
    assert.ok(bounds.containsBox(new T.Box3().setFromObject(o, true)), o.geometry.name)
})

function sheetLens() {
  const camera = new T.PerspectiveCamera(43.43582, 1272 / 937, 0.12, 100)
  camera.position.set(2.77561, 1.73763, 5.45)
  camera.rotation.set(
    T.MathUtils.degToRad(0.45231),
    T.MathUtils.degToRad(25.74729),
    T.MathUtils.degToRad(0.04378),
    'YXZ',
  )
  camera.projectionMatrix.elements[9] = -2 * 0.00151366
  camera.updateMatrixWorld()
  return camera
}

// Project each modelled vessel base. Native controls are
// measured in XI pl XVII, including the crease at the left upper jar.
// Project with a walkable stand-off. This is a fit check, not a second view.
test('Manuel frères print · the two short shelf tiers and continuous row register from the quay', () => {
  const camera = sheetLens()
  const raised = parts.filter(
    (o) => o.position.y > 0.75 && /^Enamel · (jar|canister|urn|dish)$/.test(o.geometry.name),
  )
  const byHeight = raised.sort((a, b) => b.position.y - a.position.y || a.position.x - b.position.x)
  const anchors = [
    [621, 530],
    [882, 538],
    [621, 577],
    [882, 586],
    [621, 622],
    [678, 629],
    [747, 631],
    [822, 637],
    [889, 641],
  ]
  assert.equal(byHeight.length, anchors.length)
  for (const [i, [u, v]] of anchors.entries()) {
    const p = byHeight[i].position.clone().project(camera)
    const r = Math.hypot((1 + p.x) * 636 - u, (1 - p.y) * 468.5 - v)
    assert.ok(r < 9, u + ',' + v + ' at ' + r + ' px')
  }
})

test('XVII · pleats wrap both returns, fixed to sill, head and jambs clear of ware', () => {
  const cloth = parts.find((p) => p.geometry.name === 'Enamel · pleats')
  const walls = parts.filter((p) => p.geometry === cube).map((p) => new T.Box3().setFromObject(p))
  const p = cloth.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(p, i)
    // Foot and head enter the actual horizontal supports. Both free
    // ends turn into the reveals without crossing the display shelves.
    if (i % 3 !== 1 || i < 3 || i >= p.count - 3)
      assert.ok(
        walls.some((b) => b.containsPoint(v)),
        'unsupported edge ' + v.toArray(),
      )
    assert.ok(v.x < -0.521 || v.x > 1.65 || v.z < -1.08, 'cloth penetrating stock')
  }
  const field = parts.filter((p) => p.geometry !== plane)
  for (const x of [0.012, 1.12]) {
    assert.equal(first(x, 2.473, field), cloth)
    for (const sign of [-1, 1]) {
      ray.set(new T.Vector3(x, 2.16, -0.305), new T.Vector3(sign, 0, 0))
      assert.equal(ray.intersectObjects(field, false)[0].object, cloth)
    }
  }
  // At the sheet station, the left folds are visible through the
  // opening from just beyond the narrow dark vertical at u≈532.
  for (const u of [541, 558, 590, 614]) {
    const camera = sheetLens()
    ray.setFromCamera(new T.Vector2(u / 636 - 1, 1 - 463 / 468.5), camera)
    const [glass, result] = ray.intersectObjects(parts, false)
    assert.equal(glass.object.geometry, plane)
    assert.equal(result.object, cloth)
    assert.ok(result.point.x < -0.521)
  }
})

test('XVII · continuous door apron, full stile, three partial seams, seated inner arrises', () => {
  for (const x of [-1.189, -1.35, -0.82]) {
    assert.equal(first(x, 0.448).material, finishes.ceramic)
    const trim = first(x, 0.318)
    assert.equal(trim.material, finishes.bronze)
    const y =
      468.5 * (1 - new T.Vector3(-1.189, trim.position.y, trim.position.z).project(sheetLens()).y)
    assert.ok(Math.abs(y - 728) < 2, y)
  }
  for (const x of [0, 0.5945, 1.189]) {
    assert.equal(first(x, 0.448).material, finishes.bronze)
    assert.equal(first(x, 0.29).material, finishes.ceramic)
  }
  for (const y of [0.24, 0.29, 0.448, 0.558]) assert.equal(first(-0.5945, y).material, finishes.bronze)
  for (const [x, y] of [
    [-1.731, 1],
    [-0.647, 1],
    [-1.25, 0.637],
    [-1.25, 2.513],
  ]) {
    ray.set(new T.Vector3(x, y, 1), new T.Vector3(0, 0, -1))
    const [edge, support] = ray.intersectObjects(parts, false)
    assert.equal(edge.object.material, finishes.bronze)
    assert.ok(edge.distance < support.distance && edge.distance + edge.object.scale.z > support.distance)
  }
})
