import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gzipSync } from 'node:zlib'
import { fetcher, unpack, unpackSmall } from '../../src/marquetry/files.ts'

test('Files come a few at a time, and one that fails is asked for again', async (t) => {
  t.mock.method(console, 'warn', () => {})
  let open = 0,
    most = 0
  const asked = new Map()
  t.mock.method(globalThis, 'fetch', async (url) => {
    const times = (asked.get(url) ?? 0) + 1
    asked.set(url, times)
    most = Math.max(most, ++open)
    await new Promise((done) => setTimeout(done, 2))
    open--
    if (url === '3' && times < 3) throw TypeError('Failed to fetch')
    if (url === 'gone') return new Response('', { status: 404 })
    // A file that was cut off arrives, and only unpacking it fails.
    const whole = gzipSync(Buffer.from('file ' + url))
    return new Response(url === '5' && times < 2 ? whole.subarray(0, 12) : whole)
  })
  const fetched = fetcher(4, async () => {})
  const names = Array.from({ length: 20 }, (_, i) => String(i))
  const [gone, ...came] = await Promise.allSettled(['gone', ...names].map((name) => fetched(name)))
  assert.equal(gone.status, 'rejected')
  assert.deepEqual(
    came.map(({ value }) => Buffer.from(value).toString()),
    names.map((name) => 'file ' + name),
  )
  assert.equal(most, 4)
  assert.deepEqual([asked.get('3'), asked.get('5'), asked.get('7')], [3, 2, 1])
})

test('A part of a file comes as it is, also from a server that only sends whole ones', async (t) => {
  t.mock.method(console, 'warn', () => {})
  const file = Buffer.from('0123456789')
  t.mock.method(globalThis, 'fetch', async (url, { headers }) => {
    const [, from, to] = headers.Range.match(/^bytes=(\d+)-(\d+)$/).map(Number)
    if (url === 'whole') return new Response(file)
    return new Response(file.subarray(from, url === 'short' ? to : to + 1), { status: 206 })
  })
  const fetched = fetcher(2, async () => {})
  for (const url of ['parts', 'whole'])
    assert.equal(Buffer.from(await fetched(url, [3, 7])).toString(), '3456')
  await assert.rejects(fetched('short', [3, 7]))
  // Whoever keeps parts gets them past the browser's store, and nobody else does.
  await fetched('parts', [3, 7])
  await fetched('parts', [3, 7], true)
  assert.deepEqual(
    fetch.mock.calls.slice(-2).map(({ arguments: [, { cache }] }) => cache),
    ['default', 'no-store'],
  )
})

test('A small part unpacked in one go is what the browser would make of it', async () => {
  const file = Uint8Array.from({ length: 2 ** 15 }, (_, i) => (i * i) >> 7)
  const packed = new Uint8Array(gzipSync(file))
  assert.deepEqual(await unpackSmall(packed), file)
  assert.deepEqual(await unpackSmall(packed), await unpack(packed))
})

test('A part that never comes is given up and asked for again', async (t) => {
  t.mock.method(console, 'warn', () => {})
  let asked = 0
  t.mock.method(globalThis, 'fetch', (_, { signal }) => {
    if (asked++) return Promise.resolve(new Response('3456', { status: 206 }))
    return new Promise((_, failed) => signal.addEventListener('abort', () => failed(signal.reason)))
  })
  // Node ends if only a timer of a signal is left.
  const awake = setInterval(() => {}, 1000)
  const got = await fetcher(1, async () => {}, 30)('parts', [3, 7])
  clearInterval(awake)
  assert.equal(Buffer.from(got).toString(), '3456')
  assert.equal(asked, 2)
})
