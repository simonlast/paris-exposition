import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Masonry } from '../src/places/quays/quayStone.ts'

const assemble = (s) => s.finish(new T.Scene(), new T.MeshStandardMaterial()).geometry

test('Packing masonry preserves final transforms, UV overrides and material channels byte for byte', () => {
  const s = new Masonry()
  s.block(2, 3, 1, 1, 2, 3)
  const part = s.patch(6, 2, (u, v) => [u, v, u * v, 0.7, 0.55], true)
  part.rotateY(-0.413)
  part.attributes.uv.setXY(1, 1.23, -0.71)
  part.attributes.color.setXYZ(2, 0.4, -1, 0.19)
  const ref = mergeGeometries(s.parts)
  ref.setAttribute(
    'normal',
    new T.Int16BufferAttribute(
      Int16Array.from(ref.attributes.normal.array, (n) => Math.round(n * 32767)),
      3,
      true,
    ),
  )
  const g = assemble(s)
  assert.deepEqual(g.index.array, ref.index.array)
  assert.deepEqual(Object.keys(g.attributes), Object.keys(ref.attributes))
  for (const [name, attr] of Object.entries(ref.attributes)) {
    const a = g.attributes[name]
    assert.equal(a.itemSize, attr.itemSize)
    assert.equal(a.normalized, attr.normalized)
    assert.deepEqual(a.array, attr.array)
  }
})

test('The index format reserves the WebGL primitive restart value', () => {
  for (const total of [65535, 65536]) {
    const s = new Masonry()
    for (const n of [total - 3, 3]) {
      const g = new T.BufferGeometry()
      for (const name of ['position', 'color', 'normal', 'uv']) {
        const size = name === 'uv' ? 2 : 3
        g.setAttribute(name, new T.Float32BufferAttribute(n * size, size))
      }
      g.setIndex([0, 1, n - 1])
      s.parts.push(g)
    }
    const ix = assemble(s).index
    assert.equal(ix.getX(5), total - 1)
    assert.equal(ix.array.BYTES_PER_ELEMENT, total === 65535 ? 2 : 4)
  }
})
