import assert from 'node:assert/strict'
import * as T from 'three'

// Query every joint once on the actual seeded district. Each 10 m square
// is covered from its centre at y=6. Height and tilt can only reduce the
// number of joints selected by a 10 m or 16 m horizontal disk.
// Staggered terminal shoots can be in a different cell from a nearby
// permanent spray. Visit all cells touching their woody support.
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
      const box = mesh.geometry.boundingBox.clone().applyMatrix4(matrix)
      for (let x = cell(box.min.x); x <= cell(box.max.x); x += 10)
        for (let z = cell(box.min.z); z <= cell(box.max.z); z += 10)
          cells.set(x + ',' + z, new T.Vector3(x, 6, z))
      for (const root of roots) {
        p.copy(root).applyMatrix4(matrix)
        assert.ok((p.y - 6) ** 2 + 2 * 5 ** 2 < 10 ** 2, 'Tree exceeds census height')
        reach = Math.max(reach, Math.hypot(p.x - matrix.elements[12], p.z - matrix.elements[14]))
        expected++
      }
    }
  }
  assert.ok(reach + 16 < 24, 'Tree root cull could hide a nearby shoot')
  let expectedTips = 0
  // One root per fine woody fork, using the same first ring mark as
  // treeShoots.test. The full instancing capacity equals the site count.
  for (const mesh of scene.children) {
    const attrs = mesh.geometry?.attributes
    if (!mesh.isInstancedMesh || !attrs?.bend || attrs.fromStem || mesh.material.defines?.DETAILS)
      continue
    const { bend, position, uv } = attrs
    for (let i = 0; i < bend.count; i++) {
      if (!bend.getX(i) && !bend.getY(i) && !bend.getZ(i)) continue
      if (
        uv.getX(i) > 0.5 &&
        uv.getX(i) < 0.52 &&
        uv.getY(i) < 0.02 &&
        position.getY(i) - bend.getY(i) < 6.4
      )
        expectedTips += mesh.instanceMatrix.count
    }
  }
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
  assert.equal(terminals, expectedTips, 'Fine woody fork and terminal census disagree')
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
