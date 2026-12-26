import assert from 'node:assert/strict'
import test from 'node:test'
import { shelf } from '../../src/marquetry/shelf.ts'
import { fetchHead, wholeFile } from '../../src/marquetry/wholeFile.ts'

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
/** One that knows parts, as ours do, and tells how many bytes it sent. */
function partly(bytes = file) {
  const far = { asked: [], sent: 0 }
  far.bring = async (url, { headers, signal } = {}) => {
    far.asked.push(headers?.Range)
    const [, from, to] = /=(\d+)-(\d*)/.exec(headers?.Range ?? '=0-').map(Number)
    if (from >= bytes.length) return new Response(null, { status: 416 })
    let at = from
    const end = Math.min(bytes.length, to ? to + 1 : Infinity)
    const body = new ReadableStream({
      pull(out) {
        if (signal?.aborted) return out.error(signal.reason)
        if (at >= end) return out.close()
        const some = bytes.slice(at, Math.min(end, at + 333_333))
        at += some.length
        far.sent += some.length
        out.enqueue(some)
      },
    })
    return new Response(body, { status: headers?.Range ? 206 : 200 })
  }
  return far
}
test('a file that broke off goes on where it stopped', async () => {
  const [kept, far] = [shelf(disk(), disk()), partly()]
  const stop = new AbortController()
  const reader = (await wholeFile('a', kept, { signal: stop.signal }, far.bring)).getReader()
  for (let got = 0; got < 1.5e6;) got += (await reader.read()).value.length
  stop.abort()
  await reader.read().catch(() => {})
  far.sent = 0
  assert.deepEqual(await all(await wholeFile('a', kept, {}, far.bring)), file)
  assert.equal(far.asked[1], `bytes=${1 << 20}-`)
  assert.equal(far.sent, file.length - (1 << 20))
  assert.deepEqual(await all(await wholeFile('a', kept, {}, far.bring)), file)
  assert.equal(far.asked.length, 2)
})
test('the first parts can come in advance', async () => {
  const [kept, far] = [shelf(disk(), disk()), partly()]
  while (await fetchHead('a', kept, 1.5e6, {}, far.bring));
  assert.deepEqual(far.asked, ['bytes=0-1048575', 'bytes=1048576-2097151'])
  assert.deepEqual(await all(await wholeFile('a', kept, {}, far.bring)), file)
  assert.equal(far.asked.at(-1), `bytes=${2 << 20}-`)
  assert.equal(await fetchHead('a', kept, 9e6, {}, far.bring), false)
  assert.equal(far.asked.length, 3)
})
test('a file that ends with a part is whole once that has come', async () => {
  const two = file.slice(0, 2 << 20)
  const [kept, far] = [shelf(disk(), disk()), partly(two)]
  while (await fetchHead('a', kept, 9e6, {}, far.bring));
  assert.deepEqual(await all(await wholeFile('a', kept, {}, far.bring)), two)
})
