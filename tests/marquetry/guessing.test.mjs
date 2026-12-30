import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { guessing } from '../../src/marquetry/guessing.ts'
import { notches } from '../../src/marquetry/notches.ts'
import { cutShape, jobOf } from '../../src/marquetry/shape.ts'
import { sheetOf } from '../../src/marquetry/sheet.ts'
import { storeOf } from '../../src/marquetry/store.ts'
import { card } from './card.mjs'

const ball = new T.SphereGeometry(1, 160, 120)
const { head, body } = await cutShape(jobOf(ball, 0, ball.index.count, 1, sheetOf(ball).layout))
const inMemory = (from, to) => body.subarray(from, to)

/** Somebody among more balls than there is room for. */
async function among(t) {
  let now = 0,
    heard = 0
  t.mock.method(performance, 'now', () => now)
  const store = storeOf(card(), 31, 4 * 2 ** 20, true)
  const shapes = []
  for (let i = 0; i < 40; i++) shapes.push(await store.add(head.slice(), inMemory))
  store.reader = {
    moved() {},
    turned() {},
    uses: () => false,
    heard: () => heard,
    wants: () => ({
      above: new Float64Array(notches + 1),
      floor: 1,
      around: new Float64Array(notches + 1),
    }),
  }
  const guess = guessing(store, () => heard)
  const missed = (middle) =>
    shapes.flatMap((shape, i) =>
      [...shape.state.keys()].flatMap((step) => {
        const by = (4000 * shape.steps[5 * step + 4]) / (1 + Math.abs(i - middle))
        return !shape.state[step] && by > 1 ? [{ shape, step, by }] : []
      }),
    )
  return {
    store,
    missed,
    /** So many pictures at sixty a second. What is missed gets rougher towards `middle`. */
    go(pictures, middle) {
      for (let k = 0; k < pictures; k++, now += 1000 / 60) {
        if (k % 12 === 0) heard++
        if (k % 30 === 0) {
          const all = missed(middle)
          guess(
            all.length,
            (i) => all[i].by,
            (i) => all[i],
          )
        }
        store.load(1e6)
      }
    },
  }
}

test('What had to go is not fetched on a guess at once, but whoever misses it gets it', async (t) => {
  const { store, go, missed } = await among(t)
  go(600, 0)
  const gone = missed(0).filter(({ shape, step }) => store.justWent(shape, step))
  assert.ok(gone.length > 1, 'something had to go')
  const guess = guessing({ ...store, spare: () => Infinity }, () => 1)
  const all = () =>
    guess(
      gone.length,
      () => 2,
      (i) => gone[i],
    )
  all()
  const waits = () => gone.filter(({ shape, step }) => shape.state[step]).length
  assert.equal(waits(), 0)
  store.ask(gone[0].shape, gone[0].step, 2)
  assert.ok(waits() > 0)
})
