import assert from 'node:assert/strict'
import * as T from 'three'

// Check both the carved rims and the smaller relief above each display.
// Use the actual mirror topology. It must stay fixed as the main eye moves.
export function checkCastTransitions(scene) {
  const grids = new Map()
  const panels = []
  const cuts = new Map()
  const finish = new T.Color()
  const checked = new Set()
  const matrix = new T.Matrix4(),
    scale = new T.Vector3()
  for (const mesh of scene.children) {
    const g = mesh.geometry
    if (!g?.attributes.collapse || !(mesh.layers.isEnabled(1) || mesh.layers.isEnabled(2))) continue
    const { position, collapse, target, normal, color } = g.attributes
    assert.equal(color.itemSize, 1)
    assert.equal(color.count, position.count)
    if (!checked.has(mesh.material)) {
      // Both fold inputs are scalar. Reverting to Three's RGB multiply
      // would leave only the red component of the instance colour.
      const shader = { ...T.ShaderLib.standard }
      mesh.material.onBeforeCompile(shader)
      assert.match(shader.vertexShader, /mix\(color\.x,target\.w,weight\)/)
      assert.doesNotMatch(shader.vertexShader, /#include <color_vertex>/)
      checked.add(mesh.material)
    }
    if (position.count === 361 * 227) {
      const mirror = scene.children.find((m) => m !== mesh && m.instanceMatrix === mesh.instanceMatrix)
      const rows = (data, step) => {
        const { start, count } = data.drawRange
        const pitch = (6 * 360) / step
        return [(step * start) / pitch, (step * Math.min(start + count, data.index.count)) / pitch]
      }
      const cut = rows(g, 1)
      assert.deepEqual(rows(mirror.geometry, 2), cut)
      cuts.set(cut.join('-'), (cuts.get(cut.join('-')) ?? 0) + mesh.count)
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix)
        mesh.getColorAt(i, finish)
        scale.setFromMatrixScale(matrix)
        assert.ok(Math.abs(scale.z - 0.52) < 1e-6, 'Cast depth differs by shop')
        assert.ok(Math.abs(scale.y - 1.73) < 1e-6, 'Keep the full height even where cropped')
        panels.push({
          position,
          material: mesh.material,
          color: finish.getHex(),
          x: matrix.elements[12],
          z: matrix.elements[14],
        })
      }
    }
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
      const step = stride === 361 ? 2 : 3
      const rising = mirror.geometry.index.getX(2) === step * stride + step
      const height = position.count / stride - 1
      assert.ok(Number.isInteger(height) && height > 0)
      const error = new T.Vector3()
      for (let i = 0; i < position.count; i++) {
        if (shared.has(i)) continue
        const x = i % stride,
          y = Math.floor(i / stride)
        const left = step * Math.floor(Math.min(x, stride - 2) / step)
        const lower = step * Math.floor(Math.min(y, height - 1) / step)
        const a = lower * stride + left,
          w = Math.min(step, stride - 1 - left),
          h = Math.min(step, height - lower)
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
      // The fold must still hide a real step. L'Acropole's recut panel differs
      // from its coarse copy by 16 mm at most, the other casts by more than 25.
      const least = position.count === 361 * 227 ? 0.012 : 0.025
      assert.ok(scale.multiply(grids.get(position)).length() > least)
    }
  }
  assert.equal(grids.size, 22)
  assert.deepEqual(Object.fromEntries(cuts), { '0-226': 12, '104-226': 2, '34-226': 12, '18-164': 14 })
  // Six pairs on each east face per two blocks, four per west face.
  // The uncertain terminal bands stay bare on both sides of the west row.
  assert.equal(panels.filter((p) => p.x > 0).length, 24)
  assert.equal(panels.filter((p) => p.x < 0).length, 16)
  assert.ok(panels.some((p) => Math.abs(p.z + 24.7) < 0.001 && p.x > 0 && p.x < 10))
  for (const p of panels) {
    assert.equal(p.position, panels[0].position)
    assert.equal(p.material, panels[0].material)
    assert.equal(p.color, panels[0].color)
  }
}
