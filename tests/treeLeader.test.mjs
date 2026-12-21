import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { treeTemplate } from '../src/treeTemplate.ts'

test('Forked crown supports the shoulder and the upper plume on two distinct tapers', () => {
  const g = treeTemplate(1, [])
  const { position, uv, bend, fromStem } = g.attributes
  const pt = (i) => new T.Vector3().fromBufferAttribute(position, i)
  const wood = (i) => uv.getX(i) > 0.5 && uv.getY(i) < 0.5
  const ring = (i) =>
    pt(i)
      .add(pt(i + 1))
      .add(pt(i + 2))
      .divideScalar(3)
  const roots = []
  for (let i = 0; i < position.count; i++) {
    if (uv.getY(i) < 0.51 || uv.getY(i) > 0.53 || uv.getX(i) % 0.5 > 0.25) continue
    roots.push({ i, p: pt(i).lerp(pt(i + 1), 0.5) })
  }
  const strips = []
  for (let k = 0; k < g.index.count; k += 3) {
    const idx = [0, 1, 2].map((d) => g.index.getX(k + d))
    if (!wood(idx[0])) continue
    const start = Math.min(...idx)
    if (!strips.length || start > strips.at(-1).end) strips.push({ start, end: start, tri: [] })
    const part = strips.at(-1)
    part.end = Math.max(...idx, part.end)
    part.tri.push(new T.Triangle(...idx.map(pt)))
  }
  const bole = strips[0].tri
  const ray = new T.Ray(undefined, new T.Vector3(0.94, 0.003, -0.27).normalize())
  const q = new T.Vector3()
  const high = strips.filter(
    ({ start }) => position.getY(start) > 8 && Math.abs(position.getZ(start)) < 0.15,
  )
  assert.equal(high.length, 2)
  for (const { start, end, tri } of high) {
    assert.equal(end - start, 7)
    const arm = new T.Line3(ring(start), ring(end - 3))
    for (let i = start; i <= start + 2; i++) {
      ray.origin.copy(pt(i))
      assert.equal(bole.filter((t) => ray.intersectTriangle(t.a, t.b, t.c, false, q)).length, 1)
      assert.ok(bole.every((t) => t.closestPointToPoint(ray.origin, q).distanceTo(ray.origin) > 0.003))
    }
    const stations = []
    for (const { i, p } of roots) {
      const t = arm.closestPointToPointParameter(p, true)
      if (arm.at(t, q).distanceTo(p) > 1e-5) continue
      stations.push(t)
      for (const k of [i, i + 1]) {
        assert.equal(bend.getW(k), 0)
        for (const attr of [bend, fromStem]) assert.equal(q.fromBufferAttribute(attr, k).lengthSq(), 0)
      }
    }
    stations.sort((a, b) => a - b)
    assert.equal(stations.length, arm.distance() > 1 ? 2 : 3)
    assert.ok(stations[0] > 0.1 && stations.at(-1) > 0.9999)
    assert.ok(stations.slice(1).every((t, i) => t - stations[i] > 0.15))
  }
})
