import assert from 'node:assert/strict'
import test from 'node:test'
import { shelf } from '../../src/marquetry/shelf.ts'
import { wholeFile } from '../../src/marquetry/wholeFile.ts'

function disk() {
  let bytes = new Uint8Array(0)
  return {
    read: (to, { at }) => (to.set(bytes.subarray(at, at + to.length)), to.length),
    write(from, { at }) {
      const all = new Uint8Array(Math.max(bytes.length, at + from.length))
      all.set(bytes)
      all.set(from, at)
      bytes = all
      return from.length
    },
    truncate: (size) => void (bytes = bytes.slice(0, size)),
    getSize: () => bytes.length,
    flush() {},
    spoil: (at) => void (bytes[at] ^= 1),
  }
}
const file = Uint8Array.from({ length: 2_500_000 }, (_, i) => (i * 31) >> 3)
const all = async (stream) => new Uint8Array(await new Response(stream).arrayBuffer())
/** A server that counts, and sends in pieces that fit nothing. */
function server() {
  const asked = []
  return {
    asked,
    async bring(url, init) {
      asked.push(init)
      let at = 0
      const body = new ReadableStream({
        pull: (out) => (at < file.length ? out.enqueue(file.slice(at, (at += 333_333))) : out.close()),
      })
      return { ok: true, status: 200, body }
    },
  }
}

test('a file that came once is read from the shelf, on the next visit as well', async () => {
  const [parts, list, far] = [disk(), disk(), server()]
  assert.deepEqual(await all(await wholeFile('a', shelf(parts, list), {}, far.bring)), file)
  assert.equal(far.asked[0].cache, 'no-store')
  const next = shelf(parts, list)
  assert.deepEqual(await all(await wholeFile('a', next, {}, far.bring)), file)
  assert.equal(far.asked.length, 1)
  await all(await wholeFile('b', next, {}, far.bring))
  assert.equal(far.asked.length, 2)
})
test('a file that broke off is not taken for whole', async () => {
  const [parts, list, far] = [disk(), disk(), server()]
  const kept = shelf(parts, list)
  const reader = (await wholeFile('a', kept, {}, far.bring)).getReader()
  await reader.read()
  await reader.cancel()
  assert.deepEqual(await all(await wholeFile('a', kept, {}, far.bring)), file)
  assert.equal(far.asked.length, 2)
})
test('a spoilt part ends the reading, and the file is fetched again afterwards', async () => {
  const [parts, list, far] = [disk(), disk(), server()]
  await all(await wholeFile('a', shelf(parts, list), {}, far.bring))
  parts.spoil(1_200_000)
  const kept = shelf(parts, list)
  await assert.rejects(async () => all(await wholeFile('a', kept, {}, far.bring)))
  assert.deepEqual(await all(await wholeFile('a', kept, {}, far.bring)), file)
  assert.equal(far.asked.length, 2)
})
test('without a shelf the browser keeps it', async () => {
  const far = server()
  assert.deepEqual(await all(await wholeFile('a', undefined, {}, far.bring)), file)
  assert.equal(far.asked[0].cache, undefined)
})
