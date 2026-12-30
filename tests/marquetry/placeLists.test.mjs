import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  likely,
  muchOf,
  nearest,
  runsOf,
  stepsAt,
  stepsIn,
  toldMuch,
} from '../../src/marquetry/places.ts'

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

test('What lies ahead is likelier than what is behind, and the place itself is left out', () => {
  const place = (x, z, file) => [x, 1.6, z, 0, file + '.json', file]
  const places = [
    place(0, 0, 'here'),
    place(0, -30, 'ahead'),
    place(0, 20, 'behind'),
    place(8, -10, 'close'),
    place(0, -200, 'far'),
    [0, 1.6, -5, 90, 'no file.json'],
  ]
  const at = { x: 0, y: 1.6, z: 0, yaw: 0 }
  assert.deepEqual(likely(places, at), ['close', 'ahead', 'behind'])
  // Whoever has turned round may want to see that again.
  assert.deepEqual(likely(places, { ...at, yaw: 180 }, 2), ['here', 'behind'])
})
test('In a larger scene the same places are near', () => {
  const size = 1000
  const from = (scale, metre) =>
    [0, 4, 9, 70].map((x) => {
      const at = { x: x * scale, y: 0, z: 0, yaw: 0 }
      const places = [0, 12, 100].map((x) => [x * scale, 0, 0, 0, `${x}.json`, `${x}`])
      return [nearest(places, at, metre)?.[4], likely(places, at, 3, metre)]
    })
  assert.deepEqual(from(size, size), from(1))
  assert.notDeepEqual(from(size), from(1))
})
