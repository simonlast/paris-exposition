import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { jourdain } from '../src/places/bridge/shops/eastJourdain.ts'
import { potter } from '../src/places/bridge/shops/jourdainPlan.ts'
import { jourdainStock } from '../tools/storefront/stock.mjs'

const plane = new T.PlaneGeometry()
const m = { secondaryGlass: new T.MeshBasicMaterial(), jourdain: jourdainStock }
const parts = []
jourdain(
  (g, material, c, x, y, z, w, h, d) => {
    const o = new T.Mesh(g, material)
    o.scale.set(w, h, d)
    o.position.set(x, y, z)
    o.updateMatrixWorld()
    parts.push(o)
  },
  m,
  plane,
)
const stock = Object.fromEntries(jourdainStock.map(({ geometry: g }) => [g.name.split(' · ')[1], g]))
const solid = parts.filter((o) => o.material !== m.secondaryGlass)
const panes = parts.filter((o) => o.material === m.secondaryGlass)
const ray = new T.Raycaster()
const ahead = (x, y, list = solid) => {
  ray.set(new T.Vector3(x, y, 1), new T.Vector3(0, 0, -1))
  return ray.intersectObjects(list, false)[0]
}

test('33 · every baked part is sound and keeps to its bay', () => {
  assert.deepEqual(Object.keys(stock).sort(), ['cloth', 'glaze', 'gloss', 'goods', 'lustre', 'wood'])
  for (const [name, g] of Object.entries(stock)) {
    const { position, normal, uv, color } = g.attributes
    assert.ok(position.count < 65536, name)
    for (const a of [normal, uv, color]) assert.equal(a.count, position.count, name)
    const box = new T.Box3().setFromObject(solid.find((o) => o.geometry === g))
    assert.ok(box.min.x > -1.82 && box.max.x < 1.82 && box.max.z < 0.05, name)
    assert.ok(box.min.y > 0.22 && box.max.y < 3.7 && box.min.z > -1.56, name)
  }
})

test('33 · window and door have a pane each, with iron all round', () => {
  assert.equal(panes.length, 2)
  const { half, rails, sill, post, door } = potter
  for (const y of [rails[0], rails[1]]) assert.equal(ahead(0.42, y).object.geometry, stock.gloss)
  assert.equal(ahead(post.x, 1.5).object.geometry, stock.gloss)
  assert.equal(ahead(0, 0.5).object.geometry, stock.lustre)
  for (const p of panes) {
    const b = new T.Box3().setFromObject(p)
    assert.ok(b.min.y >= sill && b.max.y <= rails[1] && b.min.x >= -half && b.max.x <= door.right)
  }
})

test('33 · white shelves step up in four levels, as in plate XXXI', () => {
  const { uprights, levels, front } = potter.shelf
  for (const [j, [a, b]] of [
    [0, 6],
    [0, 5],
    [1, 4],
    [2, 3],
  ].entries())
    for (const i of [a, b]) {
      const hit = ahead(uprights[i], levels[j] - 0.1)
      assert.ok(Math.abs(hit.point.z + front) < 0.01 || hit.point.z > -front, 'upright ' + [i, j])
    }
  // Nothing stands left of the second level, where the plate shows open wall.
  assert.ok(ahead(-1.62, 1.75).point.z < -1.4)
})

test('33 · the word on the door is cut through', () => {
  const open = ahead(1.055, 2.52),
    iron = ahead(1.011, 2.52)
  assert.ok(iron.point.z > -0.02 && open.point.z < -0.3)
})
