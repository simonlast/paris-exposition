import test from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, places, walkable } from '../src/world/model.ts'
import { bow, danes, deck, pane } from '../src/places/south/copenhagenSites.ts'

// Follow straight legs in steps of 10 cm.
function follow(points) {
  let y = groundHeight(...points[0])
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]]
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1)
    for (let k = 0; k <= n; k++) {
      const x = a[0] + ((b[0] - a[0]) * k) / n,
        z = a[1] + ((b[1] - a[1]) * k) / n
      assert.ok(walkable(x, z), `blocked at ${x.toFixed(2)}, ${z.toFixed(2)}`)
      const next = groundHeight(x, z)
      assert.ok(
        Math.abs(next - y) < 0.24,
        `step of ${(next - y).toFixed(2)} at ${x.toFixed(2)}, ${z.toFixed(2)}`,
      )
      y = next
    }
  }
  return y
}

test('Copenhagen has two pavilions on the plan', () => {
  assert.equal(places.filter((p) => p.ref === '43').length, 2)
  assert.ok(pane(0) < bow(0) && pane(danes.glass.half) < bow(danes.glass.half))
})

test('A visitor climbs from the garden to the terrace and into both rooms', () => {
  const door = (danes.side.from + danes.side.to) / 2
  for (const [z, inside] of [
    [168, 160],
    [176, 185],
  ])
    assert.equal(
      follow([
        [-43.5, z],
        [-47.4, z],
        [door, z === 168 ? 165 : 179.6],
        [door, inside],
        [-44.4, inside],
      ]),
      danes.floor,
    )
})

test('The terrace also opens on the walk before the shops', () => {
  const z = (deck.hedge.gap[0] + deck.hedge.gap[1]) / 2
  assert.equal(
    follow([
      [-56, z],
      [-48, z],
    ]),
    danes.floor,
  )
})

test('The front stairs end at shut doors, and the glass stops a visitor', () => {
  for (const z of danes.zs) {
    follow([
      [-37.6, z],
      [-39.6, z],
    ])
    assert.ok(!walkable(-40.3, z))
    assert.ok(!walkable(-40.6, z + 2.5) && !walkable(-41.4, z - 4.5))
  }
})
