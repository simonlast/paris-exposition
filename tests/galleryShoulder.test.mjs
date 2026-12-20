import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { arcProfile, archRelief } from '../src/galleryOrnament.ts'
import { portals } from '../src/model.ts'
import { folding, reduceGrid } from '../src/renderer/detail.ts'

test('A47154 · the plaster follows the same edge across the central shoulder', () => {
  const opening = portals.central
  const rim = arcProfile(opening, -0.215)
  const p = new T.Vector3(),
    q = p.clone(),
    r = p.clone(),
    n = p.clone()
  const panel = (j) => {
    const g = folding(archRelief(opening, rim, j))
    const { coarse } = reduceGrid(g, 3)
    const { position, normal } = g.attributes
    // A sampled slope can face away from a steep inclined triangle.
    for (const mesh of [g, coarse]) {
      const index = mesh.index.array
      for (let i = 0; i < index.length; i += 3) {
        p.fromBufferAttribute(position, index[i])
        q.fromBufferAttribute(position, index[i + 1]).sub(p)
        r.fromBufferAttribute(position, index[i + 2]).sub(p)
        q.cross(r).normalize()
        assert.ok(q.z > 0)
        for (let k = i; k < i + 3; k++) assert.ok(q.dot(n.fromBufferAttribute(normal, index[k])) > 0)
      }
    }
    return g
  }
  for (const left of [true, false]) {
    const a = panel(left ? 0 : 6),
      b = panel(left ? 1 : 5)
    const edge = (g, row, end) =>
      row * (g.parameters.widthSegments + 1) + (end ? g.parameters.widthSegments : 0)
    const height = b.parameters.heightSegments
    let sum = 0
    for (let row = 0; row <= height; row++) {
      const i = edge(a, row, left),
        j = edge(b, row, !left)
      p.fromBufferAttribute(a.attributes.position, i)
      q.fromBufferAttribute(b.attributes.position, j)
      assert.ok(p.distanceTo(q) < 1e-5)
      const c = a.attributes.collapse,
        d = b.attributes.collapse
      assert.ok(Math.hypot(c.getX(i) - d.getX(j), c.getY(i) - d.getY(j)) < 4e-5)
      if (row > 3 && row < height - 3) {
        p.fromBufferAttribute(a.attributes.normal, i)
        q.fromBufferAttribute(b.attributes.normal, j)
        sum += p.angleTo(q) ** 2
      }
    }
    assert.ok(Math.sqrt(sum / (height - 7)) < (5 * Math.PI) / 180)
  }
})
