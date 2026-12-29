import assert from 'node:assert/strict'
import { test } from 'node:test'
import { atOnce, longestFirst, makeAhead } from '../src/loading/waysAhead.ts'
import { keep, reader } from '../src/marquetry/kept.ts'

const lines = (n, word) => Array.from({ length: n }, (_, i) => `${word} ${i}`).join('\n')
const texts = [
  ['short', lines(2, 'a')],
  ['long', lines(9, 'b') + '\n\n' + lines(30, 'c')],
  ['middle', lines(20, 'd')],
]
const way = (vertex, fragment) => ({
  layout: [0],
  vertex: { module: vertex },
  ...(fragment && { fragment: { module: fragment } }),
})
const ways = [
  way('short'),
  way('short', 'middle'),
  way('short', 'long'),
  way('middle', 'long'),
  way('long'),
]
const kept = keep(texts, { layouts: [{ entries: [] }], ways, door: 3 })

test('The ways the door waits for go by the length of their texts, the others stay behind them', () => {
  const { ways: now, door } = longestFirst(kept)
  assert.equal(door, 3)
  assert.deepEqual(now, [ways[2], ways[1], ways[0], ways[3], ways[4]])
})
test('The card is asked for a few at a time, by what the computer has', async () => {
  assert.deepEqual([2, 8, 10, 14, 64].map(atOnce), [3, 4, 5, 7, 16])
  const asked = []
  const makes = { ahead: async (...all) => void asked.push(all) }
  await makeAhead(makes, kept, { most: 6, sorted: false })
  await makeAhead(makes, kept, { most: 6 })
  await makeAhead(makes, undefined)
  assert.equal(asked.length, 2)
  assert.equal(asked[0][0], kept.ahead)
  assert.equal(asked[1][2], 6)
  assert.equal(asked[1][1]('long'), reader(kept)('long'))
})
