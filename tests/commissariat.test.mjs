import test from 'node:test'
import assert from 'node:assert/strict'
import { outer } from '../src/places/outer/plan.ts'
import {
  column,
  commissariatHit,
  commissariatLevel,
  doorways,
  floor,
  hall,
  porch,
  salon,
} from '../src/places/outer/commissariatPlan.ts'
import { groundHeight, walkable } from '../src/world/model.ts'

const { x: X, z: Z, bearing } = outer.Commissariat
const a = (bearing * Math.PI) / 180
const site = (u, v) => [X + u * Math.cos(a) - v * Math.sin(a), Z + u * Math.sin(a) + v * Math.cos(a)]

test('A visitor walks up the steps, through the middle door and into the grand salon', () => {
  for (let v = 16; v > 2; v -= 0.1) assert.ok(!commissariatHit(0, v, 0.25), `(0, ${v.toFixed(1)})`)
  for (let v = 15; v > 2; v -= 0.5) assert.ok(walkable(...site(0, v)), `site at ${v}`)
  assert.equal(commissariatLevel(0, 9.5), floor)
  assert.equal(commissariatLevel(0, 0), floor)
  assert.equal(commissariatLevel(0, 16), 0)
  assert.ok(Math.abs(groundHeight(...site(0, 8)) - floor) < 0.02)
})
test('Every step rises by the same small amount', () => {
  let last = 0
  for (let v = 14.5; v > 10; v -= 0.02) {
    const y = commissariatLevel(0, v)
    assert.ok(y - last < 0.17 && y >= last, `step at ${v}`)
    last = y
  }
  assert.equal(last, floor)
})
test('Walls, columns, the table and the two shut doors stop a visitor', () => {
  for (const [u, v] of [
    [hall.x + 1, 0],
    [0, -hall.z - 2],
    [column.x, column.z],
    [column.X, -column.Z],
    [0.2, -0.7],
    [(doorways[0][0] + doorways[0][1]) / 2, porch.door - 0.05],
    [(doorways[2][0] + doorways[2][1]) / 2, porch.door - 0.05],
    [0, -salon.z - 0.1],
    [salon.x + 0.1, 0],
  ])
    assert.ok(commissariatHit(u, v, 0.1), `(${u}, ${v})`)
})
