import assert from 'node:assert/strict'
import test from 'node:test'
import { again, arrive, arrivePart } from '../src/loading/arrive.ts'

const host = (...answers) => {
  let asked = 0
  globalThis.fetch = async () => {
    const answer = answers[Math.min(asked++, answers.length - 1)]
    if (answer instanceof Error) throw answer
    return answer()
  }
  return () => asked
}
const now = [0, 0, 0]
const cut = () =>
  new Response(new ReadableStream({ pull: (c) => c.error(new TypeError('The line dropped')) }))

test('a file is asked for again when the line drops, also half way', async (t) => {
  t.mock.method(console, 'warn', () => {})
  const asked = host(
    new TypeError('Failed to fetch'),
    cut,
    () => new Response('', { status: 503 }),
    () => new Response('here'),
  )
  const response = await arrive('x', now)
  assert.equal(await response.text(), 'here')
  assert.ok(response.ok)
  assert.equal(asked(), 4)
})
test('a file that does not exist is not asked for again', async () => {
  const asked = host(() => new Response('no', { status: 404 }))
  const response = await arrive('x', now)
  assert.equal(response.ok, false)
  assert.equal(response.status, 404)
  assert.equal(asked(), 1)
})
test('it gives up in the end, and says why', async (t) => {
  t.mock.method(console, 'warn', () => {})
  let tries = 0
  await assert.rejects(
    again(async () => {
      tries++
      throw Error('gone')
    }, now),
    /gone/,
  )
  assert.equal(tries, 4)
})
test('of hundreds of files at one moment, few are under way, and all come in their order', async (t) => {
  t.mock.method(console, 'warn', () => {})
  let open = 0,
    most = 0
  const asked = []
  globalThis.fetch = async (url) => {
    asked.push(url)
    most = Math.max(most, ++open)
    await new Promise((done) => setTimeout(done, 1))
    open--
    if (url === 7 && asked.filter((one) => one === 7).length < 3) throw new TypeError('Failed to fetch')
    return new Response('file ' + url)
  }
  const files = Array.from({ length: 300 }, (_, i) => i)
  const came = await Promise.all(files.map(async (i) => (await arrive(i, now)).text()))
  assert.deepEqual(
    came,
    files.map((i) => 'file ' + i),
  )
  assert.equal(most, 32)
  assert.deepEqual([...new Set(asked)], files)
})

test('A part of a file goes past the store of the browser and is kept apart', async (t) => {
  const file = new Uint8Array(100).map((_, i) => i)
  const asked = [],
    kept = new Map([['https://host/old.light?part=0-9', new Response('old')]])
  const { fetch: before } = globalThis
  t.after(() => {
    globalThis.fetch = before
    delete globalThis.caches
  })
  globalThis.caches = {
    open: async () => ({
      match: async (name) => kept.get(name)?.clone(),
      put: async (name, answer) => void kept.set(name, answer),
      keys: async () => [...kept.keys()].map((url) => ({ url })),
      delete: async ({ url }) => kept.delete(url),
    }),
  }
  globalThis.fetch = async (url, { headers, cache }) => {
    asked.push(cache)
    const [from, last] = headers.range.match(/\d+/g).map(Number)
    return new Response(file.slice(from, last + 1), { status: 206 })
  }
  const numbers = async () => [
    ...new Uint8Array(await (await arrivePart('https://host/new.light', 10, 14)).arrayBuffer()),
  ]
  assert.deepEqual(await numbers(), [10, 11, 12, 13])
  await new Promise((done) => setTimeout(done, 5))
  assert.deepEqual(await numbers(), [10, 11, 12, 13])
  assert.deepEqual(asked, ['no-store'])
  assert.deepEqual([...kept.keys()], ['https://host/new.light?part=10-14'])
})
