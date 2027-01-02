import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferAttribute, BufferGeometry } from 'three'
import { emptied, keepKnown, wayOf, whereOf } from '../src/marquetry/apart.ts'

// One cast at two sizes, as the elephants of the Flower court: which of them is asked for hangs on what
// else shares their finish, and a build once stopped as it asked for one that was not cut.
test('a shape without its numbers finds its pieces at any size', () => {
  const layout = { texels: 1, fields: [] }
  const g = new BufferGeometry()
  const position = emptied(new BufferAttribute(new Int16Array(0), 3, true), 90)
  g.setAttribute('position', position)
  const cut = { lists: { position }, from: 0, count: 90, way: wayOf(undefined, layout) }
  keepKnown({ ...cut, scale: 0.5, where: [1] })
  keepKnown({ ...cut, scale: 2, where: [2] })
  assert.deepEqual(whereOf(g, 0, 90, 0.5, layout), [1])
  assert.deepEqual(whereOf(g, 0, 90, 2, layout), [2])
  assert.deepEqual(whereOf(g, 0, 90, 0.73, layout), [1])
  assert.deepEqual(whereOf(g, 0, 90, 1.6, layout), [2])
  // Other corners, or other numbers for the card, are another shape.
  assert.equal(whereOf(g, 0, 60, 0.5, layout), undefined)
  assert.equal(whereOf(g, 0, 90, 0.5, { texels: 2, fields: [] }), undefined)
})
