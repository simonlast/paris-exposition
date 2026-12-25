import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { packAway } from '../src/renderer/packAway.ts'

const turn = (ms = 5) => new Promise((resolve) => setTimeout(resolve, ms))

// It looks for new pictures for as long as the page is open.
after(() => void setTimeout(() => process.exit(), 50))

test('No part of a picture is packed before the card is done with the last, nor after a leap', async () => {
  let time = 5000
  const given = []
  let done
  const pack = Object.assign((dots) => (given.push(dots), true), { ready: Promise.resolve() })
  const away = packAway(pack, () => new Promise((resolve) => (done = resolve)), () => time)
  away.frame()
  await turn()
  given.length = 0
  done?.()
  await turn()
  away.frame()
  await turn()
  assert.deepEqual(given, [1 << 16])
  // The card is late: frames go on, nothing more is handed over.
  for (let i = 0; i < 5; i++) {
    time += 100
    away.frame()
    await turn()
  }
  assert.equal(given.length, 1)
  done()
  await turn()
  away.frame(true)
  time += 1400
  away.frame()
  assert.equal(given.length, 1, 'too soon after a leap')
  time += 200
  away.frame()
  assert.equal(given.length, 2)
})
