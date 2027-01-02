import test from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/world/model.ts'
import { outer, passages } from '../src/places/outer/plan.ts'
import { bearing, front } from '../src/places/italy/plan.ts'
import { direct, route } from '../src/app/route.ts'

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

test('A visitor can walk through the Austrian halls from the door AUSTRIA to the covered way', () => {
  const { x: X, z: Z, bearing } = outer.Autriche
  const a = (bearing * Math.PI) / 180
  const at = (u, v) => ({
    x: X + u * Math.cos(a) - v * Math.sin(a),
    z: Z + u * Math.sin(a) + v * Math.cos(a),
  })
  const free = (u, v) => walkable(at(u, v).x, at(u, v).z)
  const [street, end, papers, court] = [at(23, -7), at(2, 1.7), at(18.5, 10.4), at(14.95, 16)]
  for (const way of [
    route(street, end),
    route(end, street),
    route(street, papers),
    route(papers, court),
    route(court, street),
  ]) {
    assert.ok(way)
    for (let i = 1; i < way.length; i++) assert.ok(direct(way[i - 1], way[i]))
  }
  // No step on the way is higher than a stair.
  const line = passages.find(
    ([p]) => Math.hypot(p.x - at(23.15, -5.4).x, p.z - at(23.15, -5.4).z) < 0.01,
  )
  for (let i = 1, last; i < line.length; i++)
    for (let k = 0; k <= 200; k++) {
      const y = groundHeight(
        line[i - 1].x + ((line[i].x - line[i - 1].x) * k) / 200,
        line[i - 1].z + ((line[i].z - line[i - 1].z) * k) / 200,
      )
      assert.ok(last === undefined || Math.abs(y - last) < 0.2, `${i}, ${k}: ${last} to ${y}`)
      last = y
    }
  assert.ok(Math.abs(groundHeight(end.x, end.z) - 0.74) < 1e-6)
  assert.ok(free(20.6, 3) && free(9.5, 1.6) && free(9.5, 4.4))
  // Cases, desks, the wall between the rooms, an arched case and the shut south door.
  for (const [u, v] of [
    [2.6, 11.4],
    [9.5, 8.7],
    [9.5, 11.5],
    [18.5, 8.8],
    [19.5, 10.3],
    [9.5, 0.5],
    [9.5, 5.3],
    [8.2, 3],
    [19.2, 1],
    [20.75, 0.6],
    [23.15, 5.6],
  ])
    assert.ok(!free(u, v), `${u}, ${v}`)
})
