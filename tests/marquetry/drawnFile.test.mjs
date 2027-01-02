import assert from 'node:assert/strict'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { needs, readDrawn } from '../../src/marquetry/drawn.ts'
import { ready } from '../../src/marquetry/file.ts'
import { cutShape, jobOf } from '../../src/marquetry/shape.ts'
import { sheetOf } from '../../src/marquetry/sheet.ts'
import { drawnFile } from '../../tools/drawnFile.mjs'

await ready
const ball = new T.SphereGeometry(1, 160, 120)
const { head, body } = await cutShape(jobOf(ball, 0, ball.index.count, 1, sheetOf(ball).layout))
const library = { find: () => ({ head: head.slice(), source: (from, to) => body.subarray(from, to) }) }
const mark = { name: 'ball', numbers: [1] }

/** Its lots, with how many pieces each brings, when each step is missed so much. */
async function lotsOf(much, shown) {
  const file = await drawnFile(library, [[mark, much.map((_, s) => s), much]], shown)
  const { drawn } = await readDrawn(new Blob([file]).stream(), () => [7], gunzipSync)
  return drawn.get(7).map(({ steps, round, chunks }) => ({
    ...{ steps, round },
    pieces: chunks.reduce((sum, [, , many]) => sum + many, 0),
  }))
}

test('The door opens on the first of several pictures, and the finer ones follow in turn', async () => {
  const lots = await lotsOf([20, 9, 5, 2.5, 1.8, 1.2], [2, 1.5])
  const before = lots.filter((_, n) => needs(lots, n, 1)).flatMap(({ steps }) => steps)
  assert.ok([0, 1, 2, 3].every((s) => before.includes(s)))
  assert.ok(!before.includes(4) && !before.includes(5))
  const after = lots.filter(({ round }) => round > 1)
  assert.deepEqual(
    after.map(({ steps, round }) => [steps, round]),
    [
      [[4], 2],
      [[5], 3],
    ],
  )
})

test('What would mostly be sent twice comes at once as the door needs it', async () => {
  // The rough picture is one piece that three more steps replace with two.
  const small = [20, 9, 5, 2.5]
  assert.deepEqual(await lotsOf(small, [2]), [{ steps: [0, 1, 2, 3], round: 0, pieces: 2 }])
  // A file without such pictures comes in two parts as before.
  assert.equal((await lotsOf(small, [])).length, 2)
})

test('Where the rough picture puts off much, it still comes first', async () => {
  const [first, second] = await lotsOf([20, 9, 5, 2.5, 2.4, 2.3, 2.2, 2.1], [2])
  assert.deepEqual([first.steps, first.round, first.pieces], [[0, 1, 2], 0, 1])
  assert.equal(second.round, 1)
  assert.ok(second.pieces > 4)
})
