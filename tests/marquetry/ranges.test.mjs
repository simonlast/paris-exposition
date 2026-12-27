import assert from 'node:assert/strict'
import { test } from 'node:test'
import { range, rangesOf } from '../../src/marquetry/ranges.ts'

const shapes = [
  { fine: Float32Array.of(66, -3, -7), tiles: new Set() },
  { fine: Float32Array.of(66), tiles: new Set() },
]
function laid(ranges, many, at) {
  const list = []
  const about = (i) => shapes[i % 2]
  ranges.lay(at, new Float32Array(many), about, (copy, chunk, to) => {
    assert.equal(list[to], undefined)
    list[to] = [copy, chunk, about(copy).fine[chunk]]
  })
  return list
}
test('every pair has a place of its own, and the rough ones come first', () => {
  const list = laid(rangesOf(), 3000, { copy: 0, pair: 0 })
  assert.equal(list.length, 6000)
  assert.equal(new Set(list.map(([copy, chunk]) => 3 * copy + chunk)).size, 6000)
  // 256 copies are sorted together.
  for (let i = 1; i < 512; i++) assert.ok(list[i][2] <= list[i - 1][2])
  assert.ok(list.slice(0, 512).every(([copy]) => copy < 256))
})
test('what changes is measured anew, and nothing else', () => {
  const ranges = rangesOf()
  laid(ranges, 3000, { copy: 0, pair: 0 })
  laid(ranges, 10, { copy: 3000, pair: 6000 })
  assert.equal(ranges.take().size, Math.ceil(6020 / range))
  assert.equal(ranges.take().size, 0)
  ranges.moved(1500)
  assert.deepEqual(
    [...ranges.take()],
    Array.from({ length: 8 }, (_, i) => 40 + i),
  )
  // One tile ends in the range where the next begins.
  ranges.moved(3009)
  assert.deepEqual([...ranges.take()], [93, 94])
})
