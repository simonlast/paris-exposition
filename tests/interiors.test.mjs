import test from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/model.ts'
import { passages } from '../src/outer/plan.ts'
import { bearing, front } from '../src/italy/plan.ts'
import { direct, route } from '../src/route.ts'

test('A visitor can walk up the steps into the Italian hall', () => {
  const steps = passages[1]
  for (let i = 1; i < steps.length; i++) assert.ok(direct(steps[i - 1], steps[i]), `step ${i}`)
  const room = steps.at(-1),
    street = { x: steps[0].x + 8, z: steps[0].z + 6 }
  assert.ok(Math.abs(groundHeight(room.x, room.z) - 0.75) < 1e-6)
  for (const way of [route(street, room), route(room, street)]) {
    assert.ok(way)
    for (let i = 1; i < way.length; i++) assert.ok(direct(way[i - 1], way[i]))
    let last
    for (let i = 1; i < way.length; i++)
      for (let t = 0; t <= 1; t += 0.005) {
        const y = groundHeight(
          way[i - 1].x + (way[i].x - way[i - 1].x) * t,
          way[i - 1].z + (way[i].z - way[i - 1].z) * t,
        )
        assert.ok(last === undefined || Math.abs(y - last) < 0.08, `${last} to ${y}`)
        last = y
      }
  }
})

test('The walls and furniture of the Italian hall hold', () => {
  const a = (bearing * Math.PI) / 180
  const at = (x, z) => [
    front.x + x * Math.cos(a) - z * Math.sin(a),
    front.z + x * Math.sin(a) + z * Math.cos(a),
  ]
  const free = (x, z) => walkable(...at(x, z))
  assert.ok(free(0, -6) && free(5, -6) && free(-5, -9) && free(0, -1))
  for (const [x, z] of [
    [0, -11],
    [1.2, -1],
    [7.2, -6],
    [-7.2, -6],
    [4.5, -1.9],
    [6.62, -4.6],
    [-6.62, -8.6],
  ])
    assert.ok(!free(x, z), `${x}, ${z}`)
  assert.ok(free(-6.3, -4.6))
  for (let b = 0; b < 6.28; b += 0.04) {
    // The door is the only way out.
    if (Math.abs(Math.atan2(Math.cos(b), Math.sin(b))) < 0.25) continue
    let shut = false
    for (let r = 0; r < 14; r += 0.05) shut ||= !free(r * Math.cos(b), -6 + r * Math.sin(b))
    assert.ok(shut, `open towards ${b}`)
  }
})

test("A visitor can walk from the garden into L'Esprit Nouveau's living room", () => {
  const [steps] = passages
  for (let i = 1; i < steps.length; i++) assert.ok(direct(steps[i - 1], steps[i]), `step ${i}`)
  // No jolt on the way: the floor climbs gently and never drops.
  let last = groundHeight(steps[0].x, steps[0].z)
  for (let i = 1; i < steps.length; i++)
    for (let t = 0; t <= 1; t += 0.01) {
      const x = steps[i - 1].x + (steps[i].x - steps[i - 1].x) * t,
        z = steps[i - 1].z + (steps[i].z - steps[i - 1].z) * t
      const y = groundHeight(x, z)
      assert.ok(y > last - 0.02 && y < last + 0.06, `${x}, ${z}: ${last} to ${y}`)
      last = y
    }
  assert.ok(Math.abs(last - 1.1) < 1e-6)
})

test('A click finds the way in and out through the doors', () => {
  const [steps] = passages
  const room = steps.at(-1),
    garden = { x: steps[0].x + 6, z: steps[0].z + 12 }
  for (const way of [route(garden, room), route(room, garden)]) {
    assert.ok(way)
    for (let i = 1; i < way.length; i++) assert.ok(direct(way[i - 1], way[i]))
  }
})

test("The walls of L'Esprit Nouveau hold", () => {
  const { x, z } = passages[0].at(-1)
  for (let a = 0; a < 6.28; a += 0.05) {
    let shut = false
    for (let r = 0; r < 14; r += 0.05) shut ||= !walkable(x + r * Math.cos(a), z + r * Math.sin(a))
    assert.ok(shut, `open towards ${a}`)
  }
})
