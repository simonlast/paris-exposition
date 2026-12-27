import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import * as T from 'three'
import { smithy } from '../src/places/bridge/shops/kissPlan.ts'
import { kissStock } from '../tools/storefront/stock.mjs'

const parts = Object.fromEntries(
  kissStock.map(({ geometry: g, material }) => {
    material.side = T.DoubleSide
    const o = new T.Mesh(g, material)
    o.scale.setScalar(6)
    o.updateMatrixWorld()
    return [g.name.split(' · ')[1], o]
  }),
)
const down = new T.Vector3(0, 0, -1)
const hit = (names, x, y, from = 1) =>
  new T.Raycaster(new T.Vector3(x, y, from), down).intersectObjects(
    names.map((n) => parts[n]),
    false,
  )[0]
const { x: gx, y: gy, z: gz, scale } = smithy.grille
// Pixels of plate LIII at three times its size, to metres in the shop.
const plate = (u, v) => [gx + (u - 1350.5) * scale, gy + (1896 - v) * scale]

test('A45530 · the name of Paul Kiss fills the band over the glass', () => {
  const inLetter = (x, y) => (hit(['wood'], x, y)?.point.z ?? -9) > smithy.glass + 0.03
  // An upright of P, U, L, K and I, then the gaps beside them.
  for (const x of [-2.42, -1.69, -1.23, -0.7, -0.06]) assert.ok(inLetter(x, 2.76), 'stroke at ' + x)
  for (const x of [-1.53, -0.95, -0.22, 0.12]) assert.ok(!inLetter(x, 2.9), 'gap at ' + x)
  for (const x of [smithy.left + 0.03, ...smithy.posts, smithy.door + 0.02])
    assert.ok(inLetter(x, 1.4), 'post at ' + x)
})

test('Plate LIII · uprights, rails and the clear light of the grille', () => {
  for (const [u, v] of [
    [75, 1100],
    [160, 1100],
    [510, 1100],
    [700, 1100],
    [1252, 1100],
    [1350, 1300],
    [555, 393],
    [555, 1732],
  ]) {
    const [x, y] = plate(u, v)
    for (const side of [x, 2 * gx - x]) {
      const h = hit(['steel'], side, y, gz + 0.2)
      assert.ok(h && Math.abs(h.point.z - gz) < 0.03, u + ', ' + v)
    }
  }
  // Nothing but velvet between the pairs of uprights.
  for (const u of [120, 555, 660, 1300]) {
    const [x, y] = plate(u, 1200)
    assert.equal(hit(['steel', 'iron'], x, y, gz + 0.2), undefined, 'open at ' + u)
    assert.ok(hit(['cloth'], x, y, gz + 0.2))
  }
})

test('The traced rods keep their number and their place', () => {
  const traced = JSON.parse(readFileSync(new URL('../tools/storefront/kiss-iron.json', import.meta.url)))
  assert.ok(Object.values(traced).flat().length > 2000)
  assert.ok(traced.figures.length > 300 && traced.left.length > 300 && traced.right.length > 300)
})

test('Everything stays inside the room and clear of the glass', () => {
  for (const [name, o] of Object.entries(parts)) {
    const box = new T.Box3().setFromObject(o, true)
    assert.ok(box.min.x > smithy.left - 0.03 && box.max.x < smithy.right + 0.03, name)
    assert.ok(box.min.y > 0.18 && box.max.y < smithy.top + 0.02, name)
    assert.ok(box.min.z > smithy.back, name)
    if (name !== 'wood') assert.ok(box.max.z < smithy.glass - 0.02, name + ' ' + box.max.z)
  }
  // The floor inside the door is clear.
  for (const x of [0.4, 0.7, 1])
    for (const y of [0.6, 1.2, 1.8])
      assert.ok((hit(['forge', 'gloss'], x, y, 0.45)?.point.z ?? -1) < -0.5)
})
