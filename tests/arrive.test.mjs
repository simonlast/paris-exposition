import assert from 'node:assert/strict'
import test from 'node:test'
import { again, arrive } from '../src/arrive.ts'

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
