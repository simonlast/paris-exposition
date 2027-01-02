import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BoxGeometry } from 'three'
import { inOne, knowsItsEdges, moulding, slabForm } from '../src/ground/masonry.ts'

// Worn and dirty edges go by how far the edge of the stone is. A floor of 24 m that was taken for a
// block of one metre was all edge: dark close by and pale from a few metres on.
test('a stone knows how far its edges are', () => {
  const floor = () => new BoxGeometry(24, 0.6, 55)
  assert.ok(knowsItsEdges(slabForm()))
  assert.ok(!knowsItsEdges(floor()))
  assert.ok(knowsItsEdges(inOne(floor())))
  const kerb = [
    [0, 0],
    [9, 0],
  ]
  assert.ok(
    knowsItsEdges(
      moulding(
        kerb,
        [
          [0, 0.2],
          [0.3, 0.2],
          [0.3, 0],
        ],
        2,
      ),
    ),
  )
})
