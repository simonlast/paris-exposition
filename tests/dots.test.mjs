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
<<<<<<< HEAD
/** A page of a MacBook: how many dots a stage has. */
const page = (stage) => ratioFor(1512, 982, 2, false, stage) ** 2
/** Walks `pictures` pictures long before a card that takes `fixed` ms and `each` for a million dots. */
function walk(stages, fixed, each, pictures, from = 0) {
  let now = from
  const seen = []
  for (let i = 0; i < pictures; i++) {
    const ms = fixed + (each * page(stages.stage()) * 1512 * 982) / 1e6
    stages.worked(ms, true)
    const came = ms > 16.7 ? 33.3 : 16.7
    stages.came(came, (now += came), page)
    seen.push(stages.stage())
  }
  return { seen, now, dots: Math.round((page(stages.stage()) * 1512 * 982) / 1e5) / 10 }
}
test('a card with time to spare gets more dots in motion, and stays in time', () => {
  assert.equal(walk(stagesOf(), 3, 1, 600).dots, 5.9)
  assert.equal(walk(stagesOf(), 6, 3, 600).dots, 2.4)
})
test('a card that is too slow gets fewer within a moment, and is not tried again and again', () => {
  const { seen, dots } = walk(stagesOf(), 8, 4, 1200)
  assert.equal(dots, 1.9, 'as many as come in time')
  assert.ok(seen.findIndex((stage) => stage < seen[0]) < 25)
  let changes = 0
  for (let i = 1; i < seen.length; i++) changes += seen[i] !== seen[i - 1]
  assert.ok(changes <= 2, `${changes} changes`)
})
test('no dots are taken where the page is late and not the card, and none change where it tells nothing', () => {
  const stages = stagesOf(),
    first = stages.stage()
  for (let i = 0; i < 200; i++) {
    stages.worked(13, true)
    stages.came(i % 3 ? 16.7 : 33.3, 17 * i, page)
  }
  assert.equal(stages.stage(), first)
  // A window that shows thirty a second at most.
  const slow = stagesOf()
  for (let i = 0; i < 200; i++) {
    slow.worked(6, true)
    slow.came(33.3, 33 * i, page)
  }
  assert.ok(slow.stage() > first)
  const silent = stagesOf()
  for (let i = 0; i < 200; i++) silent.came(33.3, 33 * i, page)
  assert.equal(silent.stage(), first)
=======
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
test('where the card falls behind for long, half the dots are drawn, and all again some way on', () => {
  const stages = stagesOf()
  const walk = (ms, from, many = 80, at = { x: 0, z: 0 }) => {
    for (let i = 0; i < many; i++) stages.took(ms(i), from + 18 * i, at)
    return stages.stage()
  }
  const setsOff = (now, x) => (stages.setsOff(1512, 982, 2, now, { x, z: 0 }), stages.stage())
  assert.equal(drawnAt(stages.stage()), 1)
  assert.equal(
    walk((i) => (i % 80 < 35 ? 33 : 16.7), 0, 400),
    1,
    'bursts of late pictures, as while something loads',
  )
  assert.equal(
    walk(() => 18, 20_000, 400),
    1,
    'a little late',
  )
  assert.equal(
    walk(() => 21, 40_000, 40),
    1,
    'only once',
  )
  assert.equal(drawnAt(walk(() => 21, 41_000)), 0.5)
  assert.equal(
    ratioFor(1512, 982, 2, false, 0),
    ratioFor(1512, 982, 2, false, 1),
    'the picture stays as large',
  )
  walk(() => 17, 43_000)
  assert.equal(setsOff(50_000, 5), 0, 'not at every stop')
  assert.equal(setsOff(51_000, 16), 1)
  walk(() => 21, 52_000, 120, { x: 16, z: 0 })
  assert.equal(stages.stage(), 0)
  walk(() => 17, 55_000)
  assert.equal(setsOff(60_000, 36), 0, 'twice as far after it failed')
  assert.equal(setsOff(60_000, 47), 1)
>>>>>>> 7c9150fff0f98e30992c74f72c0c1669015c7770
})
