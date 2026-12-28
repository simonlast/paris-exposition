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
test('where the card falls behind for long, half the dots are drawn, and all again some way on', () => {
  const stages = stagesOf()
  let at = 0
  const walk = (ms, from, many = 80) => {
    for (let i = 0; i < many; i++) stages.took(ms(i), from + 18 * i, { x: at, z: 0 })
    return stages.stage()
  }
  // Sets off again after a walk to there.
  const setsOff = (now, x) => {
    for (; at < x; at++) stages.took(17, now, { x: at, z: 0 })
    stages.setsOff(1512, 982, 2, now, { x, z: 0 })
    return stages.stage()
  }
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
  walk(() => 21, 52_000, 120)
  assert.equal(stages.stage(), 0)
  walk(() => 17, 55_000)
  assert.equal(setsOff(60_000, 36), 0, 'twice as far after it failed')
  assert.equal(setsOff(60_000, 47), 1)
})
test('after a leap the first pictures of a walk tell whether half the dots have to do', () => {
  const make = () => {
    const stages = stagesOf()
    const walk = (ms, many, x, from = 0, pace = 0.03) => {
      for (let i = 0; i < many; i++) stages.took(ms(i), from + 18 * i, { x: x + pace * i, z: 0 })
      return stages.stage()
    }
    return { stages, walk, setsOff: (now, x) => stages.setsOff(1512, 982, 2, now, { x, z: 0 }) }
  }
  const garden = make()
  garden.walk(() => 16.7, 10, 0)
  garden.setsOff(1000, 100)
  assert.equal(
    garden.walk(() => 22, 7, 100, 1000),
    1,
  )
  assert.equal(
    garden.walk(() => 22, 1, 101, 1200),
    0,
  )
  // With quick ones between them it takes 20, and a place that just about holds keeps all.
  const mixed = make()
  mixed.walk(() => 16.7, 10, 0)
  mixed.setsOff(1000, 100)
  assert.equal(
    mixed.walk((i) => (i % 5 ? 22 : 16.7), 19, 100, 1000),
    1,
  )
  assert.equal(
    mixed.walk(() => 22, 1, 101, 1400),
    0,
  )
  const avenue = make()
  avenue.walk(() => 16.7, 10, 0)
  avenue.setsOff(1000, 100)
  assert.equal(
    avenue.walk((i) => (i === 3 ? 50 : i % 5 < 3 ? 19.5 : 14), 20, 100, 1000),
    1,
  )
  // Some way on all dots are tried again, and as soon found too many.
  garden.walk(() => 17, 60, 101, 2000)
  garden.setsOff(4000, 125)
  assert.equal(garden.stages.stage(), 1)
  assert.equal(
    garden.walk(() => 22, 20, 125, 4000),
    0,
  )
  // Whoever leaps from there to another place has all dots from the first picture.
  garden.setsOff(5000, 300)
  assert.equal(garden.stages.stage(), 1)
  assert.equal(
    garden.walk(() => 16.7, 60, 300, 5000),
    1,
  )
  // Whoever comes back to the garden needs no slow pictures again to find out.
  garden.setsOff(8000, 110)
  assert.equal(garden.stages.stage(), 0)
  // After a while all dots are tried there once more. Where they do after all, that is forgotten.
  garden.walk(() => 16.7, 60, 110, 8000, 0)
  garden.setsOff(80_000, 110)
  assert.equal(garden.stages.stage(), 1)
  garden.walk(() => 16.7, 60, 110, 80_000, 0)
  garden.setsOff(90_000, 300)
  garden.setsOff(91_000, 300)
  garden.setsOff(92_000, 108)
  assert.notEqual(garden.stages.stage(), 0)
  // A burst while something loads has quick pictures too, and one without a leap is no reason either.
  const bridge = make()
  bridge.walk(() => 16.7, 10, 0)
  bridge.setsOff(1000, 100)
  assert.equal(
    bridge.walk((i) => (i % 5 < 3 ? 33 : 16.7), 20, 100, 1000),
    1,
  )
  assert.equal(
    bridge.walk(() => 22, 25, 101, 1400),
    1,
  )
  // Who flies on from there is told as soon, however fast.
  for (const pace of [2, 20]) {
    const flight = make()
    flight.walk(() => 16.7, 10, 0)
    flight.setsOff(1000, 100)
    assert.equal(
      flight.walk(() => 30, 21, 100, 1000, pace),
      0,
    )
  }
})
