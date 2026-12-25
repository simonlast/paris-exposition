import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { readPieces } from '../../src/marquetry/file.ts'
import { cutShape, jobOf } from '../../src/marquetry/shape.ts'
import { across, sheetOf } from '../../src/marquetry/sheet.ts'

test('Every piece fits into one row of the store on the card', async () => {
  // Hard edges and pictures of its own on each triangle, so no two share a vertex.
  const g = new T.IcosahedronGeometry(3, 14)
  const many = g.getAttribute('position').count
  for (const [name, size] of [
    ['color', 4],
    ['uv1', 2],
    ['tangent', 4],
  ])
    g.setAttribute(name, new T.BufferAttribute(new Float32Array(size * many).fill(0.5), size))
  const { head } = await cutShape(jobOf(g, 0, many, 1, sheetOf(g).layout))
  const { vertices, count, stride } = readPieces(head)
  const texels = Array.from(vertices, (n, i) => (n * stride) / 16 + Math.ceil(count[i] / 8))
  assert.ok(Math.max(...texels) <= across)
  // They are only halved where they must be.
  assert.ok(Math.max(...texels) > across / 3)
  assert.ok(count.reduce((a, b) => a + b, 0) >= many)
})
