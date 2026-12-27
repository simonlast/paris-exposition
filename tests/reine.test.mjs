import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import * as T from 'three'
import { reinePair } from '../src/places/bridge/shops/reine.ts'
import { pair } from '../src/places/bridge/shops/reinePlan.ts'
import { reineStock } from '../tools/storefront/stock.mjs'

const mat = () => new T.MeshBasicMaterial({ side: T.DoubleSide })
const m = { stone: mat(), stucco: mat(), secondaryGlass: mat(), reine: reineStock }
const parts = []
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
  new T.BoxGeometry(),
  new T.PlaneGeometry(),
  0xffffff,
)
const panes = parts.filter((o) => o.material === m.secondaryGlass)
const solid = parts.filter((o) => o.material !== m.secondaryGlass)

// Maciet 309-19-15, 2000 x 1275, through the camera fitted to it, in metres
// from the middle of the pair. See research/shop-cameras.md.
const lens = new T.PerspectiveCamera(69.965, 2000 / 1275, 0.05, 50)
lens.position.set(0.6193, 1.6784, 4.0951)
const rad = Math.PI / 180
lens.rotation.set(0.0383 * rad, 3.857 * rad, -0.1821 * rad, 'YXZ')
lens.projectionMatrix.elements[9] = 2 * 0.2582
lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert()
lens.updateMatrixWorld()
const ray = new T.Raycaster()
const seen = (px, py) => {
  ray.setFromCamera(new T.Vector2(px / 1000 - 1, 1 - py / 637.5), lens)
  // The bay is squeezed along x only.
  ray.ray.origin.x /= pair.scale
  ray.ray.direction.x /= pair.scale
  ray.ray.direction.normalize()
  return ray.intersectObjects(solid, false)[0]
}
const name = (px, py) => seen(px, py)?.object.geometry.name.split(' · ')[1]

test('7 and 9 · every baked part is sound and keeps between the piers', () => {
  const baked = solid.filter((o) => o.geometry.name.startsWith('Reine · '))
  assert.equal(baked.length, 8)
  for (const o of baked) {
    const { position, normal, uv, color } = o.geometry.attributes
    // The furs are one batch of long hair. Past 65,535 points the stock is read with wide indices.
    assert.ok(position.count < 100000, o.geometry.name)
    if (position.count > 65535) assert.ok(o.geometry.index.array instanceof Uint32Array)
    for (const a of [normal, uv, color]) assert.equal(a.count, position.count)
    const box = new T.Box3().setFromObject(o)
    assert.ok(Math.max(-box.min.x, box.max.x) * pair.scale < 4.25, o.geometry.name)
    assert.ok(box.min.y > 0.24 && box.max.y < 3.95, o.geometry.name)
    assert.ok(box.max.z < 0.14 && box.min.z > -pair.back - 0.05, o.geometry.name)
  }
})

test('7 and 9 · letters, flowers and panel stand where the plate has them', () => {
  // Strokes of A LA REINE D'ANGLETERRE, light wood on the dark fanlight.
  for (const [x, y] of [
    [265, 651],
    [295, 649],
    [375, 649],
    [204, 720],
    [273.5, 720],
    [413.5, 720],
  ])
    // prettier-ignore
    assert.equal(name(x, y), 'goods', `${x}, ${y}`)
  // Strokes of FLORINA ART PARFUM.
  for (const [x, y] of [
    [1197, 538],
    [1271, 536],
    [1320, 537],
    [1471, 530.5],
    [1268, 609.5],
    [1363, 607],
    [1662, 599],
  ]) {
    // Cut letters stand 34 mm before the painted board, which is baked with them.
    assert.equal(name(x, y), 'goods', `${x}, ${y}`)
    const [z] = seen(x, y).point.toArray().slice(2)
    assert.ok(Math.abs(z - 0.034) < 0.003, `${x}, ${y}: ${z}`)
  }
  // Dull gilt hearts, proud of the board, of the star flowers, on both strips and on the splay.
  for (const [x, y] of [
    [1037, 744],
    [1071, 809],
    [1834, 713],
    [1797, 795],
    [1834, 870],
    [1727, 736],
  ])
    // prettier-ignore
    assert.equal(name(x, y), 'goods', `${x}, ${y}`)
  assert.equal(name(690, 670), 'goods')
})

test('7 · the figures stand clear of each other, with the river front behind', () => {
  assert.ok(['fur', 'cloth'].includes(name(545, 1000)))
  assert.ok(['cloth', 'fur'].includes(name(385, 980)))
  assert.equal(name(438, 937), 'wax')
  assert.equal(name(445, 1140), 'goods')
  // Between the two at the back the view is open to the balustrade.
  assert.equal(seen(700, 960), undefined)
})

test('7 and 9 · each light has its pane, facing out', () => {
  assert.equal(panes.length, 11)
  for (const o of panes) assert.ok(o.getWorldDirection(new T.Vector3()).z > 0.99)
})

test('7 · the painted panel is a tracing, drawn at a few depths of tone', () => {
  const { levels, rings } = JSON.parse(readFileSync(new URL('../tools/storefront/reine_panel.json', import.meta.url))) // prettier-ignore
  assert.equal(levels.length, rings.length)
  assert.ok(rings.every((list) => list.length && list.every((r) => r.length % 2 === 0)))
})
