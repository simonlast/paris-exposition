import assert from 'node:assert/strict'
import test from 'node:test'
import { allowanceOf } from '../../src/marquetry/allowance.ts'
import { atEase, floorOf } from '../../src/marquetry/floor.ts'

/** Pictures on a card whose work gives way as told: what is drawn for later, triangles, dots, and the rest. */
function walk(floor, pictures, { later = 5, triangles = 8, dots = 14, rest = 8 }, by = () => 1) {
  const took = []
  for (let k = 0; k < pictures; k++) {
    const { seldom, dots: share } = floor.eases(false)
    const ms = ((k % seldom ? 0 : later) + triangles + dots * share + rest) * by(k)
    floor.took(ms)
    took.push(ms)
  }
  return took
}
const mean = (list) => list.reduce((a, b) => a + b) / list.length

test('a card that keeps above thirty is left alone', () => {
  const floor = floorOf()
  walk(floor, 300, { rest: 0 })
  assert.equal(floor.press(), 0)
  assert.equal(floor.eases(false), atEase)
})
test('one below thirty comes back above it, first by what is missed least', () => {
  const floor = floorOf()
  const first = walk(floor, 30, { rest: 7.5 })
  assert.ok(mean(first.slice(0, 5)) > 1000 / 30)
  const later = walk(floor, 300, { rest: 7.5 }).slice(100)
  assert.ok(mean(later) < 1000 / 30 - 2, `${mean(later)}`)
  assert.equal(floor.eases(false).dots, 1)
  // A card twice as slow keeps its dots all the same, and only a trial lets them go.
  const slower = { later: 8, triangles: 8, dots: 20, rest: 8 }
  const kept = floorOf()
  walk(kept, 400, slower)
  assert.equal(kept.press(), 1)
  assert.equal(kept.eases(false).dots, 1)
  const slow = floorOf(true)
  const all = walk(slow, 400, slower).slice(200)
  assert.ok(slow.eases(false).dots < 1)
  assert.ok(mean(all) < 1000 / 30, `${mean(all)}`)
})
test('nothing leaps, and dots change seldom', () => {
  const floor = floorOf(true)
  let seed = 3
  const by = () => 0.9 + ((seed = (seed * 16807) % 2147483647) / 2147483647) * 0.2
  let was = floor.eases(false),
    changes = 0
  for (let k = 0; k < 1200; k++) {
    walk(floor, 1, { triangles: 14, dots: 24 }, by)
    const now = floor.eases(false)
    assert.ok(Math.abs(now.dots - was.dots) < 0.101)
    if (k > 200 && now.dots !== was.dots) changes++
    was = now
  }
  assert.ok(changes < 30, `${changes} changes in 1,000 pictures`)
})
test('whoever stands still sees everything, and all comes back once there is time', () => {
  const floor = floorOf(true)
  walk(floor, 200, { triangles: 30, dots: 30 })
  assert.ok(floor.press() > 1)
  assert.equal(floor.eases(true), atEase)
  walk(floor, 400, { later: 1, triangles: 4, dots: 4, rest: 4 })
  assert.equal(floor.press(), 0)
})
test('a single long picture changes nothing', () => {
  const floor = floorOf()
  walk(floor, 100, { rest: 0 }, (k) => (k === 50 ? 8 : 1))
  assert.equal(floor.press(), 0)
})
test('work for later comes in fewer pictures, and still all of it comes', () => {
  const allowance = allowanceOf(() => 0)
  const [a, b] = ['patch', 'shade'].map((name) => allowance.of(name, true))
  const did = { a: [], b: [] }
  for (let k = 0; k < 48; k++) {
    allowance.begin(3, 4)
    if (a.may()) a.run(() => did.a.push(k))
    if (b.may()) b.run(() => did.b.push(k))
  }
  const all = [...did.a, ...did.b].sort((x, y) => x - y)
  assert.ok(all.length >= 11 && all.length <= 13, `${all}`)
  assert.ok(did.a.length >= 5 && did.b.length >= 5)
  all.slice(1).forEach((k, i) => assert.ok(k - all[i] >= 3))
})
test('a mirror is not drawn less often, as an old one is seen', () => {
  const allowance = allowanceOf(() => 0)
  const mirror = allowance.of('mirror', true, true)
  let did = 0
  for (let k = 0; k < 48; k++) {
    allowance.begin(3, 4)
    if (mirror.may()) mirror.run(() => did++)
  }
  assert.equal(did, 48)
})
