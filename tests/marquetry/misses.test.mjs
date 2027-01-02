import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { missesOf } from '../../src/marquetry/misses.ts'
import { renewals } from '../../src/marquetry/renewals.ts'
import { cutShape, jobOf } from '../../src/marquetry/shape.ts'
import { sheetOf } from '../../src/marquetry/sheet.ts'
import { storeOf } from '../../src/marquetry/store.ts'
import { card } from './card.mjs'

const ball = new T.SphereGeometry(1, 160, 120)
const { head, body } = await cutShape(jobOf(ball, 0, ball.index.count, 1, sheetOf(ball).layout))

test('What has come is news, and so is what was given up, but not what nobody fetches', () => {
  let news = 0
  const misses = missesOf(() => news++)
  misses.miss(1, true, 2)
  assert.deepEqual([news, misses.many()], [1, 0], 'it came while the picture was drawn')
  misses.miss(2, false, 0)
  assert.deepEqual([news, misses.many()], [1, 0], 'turned down at once')
  misses.miss(3, false, 1)
  misses.miss(4, false, 1)
  misses.turned(3, 1)
  misses.turned(5, 2)
  assert.deepEqual([news, misses.many()], [1, 2], 'still on their way')
  misses.turned(3, 2)
  misses.turned(4, 0)
  assert.deepEqual([news, misses.many()], [3, 0])
})

test('A shadow does not wait for a shape whose request was given up behind others', async (t) => {
  let now = 1000
  t.mock.method(performance, 'now', () => now)
  const store = storeOf(card(), 31, 512 * 2 ** 20)
  let news = 0
  const misses = missesOf(() => news++)
  const shapes = []
  const named = (shape, s) => 100 * shapes.indexOf(shape) + s
  store.reader = {
    moved() {},
    turned: (shape, s) => misses.turned(named(shape, s), shape.here[s] ? 2 : shape.state[s] ? 1 : 0),
    uses: () => false,
    heard: () => 0,
    wants: () => ({ above: new Float64Array(37), floor: 1, around: new Float64Array(37) }),
  }
  // A line on which nothing gets through, so that only the first few are on their way for good.
  const source = (from, to) => (from ? new Promise(() => {}) : body.subarray(from, to))
  for (let i = 0; i < 40; i++) shapes.push(await store.add(head.slice(), source))
  const steps = shapes.flatMap((shape) =>
    [...shape.state.keys()].filter((s) => !shape.state[s] && !shape.here[s]).map((s) => [shape, s]),
  )
  // As the map of the sun is drawn: each is asked for once, and it notes which of them are on their way.
  const draw = () => {
    for (const [shape, s] of steps) store.ask(shape, s, 2, 'cast')
    for (const [shape, s] of steps) misses.miss(named(shape, s), !!shape.here[s], shape.state[s])
  }
  draw()
  assert.equal(misses.many(), steps.length)
  for (let i = 0; i < 60; i++) {
    now += 50
    store.load(4e6)
  }
  const fetched = () => steps.filter(([shape, s]) => shape.state[s] === 1).length
  const left = fetched()
  assert.ok(left < steps.length, 'some were given up')
  assert.equal(misses.many(), left)
  assert.equal(news, steps.length - left)
  // Drawn again, as there is news, it asks for them again.
  draw()
  assert.equal(misses.many(), steps.length)
})

test('With a full store nobody waits for a map that is only drawn ever more seldom', () => {
  const map = renewals()
  let now = 0,
    waited = 0
  map.leapt()
  while (map.soon(true) && waited < 1000) {
    now++
    waited++
    map.due(now, 15, true)
  }
  assert.ok(waited < 200, `${waited} pictures`)
  assert.ok(map.soon(false))
  map.leapt()
  assert.ok(map.soon(true))
})
