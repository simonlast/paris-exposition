import assert from 'node:assert/strict'
import * as T from 'three'
import { britishTrees } from '../src/places/britain/garden.ts'
import { pomoneTree } from '../src/places/pomone/pomoneSeats.ts'
import { primaveraTrees } from '../src/places/primavera/primaveraSites.ts'

// Each registered tree has one trunk and one crown on it, for the visitor, the mirrors and the sun alike,
// wherever the visitor goes.
export function checkTreeCapacity(scene, advanceTrees) {
  const sites = [pomoneTree, ...britishTrees, ...primaveraTrees]
  const all = new T.Frustum()
  for (const plane of all.planes) plane.constant = 1e4
  const matrix = new T.Matrix4(),
    p = new T.Vector3()
  const trees = scene.children.filter((m) => /^Trees \d+ · (wood|leaves)$/.test(m.name))
  const stands = (part, { x, z }) =>
    trees
      .filter((m) => m.name.endsWith(part) && m.castShadow && m.layers.isEnabled(0))
      .flatMap((mesh) =>
        Array.from({ length: mesh.count }, (_, i) => {
          mesh.getMatrixAt(i, matrix)
          p.setFromMatrixPosition(matrix)
          return Math.abs(p.x - x) < 1e-3 && Math.abs(p.z - z) < 1e-3 ? mesh.name.split(' · ')[0] : ''
        }),
      )
      .filter(Boolean)
  assert.equal(sites.length, 10)
  for (const d of [3, 880])
    for (const site of sites) {
      advanceTrees(0, new T.Vector3(site.x + d, 1.62, site.z), all)
      const where = `at ${d} m from ${site.x},${site.z}`
      const [wood, leaves] = [stands('wood', site), stands('leaves', site)]
      assert.equal(wood.length, 1, 'a trunk ' + where)
      assert.deepEqual(leaves, wood, 'its leaves ' + where)
    }
}
