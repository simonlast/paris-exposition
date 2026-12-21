import assert from 'node:assert/strict'
import * as T from 'three'
import { britishTrees } from '../src/britainGarden.ts'
import { pomoneTree } from '../src/pomoneSeats.ts'
import { primaveraTrees } from '../src/primaveraSites.ts'

// Find each independently planted tree by the location of its bole, then
// recover actual shoot anchors from each mesh without using the joint list.
export function checkShootCapacity(scene, advanceTrees) {
  const sites = [pomoneTree, ...britishTrees, ...primaveraTrees]
  const layer = scene.children.filter((m) => m.geometry?.hasAttribute('bend') && m.isInstancedMesh)
  const shoots = layer.filter((m) => m.material.defines?.DETAILS)
  const all = new T.Frustum()
  for (const plane of all.planes) plane.constant = 1e4
  advanceTrees(0, new T.Vector3(), all)
  const key = (p, tip) => ({ tip, root: p.clone() })
  const matrix = new T.Matrix4(),
    p = new T.Vector3(),
    offset = new T.Vector3()
  const capture = () =>
    shoots.flatMap((mesh) => {
      assert.equal(mesh.count, mesh.instanceMatrix.count, 'Every reserved slot must be filled')
      return Array.from({ length: mesh.count }, (_, i) => {
        mesh.getMatrixAt(i, matrix)
        return key(p.setFromMatrixPosition(matrix), mesh.name === 'Terminal leaves')
      })
    })
  const expected = []
  for (const m of layer) {
    if (shoots.includes(m)) continue
    const { bend, uv, fromStem, position } = m.geometry.attributes
    const tip = !fromStem
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, matrix)
      const { x, z } = p.setFromMatrixPosition(matrix)
      if (!sites.some((t) => Math.abs(t.x - x) < 1e-4 && Math.abs(t.z - z) < 1e-4)) continue
      for (let j = 0; j < position.count; j++) {
        offset.fromBufferAttribute(fromStem ?? bend, j)
        if (!offset.lengthSq()) continue
        if (tip) {
          if (!(uv.getX(j) > 0.5 && uv.getX(j) < 0.52 && uv.getY(j) < 0.02)) continue
        } else if (bend.getW(j) || uv.getX(j) % 0.5 > 0.2 || uv.getY(j) % 0.5 > 0.05) continue
        p.fromBufferAttribute(position, j).sub(offset)
        if (tip && p.y >= 6.4) continue
        expected.push(key(p.applyMatrix4(matrix), tip))
      }
    }
  }
  assert.equal(sites.length, 10)
  assert.equal(expected.length, 602)
  const first = capture()
  for (const { root, tip } of first) {
    const i = expected.findIndex((e) => e.tip === tip && e.root.distanceToSquared(root) < 1e-8)
    assert.ok(i >= 0, 'Detached shoot at ' + root.toArray())
    expected.splice(i, 1)
  }
  assert.equal(expected.length, 0)
  for (const d of [12, 75, 880]) {
    advanceTrees(0, new T.Vector3(d, 1.62, d), all)
    assert.deepEqual(capture(), first)
  }
  console.log(
    'Tree joints',
    first.length,
    shoots.map((m) => m.count),
  )
}
