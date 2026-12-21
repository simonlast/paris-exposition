import assert from 'node:assert/strict'
import * as T from 'three'

// Query every joint once on the actual seeded district. Each 10 m square
// is covered from its centre at y=6. Height and tilt can only reduce the
// number of joints selected by a 10 m or 16 m horizontal disk.
// A lower pin always coincides with the root of a permanent spray.
export function checkShootCapacity(scene, advanceTrees) {
  const core = scene.children.filter((m) => m.geometry?.hasAttribute('fromStem'))
  const shoots = scene.children.filter((m) => m.material?.defines?.DETAILS)
  const matrix = new T.Matrix4(),
    p = new T.Vector3()
  const cells = new Map()
  const cell = (x) => Math.floor(x / 10) * 10 + 5
  let reach = 0,
    expected = 0
  for (const mesh of core) {
    const { position, fromStem, bend, uv } = mesh.geometry.attributes
    const roots = []
    for (let i = 0; i < position.count; i++) {
      if (bend.getW(i) || uv.getX(i) % 0.5 > 0.2 || !p.fromBufferAttribute(fromStem, i).lengthSq())
        continue
      roots.push(new T.Vector3().fromBufferAttribute(position, i).sub(p))
    }
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      for (const root of roots) {
        p.copy(root).applyMatrix4(matrix)
        const x = cell(p.x),
          z = cell(p.z)
        assert.ok((p.y - 6) ** 2 + 2 * 5 ** 2 < 10 ** 2, 'Tree exceeds census height')
        cells.set(x + ',' + z, new T.Vector3(x, 6, z))
        reach = Math.max(reach, Math.hypot(p.x - matrix.elements[12], p.z - matrix.elements[14]))
        expected++
      }
    }
  }
  assert.ok(reach + 16 < 24, 'Tree root cull could hide a nearby shoot')
  const all = new T.Frustum()
  for (const plane of all.planes) plane.constant = 1e4
  const peaks = shoots.map(() => 0),
    counts = shoots.map(() => new Map())
  // Every eye is within sqrt(2) m of a 2 m grid point. Grow the query
  // disk by that much to cover all eye positions between samples.
  let total = 0,
    terminals = 0
  for (const eye of cells.values()) {
    advanceTrees(0, eye, all)
    shoots.forEach((mesh, k) => {
      const terminal = mesh.material.defines.TERMINAL
      const r = (terminal ? 10 : 16) + Math.SQRT2
      const c = counts[k]
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix)
        const { x, z } = p.setFromMatrixPosition(matrix)
        if (cell(x) !== eye.x || cell(z) !== eye.z) continue
        if (terminal) terminals++
        else total++
        for (let u = Math.ceil((x - r) / 2); u <= (x + r) / 2; u++) {
          const dz = Math.sqrt(r * r - (x - 2 * u) ** 2)
          for (let v = Math.ceil((z - dz) / 2); v <= (z + dz) / 2; v++) {
            const key = u + ',' + v
            const n = (c.get(key) ?? 0) + 1
            c.set(key, n)
            peaks[k] = Math.max(peaks[k], n)
          }
        }
      }
    })
  }
  assert.ok(expected > 0 && terminals > 0 && shoots.length)
  assert.equal(total, expected, 'Permanent spray and shoot census disagree')
  shoots.forEach((m, i) =>
    assert.ok(peaks[i] <= m.instanceMatrix.count, 'Potential shoot overflow ' + peaks[i]),
  )
  console.log(
    'Tree joints',
    total,
    'terminal',
    terminals,
    'peak bounds',
    peaks,
    'maximum reach',
    reach.toFixed(3),
  )
}
