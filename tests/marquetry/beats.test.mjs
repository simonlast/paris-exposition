import assert from 'node:assert/strict'
import test from 'node:test'
import { beatsOn, evenBeats, follows, lastOf } from '../../src/marquetry/beats.ts'

/** A way to the card whose parts are names, and turns that say what was done in each. */
function stage(every) {
  let line = []
  const did = []
  const way = {
    held: () => line.length > 0,
    parts: () => line.length,
    hold() {},
    release(left = 0) {
      while (line.length > left) did.push(line.shift())
    },
  }
  const between = {
    show: (at) => (did.push(`shows for ${at}`), true),
    forget: () => did.push('forgets'),
  }
  let after
  const beats = beatsOn(way, between, (go) => (after = go))
  let drawn = 0
  return {
    beats,
    turn(at, news = true, whole = false, late = false) {
      did.length = 0
      const name = `${drawn + 1}`
      const draw = () => {
        drawn++
        did.push(`draws ${name}`)
        line = Array.from({ length: whole ? 1 : every }, (_, i) => `part ${name}${'abc'[i]}`)
        if (whole) way.release()
      }
      beats.turn(at, { draw: news && (whole || beats.free()) ? draw : undefined, whole })
      did.push('on the screen')
      const go = after
      if (!late) after = undefined
      if (!late) go?.()
      return [...did]
    },
  }
}

test('each turn shows first where the eye is, and then the card gets one part', () => {
  const { turn, beats } = stage(2)
  assert.deepEqual(turn(0, true, true), [
    'forgets',
    'draws 1',
    'part 1a',
    'shows for 0',
    'on the screen',
  ])
  assert.deepEqual(turn(1), ['shows for 1', 'on the screen', 'draws 2', 'part 2a'])
  assert.equal(beats.free(), false)
  assert.deepEqual(turn(2), ['shows for 2', 'on the screen', 'part 2b'])
  assert.deepEqual(turn(3), ['shows for 3', 'on the screen', 'draws 3', 'part 3a'])
  // Nothing new is asked for, and what was begun still arrives.
  assert.deepEqual(turn(4, false), ['shows for 4', 'on the screen', 'part 3b'])
  assert.deepEqual(turn(5, false), ['shows for 5', 'on the screen'])
})
test('no second picture is begun while one still waits for its turn to end', () => {
  const { turn, beats } = stage(2)
  turn(0, true, true)
  // The page is late: the next turn comes before the card got anything.
  assert.deepEqual(turn(1, true, false, true), ['shows for 1', 'on the screen'])
  assert.equal(beats.free(), false)
  assert.deepEqual(turn(2), ['shows for 2', 'draws 2', 'part 2a', 'on the screen', 'part 2b'])
  assert.equal(beats.free(), true)
  // One of another size, or the end, comes before it. Then it is not wanted any more.
  turn(3, true, false, true)
  assert.deepEqual(turn(4, true, true).slice(0, 4), ['forgets', 'draws 3', 'part 3a', 'shows for 4'])
  turn(5, true, false, true)
  beats.stop()
  assert.equal(beats.free(), true)
  assert.deepEqual(turn(6, false), ['shows for 6', 'on the screen'])
})
test('a picture is drawn for the last turn that shows it', () => {
  // Begun in turn 0, in parts until turn n - 1, and shown from n to 2n - 1.
  for (const n of [2, 3]) assert.equal(lastOf(n), 2 * n - 1)
})
test('where one will be goes by the clock, whatever turns are left out', () => {
  const goes = follows()
  // A metre a second.
  for (const time of [0, 17, 33, 83, 100]) goes.now([time / 1000, 5], time)
  const [x, y] = goes.ahead(50)
  assert.ok(Math.abs(x - 0.15) < 1e-9)
  assert.equal(y, 5)
  // One late turn doesn't change how long turns are taken to be.
  assert.equal(goes.lasts(3), 51)
  // Asked twice in a turn it knows of one.
  goes.now([0.1, 6], 100)
  assert.ok(goes.ahead(50)[1] > 6)
  goes.forget()
  goes.now([7, 7], 120)
  assert.deepEqual(goes.ahead(50), [7, 7])
})
test('a picture that breaks leaves nothing held back', () => {
  let held = false
  const way = {
    ...{ held: () => held, parts: () => 2 },
    ...{ hold: () => (held = true), release: () => (held = false) },
  }
  const beats = beatsOn(way, { show: () => true, forget() {} }, (go) => go())
  const draw = () => {
    throw Error('broke')
  }
  assert.throws(() => beats.turn([], { draw }), /broke/)
  assert.equal(held, false)
})
test('on a screen that is quicker than the card every second turn counts, and they come evenly', () => {
  for (const [rate, expected] of [
    [60, 60],
    [75, 75],
    [120, 60],
    [144, 72],
  ]) {
    const beat = evenBeats()
    const counted = Array.from({ length: rate }, (_, i) => (1000 * i) / rate).filter((time) =>
      beat(time),
    )
    assert.equal(counted.length, expected)
  }
})
