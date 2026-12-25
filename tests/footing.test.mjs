import test from 'node:test'
import assert from 'node:assert/strict'
import { eyeLevel, footing, groundHeight, walkingEye } from '../src/world/model.ts'
import { walk } from '../src/places/south/brickSites.ts'

// From one level to another over steps, sills and curbs, as x, z to x, z.
const ways = {
  'brick shops': [-54, walk.top - 3, -54, walk.top + walk.count * walk.tread + 3],
  'terrace by the river': [-60, 239, -46, 239],
  'iron gate': [-60.6, 243, -60.6, 273],
  Clichy: [-28.4, 326, -28.4, 334],
  'court of trades': [0, 506, 0, 511],
  'La Maîtrise': [41, 210, 49, 210],
  Pomone: [41, 136, 47, 136],
  'curb on the bridge': [4, 0, 9, 0],
  'Swedish porch': [154, -109, 161, -109],
  "L'Esprit Nouveau": [-29, -91, -29, -97],
}
test('The eye glides over steps at any speed and frame rate', () => {
  for (const [name, [x0, z0, x1, z1]] of Object.entries(ways)) {
    const length = Math.hypot(x1 - x0, z1 - z0)
    const at = (f, s) => f(x0 + ((x1 - x0) * s) / length, z0 + ((z1 - z0) * s) / length)
    const eye = (s) => at((x, z) => eyeLevel({ x, z, y: walkingEye }) - walkingEye, s)
    let low = Infinity,
      high = -Infinity
    for (let s = 0; s <= length; s += 0.01) {
      const h = at(groundHeight, s)
      low = Math.min(low, h)
      high = Math.max(high, h)
    }
    const climb = high - low
    assert.ok(climb > 0.05, name + ' has steps')
    for (const step of [0.01, 0.04, 0.08, 0.22]) {
      const heights = []
      for (let s = 0; s <= length; s += step) heights.push(eye(s))
      for (let i = 1; i < heights.length - 1; i++) {
        const [a, b, c] = heights.slice(i - 1, i + 2)
        // At most the whole climb in 60 cm, and no sudden change of slope.
        assert.ok(Math.abs(b - a) <= climb * (step / 0.6) * 1.1 + 1e-9, `${name} jumps ${b - a}`)
        assert.ok(Math.abs(a - 2 * b + c) <= 20 * climb * step * step + 1e-3, `${name} jolts`)
        assert.ok(b > low - 0.01 && b < high + 0.01, name)
      }
    }
  }
})
test('On level ground the eye keeps its exact height', () => {
  for (const [x, z] of [
    [0, -220],
    [0, 400],
  ])
    assert.ok(Math.abs(footing(x, z) - groundHeight(x, z)) < 1e-9)
})
