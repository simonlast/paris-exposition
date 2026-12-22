import test from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/model.ts'
import { passages } from '../src/outer/plan.ts'
import { direct, route } from '../src/route.ts'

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
