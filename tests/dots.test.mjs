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

/** A picture with so many turns, and so many that the screen missed. Every turn tells of itself. */
function picture(pace, now, turns, missed, given = turns, at = { x: 0, z: 0 }) {
  for (let i = 1; i <= turns; i++) pace.turned(now + 16.7 * (i === turns ? turns + missed : i))
  const ms = 16.7 * (turns + missed)
  pace.took(ms, given, now + ms, at)
  return now + ms
}
/** A walk of so many metres. `cost` is how long the largest part of a picture takes with that many turns and dots. */
function paced(cost, { can = true, metres = 400 } = {}) {
  const pace = paceOf(() => can)
  const seen = []
  let now = 0
  for (let x = 0; x < metres; x += 10) {
    pace.setsOff(1512, 982, 2, now, { x, z: 0 })
    for (let i = 0; i < 100; i++) {
      const every = pace.every()
      // Each part comes with a turn of the screen.
      const missed = Math.ceil(cost(every, pace.stage(), x) / 16.7) - 1
      now = picture(pace, now, every, missed, every, { x: x + 0.05 * i, z: 0 })
      seen.push(`${every}, ${pace.stage()}`)
    }
  }
  const last = seen.slice(-1000)
  const most = [...new Set(last)].sort(
    (a, b) => last.filter((v) => v === b).length - last.filter((v) => v === a).length,
  )
  return { most: most[0], changes: last.filter((v, i) => i && v !== last[i - 1]).length, seen }
}
test('a card that falls behind gets three turns for a picture before it gets fewer dots', () => {
  const card = (one) => (every, stage) => ({ 1: 2, 2: 1.1, 3: 0.7 })[every] * one[stage]
  const quick = paced(card([8, 11, 14, 20]))
  assert.equal(quick.most, '2, 2', 'two turns, and more dots than usual')
  assert.ok(quick.changes <= 4, `it stays there, ${quick.changes} changes`)
  const laptop = paced(card([14, 19, 28, 40]))
  assert.equal(laptop.most, '3, 1', 'three turns with all dots')
  assert.ok(laptop.changes <= 4, `it stays there, ${laptop.changes} changes`)
  assert.equal(paced(card([20, 30, 40, 60])).most, '3, 0', 'fewer dots where that is not enough')
  assert.equal(paced(card([7, 14, 20, 30]), { can: false }).most, '1, 0', 'as before without it')
})
test('three turns stay only where they bring more, and two come back', () => {
  const { seen } = paced((every, stage, x) => (x < 100 && every < 3 ? 20 : 10 + 4 * (stage - 1)))
  assert.equal(seen[900], '3, 1')
  assert.match(seen.at(-1), /^2/)
  // The page is late now and then, however many turns there are.
  const pace = paceOf(() => true)
  let now = 0,
    three = 0
  for (let i = 0; i < 4000; i++) {
    const every = pace.every()
    if (every === 3) three++
    now = picture(pace, now, every, i % 4 ? 0 : 1)
  }
  assert.equal(pace.every(), 2)
  assert.ok(three < 200, `${three} of 4000 pictures with three turns`)
  assert.ok(pace.stage() >= 1, 'and no dots are taken away for it')
})
test('one late picture now and then changes nothing', () => {
  const pace = paceOf(() => true)
  let now = 0
  for (let i = 0; i < 400; i++) now = picture(pace, now, 2, i % 15 ? 0 : 1)
  assert.equal(pace.every(), 2)
})
test('a picture may take longer than its turns where the screen misses none', () => {
  const pace = paceOf(() => true)
  let now = 0
  // Two and a half turns each, and what one sees goes on.
  for (let i = 0; i < 2000; i++) {
    now = picture(pace, now, i % 2 ? 2 : 3, 0, pace.every())
    assert.equal(pace.every(), 2)
    if (i % 100 === 0) pace.setsOff(1512, 982, 2, now, { x: i, z: 0 })
  }
  assert.equal(pace.stage(), 1, 'neither fewer dots nor more')
})
test('a card that is behind misses turns, though the page has them all', () => {
  const pace = paceOf(() => true)
  for (let i = 0; i < 100 && pace.every() === 2; i++) pace.turned(16.7 * i, i % 6 === 0)
  assert.equal(pace.every(), 3)
  // Whoever stands for a while has missed nothing.
  const other = paceOf(() => true)
  for (let i = 0; i < 100; i++) {
    other.turned(500 * i)
    other.turned(500 * i + 16.7)
    other.turned()
  }
  assert.equal(other.every(), 2)
})
