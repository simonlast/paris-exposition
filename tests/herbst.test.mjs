import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { herbst } from '../src/places/bridge/shops/herbst.ts'
import { decorator } from '../src/places/bridge/shops/herbstPlan.ts'
import { herbstStock } from '../tools/storefront/stock.mjs'

const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const stone = new T.MeshBasicMaterial(),
  bronze = stone.clone(),
  secondaryGlass = stone.clone(),
  herbstVeil = stone.clone()
const parts = []
herbst(
  (shape, material, c, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) => {
    const o = new T.Mesh(shape, material)
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.set(rx, ry, rz)
    o.updateMatrixWorld()
    parts.push(o)
  },
  { stone, bronze, secondaryGlass, herbstVeil, herbst: herbstStock },
  cube,
  plane,
)
const stock = Object.fromEntries(herbstStock.map(({ geometry: g }) => [g.name.split(' · ')[1], g]))
const of = (name) => parts.find((o) => o.geometry === stock[name])
const { lift, half, outer, porch, sill, head, posts, back } = decorator
const solid = parts.filter((o) => o.material !== secondaryGlass && o.material !== herbstVeil)
const hit = (from, to, items = solid) => {
  const a = new T.Vector3(...from),
    d = new T.Vector3(...to).sub(a)
  return new T.Raycaster(a, d.clone().normalize(), 0, d.length()).intersectObjects(items, false)[0]
}

test('27 · every baked part is sound, and fits its index', () => {
  assert.deepEqual(Object.keys(stock).sort(), ['cloth', 'glaze', 'gloss', 'goods', 'wax', 'wood'])
  for (const [name, g] of Object.entries(stock)) {
    const { position, normal, uv, color } = g.attributes
    assert.ok(position.count < 65536, name)
    for (const a of [normal, uv, color]) assert.equal(a.count, position.count, name)
    let top = 0
    for (const i of g.index.array) top = Math.max(top, i)
    assert.ok(top < position.count, name)
  }
})

test('27 · the shop keeps to its bay, and nothing hangs over the pavement', () => {
  for (const name of Object.keys(stock)) {
    const box = new T.Box3().setFromObject(of(name))
    assert.ok(box.min.x > -1.75 && box.max.x < 1.75, name + ' width')
    assert.ok(box.max.z < 0.06, name + ' reaches ' + box.max.z)
    assert.ok(box.min.z > -back - 0.1, name + ' depth ' + box.min.z)
  }
  assert.ok(outer < 1.75)
})

test('27 · the two posts of plate XXX stand in the glass, with clear openings between', () => {
  const y = lift + 2.3
  for (const x of posts) {
    const h = hit([x, y, -0.95], [x, y, -porch - 0.2])
    assert.ok(h && Math.abs(h.point.z + porch) < 0.06, 'post ' + x)
  }
  for (const x of [-1.05, -0.2, 0.5, 1.05])
    assert.ok(!hit([x, y, -0.95], [x, y, -porch - 0.2]), 'opening at ' + x)
})

test('27 · the glass fills the back and the right cheek, polishes the floor, and leaves the door solid', () => {
  const glass = parts.filter((o) => o.material === secondaryGlass)
  assert.equal(glass.length, 6)
  const y = lift + 1.4
  assert.ok(hit([0, y, -1], [0, y, -porch - 0.1], glass))
  assert.ok(hit([1, y, -0.7], [half + 0.1, y, -0.7], glass))
  assert.ok(!hit([1, y, -0.7], [half + 0.1, y, -0.7]), 'cheek is clear')
  assert.ok(hit([-1, y, -0.7], [-half - 0.1, y, -0.7]), 'door is solid')
  const [polish, ...more] = glass.filter((o) => new T.Box3().setFromObject(o).max.y < lift + 0.01)
  assert.ok(polish && !more.length, 'one pane mirrors on the porch floor')
  for (const o of glass.filter((o) => o.position.z > -2 && o !== polish)) {
    const box = new T.Box3().setFromObject(o)
    assert.ok(Math.abs(box.min.y - lift - sill) < 1e-6 && Math.abs(box.max.y - lift - head) < 1e-6)
  }
})

test('27 · the lamp hangs in the porch, above a visitor', () => {
  const { foot, near } = decorator.lamp
  const h = hit([0.03, lift + 1.9, -near - 0.06], [0.03, lift + head, -near - 0.06])
  assert.ok(h && Math.abs(h.point.y - lift - foot) < 0.05, 'foot at ' + h?.point.y)
})

test('27 · the draped figure stands on the floor behind the glass, clear of her chair', () => {
  const p = of('cloth').geometry.attributes.position
  assert.ok(p.count > 1000)
  const box = new T.Box3().setFromObject(of('wax'))
  assert.ok(box.max.z < -porch, 'inside at ' + box.max.z)
  const y = lift + 1.2
  const h = hit([-0.35, y, -porch - 0.05], [-0.35, y, -3.2])
  assert.ok(h && h.object === of('cloth'), 'the wrap faces the avenue')
})
