import test from 'node:test'
import assert from 'node:assert/strict'
globalThis.GPUBufferUsage ??= { STORAGE: 1, COPY_DST: 2, COPY_SRC: 4 }
const { poured } = await import('../../src/marquetry/chooser.ts')

// A card that keeps its lists where they can be read.
const card = () => ({
  createBuffer: ({ size }) => ({
    size,
    words: new Uint32Array(size / 4),
    destroy() {
      this.words = undefined
    },
  }),
  createCommandEncoder: () => {
    const jobs = []
    return {
      copyBufferToBuffer: (a, x, b, y, n) =>
        jobs.push(() => b.words.set(a.words.subarray(x / 4, (x + n) / 4), y / 4)),
      finish: () => jobs,
    }
  },
  queue: {
    submit: (all) => all.flat().forEach((job) => job()),
    writeBuffer: (to, at, from, first = 0, n = from.length - first) =>
      to.words.set(from.subarray(first, first + n), at / 4),
  },
})

test('A poured list holds what was put in, grows, and lets go of what never changes', () => {
  const list = poured(card(), 4)
  const truth = []
  const put = (many, keep) => {
    const block = list.add(many, keep)
    assert.equal(block.at, truth.length / 4)
    for (let i = 0; i < 4 * many; i++) truth.push((block.whole[i] = truth.length + 1))
    return block
  }
  const same = () => assert.deepEqual([...list.buffer().words.subarray(0, truth.length)], truth)
  put(3)
  const moving = put(5, true)
  list.send()
  assert.ok(!list.waits())
  same()
  put(0)
  put(5000)
  list.send()
  same()
  assert.equal(list.version, 2)
  assert.equal(list.holds(1), undefined)
  assert.equal(list.holds(3), moving)
  assert.equal(list.holds(7), moving)
  assert.equal(list.holds(8), undefined)
  // Two changes in one go, one of them before the list grows again.
  const change = (at) => {
    truth[4 * at + 2] = moving.whole[4 * (at - 3) + 2] = 7e6 + at
    list.change(moving, at, 1)
  }
  change(4)
  put(9000)
  change(6)
  assert.ok(list.waits())
  list.send()
  same()
  assert.ok(!list.waits())
})
