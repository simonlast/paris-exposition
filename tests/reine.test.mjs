import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { reinePair } from '../src/reine.ts'
import { deck } from '../src/model.ts'
import { lens } from '../tools/lens.mjs'
const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const mat = () => new T.MeshBasicMaterial()
const m = { stone: mat(), ceramic: mat(), bronze: mat(), stucco: mat(), secondaryGlass: mat() }
const glass = mat(),
  parts = []
reinePair(
  (g, material, c, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) => {
    assert.ok(material && w > 0 && h > 0 && d > 0)
    const o = new T.Mesh(g, material)
    o.rotation.set(rx, ry, rz)
    o.scale.set(w, h, d)
    o.position.set(x, y, z)
    o.updateMatrixWorld()
    parts.push(o)
  },
  m,
  cube,
  plane,
  glass,
)
const opaque = parts.filter((o) => o.geometry !== plane)
const local = new T.Matrix4().makeRotationY(-Math.PI / 2).setPosition(8.5, deck(0, -38.5), -38.5)
const camera = lens({
  x: 4.0263946,
  eye: 1.4479366,
  z: -37.7852227,
  yaw: 85.4542323,
  pitch: -1.0806526,
  fov: 65.621764,
  shift: 0.2769184,
  roll: -0.3242158,
  aspect: 2000 / 1275,
})
// Maciet 309-19-15, 2000 × 1275. Camera fitted to masonry and railing.
// Cast on the whole shop in metres, excluding only transmitted glass.
const ray = new T.Raycaster()
const inverse = local.clone().invert()
function first(x, y) {
  ray.setFromCamera(new T.Vector2(x / 1000 - 1, 1 - y / 637.5), camera)
  ray.ray.applyMatrix4(inverse)
  return ray.intersectObjects(opaque, false)[0]?.object.geometry
}
test('Reine and Florina inscriptions face the street, with open counters', () => {
  const reine = "A LA REINE D'ANGLETERRE",
    florina = 'FLORINA · ART ET PARFUM'
  for (const [x, y] of [
    [252, 642],
    [296, 633],
    [379, 630],
    [409, 642],
    [494, 627],
    [191, 726],
    [337, 705],
    [405, 711],
    [459, 714],
    [520, 711],
  ]) {
    assert.equal(first(x, y)?.name, reine, `${x}, ${y}`)
  }
  for (const [x, y] of [
    [1197, 540],
    [1258, 526],
    [1319, 540],
    [1389, 539],
    [1465, 529],
    [1547, 518],
    [1226, 586],
    [1262, 615],
    [1316, 597],
    [1339, 595],
    [1345, 619],
    [1360, 621],
    [1464, 611],
    [1511, 596],
    [1599, 596],
    [1615, 593],
  ]) {
    assert.equal(first(x, y)?.name, florina, `${x}, ${y}`)
  }
  for (const [x, y] of [
    [1348, 535],
    [1410, 518],
    [1225, 610],
    [1374, 592],
  ])
    assert.equal(first(x, y), cube)
})
test('Only the avenue glass uses the planar mirror. The river rail stays visible through the furrier’s door', () => {
  const windows = parts.filter((o) => o.geometry === plane)
  const facing = windows.filter((o) => o.material === glass)
  assert.deepEqual(
    facing.map((o) => o.position.z),
    [-0.26, -0.302],
  )
  assert.equal(windows.length, 4)
  for (const o of windows)
    assert.equal(Math.sign(o.getWorldDirection(new T.Vector3()).z), o.material === glass ? 1 : -1)
  for (const [x, y] of [
    [661, 997],
    [680, 997],
    [705, 997],
    [725, 997],
    [692, 1050],
    [702, 850],
    [657, 950],
    [747, 920],
  ])
    assert.equal(first(x, y), undefined)
  assert.equal(first(880, 961), cube)
  assert.equal(first(1391, 840), cube)
})
test('All perfume flasks sit on shelves, with their stoppers in the necks', () => {
  const perfume = opaque.filter((o) =>
    /^Perfume · (body|urn|dispenser|bevel|stem)$/.test(o.geometry.name),
  )
  assert.equal(perfume.length, 32)
  for (const o of perfume) {
    ray.set(o.position.clone().add(new T.Vector3(0, 0.01, 0)), new T.Vector3(0, -1, 0))
    const [seat] = ray.intersectObjects(
      opaque.filter((p) => p !== o),
      false,
    )
    assert.equal(seat.object.geometry, cube)
    assert.ok(Math.abs(seat.distance - 0.01) < 1e-5)
    const cap = opaque.find(
      (p) =>
        p.geometry.name.endsWith('stopper') &&
        p.position.x === o.position.x &&
        p.position.z === o.position.z &&
        Math.abs(p.position.y - o.position.y - 0.8 * o.scale.y) < 1e-5,
    )
    assert.ok(
      cap && new T.Box3().setFromObject(o, true).intersectsBox(new T.Box3().setFromObject(cap, true)),
    )
  }
})
test('Mounted oval covers its easel and the shared stock stays within budget', () => {
  for (const dx of [-0.094, 0.094]) {
    ray.set(new T.Vector3(-2.642 + dx, 0.631, 0.1), new T.Vector3(0, 0, -1))
    const hits = ray.intersectObjects(opaque, false)
    assert.equal(hits[0].object.geometry.name, 'Oval')
    assert.ok(hits.some((p) => p.object.geometry === cube && p.object.scale.x === 0.015))
  }
  let bytes = parts.length * 76
  for (const g of new Set(parts.map((o) => o.geometry)))
    bytes +=
      g.index.array.byteLength + Object.values(g.attributes).reduce((a, v) => a + v.array.byteLength, 0)
  assert.ok(bytes <= 350_000, `${bytes} bytes`)
})
