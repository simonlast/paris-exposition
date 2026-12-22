import test from 'node:test'
import assert from 'node:assert/strict'
import { beyond, edge, gates, inFair } from '../src/fair.ts'
import { entrance, landing, lowest, move, openGround, overWater, sink, summit } from '../src/flight.ts'
import { comparisonViews } from '../src/matches.ts'
import { clearGround, places, walkable, walkingEye } from '../src/model.ts'

// Spots in the city on every side, from the kerb to the end of what is drawn.
const outside = []
for (let x = -820; x <= 390; x += 55)
  for (let z = -410; z <= 625; z += 45) if (!inFair(x, z)) outside.push({ x, z })

test('The outline holds every pavilion, entrance and photographer on the ground', () => {
  assert.ok(inFair(entrance.x, entrance.z))
  for (const p of places) if (p.name !== 'Petit Palais') assert.ok(inFair(p.x, p.z), p.name)
  for (const g of gates) assert.ok(inFair(g.x, g.z) || edge(g.x, g.z).away < 25, g.name)
  // Two photographs of street gates solve to a few metres inside a house front.
  for (const m of comparisonViews) if (!m.flight) assert.ok(inFair(m.x, m.z) || edge(m.x, m.z).away < 6, m.id)
})
test('A click beyond the fence leads to open ground just inside, facing as before', () => {
  assert.ok(outside.length > 150)
  for (const p of outside) {
    const to = landing(summit, { ...p, away: 400 })
    assert.ok(to && walkable(to.x, to.z), JSON.stringify(p))
    assert.equal(to.yaw, summit.yaw)
    const extra = Math.hypot(to.x - p.x, to.z - p.z) - beyond(p.x, p.z)
    // The court behind the Grand Palais is closed, so from there it is on around the palace.
    const near = edge(p.x, p.z)
    const court = near.x < -44 && near.z < -196
    // From over the river the nearest edge is water, and either bank is some way off.
    const river = Math.abs(near.z + 0.1 * near.x) < 53
    assert.ok(
      extra < (court ? 180 : river ? 90 : 80),
      `${JSON.stringify(p)} lands ${extra} m further than the edge`,
    )
  }
})
test('Coming down outside glides evenly to the fair', () => {
  for (const p of outside) {
    const v = { ...p, y: 500, yaw: 40, pitch: -50 }
    let steps = 0
    while (v.y > walkingEye) {
      const was = { ...v }
      const y = was.y + (walkingEye - was.y) * 0.14 - 1e-3
      sink(v, y)
      if (v.y < walkingEye) v.y = walkingEye
      assert.equal(v.yaw, 40)
      const aside = Math.hypot(v.x - was.x, v.z - was.z)
      assert.ok(aside <= Math.max(1.5, (was.y - y) * 8), JSON.stringify([p, was, v]))
      assert.ok(++steps < 800, JSON.stringify(p) + ' never lands')
    }
    assert.ok(walkable(v.x, v.z) || overWater(v.x, v.z), JSON.stringify([p, v]))
  }
})
test('The edge stops a walk, and gives way with height', () => {
  // The street west of the esplanade is open ground beyond the fence.
  assert.ok(clearGround(-130, 350) && !walkable(-130, 350))
  const reach = (y) => {
    const from = openGround(-120, 350)
    const v = { ...from, y, yaw: -90, pitch: 0 }
    for (let i = 0; i < 3000; i++) move(v, -0.2, 0)
    assert.equal(v.y, y)
    return beyond(v.x, v.z)
  }
  let last = 0
  for (const y of [walkingEye, 30, 80, 200]) {
    const out = reach(y)
    assert.ok(y === walkingEye ? out === 0 : out > last, `${out} m out at ${y}`)
    last = out
  }
  for (const p of outside) assert.ok(lowest(p.x, p.z) >= 5)
})
