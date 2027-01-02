import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { packAway } from '../src/renderer/packAway.ts'

const turn = (ms = 5) => new Promise((resolve) => setTimeout(resolve, ms))

// It looks for new pictures for as long as the page is open.
after(() => void setTimeout(() => process.exit(), 50))

test('Parts wait for a late card and for the picture after a leap, and grow while it is calm', async () => {
  let time = 5000
  // More waits than there is room for.
  let owed = 2e9
  const given = []
  const done = []
  const pack = Object.assign((dots) => (given.push(dots), true), {
    ready: Promise.resolve(),
    owed: () => owed,
  })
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
  assert.equal(Math.max(...given), 1 << 16, 'beside a walk without a stop')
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
  // Even where every picture takes two beats, if there is no room. With room enough it waits for a rest.
  // It takes a while until that counts as usual, as nothing is learnt while it holds back.
  for (let i = 0; i < 300; i++) {
    if (i === 280) given.length = 0
    frame(false, false, 33)
    await finish()
  }
  assert.ok(given.length > 0, 'memory runs short')
  owed = 2e8
  for (let i = 0; i < 80; i++) {
    if (i === 70) given.length = 0
    frame(false, false)
    await finish()
  }
  assert.deepEqual(given, [], 'nothing beside a walk')
  time += 300
  frame(false, true)
  await finish()
  given.length = 0
  time += 50
  await turn(40)
  assert.deepEqual(given, [3 << 16], 'rest where the card is full')
  await finish()
  // Someone may be told to wait less, and then not a part goes beside a walk before that.
  // The one above goes on in its own time, so this one counts for itself.
  const own = []
  const soon = packAway(
    Object.assign((dots) => (own.push(dots), true), { ready: Promise.resolve(), owed: () => 2e9 }),
    () => Promise.resolve(),
    () => time,
    3e9,
    700,
  )
  await turn()
  const go = async (still, many) => {
    own.length = 0
    for (let i = 0; i < many; i++) {
      time += 16
      soon.frame(false, still)
      await turn(1)
    }
    return own.length
  }
  assert.equal(await go(false, 60), 0, 'a walk')
  assert.equal(await go(true, 40), 0, 'just stopped')
  assert.ok((await go(true, 20)) > 5, 'stands')
  assert.equal(await go(false, 20), 0, 'sets off')
})
