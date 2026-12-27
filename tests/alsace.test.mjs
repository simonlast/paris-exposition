import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/world/model.ts'
import { gardenHeight, outer } from '../src/places/outer/plan.ts'

// From a building's own frame to the site.
const site = (name, u, v) => {
  const { x, z, bearing } = outer[name],
    a = (bearing * Math.PI) / 180
  return [x + u * Math.cos(a) - v * Math.sin(a), z + u * Math.sin(a) + v * Math.cos(a)]
}
const house = "Maison d'Alsace",
  hall = "L'Art en Alsace"
const open = (name, u, v) => assert(walkable(...site(name, u, v)), `${name} ${u} ${v}`)
const shut = (name, u, v) => assert(!walkable(...site(name, u, v)), `${name} ${u} ${v}`)
// The floor along a line, in steps of 5 cm.
function climb(name, [u0, v0], [u1, v1]) {
  const n = Math.ceil(Math.hypot(u1 - u0, v1 - v0) / 0.05)
  let last
  for (let i = 0; i <= n; i++) {
    const p = site(name, u0 + ((u1 - u0) * i) / n, v0 + ((v1 - v0) * i) / n)
    const y = gardenHeight(...p) ?? 0
    if (last !== undefined) assert(Math.abs(y - last) < 0.36, `a jump of ${y - last} at ${i / n}`)
    last = y
  }
  return last
}

test('Alsace · the two buildings face each other across a ten metre path', () => {
  const [a, b] = [outer[house], outer[hall]]
  assert(Math.abs(Math.hypot(a.x - b.x, a.z - b.z) - 10.05) < 0.1)
  assert.equal(Math.abs(b.bearing - a.bearing), 180)
})

test('Alsace · a visitor walks through the gateway into the court and the rooms', () => {
  for (const v of [4, 2, 0, -2, -4, -7, -10]) open(house, 0, v)
  shut(house, -3.3, -0.2)
  shut(house, 3.3, -0.2)
  shut(house, -7, -0.2)
})

test('Alsace · the front stairs of the hall reach the gallery', () => {
  for (const s of [-1, 1]) {
    climb(hall, [s * 8.6, 4], [s * 9.4, -1])
    const top = climb(hall, [s * 9.4, -1], [s * 5, -1.2])
    assert(Math.abs(top - 2.95) < 0.1, `${top}`)
    for (const [u, v] of [
      [8.6, 3],
      [9.2, 1],
      [9.4, -1],
      [7, -1.2],
      [5.2, -1.2],
    ])
      open(hall, s * u, v)
    shut(hall, s * 7, 0)
  }
})

test('Alsace · the passage under the hall is open from end to end', () => {
  for (const v of [2, 0, -4, -8, -12, -16]) open(hall, 0.6, v)
  shut(hall, -1.1, -7)
  shut(hall, 6, -7)
  assert(Number.isFinite(groundHeight(...site(hall, 0.6, -8))))
})
