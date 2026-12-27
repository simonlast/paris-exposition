import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import * as T from 'three'
import { cecil } from '../src/places/bridge/shops/cecil.ts'
import { depthAt, shoes } from '../src/places/bridge/shops/cecilPlan.ts'
import { cecilStock } from '../tools/storefront/stock.mjs'

const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const mat = () => new T.MeshBasicMaterial({ side: T.DoubleSide })
const m = { stone: mat(), secondaryGlass: mat(), cecil: cecilStock }
const parts = []
cecil(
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
)
const stock = Object.fromEntries(cecilStock.map(({ geometry: g }) => [g.name.split(' · ')[1], g]))
const solid = parts.filter((o) => o.material !== m.secondaryGlass)
const panes = parts.filter((o) => o.material === m.secondaryGlass)
const ray = new T.Raycaster()
const ahead = (x, y, list = parts) => {
  ray.set(new T.Vector3(x, y, 1), new T.Vector3(0, 0, -1))
  return ray.intersectObjects(list, false)[0]
}
const trace = JSON.parse(
  readFileSync(new URL('../tools/storefront/cecil_trace.json', import.meta.url), 'utf8'),
)

test('31 · every baked part is sound, and fits its index', () => {
  assert.deepEqual(Object.keys(stock).sort(), ['gloss', 'goods', 'wax', 'wood'])
  for (const [name, g] of Object.entries(stock)) {
    const { position, normal, uv, color } = g.attributes
    assert.ok(position.count < 65536, name)
    for (const a of [normal, uv, color]) assert.equal(a.count, position.count, name)
    let top = 0
    for (const i of g.index.array) top = Math.max(top, i)
    assert.ok(top < position.count, name)
    const box = new T.Box3().setFromObject(parts.find((o) => o.geometry === g))
    assert.ok(box.min.x > -1.81 && box.max.x < 1.81 && box.max.z < 0.02, name + ' keeps to its bay')
  }
})

test('31 · three panes mirror the street, two of them along the folded wall', () => {
  assert.equal(panes.length, 3)
  for (const side of ['left', 'right']) {
    const p = panes.find((o) => o.geometry.name.includes(side))
    const normal = p.getWorldDirection(new T.Vector3())
    assert.ok(Math.abs(normal.x / normal.z - (side === 'left' ? -1 : 1) * shoes.slope[side]) < 1e-6)
    // The pane lies just behind the ground glass, over its whole width.
    for (const [x, y] of shoes[side].glass) {
      const at = new T.Vector3((x - shoes.fold) * Math.hypot(1, shoes.slope[side]), y, 0)
      p.localToWorld(at)
      assert.ok(Math.abs(at.x - x) < 0.03, side + ' ' + (at.x - x))
      const gap = depthAt(side, at.x) - at.z
      assert.ok(gap > shoes.recess && gap < shoes.recess + 0.01, side + ' ' + gap)
    }
  }
})

test('31 · the letters are clear glass in a ground one', () => {
  // A point in the stem of the l, and one beside it, on the right window.
  // The glass lies square behind the slanting wall, which shifts it sideways.
  const shift = -shoes.recess * Math.sin(Math.atan(shoes.slope.right))
  const stem = ahead(0.6 + 1375 / 1600 + shift, 3.44 - 900 / 1600)
  assert.equal(stem.object.material, m.secondaryGlass)
  const ground = ahead(0.6 + 1550 / 1600 + shift, 3.44 - 900 / 1600)
  assert.equal(ground.object.geometry, stock.goods)
  for (const side of ['left', 'right']) assert.ok(trace[side].length > 20, side)
})

test('31 · plate XXI has eight silhouettes on the wall, the low one across the fold', () => {
  assert.equal(trace.shapes.length, 9)
  for (const { c } of trace.shapes) {
    const p = c[0].p.map((q) => new T.Vector2(...q))
    const [f] = T.ShapeUtils.triangulateShape(T.ShapeUtils.area(p) > 0 ? p : p.reverse(), [])
    const [x, y] = ['x', 'y'].map((k) => f.reduce((s, i) => s + p[i][k], 0) / 3)
    const hit = ahead(x, y)
    assert.equal(hit.object.geometry, stock.wood)
    const out = hit.point.z - depthAt(x < shoes.fold ? 'left' : 'right', x)
    assert.ok(out > 0.003 && out < 0.006, 'cut-out stands ' + out)
  }
})

test('31 · the case is open behind its pane, and its shoes stand on something', () => {
  const { left, right, bottom, top } = shoes.box
  const pane = ahead((left + right) / 2, (bottom + top) / 2)
  assert.equal(pane.object.geometry, plane)
  const behind = ahead(0.3, 1.75, solid)
  assert.ok(behind.point.z < -0.5, 'the case is ' + behind.point.z + ' deep')
  const p = stock.wax.attributes.position
  let low = Infinity
  for (let i = 0; i < p.count; i++) low = Math.min(low, p.getY(i) * 6)
  assert.ok(Math.abs(low - bottom - shoes.box.lip) < 0.006, 'lowest shoe at ' + low)
})
