import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import * as T from 'three'
import { enamel } from '../src/places/bridge/shops/enamel.ts'
import { front } from '../src/places/bridge/shops/enamelPlan.ts'
import { enamelStock } from '../tools/storefront/stock.mjs'
import { frame } from '../tools/storefront/camera.mjs'

const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const stone = new T.MeshBasicMaterial(),
  pane = stone.clone()
const parts = []
enamel(
  (shape, material, c, x, y, z, w, h, d) => {
    const o = new T.Mesh(shape, material)
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.updateMatrixWorld()
    parts.push(o)
  },
  { stone, secondaryGlass: pane, glass: { emailles: { material: pane } }, emailles: enamelStock },
  cube,
  plane,
)
const stock = Object.fromEntries(enamelStock.map(({ geometry: g }) => [g.name.split(' · ')[1], g]))
const placed = Object.fromEntries(
  Object.entries(stock).map(([k, g]) => [k, parts.find((o) => o.geometry === g)]),
)
const ware = JSON.parse(readFileSync(new URL('../tools/storefront/enamel-ware.json', import.meta.url)))
const down = new T.Vector3(0, 0, -1)
const hits = (x, y, items = parts) =>
  new T.Raycaster(new T.Vector3(x, y, 1), down).intersectObjects(items, false)

test('XVII · the letters are cut right through the name board', () => {
  const depth = (x, y) => hits(x, y)[0].point.z
  // Upright strokes, the hollow of each letter and the ties of the S.
  for (const x of [-1.295, -1.08, -0.87, -0.27, -0.06, 0.408, 0.49, 0.69, 0.9])
    assert.ok(depth(x, 3.2) < 0, 'open stroke at ' + x)
  for (const [x, y] of [
    [-1.2, 3.3],
    [-0.4, 3.25],
    [0.04, 3.17],
    [0.6, 3.3],
    [1.3, 3.25],
  ])
    assert.ok(depth(x, y) > 0.025, 'sheet at ' + x + ', ' + y)
})

test('XVII · black clipped light at left, one uninterrupted window at right', () => {
  const door = hits(-1.187, 1.55).map((h) => h.object)
  assert.equal(door[0].material, pane)
  assert.equal(
    door.find((o) => o.material !== pane),
    placed.wood,
  )
  for (const x of [-0.4, 0.1, 0.7, 1.6])
    for (const y of [0.72, 1.23, 2.44]) assert.equal(hits(x, y)[0].object.material, pane, x + ' ' + y)
  const box = new T.Box3().setFromObject(parts.find((o) => o.material === pane && o.position.x > 0))
  assert.ok(box.min.x < front.stile[1] + 1e-6 && box.max.x > 1.7149)
  assert.ok(box.min.y <= front.sill[1] && box.max.y >= front.lintel[0])
})

test('Every pot stands on its shelf or on the floor, clear of its neighbours', () => {
  const list = Object.entries(ware)
  assert.equal(list.length, 21)
  const p = stock.goods.attributes.position
  const levels = new Set(Array.from({ length: p.count }, (_, i) => (p.getY(i) * 6).toFixed(3)))
  for (const [name, a] of list) {
    if (a.y > 0.7) assert.ok(levels.has(a.y.toFixed(3)), name + ' has no shelf')
    else assert.ok(Math.abs(a.y - front.stage) < 0.005, name)
    const top = Math.max(...a.prof.map((q) => q[1]))
    const next = front.shelves.find((y) => y > a.y + 0.01)
    if (a.z > 0.49 && next) assert.ok(a.y + top < next - 0.012, name + ' meets the shelf above')
    for (const [other, b] of list)
      if (name < other && Math.abs(a.y - b.y) < 0.01) {
        const r = (q) => Math.max(...q.prof.map((v) => v[0]))
        const gap = Math.hypot(a.x - b.x, a.z - b.z) - r(a) - r(b)
        assert.ok(gap > 0 || (a.prof[0][0] < 0.07 && gap > -0.02), name + ' meets ' + other)
      }
  }
})

test('Manuel frères print · foot of each pot falls where the plate shows it', () => {
  const at = frame('CNAM-XI-17', { x: 14, z: -24.7, width: 1272, height: 1272 / (916 / 639) })
  // Pixels at the middle of each foot, read on the scan of the 1925 report.
  for (const [name, u, v] of [
    ['urn', 621, 569],
    ['ewer', 991, 580],
    ['dark', 707, 703],
    ['stripe', 906, 713],
    ['jug', 584, 776],
    ['tazza', 796, 790],
    ['boot', 1041, 815],
  ]) {
    const { x, y, z, prof } = ware[name]
    const [px, py] = at.project(x, y, z - prof[0][0])
    assert.ok(Math.hypot(px - u, py - v) < 12, name + ' at ' + px.toFixed() + ', ' + py.toFixed())
  }
})

test('The display stays behind the pane and within its bay', () => {
  for (const name of ['glaze', 'goods', 'cloth']) {
    const box = new T.Box3().setFromObject(placed[name], true)
    assert.ok(box.max.z < front.glass && box.min.z > -1.4, name + ' ' + box.min.z + ' ' + box.max.z)
    assert.ok(box.min.x > -0.62 && box.max.x < front.half, name)
    assert.ok(box.min.y > front.stage - 0.02 && box.max.y < front.top, name)
  }
  const bytes = enamelStock.reduce(
    (n, { geometry: g }) => n + g.index.array.byteLength + g.attributes.position.count * 20,
    0,
  )
  assert.ok(bytes < 2.3e6, bytes + ' bytes')
})
