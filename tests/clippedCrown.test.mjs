import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { clippedCrown } from '../src/clippedCrown.ts'

test('Clipped standards · a connected woody core carries fixed spray bases at multiple levels', () => {
  const { attributes, index } = clippedCrown()
  const { position, uv, bend, normal } = attributes
  const point = (i) => new T.Vector3().fromBufferAttribute(position, i)
  const normals = Array.from({ length: normal.count }, (_, i) =>
    new T.Vector3().fromBufferAttribute(normal, i),
  )
  assert.ok(normals.every((n) => Math.abs(n.lengthSq() - 1) < 0.0001))
  const wood = (i) => uv.getX(i) > 0.5 && uv.getY(i) < 0.5
  const bytes = Object.values(attributes).reduce(
    (s, a) => s + a.array.byteLength,
    index.array.byteLength,
  )
  assert.ok(index.count / 3 <= 2700 && bytes <= 165000)
  const bounds = new T.Box3().setFromBufferAttribute(position)
  const { x, y, z } = bounds.getSize(new T.Vector3())
  assert.ok(Math.min(x, z) > 0.9 && Math.max(x, z) < 1.25 && y < 1.19)
  assert.ok(bounds.min.y > -0.1 && bounds.min.y < 0.1 && bounds.max.y > 0.95 && bounds.max.y < 1.1)
  const face = new T.Triangle(),
    used = new Set(),
    axis = new T.Vector3(),
    n = new T.Vector3()
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((j) => index.getX(i + j))
    assert.ok(wood(a) === wood(b) && wood(b) === wood(c))
    assert.ok(face.set(point(a), point(b), point(c)).getArea() > 1e-8, 'Collapsed face ' + i / 3)
    if (wood(a))
      assert.ok(
        face.getNormal(n).dot(axis.copy(normals[a]).add(normals[b]).add(normals[c])) > 0,
        'Inverted wood face ' + i / 3,
      )
    used.add(a).add(b).add(c)
  }
  assert.equal(used.size, position.count)
  const branches = [],
    bases = []
  for (let i = 0; i < position.count;) {
    if (!wood(i)) {
      // The first two vertices span the stem texel of either upper atlas tile.
      assert.ok(Math.abs((((uv.getX(i) + uv.getX(i + 1)) * 0.5) % 0.5) - 0.2515) < 0.00002)
      assert.ok(uv.getX(i + 1) - uv.getX(i) > 0.4)
      for (const j of [i, i + 1]) {
        assert.ok(Math.abs(uv.getY(j) - 0.5165) < 0.00002)
        assert.ok(uv.getY(j + 2) > 0.95 && bend.getW(j + 2) > 0)
        assert.equal(bend.getW(j), 0)
      }
      // A nearly square atlas tile stretched along a long, narrow
      // shoot draws ribbons against the sky on the Pomone approach.
      const base = point(i).lerp(point(i + 1), 0.5)
      const tip = point(i + 2).lerp(point(i + 3), 0.5)
      const span = point(i).distanceTo(point(i + 1)) + point(i + 2).distanceTo(point(i + 3))
      assert.ok(base.distanceTo(tip) <= span, 'Spray stretched over twice its mean width')
      bases.push(base)
      i += 4
      continue
    }
    // treeGeometry emits wood rings with a duplicate UV seam. Average
    // only the distinct corners. The asymmetric collar shifts the centre
    // by up to about one thousandth of a crown width.
    assert.equal(bend.getW(i), 0)
    const start = i,
      center = point(i++)
    while (i < position.count && wood(i) && uv.getX(i) > uv.getX(i - 1)) {
      assert.equal(bend.getW(i), 0)
      center.add(point(i))
      i++
    }
    assert.ok(i - start >= 4 && point(start).distanceTo(point(i - 1)) < 1e-6)
    center.sub(point(start)).divideScalar(i - start - 1)
    if (uv.getY(start) < 0.02) branches.push([])
    branches.at(-1).push(center)
  }

  const radial = (p) => Math.hypot(p.x, p.z)
  // Only a single shaft may begin in the pot stem. Attach all others to
  // already connected wood, regardless of emission order.
  const shaft = branches.find(([p]) => radial(p) < 0.002 && p.y < 0.1)
  assert.ok(shaft && shaft.at(-1).y > 0.6)
  const segments = [],
    hit = new T.Vector3()
  const seated = (p) => segments.some((s) => s.closestPointToPoint(p, true, hit).distanceTo(p) < 0.0015)
  const pending = new Set(branches)
  while (pending.size) {
    const before = pending.size
    for (const line of pending)
      if (line === shaft || seated(line[0])) {
        assert.ok(line.length > 1)
        for (let i = 1; i < line.length; i++) segments.push(new T.Line3(line[i - 1], line[i]))
        pending.delete(line)
      }
    if (pending.size === before) assert.fail('Detached branch ' + [...pending][0][0].toArray())
  }
  const inside = [new Set(), new Set(), new Set()]
  for (const p of bases) {
    assert.ok(seated(p), 'Floating spray ' + p.toArray())
    if (radial(p) > 0.08 && radial(p) < 0.275 && p.y < 0.8)
      inside[Number(p.y > 0.3) + Number(p.y > 0.52)].add(Number(p.x > 0) + 2 * Number(p.z > 0))
  }
  // Keep foliage across the lower and middle branches. An empty shell
  // or a single tuft at the top of the central shaft would fail.
  for (const quadrants of inside) assert.ok(quadrants.size >= 3)
  console.log(
    'Clipped standard',
    branches.length,
    'branches,',
    bases.length,
    'sprays,',
    index.count / 3,
    'triangles,',
    bytes,
    'bytes',
  )
})
