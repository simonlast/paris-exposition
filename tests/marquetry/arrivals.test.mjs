import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { arrivalsOf, lasts, tiles } from '../../src/marquetry/arrivals.ts'

const eye = new T.PerspectiveCamera(50, 1.6, 0.1, 500)
eye.updateMatrixWorld()
const lens = [eye.projectionMatrix.elements[0], eye.projectionMatrix.elements[5]]
const clip = new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse).elements
/** The tile that a point of the scene shows in. */
function tileOf(x, y, z) {
  const at = new T.Vector3(x, y, z).project(eye)
  return Math.floor((at.y / 2 + 0.5) * tiles[1]) * tiles[0] + Math.floor((at.x / 2 + 0.5) * tiles[0])
}

test('What has come is told where it shows, and nowhere else', () => {
  const arrivals = arrivalsOf()
  assert.equal(arrivals.show(clip, lens, 0), undefined)
  arrivals.mark(3, 1, -20, 0.5, 1000)
  const now = arrivals.show(clip, lens, 1000)
  // The whole ball, and its upper left is where the lowest row comes first.
  for (const [x, y] of [
    [3, 1],
    [2.55, 1],
    [3.45, 1],
    [3, 1.45],
  ])
    assert.equal(now[tileOf(x, y, -20)], 255, `${x}, ${y}`)
  assert.equal(now[tileOf(-3, 1, -20)], 0)
  assert.equal(now[tileOf(3, -1, -20)], 0)
  assert.ok(now.filter(Boolean).length < 25)
})

test('It is over in its time, and what comes later has its own', () => {
  const arrivals = arrivalsOf()
  arrivals.mark(3, 1, -20, 0.5, 1000)
  const share = (at, now) => (arrivals.show(clip, lens, now)?.[at] ?? 0) / 255
  const [first, second] = [tileOf(3, 1, -20), tileOf(-3, 1, -20)]
  assert.ok(Math.abs(share(first, 1000 + lasts / 2) - 0.5) < 0.01)
  arrivals.mark(-3, 1, -20, 0.5, 1000 + lasts / 2)
  assert.equal(share(second, 1000 + lasts / 2), 1)
  assert.equal(share(first, 1000 + lasts), 0)
  assert.equal(arrivals.show(clip, lens, 1000 + 2 * lasts), undefined)
})

test('What is behind the eye shows nowhere, and whoever stands in it has it all round', () => {
  const arrivals = arrivalsOf()
  arrivals.mark(0, 0, 20, 0.5, 0)
  assert.ok(!arrivals.show(clip, lens, 0).some(Boolean))
  arrivals.mark(0, 0, 1, 3, 0)
  assert.ok(arrivals.show(clip, lens, 0).every((v) => v === 255))
})

test('Light that comes may pass over anywhere, but only for an eye at rest', () => {
  const arrivals = arrivalsOf()
  arrivals.markAll(0)
  assert.equal(arrivals.show(clip, lens, 10), undefined)
  assert.ok(arrivals.show(clip, lens, 0, true).every((v) => v === 255))
})
