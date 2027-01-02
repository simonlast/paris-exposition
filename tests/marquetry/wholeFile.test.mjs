import assert from 'node:assert/strict'
import test from 'node:test'
import { shelf } from '../../src/marquetry/shelf.ts'
import { lineOf } from '../../src/marquetry/queue.ts'
import { fetchHead, inLine, wholeFile } from '../../src/marquetry/wholeFile.ts'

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
    return new Response(body, {
      status: headers?.Range ? 206 : 200,
      headers: { 'Content-Length': end - from },
    })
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
/** The same as the line of a page sees it. */
function online(t, far = partly()) {
  t.mock.method(globalThis, 'fetch', far.bring)
  return { far, line: lineOf({ pause: async () => {} }) }
}
test('the first parts can come in advance', async (t) => {
  const kept = shelf(disk(), disk())
  const { far, line } = online(t)
  while (await fetchHead('a', kept, 1.5e6, line, 1));
  assert.deepEqual(far.asked, ['bytes=0-1048575', 'bytes=1048576-2097151'])
  assert.deepEqual(await all(await wholeFile('a', kept, {}, far.bring)), file)
  assert.equal(far.asked.at(-1), `bytes=${2 << 20}-`)
  assert.equal(await fetchHead('a', kept, 9e6, line, 1), false)
  assert.equal(far.asked.length, 3)
})
test('a file that ends with a part is whole once that has come', async (t) => {
  const two = file.slice(0, 2 << 20)
  const kept = shelf(disk(), disk())
  const { far, line } = online(t, partly(two))
  while (await fetchHead('a', kept, 9e6, line, 1));
  assert.deepEqual(await all(await wholeFile('a', kept, {}, far.bring)), two)
  // In a line its end is found as well.
  assert.deepEqual(
    await all(
      await wholeFile(
        'b',
        undefined,
        {},
        inLine(line, () => 1),
      ),
    ),
    two,
  )
})
test('a file comes in one line with all else, part by part, and each is missed as much as is said', async (t) => {
  const { far, line } = online(t)
  const told = []
  const by = (at) => (told.push(at), at ? 1 : 100)
  const [parts, list] = [disk(), disk()]
  assert.deepEqual(await all(await wholeFile('a', shelf(parts, list), {}, inLine(line, by))), file)
  assert.deepEqual(told.slice(0, 3), [0, 1 << 20, 2 << 20])
  // On the next visit nothing comes.
  const before = far.sent
  assert.deepEqual(await all(await wholeFile('a', shelf(parts, list), {}, inLine(line, by))), file)
  assert.equal(far.sent, before)
})
test('nothing is asked for past the end of a file', async (t) => {
  const { far, line } = online(t)
  assert.deepEqual(await all((await inLine(line, () => 1)('a')).body), file)
  assert.deepEqual(far.asked, ['bytes=0-1048575', 'bytes=1048576-2097151', 'bytes=2097152-3145727'])
})
test('from the middle of a file, and with a server that knows nothing of parts', async (t) => {
  const kept = shelf(disk(), disk())
  const { line } = online(t)
  await fetchHead('a', kept, 1e6, line, 1)
  assert.deepEqual(
    await all(
      await wholeFile(
        'a',
        kept,
        {},
        inLine(line, () => 1),
      ),
    ),
    file,
  )
  t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(file, { headers: { 'Content-Length': file.length } }),
  )
  assert.deepEqual(
    await all(
      await wholeFile(
        'b',
        undefined,
        {},
        inLine(line, () => 1),
      ),
    ),
    file,
  )
})
test('a file goes on coming while nobody reads yet, and whoever has enough says so', async (t) => {
  const { far, line } = online(t)
  const whole = await inLine(line, () => 1)('a')
  await new Promise((done) => setTimeout(done, 100))
  assert.equal(far.sent, file.length)
  assert.deepEqual(await all(whole.body), file)
  const stop = new AbortController()
  const other = await inLine(line, () => 1)('b', { signal: stop.signal })
  stop.abort()
  // As `fetch` has it, so that nobody takes it for a fault.
  await assert.rejects(all(other.body), { name: 'AbortError' })
})
test('a file that is not there says so', async (t) => {
  t.mock.method(console, 'warn', () => {})
  t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 404 }))
  const line = lineOf({ pause: async () => {} })
  await assert.rejects(
    wholeFile(
      'a',
      undefined,
      {},
      inLine(line, () => 1),
    ),
    /404/,
  )
})
