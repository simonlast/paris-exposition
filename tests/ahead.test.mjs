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

/** A page, a screen with 60 turns a second and a card, by a clock of their own. Tells how each picture fared. */
async function plays({ takes, page = () => 5, ready, many = 200 }) {
  const real = { now: performance.now, set: globalThis.setTimeout, clear: globalThis.clearTimeout }
  let now = 1000,
    ids = 0,
    line = []
  const at = (time, go) => (line.push({ id: ++ids, time: Math.max(now, time), go }), ids)
  const pictures = [],
    asked = []
  performance.now = () => now
  globalThis.setTimeout = (go, ms = 0) => at(now + ms, go)
  globalThis.clearTimeout = (id) => void (line = line.filter((one) => one.id !== id))
  try {
    let free = 0,
      turn
    const time = inTime(
      () => new Promise((done) => asked.push(done)),
      () => 1,
      undefined,
      ready && (() => ready),
    )
    const next = () => {
      clearTimeout(turn)
      turn = at((Math.floor(now / (1000 / 60) + 1e-6) + 1) * (1000 / 60), () => frame())
    }
    function frame() {
      if (time.full(now)) {
        next()
        return time.then(frame)
      }
      time.then(undefined)
      const k = pictures.length,
        began = now
      now += page(k)
      const from = Math.max(now, free)
      free = from + takes(k)
      pictures.push({
        began,
        waited: from - now,
        idle: k ? from - pictures[k - 1].ended : 0,
        ended: free,
      })
      time.handed(began, frame)
      at(free, () => asked.shift()())
      next()
    }
    frame()
    while (pictures.length < many) {
      await new Promise((done) => setImmediate(done))
      line.sort((a, b) => a.time - b.time)
      const one = line.shift()
      now = Math.max(now, one.time)
      one.go()
    }
  } finally {
    performance.now = real.now
    globalThis.setTimeout = real.set
    globalThis.clearTimeout = real.clear
  }
  const settled = pictures.slice(20)
  const mean = (of) => settled.reduce((sum, one) => sum + of(one), 0) / settled.length
  return {
    pace: (settled.at(-1).ended - settled[0].ended) / (settled.length - 1),
    age: mean((one) => one.ended - one.began),
    late: settled.filter((one) => one.idle > 0.01).length,
  }
}
const wavers = (k) => 18.5 + 1.2 * Math.sin(2.4 * k)

test('Where the card is the slow one, a picture is begun just early enough', async () => {
  const before = await plays({ takes: wavers }),
    now = await plays({ takes: wavers, ready: 4 })
  assert.ok(
    Math.abs(now.pace - before.pace) < 0.05,
    `${now.pace} ms from one to the next, ${before.pace} before`,
  )
  assert.equal(now.late, 0)
  assert.ok(now.age < before.age - 6, `${now.age} ms old, ${before.age} before`)
})

test('A card with time to spare keeps to the screen as before', async () => {
  const takes = () => 12
  assert.deepEqual(await plays({ takes, ready: 4 }), await plays({ takes }))
})

test('After a picture that came late there is more in hand for a while', async () => {
  // The page needs far longer now and then, and nothing tells when.
  const page = (k) => (k % 23 === 0 ? 17 : 5)
  const now = await plays({ takes: wavers, page, ready: 4, many: 600 }),
    before = await plays({ takes: wavers, page, many: 600 })
  assert.ok(now.pace < before.pace + 0.05, `${now.pace} ms from one to the next, ${before.pace} before`)
})

test('A long picture a second does not hold all others back from being young', async () => {
  // Nothing in hand could save that one. Once the care for it hardly faded, and no picture was younger.
  const page = (k) => (k % 60 === 0 ? 25 : 5)
  const now = await plays({ takes: wavers, page, ready: 4, many: 600 }),
    before = await plays({ takes: wavers, page, many: 600 })
  assert.ok(now.age < before.age - 4, `${now.age} ms old, ${before.age} before`)
  assert.ok(now.pace < before.pace + 0.15, `${now.pace} ms from one to the next, ${before.pace} before`)
  assert.ok(now.late <= before.late, `${now.late} of 580 came late, ${before.late} before`)
})
