import assert from 'node:assert/strict'
import test from 'node:test'
import { drawnAt, paceOf, ratioFor, restOf, stagesOf } from '../src/renderer/dots.ts'

const dots = (w, h, screen, rests) => Math.round((ratioFor(w, h, screen, rests) ** 2 * w * h) / 1e5) / 10
test('a MacBook gets all of its dots at rest, and a third of them in motion', () => {
  assert.equal(ratioFor(1512, 982, 2, true), 2)
  assert.equal(dots(1512, 982, 2, false), 2.1)
  assert.equal(dots(3008, 1692, 2, true), 8.3)
})
test('a screen with one dot for each never changes', () => {
  for (const rests of [true, false]) assert.equal(ratioFor(1920, 1080, 1, rests), 1)
  assert.equal(drawnAt(1, 1920, 1080, 1), 1)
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
  const across = (stage) => Math.round(100 * drawnAt(stage, 1512, 982, 2) ** 0.5) / 100
  assert.equal(across(stages.stage()), 0.59)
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
  assert.equal(across(walk(() => 21, 41_000)), 0.46)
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
    garden.walk(() => 22, 19, 100, 1000),
    1,
  )
  assert.equal(
    garden.walk(() => 22, 1, 101, 1400),
    0,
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
  // Once may be from what was still loading. So whoever comes back begins with all, and where it is slow
  // again needs no slow pictures the next time.
  const back = make()
  back.walk(() => 16.7, 10, 0)
  for (const [now, begins] of [
    [1000, 1],
    [3000, 1],
    [5000, 0],
  ]) {
    back.setsOff(now, 100)
    assert.equal(back.stages.stage(), begins)
    back.walk(() => 22, 20, 100, now, 0)
    assert.equal(back.stages.stage(), 0)
    back.setsOff(now + 1000, 300)
    assert.equal(back.stages.stage(), 1)
    back.walk(() => 16.7, 10, 300, now + 1000)
  }
  back.setsOff(8000, 110)
  assert.equal(back.stages.stage(), 0)
  // After a while all dots are tried there once more. Where they do after all, that is forgotten.
  back.walk(() => 16.7, 60, 110, 8000, 0)
  back.setsOff(80_000, 110)
  assert.equal(back.stages.stage(), 1)
  back.walk(() => 16.7, 60, 110, 80_000, 0)
  back.setsOff(90_000, 300)
  back.setsOff(91_000, 300)
  back.setsOff(92_000, 108)
  assert.notEqual(back.stages.stage(), 0)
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

test('a card that falls behind gets two turns for a picture before it gets fewer dots', () => {
  // `cost` is how many milliseconds a picture takes the card with the dots of a stage.
  const walk = (cost, { can = true, metres = 400 } = {}) => {
    const pace = paceOf(() => can)
    const seen = []
    let now = 0
    for (let x = 0; x < metres; x += 10) {
      pace.setsOff(1512, 982, 2, now, { x, z: 0 })
      for (let i = 0; i < 100; i++) {
        const every = pace.every()
        // It comes with a turn of the screen, and never sooner than it was begun.
        const ms = 16.7 * Math.max(every, Math.ceil(cost(pace.stage()) / 16.7))
        now += ms
        pace.took(ms, every, now, { x: x + 0.05 * i, z: 0 })
        seen.push(`${every}, ${pace.stage()}`)
      }
    }
    const last = seen.slice(-1000)
    const most = [...new Set(last)].sort(
      (a, b) => last.filter((v) => v === b).length - last.filter((v) => v === a).length,
    )
    return { most: most[0], changes: last.filter((v, i) => i && v !== last[i - 1]).length }
  }
  const laptop = walk((stage) => [22, 28, 32, 40][stage])
  assert.equal(laptop.most, '2, 2', 'two turns, and more dots than before')
  assert.ok(laptop.changes <= 6, `it stays there, ${laptop.changes} changes`)
  assert.equal(
    walk((stage) => [26, 38, 44, 60][stage]).most,
    '2, 0',
    'fewer dots where that is not enough',
  )
  assert.equal(walk((stage) => [9, 13, 18, 24][stage]).most, '1, 1', 'a quick card draws at every turn')
  assert.equal(
    walk((stage) => [14, 28, 32, 40][stage], { can: false }).most,
    '1, 0',
    'as before without it',
  )
})
test('after a slow stretch a picture is drawn at every turn again', () => {
  const pace = paceOf(() => true)
  let now = 0
  const walk = (x, slow) => {
    pace.setsOff(1512, 982, 2, now, { x, z: 0 })
    for (let i = 0; i < 100; i++) {
      const every = pace.every()
      const ms = 16.7 * Math.max(every, slow ? 2 : 1)
      now += ms
      pace.took(ms, every, now, { x: x + 0.05 * i, z: 0 })
    }
  }
  for (let x = 0; x < 100; x += 10) walk(x, true)
  assert.equal(pace.every(), 2)
  for (let x = 100; x < 400; x += 10) walk(x, false)
  assert.equal(pace.every(), 1)
})
