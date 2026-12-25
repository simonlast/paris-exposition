import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { pleyel } from '../src/places/bridge/shops/pleyel.ts'
import { piano } from '../src/places/bridge/shops/pleyelPlan.ts'
import { pleyelStock } from '../tools/storefront/stock.mjs'

const m = {
  secondaryGlass: new T.MeshBasicMaterial(),
  stucco: new T.MeshBasicMaterial(),
  pleyel: pleyelStock,
}
const parts = []
pleyel(
  (g, material, c, x, y, z, w, h, d) => {
    const o = new T.Mesh(g, material)
    o.scale.set(w, h, d)
    o.position.set(x, y, z)
    o.updateMatrixWorld()
    parts.push(o)
  },
  m,
  new T.PlaneGeometry(),
  new T.BoxGeometry(),
  0xffffff,
)
const stock = Object.fromEntries(pleyelStock.map(({ geometry: g }) => [g.name.split(' · ')[1], g]))
const panes = parts.filter((o) => o.material === m.secondaryGlass)
const solid = parts.filter((o) => o.material !== m.secondaryGlass)
const ray = new T.Raycaster()
// Metres on the plate, seen from the avenue.
const ahead = (x, y) => {
  ray.set(new T.Vector3(x / piano.scale, y, 1), new T.Vector3(0, 0, -1))
  return ray.intersectObjects(solid, false)[0]
}

test('28 · every baked part is sound and keeps to its shop', () => {
  assert.deepEqual(Object.keys(stock).sort(), ['cloth', 'gloss', 'goods', 'lustre', 'steel'])
  const { room, recess, scale } = piano
  for (const [name, g] of Object.entries(stock)) {
    const { position, normal, uv, color } = g.attributes
    assert.ok(position.count < 65536, name)
    for (const a of [normal, uv, color]) assert.equal(a.count, position.count, name)
    const box = new T.Box3().setFromObject(solid.find((o) => o.geometry === g))
    assert.ok(box.min.x > (room.left - 0.1) / scale && box.max.x < 1.95, name)
    assert.ok(box.min.y > 0.15 && box.max.y < 3.7, name)
    assert.ok(box.max.z < 0.05 && box.min.z > -room.back - recess - 0.1, name)
  }
})

test('28 · the window and the door have a pane each inside the frame', () => {
  assert.equal(panes.length, 2)
  for (const [i, q] of [piano.window, piano.door].entries()) {
    const b = new T.Box3().setFromObject(panes[i])
    assert.ok(Math.abs(b.min.x * piano.scale - q.left) < 1e-6 && Math.abs(b.max.y - q.top) < 1e-6)
    assert.ok(b.max.z < -0.1, 'the front stands back between the piers')
  }
})

test('28 · the piano stands in the window and leaves the door clear', () => {
  // The sign is solid over the window, and the glass below looks into the room.
  assert.ok(ahead(0, 2.95).point.z > -0.3)
  assert.ok(ahead(-0.35, 1.9).point.z < -1)
  // The case stands across the left of the window, a little behind the glass.
  const near = ahead(-0.9, 1.1)
  assert.ok(near.point.z < -0.5 && near.point.z > -1.1, near.point.z)
  // Through the door one sees the back of the shop.
  assert.ok(ahead(1.0, 1.3).point.z < -2.5)
})
