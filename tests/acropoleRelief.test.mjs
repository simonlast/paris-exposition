import assert from 'node:assert/strict'
import { test } from 'node:test'
import { carving } from '../src/kit/carving.ts'
import { acropoleHeights } from '../src/places/bridge/shops/acropoleCast.ts'
const g = carving()
const { widthSegments: nx, heightSegments: ny } = g.parameters
// 570 x 356 chart traced on A47195, y down. Projection in mm after street.ts places the panel.
const depth = (x, y) =>
  520 * g.attributes.position.getZ(Math.round((y * ny) / 356) * (nx + 1) + Math.round((x * nx) / 570))
test('A47195 · the solved cast fills its grid within a plausible projection', () => {
  assert.equal(atob(acropoleHeights).length, (nx + 1) * (ny + 1))
  const z = g.attributes.position.array.filter((_, i) => i % 3 === 2).map((k) => k * 520)
  assert.ok(Math.min(...z) >= 0 && Math.max(...z) < 90)
  assert.ok(g.attributes.normal.array.every(Number.isFinite))
})
// These ledges were read off the plate by eye before the cast was solved from
// its shading, so they check the solution's registration and which way is out.
test('A47195 · four caps overhang the hollows below them', () => {
  for (const [x, y] of [
    [94, 109],
    [476, 109],
    [71, 282],
    [499, 282],
  ])
    assert.ok(depth(x, y - 5) - depth(x, y + 2) > 6, 'Projecting horizontal lip at ' + x)
})
test('A47154 and A47195 · the central arc rises towards the right and is not mirrored', () => {
  for (const [x, y] of [
    [261, 195],
    [283, 190],
    [308, 180],
  ])
    assert.ok(depth(x, y - 2) - depth(x, y + 4) > 3, 'Missing swept lip at ' + x)
  assert.ok(depth(570 - 308, 178) - depth(570 - 308, 184) < 3, 'The lip has a mirrored twin')
})
