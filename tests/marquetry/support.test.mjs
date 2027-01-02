import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cardThere } from '../../src/marquetry/support.ts'

test('a card that comes back after a moment is waited for, and one that never comes is not for long', async () => {
  let asked = 0
  const after = (n) => ({ requestAdapter: async () => (++asked > n ? {} : null) })
  await cardThere(after(0), [1, 1])
  assert.equal(asked, 1)
  asked = 0
  await cardThere(after(2), [1, 1, 1])
  assert.equal(asked, 3)
  asked = 0
  await cardThere(after(99), [1, 1])
  assert.equal(asked, 3)
  asked = 0
  await cardThere({ requestAdapter: () => (asked++, Promise.reject(Error('gone'))) }, [1])
  assert.equal(asked, 2)
})
