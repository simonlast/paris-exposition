import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { beckerFils } from '../src/places/bridge/shops/beckerShop.ts'
import { becker } from '../src/places/bridge/shops/beckerPlan.ts'
import { beckerStock } from '../tools/storefront/stock.mjs'

const m = { secondaryGlass: new T.MeshBasicMaterial({ side: T.DoubleSide }), becker: beckerStock }
const parts = []
beckerFils(
  (g, material, c, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) => {
    const o = new T.Mesh(g, material)
    o.scale.set(w, h, d)
    o.position.set(x, y, z)
    o.rotation.set(rx, ry, rz)
    o.updateMatrixWorld()
    parts.push(o)
  },
  m,
  new T.PlaneGeometry(),
)
const panes = parts.filter((o) => o.material === m.secondaryGlass)
const solid = parts.filter((o) => o.material !== m.secondaryGlass)
const ray = new T.Raycaster()
// Where the lens of the Collas print stood, and a pixel of it on 1134 x 1532.
const lens = new T.Vector3(0.749 / becker.scale, 1.63, 1.068)
const seen = (px, py) => {
  const [X, Y] = [(px - 567) / 1900, (600 - py) / 1900]
  const s = Math.SQRT1_2
  ray.set(lens, new T.Vector3((-s + X * s) / becker.scale, Y, -s - X * s).normalize())
  return ray.intersectObjects(solid, false)[0]
}

test('24 · every baked part is sound and keeps to its bay', () => {
  assert.equal(solid.length, 6)
  for (const o of solid) {
    const { position, normal, uv, color } = o.geometry.attributes
    assert.ok(position.count < 65536, o.geometry.name)
    for (const a of [normal, uv, color]) assert.equal(a.count, position.count)
    const box = new T.Box3().setFromObject(o)
    assert.ok(box.min.x > (becker.opening.left - 0.06) / becker.scale, o.geometry.name)
    assert.ok(box.max.x < (becker.opening.right + 0.06) / becker.scale, o.geometry.name)
    assert.ok(box.min.y > 0.1 && box.max.y < 3.72, o.geometry.name)
    assert.ok(box.max.z < 0.05 && box.min.z > -becker.back - 0.08, o.geometry.name)
  }
})

test('24 · the panes stand aslant and meet at the post', () => {
  assert.equal(panes.length, 4)
  const ends = panes.map((o) => [-0.5, 0.5].map((x) => o.localToWorld(new T.Vector3(x, 0, 0))))
  assert.ok(ends[0][1].distanceTo(ends[1][0]) < 1e-6)
  assert.ok(Math.abs(ends[0][1].x * becker.scale - becker.post[0]) < 1e-6)
  assert.ok(ends[1][1].distanceTo(ends[2][0]) < 1e-6)
  // The second one is set back from the first, and both run the same way.
  for (const i of [0, 2]) assert.ok(ends[i][0].z - ends[i][1].z > 0.8)
})

test('24 · both figures and the name stand where the Collas print has them', () => {
  const far = (hit) => hit.point.distanceTo(lens)
  const name = (hit) => hit.object.geometry.name.split(' · ')[1]
  // Heads, the knot of the sash and the post, against the walls beside them.
  assert.equal(name(seen(345, 425)), 'wax')
  // The carved head has its hair down to the brow here, and the face just below.
  assert.ok(far(seen(945, 455)) > far(seen(868, 455)) + 0.7)
  assert.equal(name(seen(868, 485)), 'wax')
  assert.equal(name(seen(290, 950)), 'cloth')
  assert.equal(name(seen(645, 900)), 'gloss')
  assert.ok(far(seen(868, 455)) > far(seen(345, 425)) + 0.7)
  assert.equal(name(seen(120, 430)), 'goods')
  // The R stands on the pane, in front of the wall.
  assert.equal(name(seen(465, 150)), 'gloss')
})
