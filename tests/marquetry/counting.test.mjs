import assert from 'node:assert/strict'
import { test } from 'node:test'

test('the worker that counts is started before anything is asked of it, and once for all', async () => {
  const started = []
  globalThis.Worker = class {
    said = []
    constructor(url) {
      started.push(this)
      this.url = String(url)
    }
    postMessage(ask) {
      this.said.push(ask)
    }
  }
  const { countingApart } = await import('../../src/marquetry/counting.ts')
  const one = countingApart()
  assert.equal(started.length, 1)
  assert.match(started[0].url, /needs\.worker/)
  assert.deepEqual(started[0].said, [])
  const two = countingApart()
  assert.equal(started.length, 1)
  // Each is told its own shapes, and gets its own answer.
  one.add('shape of one')
  const first = one.count({ got: new Uint32Array(1) })
  const second = two.count({ got: new Uint32Array(1) })
  const [told, ...asked] = started[0].said
  assert.deepEqual(told, { of: 1, tables: ['shape of one'] })
  assert.deepEqual(
    asked.map(({ of, id }) => [of, id]),
    [
      [1, 1],
      [2, 2],
    ],
  )
  started[0].onmessage({ data: { id: 2, counted: 'two' } })
  started[0].onmessage({ data: { id: 1, counted: 'one' } })
  assert.deepEqual(await Promise.all([first, second]), ['one', 'two'])
})
