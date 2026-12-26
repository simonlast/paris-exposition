import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { batikFrancais } from '../src/places/bridge/shops/batik.ts'
import { atelier } from '../src/places/bridge/shops/batikPlan.ts'
import { batikStock } from '../tools/storefront/stock.mjs'

const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const stone = new T.MeshBasicMaterial(),
  pane = stone.clone()
const parts = []
batikFrancais(
  (shape, material, c, x, y, z, w, h, d) => {
    const o = new T.Mesh(shape, material)
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.updateMatrixWorld()
    parts.push(o)
  },
  { stone, glass: { batik: { material: pane } }, batik: batikStock },
  cube,
  plane,
)
const stock = Object.fromEntries(batikStock.map(({ geometry: g }) => [g.name.split(' · ')[1], g]))
const of = (name) => parts.find((o) => o.geometry === stock[name])
const { plinth, half, pane: glass } = atelier
const solid = parts.filter((o) => o.material !== pane)
const hits = (x, y, items = solid) =>
  new T.Raycaster(new T.Vector3(x, y, 0.6), new T.Vector3(0, 0, -1)).intersectObjects(items, false)

test('36 · the shell and the pane stay inside the 3.18 m opening', () => {
  for (const o of parts) {
    if (o.geometry !== cube && o.geometry !== plane) continue
    const box = new T.Box3().setFromObject(o)
    assert.ok(box.min.x >= -half - 0.05 && box.max.x <= half + 0.05)
    assert.ok(box.max.z <= 0 && box.min.z > -atelier.depth - 0.07)
  }
  const box = new T.Box3().setFromObject(parts.find((o) => o.material === pane))
  assert.ok(Math.abs(box.min.y - plinth) < 1e-6 && box.max.y < atelier.top)
})

test('36 · every baked part is sound, and fits its index', () => {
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

test('36 · uprights and rails stand where EALP 0 223 shows them, before the glass', () => {
  const iron = [of('gloss')]
  for (const x of atelier.uprights) {
    const hit = hits(x, plinth + 1.3, iron)[0]
    assert.ok(hit && hit.point.z > 0 && hit.point.z < 0.03, 'upright ' + x)
  }
  for (const y of atelier.rails) {
    const hit = hits(-0.9, plinth + y, iron)[0]
    assert.ok(hit && hit.point.z > glass, 'rail ' + y)
  }
})

test('36 · the three names are pierced, with clear glass between the strokes', () => {
  const iron = [of('gloss'), of('glaze')]
  for (const [a, b] of [
    [-1.3, -0.8],
    [-0.4, 0.4],
    [0.78, 1.3],
  ]) {
    let stroke = 0,
      n = 0
    for (let x = a; x < b; x += 0.0043)
      for (const y of [2.36, 2.4, 2.45]) {
        n++
        if (hits(x, plinth + y, iron).length) stroke++
      }
    assert.ok(stroke / n > 0.2 && stroke / n < 0.75, 'share of metal ' + stroke / n)
  }
})

test('36 · the lady stands on her base behind the glass', () => {
  const wax = of('wax')
  const box = new T.Box3().setFromObject(wax)
  assert.ok(Math.abs(box.min.y - atelier.floor) < 0.09, 'feet at ' + box.min.y)
  assert.ok(box.max.y > 1.85 && box.max.y < 2.2, 'height ' + box.max.y)
  assert.ok(box.max.z < glass, 'inside at ' + box.max.z)
})
