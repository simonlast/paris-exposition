import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { readPieces, ready } from '../../src/marquetry/file.ts'
import { muchOf, runsOf, stepsIn, toldMuch } from '../../src/marquetry/places.ts'
import { cutShape, jobOf } from '../../src/marquetry/shape.ts'
import { sheetOf } from '../../src/marquetry/sheet.ts'
import { mend } from '../../tools/mendPlaces.mjs'

await ready
const ball = new T.SphereGeometry(1, 160, 120)
const { head } = await cutShape(jobOf(ball, 0, ball.index.count, 1, sheetOf(ball).layout))
const pieces = readPieces(head.slice())
const marks = ['listed', 'changed', 'gone'].map((name) => ({ name, numbers: [1] }))
const named = [
  [marks[0], [10]],
  [marks[1], [20]],
]
const library = {
  named: () => named,
  where: ({ name }) => named.find(([mark]) => mark.name === name)?.[1],
  at: () => ({ head: head.slice() }),
}
const some = [...pieces.begin.slice(1).keys()].slice(0, 12)
const much = some.map((s) => 100 / (s + 1))
const list = (i) => [i, runsOf(some), toldMuch(much)]
const at = [1, 1.6, 2, 90]
const old = { marks: [marks[0]], places: [{ at, steps: [[0, [0, 1]]] }] }
const newer = { marks, places: [{ at, steps: [list(0), list(1), list(2)] }] }

test('A place gets only the shapes that the lists lack, and keeps the rest as it is', () => {
  const { lists } = mend(library, old, newer, 1e9)
  assert.deepEqual(lists.marks, [marks[0], marks[1]])
  const [kept, added, ...more] = lists.places[0].steps
  assert.deepEqual(kept, [0, [0, 1]])
  assert.equal(more.length, 0)
  assert.equal(added[0], 1)
  for (const s of some) assert.ok(stepsIn(added[1]).includes(s))
  assert.equal(muchOf(added[2]).length, stepsIn(added[1]).length)
})

test('What is missed most comes first where there is no room for all', () => {
  const all = mend(library, old, newer, 1e9).told.bytes[0]
  const { lists, told } = mend(library, old, newer, all / 2)
  assert.ok(told.bytes[0] <= all / 2)
  const steps = stepsIn(lists.places[0].steps[1][1])
  assert.ok(steps.includes(0) && !steps.includes(some.at(-1)))
  const other = { ...newer, places: [{ ...newer.places[0], at: [50, 1.6, 2, 90] }] }
  assert.equal(mend(library, old, other).lists.places[0].steps.length, 1, 'another place')
})
