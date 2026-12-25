import assert from 'node:assert/strict'
import test from 'node:test'
import { nextTry } from '../src/loading/pictures.ts'

test('a lost photograph is asked for three times more, each time at a new address', () => {
  const asked = []
  for (let next = nextTry('./photos/a.webp'); next; next = nextTry(next.src)) asked.push(next)
  assert.deepEqual(
    asked.map((a) => a.src),
    [1, 2, 3].map((n) => './photos/a.webp?again=' + n),
  )
  assert.ok(asked.every((a, i) => !i || a.wait > asked[i - 1].wait))
  assert.equal(nextTry('./photos/a.webp?0f3a').src, './photos/a.webp?0f3a&again=1')
})
test('pictures of other hosts are left alone', () => {
  assert.equal(nextTry('https://example.org/a.jpg'), undefined)
})
