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
  assert.deepEqual(await through(16), { time: 96, n: 6 })
  assert.deepEqual(await through(900, 16, 16, 400, 16), { time: 900 + 32 + 400 + 96, n: 10 })
})
test('A slow computer is let in after three seconds', async () => {
  assert.deepEqual(await through(200), { time: 3000, n: 15 })
})
