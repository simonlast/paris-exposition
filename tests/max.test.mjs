import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { fourruresMax } from '../src/places/bridge/shops/max.ts'
import { salon } from '../src/places/bridge/shops/maxPlan.ts'
import { maxStock } from '../tools/storefront/stock.mjs'

const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const stone = new T.MeshBasicMaterial(),
  pane = stone.clone(),
  back = stone.clone()
const build = (river) => {
  const parts = []
  fourruresMax(
    (shape, material, c, x, y, z, w, h, d) => {
      const o = new T.Mesh(shape, material)
      o.position.set(x, y, z)
      o.scale.set(w, h, d)
      o.updateMatrixWorld()
      parts.push(o)
    },
    { stone, secondaryGlass: back, glass: { max: { material: pane } }, max: maxStock },
    cube,
    plane,
    river,
  )
  return parts
}
const avenue = build(false),
  river = build(true)
const stock = Object.fromEntries(maxStock.map(({ geometry: g }) => [g.name.split(' · ')[1], g]))
const solid = avenue.filter((o) => o.material !== pane)
const hits = (x, y, items = solid) =>
  new T.Raycaster(new T.Vector3(x, y, 1), new T.Vector3(0, 0, -1)).intersectObjects(items, false)

test('VIII · one room, glazed on the avenue and on the river', () => {
  assert.equal(river.length, 1)
  assert.equal(river[0].material, back)
  for (const front of [avenue.find((o) => o.material === pane), river[0]]) {
    const box = new T.Box3().setFromObject(front)
    assert.ok(Math.abs(box.min.y - salon.sill) < 1e-6 && Math.abs(box.max.y - salon.top) < 1e-6)
  }
  // Beside the show card one looks right through, above the low stages.
  let clear = 0
  for (let x = -0.5; x <= 0.45; x += 0.05) if (!hits(x, 1.5).length) clear++
  assert.ok(clear > 3, clear + ' clear lines of sight')
})

test('VIII · the shell stays inside its plot', () => {
  for (const o of avenue) {
    if (o.geometry !== cube) continue
    const box = new T.Box3().setFromObject(o)
    assert.ok(box.min.x >= -1.91 && box.max.x <= 1.91)
    assert.ok(box.min.z >= -salon.depth && box.max.z <= 0)
  }
})

test('VIII · every baked part is sound, and fits its index', () => {
  assert.deepEqual(Object.keys(stock).sort(), ['cloth', 'fur', 'gloss', 'goods', 'wax'])
  for (const [name, g] of Object.entries(stock)) {
    const { position, normal, uv, color } = g.attributes
    assert.ok(position.count < 65536, name)
    for (const a of [normal, uv, color]) assert.equal(a.count, position.count, name)
    let top = 0
    for (const i of g.index.array) top = Math.max(top, i)
    assert.ok(top < position.count, name)
    g.computeBoundingBox()
    // Baked at a sixth of a metre to the unit.
    assert.ok(g.boundingBox.min.z * 6 > -salon.depth - 0.2, name)
  }
})

test('VIII · the three women stand on their stages', () => {
  const wax = avenue.find((o) => o.geometry === stock.wax)
  const p = stock.wax.attributes.position,
    v = new T.Vector3()
  let left = 9,
    right = 9,
    tall = 0
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(wax.matrixWorld)
    if (v.z < -2.5) continue
    if (v.x < 0) left = Math.min(left, v.y)
    else right = Math.min(right, v.y)
    tall = Math.max(tall, v.y)
  }
  for (const y of [left, right]) assert.ok(Math.abs(y - salon.stage) < 0.09, 'feet at ' + y)
  assert.ok(tall > 1.95 && tall < 2.4, 'height ' + tall)
})
