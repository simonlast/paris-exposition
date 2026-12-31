import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { layOut, markOf } from '../../src/marquetry/library.ts'
import { prepare } from '../../src/marquetry/ready.ts'
import { cutShape } from '../../src/marquetry/shape.ts'
import { byMark, byWork, firstOf, stillFits } from '../../tools/inOrder.mjs'

const shapes = await Promise.all(
  [1, 2, 3, 5, 8].map(async (radius, i) => {
    const { job } = prepare(new T.IcosahedronGeometry(radius, 12))
    return { mark: markOf(job), cut: await cutShape(job), at: [3 * i, 0, 0], scale: 1 }
  }),
)
const bytes = (entries) =>
  layOut(entries, 20000).files.map((parts) => Buffer.concat(parts).toString('base64'))

// Two builds of one version gave 331 different files of 4,760, as shapes were laid out in the order in
// which they were cut.
test('Shapes that come back in any order make the same files', () => {
  const [a, b, c, d, e] = shapes
  const turned = [d, b, e, a, c]
  assert.notDeepEqual(bytes(turned), bytes(shapes))
  assert.deepEqual(bytes(turned.sort(byMark)), bytes([...shapes].sort(byMark)))
})

test('Marks of one name go by their numbers', () => {
  const of = (...numbers) => ({ mark: { name: 'one', numbers } })
  const sorted = [of(2, 1), of(10, 0), of(2, 1, 5), of(1, 9)].sort(byMark)
  assert.deepEqual(
    sorted.map(({ mark }) => mark.numbers),
    [
      [1, 9],
      [2, 1],
      [2, 1, 5],
      [10, 0],
    ],
  )
})

test('Which copies tell where a shape lies does not hang on which came first', () => {
  const goes = [
    { scale: 2, places: Float32Array.of(0, 0) },
    { scale: 1, places: Float32Array.of(5, 1) },
    { scale: 1, places: Float32Array.of(5, 0) },
  ]
  assert.equal(firstOf(goes), goes[2])
  assert.equal(firstOf([...goes].reverse()), goes[2])
})

test('Finished shapes of no work, and of one name, go by their bytes', () => {
  const of = (job, name, ...data) => ({ job, name, data: Buffer.from(data) })
  const some = [of(1e9, '', 7), of(3, 'b', 1), of(1e9, '', 2), of(3, 'a', 9)]
  const told = (list) => [...list].sort(byWork).map(({ data }) => data[0])
  assert.deepEqual(told(some), [9, 1, 2, 7])
  assert.deepEqual(told(some.reverse()), [9, 1, 2, 7])
})

test('A Mac keeps the list of the first view until shapes, code or shaders are new', () => {
  const now = { of: 'shapes', by: 'code', shaders: 'shaders-1.json' }
  const kept = { ...now, steps: [] }
  assert.ok(stillFits(kept, now))
  for (const what of Object.keys(now)) assert.ok(!stillFits(kept, { ...now, [what]: 'other' }), what)
  // Lists from before the shaders were told are looked at once more.
  assert.ok(!stillFits({ of: 'shapes', by: 'code', steps: [] }, { ...now, shaders: undefined }))
  assert.ok(!stillFits(undefined, now))
})
