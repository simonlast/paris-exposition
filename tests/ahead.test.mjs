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
