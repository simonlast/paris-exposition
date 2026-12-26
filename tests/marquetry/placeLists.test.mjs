import assert from 'node:assert/strict'
import { test } from 'node:test'
import { muchOf, nearest, runsOf, stepsAt, stepsIn, toldMuch } from '../../src/marquetry/places.ts'

test('steps are the same after a turn as runs', () => {
  assert.deepEqual(runsOf([5, 0, 1, 2, 7, 6, 2]), [0, 3, 5, 3])
  assert.deepEqual(stepsIn(runsOf([5, 0, 1, 2, 7, 6, 2])), [0, 1, 2, 5, 6, 7])
  assert.deepEqual(stepsIn(runsOf([])), [])
})

test('how much steps are missed is told by a letter each, and stays in order', () => {
  const told = muchOf(toldMuch([0, 1, 2, 5, 40, 1e9]))
  assert.deepEqual(told.slice(0, 3), [1, 1, 2])
  assert.ok(Math.abs(told[3] / 5 - 1) < 0.1 && Math.abs(told[4] / 40 - 1) < 0.1)
  assert.ok(told[5] > 400)
})

test('only a place that shows nearly the same serves', () => {
  const places = [
    [0, 1.6, 0, 350, 'north'],
    [0, 1.6, 0, 90, 'east'],
    [4, 1.6, 0, 0, 'beside'],
  ]
  const from = (x, yaw) => nearest(places, { x, y: 1.6, z: 0, yaw })?.[4]
  assert.equal(from(0.5, 2), 'north')
  assert.equal(from(0, -265), 'east')
  assert.equal(from(4, 1), 'beside')
  assert.equal(from(0, 200), undefined)
  assert.equal(from(30, 0), undefined)
})

test('a list that does not come is no list', async () => {
  const { fetch } = globalThis
  try {
    globalThis.fetch = async () => ({ ok: true, json: async () => [[12, [0, 2]]] })
    const at = { x: 0, y: 0, z: 0, yaw: 0 }
    assert.deepEqual(await stepsAt([[0, 0, 0, 0, 'a']], at), new Map([[12, [0, 1]]]))
    globalThis.fetch = async () => ({ ok: false })
    assert.equal(await stepsAt([[0, 0, 0, 0, 'a']], at), undefined)
    assert.equal(await stepsAt([], at), undefined)
  } finally {
    globalThis.fetch = fetch
  }
})
