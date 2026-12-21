import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { setSmoothNormals } from '../src/geometry/mold.ts'
import { smooth } from '../src/geometry/normals.ts'

test('Deformed indexed grids reuse their normal buffer without carrying over earlier normals', () => {
  const g = new T.PlaneGeometry(1, 1, 19, 11)
  const { normal, position } = g.attributes
  const storage = normal.array
  for (const phase of [0, 0.9]) {
    for (let i = 0; i < position.count; i++)
      position.setZ(i, 0.25 * Math.sin(position.getX(i) * 17 + phase) * position.getY(i))
    const reference = g.clone()
    reference.computeVertexNormals()
    setSmoothNormals(g)
    assert.equal(g.attributes.normal, normal)
    assert.equal(normal.array, storage)
    assert.deepEqual(storage, reference.attributes.normal.array)
  }
})

test('The smooth normal writer rejects short or aliased output before clearing it', () => {
  const g = new T.PlaneGeometry()
  const p = g.attributes.position.array
  const original = p.slice()
  for (const out of [p.subarray(0), new Float32Array(2)])
    assert.throws(() => smooth(p, g.index.array, out), /Normal storage/)
  assert.deepEqual(p, original)
})
