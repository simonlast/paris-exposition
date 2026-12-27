import test from 'node:test'
import assert from 'node:assert/strict'
import { outer } from '../src/places/outer/plan.ts'
import { bays, floor, postesHit, postesLevel, pylons } from '../src/places/outer/postesPlan.ts'
import { groundHeight, walkable } from '../src/world/model.ts'

const { x: X, z: Z, bearing } = outer.Postes
const a = (bearing * Math.PI) / 180
const site = (u, v) => [X + u * Math.cos(a) - v * Math.sin(a), Z + u * Math.sin(a) + v * Math.cos(a)]
// Along the axis of the south-east door, from its middle outwards.
const door = (out) => [1.775 + out * Math.SQRT1_2, 7.725 + out * Math.SQRT1_2]

test('A visitor walks up the steps, through the open door, over the hall and into the writing room', () => {
  for (let out = 5; out > -2; out -= 0.1) {
    assert.ok(!postesHit(...door(out), 0.25), `${out.toFixed(1)} m before the door`)
    assert.ok(walkable(...site(...door(out))), `site ${out.toFixed(1)}`)
  }
  for (let z = 6; z > -11.5; z -= 0.1) assert.ok(!postesHit(-1.9, z, 0.25), `(-1.9, ${z.toFixed(1)})`)
  assert.equal(postesLevel(...door(5)), 0)
  assert.equal(postesLevel(-2, 0), floor)
  assert.equal(postesLevel(-2, -10), floor)
  assert.ok(Math.abs(groundHeight(...site(-2, 0)) - floor) < 0.02)
})
test('Every step rises by the same small amount', () => {
  let last = 0
  for (let out = 5; out > 0; out -= 0.02) {
    const y = postesLevel(...door(out))
    assert.ok(y - last < 0.17 && y >= last, `step at ${out}`)
    last = y
  }
  assert.equal(last, floor)
})
test('Walls, masts, the counter, the desks and the shut door stop a visitor', () => {
  for (const [u, v] of [
    ...pylons,
    ...bays.z.map((z) => [bays.front, z]),
    [3.1, 5.9],
    [-3.9, 1],
    [-6, 0],
    [2.6, 1],
    [1.42, -6.27],
    [-17.4, 2],
    [-12, 11.9],
    [-2, 10.2],
  ])
    assert.ok(postesHit(u, v, 0.1), `(${u}, ${v})`)
})
