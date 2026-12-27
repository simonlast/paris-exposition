import assert from 'node:assert/strict'
import test from 'node:test'
import { drawnAt, ratioFor, restOf, stagesOf } from '../src/renderer/dots.ts'

const dots = (w, h, screen, rests) => Math.round((ratioFor(w, h, screen, rests) ** 2 * w * h) / 1e5) / 10
test('a MacBook gets all of its dots at rest, and as many as before in motion', () => {
  assert.equal(ratioFor(1512, 982, 2, true), 2)
  assert.equal(dots(1512, 982, 2, false), 2.4)
  assert.equal(dots(3008, 1692, 2, true), 8.3)
})
test('a screen with one dot for each never changes', () => {
  for (const rests of [true, false]) assert.equal(ratioFor(1920, 1080, 1, rests), 1)
})
test('the eye rests a moment after its last change', () => {
  const rests = restOf()
  assert.equal(rests([1, 2], 0).rests, false)
  assert.equal(rests([1, 2], 149).rests, false)
  assert.equal(rests([1, 2], 150).rests, true)
  assert.equal(rests([1, 3], 160).rests, false)
  assert.equal(rests([1, 3], 200).soon, true)
  // A wall holds whoever still pushes on.
  assert.equal(rests([1, 3], 400, true).rests, false)
  assert.equal(rests([1, 3], 500).rests, false)
  assert.equal(rests([1, 3], 550).rests, true)
})
test('more dots in motion where there is time, from the next time one sets off, and fewer at once', () => {
  const walk = (stages, ms, from, many = 60) => {
    for (let i = 0; i < many; i++) stages.took(ms, from + 16 * i)
    return stages.stage()
  }
  const setsOff = (stages, now) => (stages.setsOff(1512, 982, 2, now), stages.stage())
  const quick = stagesOf()
  assert.equal(setsOff(quick, 0), 1, 'nothing is known yet')
  assert.equal(walk(quick, 16.7, 0), 1, 'never in the middle of a walk')
  assert.equal(setsOff(quick, 2000), 2)
  assert.equal(setsOff(quick, 2100), 2, 'the new number has to prove itself first')
  walk(quick, 16.7, 3000)
  assert.equal(setsOff(quick, 5000), 3)
  assert.equal(walk(quick, 25, 6000, 24), 1, 'too slow twice over')
  walk(quick, 16.7, 9000)
  assert.equal(setsOff(quick, 30_000), 1, 'no second try right away')
  assert.equal(setsOff(quick, 200_000), 2)
  // One late picture in a walk is nothing.
  for (let i = 0; i < 60; i++) quick.took(i % 20 ? 16.7 : 33.3, 200_000 + 17 * i)
  assert.equal(quick.stage(), 2)
  const slow = stagesOf()
  for (let i = 0; i < 60; i++) slow.took(i % 4 ? 16.7 : 33.3, 17 * i)
  assert.equal(setsOff(slow, 2000), 1)
  // A screen with one dot for each has nothing to gain.
  const plain = stagesOf()
  walk(plain, 2, 0)
  plain.setsOff(1512, 982, 1, 2000)
  assert.equal(plain.stage(), 1)
})
test('where the card falls behind for long, half the dots are drawn, and all again soon after', () => {
  const stages = stagesOf()
  const walk = (ms, from, many = 60) => {
    for (let i = 0; i < many; i++) stages.took(ms(i), from + 18 * i)
    return stages.stage()
  }
  assert.equal(drawnAt(stages.stage()), 1)
  assert.equal(
    walk((i) => (i % 5 ? 16.7 : 40), 0),
    1,
    'something loads',
  )
  assert.equal(
    walk(() => 21, 2000, 6),
    1,
    'only for a moment',
  )
  assert.equal(drawnAt(walk(() => 21, 3000)), 0.5)
  assert.equal(
    ratioFor(1512, 982, 2, false, 0),
    ratioFor(1512, 982, 2, false, 1),
    'the picture stays as large',
  )
  walk(() => 17, 4000)
  stages.setsOff(1512, 982, 2, 5000)
  assert.equal(stages.stage(), 0, 'not right away')
  stages.setsOff(1512, 982, 2, 10_000)
  assert.equal(stages.stage(), 1)
})
