import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { packAway } from '../src/renderer/packAway.ts'

const turn = (ms = 5) => new Promise((resolve) => setTimeout(resolve, ms))

// It looks for new pictures for as long as the page is open.
after(() => void setTimeout(() => process.exit(), 50))

test('Parts wait for a late card and for the picture after a leap, and grow while it is calm', async () => {
  let time = 5000
  const given = []
  const done = []
  const pack = Object.assign((dots) => (given.push(dots), true), { ready: Promise.resolve() })
  const away = packAway(
    pack,
    () => new Promise((resolve) => done.push(resolve)),
    () => time,
  )
  const finish = async () => {
    await turn()
    while (done.length) done.pop()()
    await turn()
  }
  const frame = (busy, still, ms = 16) => ((time += ms), away.frame(busy, still))
  frame(false)
  await finish()
  given.length = 0
  // The card is late: frames go on, and it gets no more than six parts.
  for (let i = 0; i < 9; i++) {
    frame(false)
    await turn()
  }
  assert.deepEqual(given.length, 6)
  await finish()
  frame(true)
  frame(false, false, 900)
  frame(false, false, 500)
  assert.equal(given.length, 6, 'too soon after a leap')
  given.length = 0
  for (let i = 0; i < 150; i++) {
    frame(false, false, i ? 16 : 200)
    await finish()
  }
  assert.equal(Math.max(...given), 1 << 15, 'beside a walk')
  given.length = 0
  frame(false, true)
  assert.equal(given.length, 0, 'it soon rests')
  time += 20000
  frame(false, true)
  await finish()
  for (let i = 0; i < 200; i++) {
    frame(false, true)
    await finish()
  }
  assert.equal(given.at(-1), 3 << 16, 'beside a picture that stands still')
  frame(false, true, 33)
  assert.equal(given.at(-1), 3 << 15, 'after a late frame')
  // Every other picture misses the screen's beat: that is late however long it goes on, and
  // then the card gets a part only now and then.
  for (let i = 0; i < 40; i++) {
    if (i === 20) given.length = 0
    frame(false, true, i % 2 ? 16 : 33)
    await finish()
  }
  assert.ok(given.length <= 4 && given.every((dots) => dots < 1 << 17), 'late pictures become usual')
  // The eye rests and the clouds are drawn ten times a second: the time between is used.
  time += 300
  frame(false, true)
  await finish()
  given.length = 0
  time += 50
  await turn(40)
  assert.deepEqual(given, [3 << 16], 'between two pictures at rest')
  await finish()
  // The same wait on a walk is a late frame.
  frame(false, false, 60)
  await finish()
  given.length = 0
  time += 50
  await turn(40)
  assert.deepEqual(given, [], 'a late frame is no rest')
  // Where every picture takes two beats there is nothing to spare on a walk, only at rest.
  for (let i = 0; i < 40; i++) {
    if (i === 34) given.length = 0
    frame(false, false, 33)
    await finish()
  }
  assert.deepEqual(given, [], 'a walk where the card is full')
  // So it is where it just misses sixty a second, and one that keeps the beat gets its share again.
  for (let i = 0; i < 40; i++) {
    if (i === 34) given.length = 0
    frame(false, false, i % 3 ? 20 : 16)
    await finish()
  }
  assert.deepEqual(given, [], 'a flight that just misses the beat')
  for (let i = 0; i < 60; i++) {
    if (i === 40) given.length = 0
    frame(false, false, i % 3 ? 17 : 16)
    await finish()
  }
  assert.ok(given.length > 10, 'a walk that keeps the beat')
  time += 300
  frame(false, true)
  await finish()
  given.length = 0
  time += 50
  await turn(40)
  assert.deepEqual(given, [3 << 16], 'rest where the card is full')
  await finish()
})
