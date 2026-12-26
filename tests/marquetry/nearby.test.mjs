import assert from 'node:assert/strict'
import { test } from 'node:test'
import { nearby } from '../../src/marquetry/nearby.ts'

// The first file is the one that tells of the others and has no blocks.
const sizes = [[], ...Array.from({ length: 9 }, () => [10, 10, 10, 10])]
const all = (from, most, around) => {
  const out = []
  for (let part; (part = from.next(most, around));) out.push(`${part.file} ${part.first}-${part.last}`)
  return out
}

test('What lies beside something that was asked for comes first, the latest before all', () => {
  const there = new Set(['5 1'])
  const some = nearby(sizes, (file, block) => there.has(`${file} ${block}`), 80, 1000)
  some.touch(8)
  some.touch(5)
  assert.deepEqual(all(some, 4, true), [
    ...['5 0-0', '5 2-3', '8 0-3'],
    ...['6 0-3', '9 0-3', '4 0-3', '7 0-3'],
    ...['1 0-3', '2 0-3'],
  ])
})

test('Without it the rough steps of everything come, up to so many bytes and nothing twice', () => {
  const some = nearby(sizes, () => false, 80, 30)
  some.touch(1)
  assert.deepEqual(all(some, 3, false), ['1 0-2', '1 3-3', '2 0-2', '2 3-3'])
  // Somebody goes on, and only so much may come for that.
  some.touch(6)
  assert.deepEqual(all(some, 2, true), ['6 0-1', '6 2-3'])
})

test('What had to stop is told again, and counts only once', () => {
  const some = nearby(sizes, () => false, 80, 30)
  const part = some.next(3, false)
  assert.deepEqual([part.file, part.first, part.last], [1, 0, 2])
  assert.equal(some.next(4, false).file, 1)
  assert.equal(some.next(4, false).file, 2)
  some.back({ ...part, first: 1 })
  assert.deepEqual(all(some, 4, false), ['1 1-2'])
  some.touch(6)
  const beside = some.next(3, true)
  some.back(beside)
  assert.deepEqual(all(some, 3, true), ['6 0-2'])
})
