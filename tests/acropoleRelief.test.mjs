import assert from 'node:assert/strict'
import { test } from 'node:test'
import { carving } from '../src/carving.ts'
const g = carving()
const { widthSegments: nx, heightSegments: ny } = g.parameters
// 570 x 356 casting chart, y down. Return projection in mm after street.ts places the panel.
function depth(x, y) {
  return (
    520 * g.attributes.position.getZ(Math.round((y * ny) / 356) * (nx + 1) + Math.round((x * nx) / 570))
  )
}
test('A47195 · four caps, folded inner pair and continuous outer flutes', () => {
  for (const mirror of [false, true]) {
    const z = (x, y) => depth(mirror ? 570 - x : x, y)
    for (const [x, y] of [
      [94, 107],
      [71, 282],
    ])
      assert.ok(z(x, y - 5) > z(x, y + 5) + 6, 'Projecting horizontal lip')
    // No third wide cap below the three short scallops. A pointed fold continues instead.
    assert.ok(z(206, 148) > z(220, 148) + 5)
    for (let y = 114; y <= 155; y++)
      for (let x = 7; x < 59; x++) assert.ok(z(x, y) > 16, 'Deep notch in a hanging flute')
  }
})
test('A47154 and A47195 · central arc rises towards the right', () => {
  for (const [x, y] of [
    [261, 195],
    [283, 190],
    [308, 180],
  ]) {
    assert.ok(depth(x, y - 4) > depth(x, y + 5) + 6, 'Missing swept lip')
  }
})
