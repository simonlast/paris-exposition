import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { deepen, foreseen, seer } from '../../src/marquetry/foreseen.ts'
import { atOnce } from '../../src/marquetry/turns.ts'

const camera = new T.PerspectiveCamera(60, 1, 0.1, 500)
camera.updateMatrixWorld()
/** A picture in which one sees `far` metres on the left and up to a wall `near` in front on the right. */
const pictureOf = (left, right) => {
  const wide = 64
  const far = Float32Array.from({ length: wide * wide }, (_, i) => (i % wide < wide / 2 ? left : right))
  return {
    view: camera.matrixWorldInverse.elements,
    projection: camera.projectionMatrix.elements,
    size: [wide, wide],
    levels: deepen(wide, wide, far),
  }
}
const sides = new T.Frustum()
  .setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  )
  .planes.flatMap(({ normal, constant }) => [...normal.toArray(), constant])

test('larger squares hold the farthest of what is in them', () => {
  const levels = deepen(4, 2, Float32Array.of(1, 2, 3, 4, 5, 6, 7, 8))
  assert.deepEqual(
    levels.map(({ wide, high, far }) => [wide, high, ...far]),
    [
      [4, 2, 1, 2, 3, 4, 5, 6, 7, 8],
      [2, 1, 6, 8],
      [1, 1, 8],
    ],
  )
})

test('what stands behind a wall is not seen, beside it and before it is', () => {
  const sees = seer(pictureOf(1e9, 10))
  assert.equal(sees(5, 0, -20, 1), false)
  assert.equal(sees(-5, 0, -20, 1), true)
  assert.equal(sees(2, 0, -6, 1), true)
  // It reaches out from behind the wall.
  assert.equal(sees(0, 0, -20, 2), true)
  assert.equal(sees(0, 0, 20, 1), false)
})

test('a view needs the steps that it misses, sees, and that belong to things that are drawn', () => {
  // Three steps: a coarse one, a fine one close to the first, and one that mends next to nothing.
  const shape = { steps: Float32Array.of(0, 0, 0, 1, 0.5, 0.2, 0, 0, 0.5, 0.05, 0, 0, 0, 1, 1e-4) }
  const place = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z, 0, 0, 0, 0]
  const data = Float32Array.from([...place(-5, 0, -20), ...place(5, 0, -20), ...place(0, 0, 20)])
  const eye = { sides, eye: [0, 0, 0], slope: 1e-3 }
  const needs = (rows, more = {}) =>
    atOnce(foreseen([[shape, rows]], data, { ...eye, ...more })).map(([, steps]) => steps)
  assert.deepEqual(needs([[0, 16, 1, 0]]), [[0, 1]])
  assert.deepEqual(needs([[32, 16, 1, 0]]), [], 'behind the eye')
  const sees = seer(pictureOf(1e9, 10))
  assert.deepEqual(needs([[0, 16, 2, 0]], { sees }), [[0, 1]])
  assert.deepEqual(needs([[16, 16, 1, 0]], { sees }), [], 'behind the wall')
  assert.deepEqual(needs([[0, 16, 1, 1]], { shown: [1] }), [], 'not drawn')
  const [[, , much]] = atOnce(foreseen([[shape, [[0, 16, 1, 0]]]], data, eye))
  assert.ok(Math.abs(much[0] - 0.5 / (1e-3 * (Math.hypot(5, 20) - 1))) < 0.01)
})
