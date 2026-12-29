import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runsEvenly } from '../src/app/evenly.ts'

/** Pictures that take so long each, and then the last of them for ever. */
async function through(...takes) {
  let time = 0,
    n = 0
  await runsEvenly(async () => void (time += takes[Math.min(n++, takes.length - 1)]), {
    now: () => time,
  })
  return { time, n }
}

test('The door opens once pictures come evenly, not at the first quick one', async () => {
  assert.deepEqual(await through(16), { time: 48, n: 3 })
  assert.deepEqual(await through(400, 16, 16, 300, 16), { time: 400 + 32 + 300 + 48, n: 7 })
})
test('A slow computer is let in after a second', async () => {
  assert.deepEqual(await through(200), { time: 1000, n: 5 })
})
