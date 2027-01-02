import assert from 'node:assert/strict'
import test from 'node:test'
import { nursery, raisePlants } from '../src/plants/bedding.ts'

test('The plants within arm’s reach and the others make up the whole nursery', () => {
  const fine = nursery.filter(({ level }) => level.fine).length
  assert.ok(fine > 20)
  const count = (late) => [0, 1, 2].reduce((n, share) => n + raisePlants(share, 3, late).length, 0)
  assert.equal(count(true), fine)
  assert.equal(count(false), nursery.length - fine)
})
