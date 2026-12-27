import assert from 'node:assert/strict'
import { test } from 'node:test'
import { shelf } from '../../src/marquetry/shelf.ts'

// A file in memory that works like the browser's.
function file(full = Infinity) {
  let bytes = new Uint8Array(0)
  return {
    getSize: () => bytes.length,
    flush() {},
    truncate(size) {
      const next = new Uint8Array(size)
      next.set(bytes.subarray(0, size))
      bytes = next
    },
    read(to, { at }) {
      const some = bytes.subarray(at, at + to.length)
      to.set(some)
      return some.length
    },
    write(from, { at }) {
      if (at + from.length > full) throw Error('QuotaExceededError')
      if (at + from.length > bytes.length) this.truncate(at + from.length)
      bytes.set(from, at)
      return from.length
    },
  }
}
const some = (seed, size = 100) => Uint8Array.from({ length: size }, (_, i) => (i * seed) % 251)

test('What was put down is there at the next visit', async () => {
  const [parts, list] = [file(), file()]
  const first = shelf(parts, list)
  first.put('a 0', some(3))
  first.put('a 100', some(5, 40))
  const next = shelf(parts, list)
  assert.deepEqual(await next.get('a 0', 100), some(3))
  assert.deepEqual(await next.get('a 100', 40), some(5, 40))
  assert.equal(await next.get('b 0', 100), undefined)
  // Another build may cut the same place to another length.
  assert.equal(await next.get('a 0', 90), undefined)
  assert.ok(next.has('a 0', 100) && !next.has('a 0', 90) && !next.has('b 0', 100))
  next.put('b 0', some(7))
  assert.deepEqual(await shelf(parts, list).get('b 0', 100), some(7))
})
test('A part that did not reach the disk whole does not count', async () => {
  const [parts, list] = [file(), file()]
  const first = shelf(parts, list)
  first.put('a', some(3))
  first.put('b', some(5))
  first.put('c', some(7))
  parts.write(Uint8Array.of(99), { at: 120 })
  parts.truncate(250)
  const next = shelf(parts, list)
  assert.deepEqual(await next.get('a', 100), some(3))
  assert.equal(await next.get('b', 100), undefined)
  assert.equal(await next.get('c', 100), undefined)
  next.put('c', some(7))
  assert.deepEqual(await shelf(parts, list).get('c', 100), some(7))
})
test('It begins anew when it is full, and does without when the disk is', async () => {
  const [parts, list] = [file(), file()]
  const small = shelf(parts, list, 250)
  for (const n of [3, 5, 7]) small.put('' + n, some(n))
  assert.equal(await small.get('3', 100), undefined)
  assert.deepEqual(await small.get('7', 100), some(7))
  assert.equal(parts.getSize(), 100)
  // What came before the disk was full can still be read, and nothing more is written.
  const none = shelf(file(150), file())
  none.put('a', some(3))
  assert.ok(none.open())
  none.put('b', some(5))
  assert.ok(!none.open())
  assert.deepEqual(await none.get('a', 100), some(3))
  assert.equal(await none.get('b', 100), undefined)
  none.put('c', some(7, 10))
  assert.equal(await none.get('c', 10), undefined)
})
test('Small parts are put down together, and are there before that', async () => {
  const [parts, list] = [file(), file()]
  let writes = 0
  const { write } = parts
  parts.write = function (...all) {
    writes++
    return write.apply(this, all)
  }
  const first = shelf(parts, list, undefined, 250)
  first.put('a', some(3))
  first.put('b', some(5))
  assert.equal(writes, 0)
  assert.deepEqual(await first.get('b', 100), some(5))
  first.put('c', some(7))
  assert.equal(writes, 1)
  first.put('d', some(9))
  assert.deepEqual(await first.get('a', 100), some(3))
  assert.equal(await shelf(parts, list).get('d', 100), undefined)
  first.settle()
  const next = shelf(parts, list)
  for (const [name, n] of Object.entries({ a: 3, b: 5, c: 7, d: 9 }))
    assert.deepEqual(await next.get(name, 100), some(n))
})
test('Parts that lie together are read in one go, and a broken one alone is lost', async () => {
  const [parts, list] = [file(), file()]
  const one = shelf(parts, list)
  for (const n of [3, 5, 7, 9]) one.put('' + n, some(n))
  // A megabyte further on lies the last.
  one.put('far', some(2, 1.2e6))
  one.put('last', some(11))
  parts.write(Uint8Array.of(99), { at: 120 })
  let reads = 0
  const { read } = parts
  parts.read = function (...all) {
    reads++
    return read.apply(this, all)
  }
  const got = await Promise.all(['9', '3', '5', '7', 'last'].map((name) => one.get(name, 100)))
  assert.deepEqual(got, [some(9), some(3), undefined, some(7), some(11)])
  assert.equal(reads, 2)
  assert.ok(!one.has('5', 100) && one.has('7', 100))
})
