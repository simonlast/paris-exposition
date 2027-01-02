import assert from 'node:assert/strict'
import test from 'node:test'
import { aside } from '../src/app/aside.ts'

const soon = (ms) => new Promise((done) => setTimeout(done, ms))

test('What only helps later waits while somebody moves, goes on once they stand, and comes in its order', async () => {
  let busy = true
  const did = []
  const done = aside(
    [1, 2, 3, 4, 5],
    2,
    async (some) => {
      did.push(some)
      // Somebody sets off in the middle of it.
      if (did.length === 1) busy = true
    },
    () => busy,
    1,
  )
  await soon(20)
  assert.deepEqual(did, [])
  busy = false
  await soon(20)
  assert.deepEqual(did, [[1, 2]])
  busy = false
  await done
  assert.deepEqual(did, [[1, 2], [3, 4], [5]])
})
