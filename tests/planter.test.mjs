import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { flowerBoxes, spray } from '../src/planter.ts'
import { flush } from '../src/kit.ts'

test('Poiret · each fixed spray has buried roots and flexible tips, inside the leaf atlas', () => {
  const g = spray()
  const { position, normal, color, bend, uv } = g.attributes
  assert.equal(g.index.count, 78)
  for (const a of [position, normal, color, bend, uv]) {
    assert.equal(a.count, position.count)
    assert.ok(a.array.every(Number.isFinite))
  }
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i)
    assert.ok(u > 0 && u < 1 && v > 0 && v < 1)
    if (i < 32) {
      assert.ok(v > 0.5)
      const anchored = v < 0.51
      assert.equal(bend.getW(i) === 0, anchored)
      if (anchored) assert.ok(position.getY(i) < 0)
    } else assert.ok(u > 0.5 && v < 0.5)
  }
  const v = (i) => new T.Vector3().fromBufferAttribute(position, i)
  for (let i = 0; i < g.index.count; i += 3) {
    const tri = new T.Triangle(...[0, 1, 2].map((j) => v(g.index.getX(i + j))))
    assert.ok(tri.getArea() > 1e-6)
  }
})

test('Poiret · the upper row has continuous coverage without consuming a batch for every flower', () => {
  flowerBoxes(-12.3, 12.3, 0.366, 2.59)
  const objects = []
  flush({ add: (o) => objects.push(o) }, null)
  assert.equal(objects.length, 2)
  const row = objects.find((o) => o.geometry.hasAttribute('bend'))
  assert.ok(row && row.count > 60 && row.count < 74)
  const m = new T.Matrix4(),
    p = new T.Vector3()
  let x = -12.3
  for (let j = 0; j < row.count; j++) {
    row.getMatrixAt(j, m)
    p.setFromMatrixPosition(m)
    assert.ok(p.x > x && p.x - x < 0.37)
    assert.ok(Math.abs(p.z - 2.59) < 0.04)
    assert.ok(Math.abs(p.y - 0.616) < 1e-5)
    assert.ok(m.determinant() > 0)
    x = p.x
  }
  assert.ok(12.3 - x < 0.2)
})
