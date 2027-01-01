import assert from 'node:assert/strict'
import test from 'node:test'
import { inTime } from '../src/app/ahead.ts'

const settled = () => new Promise((done) => setTimeout(done))

test('No more pictures are handed over than the card gets through', async () => {
  const card = []
  let most = 1
  const pictures = inTime(
    () => new Promise((done, lost) => card.push({ done, lost })),
    () => most,
  )
  assert.ok(!pictures.full(0))
  pictures.handed()
  assert.ok(!pictures.full(16), 'one may wait behind the one at work')
  pictures.handed()
  assert.ok(pictures.full(32))
  await settled()
  card.shift().done()
  await settled()
  assert.ok(!pictures.full(48))
  pictures.handed()
  assert.ok(pictures.full(64))
  most = 2
  assert.ok(!pictures.full(80), 'a test may allow more at any time')
  most = 1
  card.shift().lost(Error('gone'))
  await settled()
  assert.ok(!pictures.full(96), 'a lost card holds nothing up')
})

test('A card that never answers does not stop the scene, and without one nothing waits', async () => {
  const pictures = inTime(
    () => new Promise(() => {}),
    () => 1,
  )
  pictures.handed()
  pictures.handed()
  assert.ok(pictures.full(1000))
  assert.ok(pictures.full(1150))
  assert.ok(!pictures.full(1200))
  const without = inTime(
    () => undefined,
    () => 1,
  )
  for (let i = 0; i < 9; i++) without.handed()
  await settled()
  assert.ok(!without.full(0))
})

test('What waits goes on at the very moment when there is room, once', async () => {
  const card = []
  const pictures = inTime(
    () => new Promise((done) => card.push(done)),
    () => 1,
  )
  let went = 0
  for (let i = 0; i < 3; i++) pictures.handed()
  pictures.then(() => {
    went++
    pictures.then(undefined)
  })
  await settled()
  card.shift()()
  await settled()
  assert.equal(went, 0, 'two are still under way behind it')
  await settled()
  card.shift()()
  await settled()
  assert.equal(went, 1)
  await settled()
  card.shift()()
  await settled()
  assert.equal(went, 1)
})

test('The card is asked only once the last part of the picture is on its way', async () => {
  const order = []
  const pictures = inTime(
    async () => void order.push('asked'),
    () => 1,
  )
  // As the renderer does while it draws.
  Promise.resolve().then(() => order.push('presented'))
  pictures.handed()
  await settled()
  assert.deepEqual(order, ['presented', 'asked'])
})

test('It tells how long the card was at work on each picture, not how long a picture waited', async () => {
  const card = [],
    took = []
  const pictures = inTime(
    () => new Promise((done) => card.push(done)),
    () => 1,
    (ms) => took.push(ms),
  )
  const wait = (ms) => new Promise((done) => setTimeout(done, ms))
  pictures.handed()
  pictures.handed()
  await wait(30)
  card.shift()()
  await wait(30)
  card.shift()()
  await wait(0)
  assert.equal(took.length, 2)
  for (const ms of took) assert.ok(ms > 20 && ms < 55, `${ms}`)
})

test('The next picture is begun before the card runs out of work, and never two for one turn', async () => {
  const card = [],
    took = []
  const pictures = inTime(
    () => new Promise((done) => card.push(done)),
    () => 1,
    (ms) => took.push(ms),
  )
  const wait = (ms) => new Promise((done) => setTimeout(done, ms))
  const begun = []
  const go = () => begun.push(performance.now())
  // Nobody knows yet how long the card needs.
  pictures.handed()
  pictures.soon(go, performance.now(), 20)
  await wait(80)
  assert.equal(begun.length, 0)
  card.shift()()
  await wait(40)
  assert.equal(begun.length, 0, 'an idle card is left to the screen')
  let from = performance.now()
  pictures.handed()
  pictures.soon(go, from, 20)
  await wait(100)
  assert.equal(begun.length, 1)
  const after = begun[0] - from
  assert.ok(after > 40 && after < 80, `80 less 20, and not ${after}`)
  card.shift()()
  await wait(0)
  from = performance.now()
  pictures.handed()
  pictures.soon(go, from, 75)
  await wait(40)
  assert.ok(begun[1] - from > 15, `${begun[1] - from}`)
  pictures.soon(go, performance.now(), 500)
  await wait(40)
  assert.equal(begun.length, 2, 'a card with time to spare keeps to the screen')
  pictures.soon(go, performance.now(), 20)
  pictures.soon()
  await wait(100)
  assert.equal(begun.length, 2, 'it was forgotten')
})
