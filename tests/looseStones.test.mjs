import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fieldPlaces } from '../src/ground/loose.ts'

// The shader slides each stone to the copy of its seat that lies nearest the eye. A field
// is left out when none of its places is in view, so every stone must lie in one of them.
test('Every loose stone lies in one of the places of its field', () => {
  const side = 15,
    parts = 6,
    wide = side / parts
  let seed = 7
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const nearest = (home, eye) => eye + ((((home - eye + side / 2) % side) + side) % side) - side / 2
  for (let i = 0; i < 20000; i++) {
    const [x, z] = [roll() * 600 - 300, roll() * 900 - 450]
    const seat = [roll(), roll()]
    const [a, b] = seat.map((v) => Math.min(parts - 1, Math.floor(v * parts)))
    const at = [nearest(seat[0] * side, x), nearest(seat[1] * side, z)]
    // Beyond half a side a stone has no size left.
    if (Math.hypot(at[0] - x, at[1] - z) > side / 2) continue
    const places = fieldPlaces(b * parts + a, parts, side, x, z)
    assert.ok(
      places.some(
        ([px, pz]) => Math.abs(px - at[0]) <= wide / 2 + 1e-6 && Math.abs(pz - at[1]) <= wide / 2 + 1e-6,
      ),
    )
  }
})
