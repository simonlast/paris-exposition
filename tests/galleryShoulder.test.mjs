import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { arcProfile, archRelief } from '../src/places/bridge/galleryOrnament.ts'
import { portals } from '../src/world/model.ts'
import { folding, reduceGrid } from '../src/renderer/detail.ts'

test('A47154 · the plaster follows the same edge across the central shoulder', () => {
  const opening = portals.central
  const rim = arcProfile(opening, -0.215)
  const p = new T.Vector3(),
    q = p.clone(),
    r = p.clone(),
    n = p.clone()
  const panel = (j) => {
    const g = folding(archRelief(opening, rim, j), 'xy')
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

test('The folded plaster uses a single metric stream and recycles the original UV buffer', () => {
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
      const original = g.attributes.uv.array
      const coords = original.slice()
      folding(g, 'xy')
      const { position, uv, collapse, target } = g.attributes
      assert.ok(uv.isInterleavedBufferAttribute && uv.data === position.data)
      assert.equal(collapse.array.buffer, original.buffer)
      assert.equal(target.array.buffer, original.buffer)
      assert.equal(target.array.byteOffset, collapse.array.byteLength)
      assert.ok(original.every((n) => n === 0))
      for (let i = 0; i < position.count; i++) {
        assert.equal(coords[2 * i], uv.getX(i))
        assert.equal(coords[2 * i + 1], uv.getY(i))
      }
    }
  }
})
