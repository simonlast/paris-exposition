import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { goldsmith } from '../src/hebrardPlan.ts'
import { hebrardStock } from '../tools/storefront/stock.mjs'

const parts = Object.fromEntries(
  hebrardStock.map(({ geometry: g, material }) => {
    material.side = T.DoubleSide
    const o = new T.Mesh(g, material)
    o.scale.setScalar(6)
    o.updateMatrixWorld()
    return [g.name.split(' · ')[1], o]
  }),
)
const hit = (names, from, way) =>
  new T.Raycaster(new T.Vector3(...from), new T.Vector3(...way)).intersectObjects(
    names.map((n) => parts[n]),
    false,
  )[0]

test('Plate V-XXXI · the copper vase keeps the outline of the photograph', () => {
  const foot = hit(['goods'], [0.08, 2.4, -0.94], [0, -1, 0]).point.y
  // Half width in pixels at heights in pixels, for a vase 518 pixels tall.
  const k = 0.4 / 518
  for (const [half, v] of [
    [76, 170],
    [180, 260],
    [214, 370],
    [206, 420],
    [156, 560],
    [121, 635],
  ]) {
    const y = foot + (648 - v) * k
    const left = hit(['plate'], [-0.45, y, -0.94], [1, 0, 0])
    assert.ok(Math.abs(-0.08 - left.point.x - half * k) < 0.006, v + ' ' + left.point.x)
  }
})

test('The street frame reads from the street and the goods stay behind the pane', () => {
  const { half, ground, top, back, glass, band } = goldsmith
  for (const [name, o] of Object.entries(parts)) {
    const box = new T.Box3().setFromObject(o, true)
    assert.ok(box.min.x > -half - 0.01 && box.max.x < half + 0.01, name)
    assert.ok(box.min.y > ground - 0.01 && box.max.y < top + 0.01, name)
    assert.ok(box.min.z > back - 0.02, name + ' ' + box.min.z)
    if (name !== 'wood') assert.ok(box.max.z < glass - 0.004, name + ' ' + box.max.z)
  }
  let strokes = 0
  for (let x = -0.9; x < 0.9; x += 0.01) {
    const h = hit(['wood'], [x, band[0] + 0.16, 1], [0, 0, -1])
    if (h && h.point.z > 0.02) strokes++
  }
  assert.ok(strokes > 20 && strokes < 90, 'letters ' + strokes)
})

test('Every glass stands on something', () => {
  const o = parts.crystal
  const p = o.geometry.attributes.position,
    index = o.geometry.index
  // Split the glass into its connected walls, then look below each one.
  const root = Array.from({ length: p.count }, (_, i) => i)
  const find = (i) => {
    while (root[i] !== i) i = root[i] = root[root[i]]
    return i
  }
  for (let i = 0; i < index.count; i += 3)
    for (const j of [1, 2]) root[find(index.getX(i + j))] = find(index.getX(i))
  const low = new Map()
  for (let i = 0; i < p.count; i++) {
    const k = find(i),
      y = p.getY(i) * 6
    if (!low.has(k) || y < low.get(k).y) low.set(k, { y, i })
  }
  let floating = 0
  for (const { y, i } of low.values()) {
    const from = [p.getX(i) * 6, y + 0.0005, p.getZ(i) * 6]
    const h = hit(['goods', 'gloss', 'glaze', 'cloth', 'plate', 'crystal'], [from[0] + 0.0007, y - 0.0004, from[2] + 0.0007], [0, -1, 0]) // prettier-ignore
    if (!h || h.distance > 0.02) floating++
  }
  // Only the shells of the stoppers' own hearts and the shelves hang free.
  assert.ok(floating <= 60, 'floating ' + floating + ' of ' + low.size)
})
