import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { herbstDisplay } from '../src/herbstDisplay.ts'

// Check supports on the actual transformed triangle surfaces. The box of
// the hanging shade encloses a substantial volume of air.
test('Herbst · every display piece touches a chain back to floor or canopy', () => {
  const items = []
  const tolerance = 0.0001
  function put(g, material, tint, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) {
    const mesh = g.index ? g.toNonIndexed() : g.clone()
    mesh
      .scale(w, h, d)
      .applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)))
      .translate(x, y, z)
    mesh.computeBoundingBox()
    const tris = [],
      pos = mesh.attributes.position
    const vertex = (i) => new T.Vector3().fromBufferAttribute(pos, i)
    for (let i = 0; i < pos.count; i += 3) {
      const tri = new T.Triangle(vertex(i), vertex(i + 1), vertex(i + 2))
      if (tri.getArea() > 1e-12) tris.push(tri)
    }
    const box = mesh.boundingBox
    const porch = z > -0.76
    if (porch) {
      assert.ok(box.min.z > -0.698 && box.max.z < -0.205 && box.min.y > 2.5 && box.max.y < 2.78)
    } else {
      assert.ok(box.min.z > -5.25 && box.max.z < -0.89 && box.min.x > -1.295 && box.max.x < 1.295)
      assert.ok(box.min.y >= 0.285 - tolerance && box.max.y < 2.765)
    }
    items.push({ box, tris, porch, fixed: porch ? box.max.y >= 2.765 : box.min.y <= 0.285 + tolerance })
  }
  herbstDisplay(put, {}, new T.BoxGeometry())
  const point = new T.Vector3(),
    ray = new T.Ray()
  function touches(t, u) {
    for (const [a, b] of [
      [t.a, t.b],
      [t.b, t.c],
      [t.c, t.a],
    ]) {
      if (a.distanceToSquared(u.closestPointToPoint(a, point)) < tolerance ** 2) return true
      ray.origin.copy(a)
      ray.direction.subVectors(b, a).normalize()
      if (
        ray.intersectTriangle(u.a, u.b, u.c, false, point) &&
        a.distanceTo(point) <= a.distanceTo(b) + tolerance
      )
        return true
    }
    return false
  }
  const supported = new Set(items.filter((i) => i.fixed))
  assert.ok(items.some((i) => i.porch && i.fixed) && items.some((i) => !i.porch && i.fixed))
  for (const a of supported) {
    const near = a.box.clone().expandByScalar(tolerance)
    for (const b of items) {
      if (supported.has(b) || !near.intersectsBox(b.box)) continue
      if (a.tris.some((t) => b.tris.some((u) => touches(t, u) || touches(u, t)))) supported.add(b)
    }
  }
  for (const [i, part] of items.entries())
    assert.ok(supported.has(part), 'unsupported display part ' + i)
})
