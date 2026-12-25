import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { paintedBoard } from '../src/places/bridge/shops/soffitBoard.ts'

test('Leaves, flowers and the pale branch of the ceiling panel stand off its ground, both ways round and at each rail cut', () => {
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
      return -1000 * h.point.y - 17
    }
    const heights = (list) => list.map(([x, y]) => hit(x, y))
    // The dark ground between the forms, then brown leaves, then the paints on top.
    const ground = heights([
      [155, 148],
      [12, 165],
    ])
    const leaves = heights([
      [140, 175],
      [270, 320],
    ])
    const pale = heights([
      [82, 280],
      [116, 160],
      [189, 112],
      [24, 90],
      [165, 340],
      [187, 58],
    ])
    for (const mm of ground) assert.ok(mm < 4, 'ground ' + mm)
    for (const mm of leaves) assert.ok(mm > 8 && mm < 22, 'leaf ' + mm)
    for (const mm of pale) assert.ok(mm > 23 && mm < 38, 'flower ' + mm)
    g.computeBoundingBox()
    assert.ok(
      g.boundingBox.min.x >= -0.5 &&
        g.boundingBox.max.x <= 0.5 &&
        g.boundingBox.min.z >= -0.5 &&
        g.boundingBox.max.z <= 0.5,
    )
    // Every face looks down, and the rail height leaves room for the highest flower.
    assert.ok(g.boundingBox.min.y * 34 > -56)
    for (const shape of [g, g.userData.coarse.shape]) {
      const { position: p, normal: n } = shape.attributes,
        i = shape.index.array
      const [a, b, c] = [0, 1, 2].map(() => new T.Vector3())
      for (let k = 0; k < i.length; k += 3) {
        a.fromBufferAttribute(p, i[k])
        b.fromBufferAttribute(p, i[k + 1]).sub(a)
        c.fromBufferAttribute(p, i[k + 2]).sub(a)
        assert.ok(b.cross(c).y <= 1e-9, 'flipped face')
      }
      for (let k = 0; k < n.count; k++) assert.ok(n.getY(k) < 0, 'flipped edge')
    }
  }
})
