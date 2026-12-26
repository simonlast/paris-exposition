import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { deck, eastAxis, eastCentral, galleryAt } from '../src/world/model.ts'
import { delzaFrame } from '../src/places/bridge/shops/drapery.ts'
import { tetard, tetardDoor } from '../src/places/bridge/shops/tetard.ts'
import { tetardStock } from '../tools/storefront/stock.mjs'
import { lattice } from '../tools/storefront/tetard_lattice.mjs'

import { tetard as pose } from '../tools/studies.mjs'
import { lens } from '../tools/lens.mjs'
import { future } from '../src/places/bridge/shops/future.ts'

const wall = eastAxis + eastCentral.half
const parts = [],
  cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const mat = () => new T.MeshBasicMaterial()
const m = {
  glass: { tetard: { material: mat() } },
  secondaryGlass: mat(),
  bronze: mat(),
  stone: mat(),
  tetard: tetardStock,
}
tetard(
  (g, material, c, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) => {
    assert.ok(material && w > 0 && h > 0 && d > 0)
    const o = new T.Mesh(g, material)
    o.rotation.set(rx, ry, rz)
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.updateMatrixWorld()
    parts.push(o)
  },
  m,
  cube,
  plane,
)
const bounds = (o) => new T.Box3().setFromObject(o, true)
const lights = parts.filter((o) => o.geometry === plane)
test('Tétard has five connected lights, with only the recessed door facing the opposite sign in the mirror pass', () => {
  const { rear, half, h, sill } = tetardDoor
  assert.equal(lights.length, 5)
  const front = lights.filter((o) => o.material === m.glass.tetard.material)
  assert.equal(front.length, 1)
  const [door] = front
  assert.ok(door.position.distanceTo(new T.Vector3(0, (h + sill) / 2, rear)) < 1e-6)
  assert.ok(Math.abs(door.scale.x - 2 * half) < 1e-6)
  const edge = (o, x) => o.localToWorld(new T.Vector3(x, 0, 0))
  const inOrder = [...lights].sort((a, b) => a.position.x - b.position.x)
  for (const [i, o] of inOrder.entries()) {
    if (o !== door) assert.equal(o.material, m.secondaryGlass)
    assert.ok(o.getWorldDirection(new T.Vector3()).z > 0.6)
    if (i) assert.ok(edge(o, -0.5).distanceTo(edge(inOrder[i - 1], 0.5)) < 1e-6)
  }
  // EALP 0 221. Fit width, hanger pitch, hanger rail and reveal depth,
  // then predict the diameter, centre, lower rail and the oblique crossbar.
  const separation = galleryAt(21, 11.25).edges[0] - (delzaFrame.z + 0.205)
  const s = 1716 / 2.944,
    S = 121 / 0.838
  const horizon = (1010 - S * (4.095 - (3.882 + delzaFrame.mount) + 154 / s)) / (1 - S / s)
  const k = (805 - 752) / (horizon - 805)
  const D = separation / (s / S - 1 - 2 * k)
  const scale = (D * s) / (D + separation - 2 * door.position.z)
  const reflected = (y) => horizon + scale * ((154 - horizon) / s + 4.095 - (y + delzaFrame.mount))
  assert.ok(Math.abs(D * k + rear) < 0.04)
  assert.ok(Math.abs(scale * 1.41 - 202) < 5)
  assert.ok(Math.abs(reflected(3.13) - 1118) < 8)
  assert.ok(Math.abs(reflected(2.496) - 1205) < 9)
  assert.ok(Math.abs(horizon + ((960 - horizon) * D) / (D - rear) - 994) < 8)
})
const camera = lens(pose)
const inverse = new T.Matrix4().makeRotationY(Math.PI).setPosition(11.25, deck(0, wall), wall).invert()
const names = new Map(parts.map((o) => [o, o.geometry.name.split(' · ')[1]]))
// What the plate's camera meets first at a pixel, through the glass.
function first(x, y) {
  const ray = new T.Raycaster()
  ray.setFromCamera(new T.Vector2(x / 1000 - 1, 1 - (2 * y) / 1491), camera)
  ray.ray.applyMatrix4(inverse)
  const solid = parts.filter((o) => !lights.includes(o))
  return names.get(ray.intersectObjects(solid, false)[0]?.object)
}
test('TETARD Fres reads in relief with open counters from the registered station', () => {
  const source = future.find((t) => t.id === pose.id)
  assert.equal(source.related, 'A45530')
  assert.equal(source.full, undefined)
  for (const [x, y] of [
    [595, 454],
    [685, 421],
    [821, 460],
    [921, 410],
    [1015, 441],
    [1151, 450],
    [1340, 448],
    [1425, 430],
  ])
    assert.equal(first(x, y), 'goods', `${x}, ${y}`)
  for (const [x, y] of [
    [630, 464],
    [921, 464],
    [1170, 459],
  ])
    assert.equal(first(x, y), 'cloth', `${x}, ${y}`)
})
const forged = ['steel', 'iron', 'forge']
test('The beaten iron lies where the plate shows it', () => {
  // Every third corner of the star rings, and the canvas in the middle of ten of them.
  let hit = 0,
    all = 0
  for (const [corner, strokes] of Object.entries(lattice))
    for (const p of strokes)
      for (let i = 4; i < p.length - 4; i += 6) {
        all++
        const [x, y] = [p[i], p[i + 1]]
        if (forged.includes(first(x, y))) hit++
        else assert.ok(x > 165 && x < 1845, corner)
      }
  assert.ok(hit / all > 0.93, `${hit} of ${all}`)
  for (const [x, y] of [
    [343, 270],
    [418, 316],
    [540, 232],
    [650, 232],
    [343, 637],
    [418, 594],
    [1668, 272],
    [1590, 312],
    [1668, 637],
    [1590, 594],
  ])
    assert.equal(first(x, y), 'cloth', `${x}, ${y}`)
  // Scroll, spiral, post, transom and the frame of the door.
  for (const [x, y] of [
    [500, 305],
    [173, 277],
    [303, 277],
    [428, 900],
    [1580, 1100],
    [800, 1000],
    [600, 975],
    [884, 911],
    [1005, 1172],
  ])
    assert.ok(forged.includes(first(x, y)), `${x}, ${y}: ${first(x, y)}`)
})
test('Silver and crystal stand where the plate shows them', () => {
  for (const [x, y, finish] of [
    [221, 1235, 'crystal'],
    [293, 1230, 'crystal'],
    [667, 1215, 'silver'],
    [616, 1165, 'silver'],
    [1373, 1225, 'silver'],
    [1281, 1268, 'silver'],
    [1722, 1200, 'silver'],
    [655, 1430, 'silver'],
    [597, 1395, 'silver'],
    [1690, 1430, 'crystal'],
    [1003, 1272, 'mirror'],
    [898, 1259, 'silver'],
    [1003, 994, 'goods'],
  ])
    assert.equal(first(x, y), finish, `${x}, ${y}`)
  // Both cords of the mirror. They are five pixels wide in the plate.
  for (const x of [895, 1111])
    for (const y of [1175, 1210, 1240])
      assert.ok(
        [-2, -1, 0, 1, 2].some((d) => first(x + d, y) === 'goods'),
        `cord at ${x}, ${y}`,
      )
})
test('Tétard stays within its reveal, behind its glass, with a clear aisle', () => {
  const aisle = new T.Box3(new T.Vector3(-0.35, 0.24, -1.51), new T.Vector3(0.35, 2.1, -0.7))
  const v = new T.Vector3()
  for (const o of parts) {
    const b = bounds(o)
    assert.ok(b.min.x >= -1.51 && b.max.x <= 1.51 && b.min.z >= -1.562 && b.max.z <= 0.06, names.get(o))
    assert.ok(b.min.y >= 0.219 && b.max.y <= 4.13, names.get(o))
    if (!names.get(o)) assert.ok(!aisle.intersectsBox(b))
    const stock = ['silver', 'plate', 'crystal'].includes(names.get(o))
    const p = o.geometry.attributes.position
    for (let i = 0; i < p.count && names.get(o); i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)
      assert.ok(!aisle.containsPoint(v), 'in the aisle')
      // The mirror hangs in its silver hoop just behind the door.
      if (!stock || (Math.abs(v.x) < 0.42 && v.z > -0.612)) continue
      const x = Math.abs(v.x)
      const glass = x > 0.96 ? -0.01 : -0.01 - ((0.96 - x) * 0.55) / 0.541
      assert.ok(v.z < glass - 0.004 && x < 1.465, `${names.get(o)} at ${v.toArray()}`)
    }
  }
})
