import assert from 'node:assert/strict'
import test from 'node:test'
import { again, arrive } from '../src/loading/arrive.ts'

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
