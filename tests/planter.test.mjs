import assert from 'node:assert/strict'
import { test } from 'node:test'
import { seedlings } from '../src/plants/bedding.ts'
import { flush } from '../src/kit/kit.ts'
import { flowerBoxes } from '../src/plants/planter.ts'

test('Poiret · the boxes are planted without gaps, with a clipped ball over each post', () => {
  const before = seedlings().length
  flowerBoxes(-12.3, 12.3, 0.366, 2.59)
  const sown = seedlings().slice(before)
  const row = sown.filter((o) => o.species === 'boxShoot').flatMap((o) => o.plants)
  const xs = [-12.3, ...row.map((p) => p.x).sort((a, b) => a - b), 12.3]
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i] - xs[i - 1] < 0.4, 'gap at ' + xs[i])
  for (const p of row) {
    // Rooted in the box, which is 25 cm high and 32 cm deep.
    assert.ok(Math.abs(p.z - 2.59) < 0.16)
    assert.ok(p.y > 0.366 && p.y < 0.616)
  }
  const balls = sown.filter((o) => o.species === 'ball').flatMap((o) => o.plants)
  assert.equal(balls.length, 11)
  for (const b of balls) assert.ok(Math.abs(b.x / 2.26 - Math.round(b.x / 2.26)) < 1e-6)
  // The trough is the only fixed part.
  const objects = []
  flush({ add: (o) => objects.push(o) }, null)
  assert.equal(objects.length, 1)
})
