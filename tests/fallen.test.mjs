import assert from 'node:assert/strict'
import { test } from 'node:test'
import { startsAgain } from '../src/app/fallen.ts'

test('after a fall the page starts again by itself once, not round and round', () => {
  const kept = new Map()
  const keeps = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => void kept.set(k, v) }
  assert.equal(startsAgain(1e6, keeps), true)
  assert.equal(startsAgain(1e6 + 20_000, keeps), false)
  assert.equal(startsAgain(1e6 + 50_000, keeps), false)
  assert.equal(startsAgain(1e6 + 400_000, keeps), true)
  const refuses = {
    getItem() {
      throw Error('no')
    },
    setItem() {},
  }
  assert.equal(startsAgain(1, refuses), false)
})
