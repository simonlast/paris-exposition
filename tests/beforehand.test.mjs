import assert from 'node:assert/strict'
import { test } from 'node:test'

test('What a worker makes ahead is used once, and the page makes what did not come', async () => {
  const workers = []
  globalThis.Worker = class {
    asked = []
    constructor() {
      workers.push(this)
    }
    postMessage(name) {
      this.asked.push(name)
    }
    terminate() {
      this.ended = true
    }
  }
  const { beginBeforehand, beforehand } = await import('../src/loading/beforehand/index.ts')
  const { make } = await import('../src/loading/beforehand/makers.ts')
  beginBeforehand(2)
  const [first] = workers
  assert.equal(first.asked[0], 'haze')
  const sheet = make('haze')
  first.onmessage({ data: { name: 'haze', thing: structuredClone(sheet) } })
  assert.deepEqual(beforehand('haze'), sheet)
  // Not there yet: made here, and what comes too late is let go.
  const name = first.asked[1]
  const here = beforehand(name)
  assert.ok(here.position.length)
  first.onmessage({ data: { name, thing: { position: 'late' } } })
  assert.notEqual(beforehand(name).position, 'late')
  // Every thing is asked for once, and then the workers go.
  for (let turn = 0; turn < 40; turn++)
    for (const worker of workers)
      if (!worker.ended) worker.onmessage({ data: { name: worker.asked.at(-1), thing: {} } })
  const all = workers.flatMap(({ asked }) => asked)
  assert.equal(new Set(all).size, all.length)
  assert.ok(workers.every(({ ended }) => ended))
})
