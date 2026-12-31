import assert from 'node:assert/strict'
import test from 'node:test'
import { clearUp, owned, search, spent } from '../../src/marquetry/handed.ts'

test('an answer keeps all it says, and lists that share a buffer still do', () => {
  const buffer = new Float32Array([1, 2, 3, 4]).buffer
  const answer = {
    id: 7,
    none: null,
    names: ['a', 'b'],
    rows: [1, 2, 3],
    packs: [{ whole: new Float32Array(buffer), part: new Uint8Array(buffer, 4, 8) }],
    bytes: new Uint16Array([5, 6]).buffer,
  }
  const same = structuredClone(answer)
  const taken = owned(answer)
  assert.deepEqual(taken, same)
  assert.equal(taken.packs[0].whole.buffer, taken.packs[0].part.buffer)
  assert.ok(buffer.detached)
})
test('what is spent takes no room', () => {
  const list = new Uint32Array(1000)
  spent(list.buffer)
  spent(list.buffer)
  assert.equal(list.length, 0)
})

test('the browser is asked to clear up until it has looked, and not for ever', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const real = [globalThis.WeakRef, globalThis.ArrayBuffer]
  let asked = 0,
    held = true
  t.after(() => ([globalThis.WeakRef, globalThis.ArrayBuffer] = real))
  globalThis.WeakRef = class {
    deref = () => (held ? {} : undefined)
  }
  globalThis.ArrayBuffer = class {
    constructor(bytes) {
      asked += bytes / 2 ** 30
    }
    transfer() {}
  }
  const count = () => {
    asked = 0
    clearUp()
    for (let i = 0; i < 9; i++) t.mock.timers.tick(10_000)
    return asked
  }
  assert.equal(count(), 2 * 6)
  held = false
  assert.equal(count(), 2 * 3)
  // While somebody moves it waits, though half a minute at most.
  let quiet = false
  asked = 0
  clearUp(() => quiet)
  for (let i = 0; i < 20; i++) t.mock.timers.tick(500)
  assert.equal(asked, 0)
  quiet = true
  t.mock.timers.tick(500)
  assert.equal(asked, 2)
  for (let i = 0; i < 9; i++) t.mock.timers.tick(10_000)
  asked = 0
  clearUp(() => false)
  for (let i = 0; i < 59; i++) t.mock.timers.tick(500)
  assert.equal(asked, 0)
  t.mock.timers.tick(500)
  assert.equal(asked, 2)
})

test('one search is only one, and gives back at once what it asks for', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const real = globalThis.ArrayBuffer
  t.after(() => (globalThis.ArrayBuffer = real))
  let asked = 0,
    there = 0
  globalThis.ArrayBuffer = class {
    constructor(bytes) {
      asked += bytes / 2 ** 30
      there++
    }
    transfer() {
      there--
    }
  }
  assert.equal(search(), true)
  t.mock.timers.tick(100_000)
  assert.deepEqual([asked, there], [2, 0])
  globalThis.ArrayBuffer = class {
    constructor() {
      throw RangeError('no such room')
    }
  }
  assert.equal(search(), false)
})
