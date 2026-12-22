import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { weld } from '../src/geometry/weld.ts'

test('Welding keeps every corner of every triangle', () => {
  const g = new T.BoxGeometry(1, 2, 3, 40, 40, 40).toNonIndexed()
  // A crease: the same place with another normal must stay separate.
  const before = g.clone()
  weld(g)
  assert.equal(g.index.count, before.attributes.position.count)
  assert.equal(g.attributes.position.count, 6 * 41 * 41)
  assert.ok(g.index.array instanceof Uint16Array)
  for (const [key, a] of Object.entries(before.attributes))
    for (let i = 0; i < a.count; i++)
      for (let k = 0; k < a.itemSize; k++)
        assert.equal(
          g.attributes[key].array[g.index.array[i] * a.itemSize + k],
          a.array[i * a.itemSize + k],
        )
})
