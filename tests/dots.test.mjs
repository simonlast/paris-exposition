import assert from 'node:assert/strict'
import test from 'node:test'
import { drawnFor, ratioFor, restOf, stagesOf } from '../src/renderer/dots.ts'

const dots = (w, h, screen, rests) => Math.round((ratioFor(w, h, screen, rests) ** 2 * w * h) / 1e5) / 10
test('a MacBook gets all of its dots at rest, and enough in motion', () => {
  assert.equal(ratioFor(1512, 982, 2, true), 2)
  assert.equal(dots(1512, 982, 2, false), 3.4)
  assert.equal(dots(3008, 1692, 2, true), 8.3)
})
test('in motion the scene is drawn with fewer dots than the picture has, and never at rest', () => {
  const drawn = (w, h, screen, stage) =>
    ratioFor(w, h, screen, false, stage) ** 2 * w * h * drawnFor(w, h, screen, false, stage)
  assert.equal(Math.round(drawn(1512, 982, 2, 0) / 1e4), 160)
  assert.equal(Math.round(drawn(1512, 982, 2, 1) / 1e4), 240)
  assert.equal(drawnFor(1512, 982, 2, true), 1)
  // A small window on a plain screen keeps all it has.
  assert.equal(drawnFor(1200, 800, 1, false), 1)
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
  const walk = (stages, ms, from) => {
    for (let i = 0; i < 60; i++) stages.took(ms, from + 16 * i)
    return stages.stage()
  }
  const setsOff = (stages, now) => (stages.setsOff(1512, 982, 2, now), stages.stage())
  const quick = stagesOf()
  assert.equal(setsOff(quick, 0), 0, 'nothing is known yet')
  assert.equal(walk(quick, 16.7, 0), 0, 'never in the middle of a walk')
  assert.equal(setsOff(quick, 2000), 1)
  assert.equal(setsOff(quick, 2100), 1, 'the new number has to prove itself first')
  walk(quick, 16.7, 3000)
  assert.equal(setsOff(quick, 5000), 2)
  assert.equal(walk(quick, 33.3, 6000), 0, 'too slow twice over')
  walk(quick, 16.7, 9000)
  assert.equal(setsOff(quick, 30_000), 0, 'no second try right away')
  assert.equal(setsOff(quick, 200_000), 1)
  // One late picture in a walk is nothing.
  for (let i = 0; i < 60; i++) quick.took(i % 20 ? 16.7 : 33.3, 200_000 + 17 * i)
  assert.equal(quick.stage(), 1)
  const slow = stagesOf()
  for (let i = 0; i < 60; i++) slow.took(i % 4 ? 16.7 : 33.3, 17 * i)
  assert.equal(setsOff(slow, 2000), 0)
  // A small window on a screen with one dot for each has nothing to gain.
  const plain = stagesOf()
  walk(plain, 2, 0)
  plain.setsOff(1200, 800, 1, 2000)
  assert.equal(plain.stage(), 0)
})
