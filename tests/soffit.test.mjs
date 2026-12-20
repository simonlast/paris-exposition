import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { paintedBoard } from '../src/soffitBoard.ts'

test('The pale turn stands off a flat floral field in both directions and at each rail cut', () => {
  for (const [sign, span] of [
    [1, 1],
    [-1, 1],
    [1, 6 / 7],
    [-1, 13 / 14],
  ]) {
    const g = paintedBoard(sign, span)
    const mesh = new T.Mesh(g, new T.MeshBasicMaterial())
    mesh.scale.set(1.3 * span, 0.034, 0.9)
    mesh.updateMatrixWorld()
    function hit(x, y) {
      const origin = new T.Vector3(
        sign * (y / 420 / span - 0.5) * 1.3 * span,
        -1,
        sign * (x / 320 - 0.5) * 0.9,
      )
      const ray = new T.Raycaster(origin, new T.Vector3(0, 1, 0))
      const h = ray.intersectObject(mesh)[0]
      assert.ok(h)
      assert.ok(h.uv.distanceTo(new T.Vector2(x / 320, 1 - y / 420)) < 1e-5)
      const n = h.normal.applyMatrix3(new T.Matrix3().getNormalMatrix(mesh.matrixWorld)).normalize()
      return { mm: -1000 * h.point.y - 17, n }
    }
    for (const [x, y] of [
      [48, 59],
      [210, 45],
      [255, 166],
      [138, 262],
      [210, 298],
      [139, 340],
    ]) {
      const h = hit(x, y)
      assert.ok(Math.abs(h.mm) < 0.001 && h.n.y < -0.9999)
    }
    for (const [x, y] of [
      [82, 280],
      [116, 174],
      [189, 118],
      [275, 98],
    ]) {
      const { mm } = hit(x, y)
      assert.ok(mm > 4 && mm <= 8.01, [x, y, mm].join(','))
    }
    const a = hit(68, 280).n,
      b = hit(96, 280).n
    const rake = new T.Vector3(0, -0.4, 0.91 * sign).normalize()
    const reverse = rake.clone()
    reverse.z *= -1
    assert.ok(b.dot(rake) - a.dot(rake) > 0.35)
    assert.ok(a.dot(reverse) - b.dot(reverse) > 0.35)
    g.computeBoundingBox()
    assert.ok(
      g.boundingBox.min.x >= -0.5 &&
        g.boundingBox.max.x <= 0.5 &&
        g.boundingBox.min.z >= -0.5 &&
        g.boundingBox.max.z <= 0.5,
    )
    for (let i = 24; i < g.attributes.normal.count; i++)
      assert.ok(g.attributes.normal.getY(i) < 0, 'flipped edge')
  }
})
