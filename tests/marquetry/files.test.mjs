import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gzipSync } from 'node:zlib'
import { fetcher } from '../../src/marquetry/files.ts'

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
  const [gone, ...came] = await Promise.allSettled(['gone', ...names].map(fetched))
  assert.equal(gone.status, 'rejected')
  assert.deepEqual(
    came.map(({ value }) => Buffer.from(value).toString()),
    names.map((name) => 'file ' + name),
  )
  assert.equal(most, 4)
  assert.deepEqual([asked.get('3'), asked.get('5'), asked.get('7')], [3, 2, 1])
})
