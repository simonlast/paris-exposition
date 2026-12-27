import assert from 'node:assert/strict'
import * as T from 'three'
import { britishTrees } from '../src/places/britain/garden.ts'
import { closeCity } from '../src/kit/kit.ts'
import { pomoneTree } from '../src/places/pomone/pomoneSeats.ts'
import { primaveraTrees } from '../src/places/primavera/primaveraSites.ts'

// Each registered tree must keep one shadow and a trunk under its leaves at
// every viewing distance, with the reserved instance slots never exceeded.
export function checkTreeCapacity(scene, advanceTrees) {
  const sites = [pomoneTree, ...britishTrees, ...primaveraTrees]
  const all = new T.Frustum()
  for (const plane of all.planes) plane.constant = 1e4
  const matrix = new T.Matrix4(),
    p = new T.Vector3()
  const trees = scene.children.filter((m) => m.isInstancedMesh && m.name.startsWith('Trees'))
  const near = trees.filter((m) => m.layers.isEnabled(closeCity))
  const stands = (meshes, { x, z }) =>
    meshes.reduce((n, mesh) => {
      for (let i = 0; i < mesh.count / mesh.instanceMatrix.meshPerAttribute; i++) {
        mesh.getMatrixAt(i, matrix)
        p.setFromMatrixPosition(matrix)
        if (Math.abs(p.x - x) < 1e-3 && Math.abs(p.z - z) < 1e-3) n++
      }
      return n
    }, 0)
  // Bunches of leaves are listed one by one: 4096 for each tree, whose place is in the texture.
  const bunches = ({ x, z }) =>
    near
      .filter((m) => m.visible && m.userData.trees && m.geometry.attributes.bunchAt.count >= m.count)
      .flatMap((mesh) => {
        const { data } = mesh.userData.trees.image
        const form = mesh.name.split(' · ')[0]
        return [...mesh.geometry.attributes.bunchAt.array.subarray(0, mesh.count)]
          .filter((v) => {
            matrix.fromArray(data, 24 * Math.floor(v / 4096))
            p.setFromMatrixPosition(matrix)
            return Math.abs(p.x - x) < 1e-3 && Math.abs(p.z - z) < 1e-3
          })
          .map((v) => form + ' ' + v)
      })
  assert.equal(sites.length, 10)
  for (const site of sites)
    assert.ok(
      stands(
        trees.filter((m) => m.castShadow),
        site,
      ) >= 1,
    )
  for (const d of [3, 12, 75, 880]) {
    for (const site of sites) {
      advanceTrees(0, new T.Vector3(site.x + d, 1.62, site.z), all)
      for (const mesh of near)
        assert.ok(mesh.count <= mesh.instanceMatrix.count * mesh.instanceMatrix.meshPerAttribute)
      const where = `at ${d} m from ${site.x},${site.z}`
      const stems = near.filter((m) => m.visible && m.name.endsWith('wood'))
      assert.equal(stands(stems, site), 1, 'a trunk ' + where)
      const leaves = bunches(site)
      assert.ok(leaves.length > 0, 'leaves ' + where)
      assert.equal(new Set(leaves).size, leaves.length, 'leaves twice ' + where)
    }
  }
}
