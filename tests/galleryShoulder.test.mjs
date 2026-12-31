import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { arcProfile, archRelief } from '../src/places/bridge/galleryOrnament.ts'
import { portals } from '../src/world/model.ts'
import { packedGrid } from '../src/geometry/packing.ts'

test('A47154 · the plaster follows the same edge across the central shoulder', () => {
  const opening = portals.central
  const rim = arcProfile(opening, -0.215)
  const p = new T.Vector3(),
    q = p.clone(),
    r = p.clone(),
    n = p.clone()
  const panel = (j) => {
    const g = packedGrid(archRelief(opening, rim, j), true)
    const { position, normal } = g.attributes
    // A sampled slope can face away from a steep inclined triangle.
    {
      const index = g.index.array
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
      if (row > 3 && row < height - 3) {
        p.fromBufferAttribute(a.attributes.normal, i)
        q.fromBufferAttribute(b.attributes.normal, j)
        sum += p.angleTo(q) ** 2
      }
    }
    assert.ok(Math.sqrt(sum / (height - 7)) < (5 * Math.PI) / 180)
  }
})

test('The plaster reads its place and its chart from one list in metres', () => {
  for (const opening of Object.values(portals)) {
    const rim = arcProfile(opening, -0.215)
    for (let j = 0; j < 7; j++) {
      const g = archRelief(opening, rim, j)
      if (opening === portals.central && (j === 1 || j === 5)) {
        const w = g.parameters.widthSegments + 1
        const point = (i) => new T.Vector2(g.attributes.position.getX(i), g.attributes.position.getY(i))
        const index = g.index.array
        for (let k = 0; k < index.length; k += 6) {
          const a = index[k]
          const diagonal = point(index[k + 2]).distanceTo(point(index[k + 3]))
          assert.ok(diagonal <= point(a).distanceTo(point(a + w + 1)) + 1e-6)
          assert.ok(diagonal <= point(a + w).distanceTo(point(a + 1)) + 1e-6)
        }
      }
      const coords = g.attributes.uv.array.slice()
      packedGrid(g, true)
      const { position, uv } = g.attributes
      assert.ok(uv.isInterleavedBufferAttribute && uv.data === position.data)
      for (let i = 0; i < position.count; i++) {
        assert.equal(coords[2 * i], uv.getX(i))
        assert.equal(coords[2 * i + 1], uv.getY(i))
      }
    }
  }
})
