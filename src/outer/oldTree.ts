import * as T from 'three'
import { branchGeometry } from '../treeGeometry.ts'
import { outer } from './plan.ts'

// The old tree that L'Esprit Nouveau was built around, in the bark of the
// other trees. It forks just under the round eye of the roof, and its leaves
// begin there. Both front views of 1925 show it. The grown crown stands on the
// larger limb above the roof, from outerTrees in plan.ts.
export function oldTree(scene: T.Scene, bark: T.MeshStandardMaterial) {
  const { x: X, z: Z } = outer["L'Esprit Nouveau"]
  const { wood, finish } = branchGeometry('core')
  const p = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
  wood(
    [
      p(2.66, 0.25, -4.08),
      p(2.65, 1.12, -4.09),
      p(2.67, 1.75, -4.11),
      p(2.62, 2.7, -4.08),
      p(2.65, 3.7, -4.13),
      p(2.61, 4.7, -4.1),
      p(2.64, 5.6, -4.12),
      p(2.68, 6.4, -4.13),
      p(2.79, 7.3, -4.17),
      p(2.86, 8.6, -4.2),
      p(2.87, 10.4, -4.2),
    ],
    [0.33, 0.265, 0.215, 0.2, 0.192, 0.196, 0.19, 0.172, 0.15, 0.16, 0.12],
    20,
    true,
  )
  const limb = (points: T.Vector3[], r: number) =>
    wood(
      points,
      points.map((_, i) => r * (1 - (0.7 * i) / (points.length - 1))),
      12,
      true,
    )
  limb(
    [
      p(2.63, 5.75, -4.1),
      p(2.47, 6.4, -4.05),
      p(2.24, 7.3, -3.98),
      p(1.98, 8.4, -3.88),
      p(1.6, 9.8, -3.7),
    ],
    0.125,
  )
  limb(
    [
      p(2.66, 5.2, -4.13),
      p(2.88, 5.8, -3.97),
      p(3.14, 6.6, -3.8),
      p(3.34, 7.8, -3.7),
      p(3.42, 9.7, -3.65),
    ],
    0.08,
  )
  // Old wood in the shade of its own crown is nearly black in both views.
  const shape = finish()
  const old = new Uint8Array(shape.attributes.position.count * 4)
  for (let i = 0; i < old.length; i += 4) old.set([90, 0, 0, 150], i)
  shape.setAttribute('leaf', new T.BufferAttribute(old, 4, true))
  const trunk = new T.InstancedMesh(shape, bark, 1)
  trunk.name = 'Old tree in the hanging garden'
  trunk.setMatrixAt(0, new T.Matrix4().setPosition(X, 0, Z))
  trunk.castShadow = trunk.receiveShadow = true
  trunk.renderOrder = 1
  trunk.userData.customFinish = true
  scene.add(trunk)
}
