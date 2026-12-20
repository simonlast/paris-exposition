import assert from 'node:assert/strict'
import * as T from 'three'

// Check both the carved rims and the smaller relief above each display.
// Use the actual mirror topology. It must stay fixed as the main eye moves.
export function checkCastTransitions(scene) {
  const grids = new Map()
  const matrix = new T.Matrix4(),
    scale = new T.Vector3()
  for (const mesh of scene.children) {
    const g = mesh.geometry
    if (!g?.attributes.collapse || !(mesh.layers.isEnabled(1) || mesh.layers.isEnabled(2))) continue
    const { position, collapse, target, normal, color } = g.attributes
    if (!grids.has(position)) {
      const mirror = scene.children.find((m) => m !== mesh && m.instanceMatrix === mesh.instanceMatrix)
      assert.ok(mirror && mirror.geometry.attributes.position === position)
      const shared = new Set(mirror.geometry.index.array)
      for (const i of shared) {
        assert.equal(collapse.getX(i), 0)
        assert.equal(collapse.getY(i), 0)
        assert.equal(target.getW(i), 0)
      }
      let stride = 1
      while (stride < position.count && position.getX(stride) > position.getX(stride - 1)) stride++
      const rising = mirror.geometry.index.getX(2) === 3 * stride + 3
      const height = position.count / stride - 1
      assert.ok(Number.isInteger(height) && height > 0)
      const error = new T.Vector3()
      for (let i = 0; i < position.count; i++) {
        if (shared.has(i)) continue
        const x = i % stride,
          y = Math.floor(i / stride)
        const left = 3 * Math.floor(Math.min(x, stride - 2) / 3)
        const lower = 3 * Math.floor(Math.min(y, height - 1) / 3)
        const a = lower * stride + left,
          w = Math.min(3, stride - 1 - left),
          h = Math.min(3, height - lower)
        const u = (x - left) / w,
          v = (y - lower) / h
        const first = u + v <= 1
        const ids = rising
          ? [a, a + w + h * stride, u > v ? a + w : a + h * stride]
          : [first ? a : a + w + h * stride, a + w, a + h * stride]
        const factors = rising
          ? [1 - Math.max(u, v), Math.min(u, v), Math.abs(u - v)]
          : [Math.abs(1 - u - v), first ? u : 1 - v, first ? v : 1 - u]
        assert.ok(ids.every((id) => shared.has(id)))
        const blend = (data, k) =>
          ids.reduce((sum, id, j) => sum + data.getComponent(id, k) * factors[j], 0)
        const dy = blend(position, 1) - position.getY(i),
          dz = blend(position, 2) - position.getZ(i)
        assert.ok(Math.abs(blend(position, 0) - position.getX(i)) < 1e-6)
        assert.ok(Math.hypot(collapse.getX(i) - dy, collapse.getY(i) - dz) < 0.000023)
        assert.ok(target.getW(i) > 0 && Math.abs(blend(color, 0) - target.getW(i)) < 0.004)
        for (let k = 0; k < 3; k++)
          assert.ok(Math.abs(blend(normal, k) - target.getComponent(i, k)) < 0.004)
        error.y = Math.max(error.y, Math.abs(dy))
        error.z = Math.max(error.z, Math.abs(dz))
      }
      // The folded rows remain ordered for the whole transition.
      for (let j = stride; j < position.count; j++) {
        const above = j - stride
        const before = position.getY(above) - position.getY(j)
        const after = before + collapse.getX(above) - collapse.getX(j)
        assert.ok(Math.min(before, after) > 0)
      }

      grids.set(position, error)
    }
    assert.ok(g.attributes.handoff.meshPerAttribute >= mesh.count)
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      scale.setFromMatrixScale(matrix)
      assert.ok(scale.multiply(grids.get(position)).length() > 0.025)
    }
  }
  assert.equal(grids.size, 22)
}
