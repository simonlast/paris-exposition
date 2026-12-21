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
test('A47195 · rounded lower turns, incised shelf and narrow rising lip', () => {
  // Check overlap order in the physical mesh. The photograph does not give section depths.
  for (const mirror of [false, true]) {
    const z = (x, y) => depth(mirror ? 570 - x : x, y)
    assert.ok(z(244, 241) - z(232, 230) > 8, 'Oval inset')
    assert.ok(z(240, 287) - z(240, 278) > 7, 'Stepped shelf')
    assert.ok(Math.min(z(263, 302), z(268, 318)) - z(260, 311) > 8, 'Eye between curled lips')
    assert.ok(z(58, 303) - Math.max(z(58, 298), z(58, 309)) > 8, 'Incised V below outer cap')
  }
  for (const [x, y] of [
    [261, 194],
    [283, 189],
    [308, 178],
  ]) {
    assert.ok(depth(x, y) - depth(x, y - 13) > 7, 'Step rolls back into casting')
  }
})
test('A47195 · nested upper folds and three stepped eaves meet over the pointed leaf', () => {
  for (const mirror of [false, true]) {
    const z = (x, y) => depth(mirror ? 570 - x : x, y)
    assert.ok(z(94, 110) - z(94, 114) > 15, 'Outer cap must end above the fold')
    assert.ok(Math.min(z(97, 133), z(97, 141)) - z(97, 137) > 4, 'Open inner crease')
    assert.ok(z(90, 148) - z(90, 144) > 7, 'Second lip below the crease')
    for (const x of [193, 224]) {
      for (const y of x === 193 ? [112, 122, 130] : [112, 122])
        assert.ok(z(x, y) - z(x, y + 4) > 5, 'Three distinct steps under the middle scallop')
    }
    assert.ok(z(222, 138) - z(222, 150) > 8, 'Short pendent flute')
    assert.ok(z(180, 179) - z(180, 185) > 8, 'Rolled lower return')
  }
})
