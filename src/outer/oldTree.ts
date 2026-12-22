import * as T from 'three'
import { branchGeometry } from '../treeGeometry.ts'
import { stems } from './espagnePlan.ts'
import { outer } from './plan.ts'
import { forked, terrace } from './clubPlan.ts'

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
  const tone = shape.getAttribute('color')
  for (let i = 0; i < tone.count; i++)
    tone.setXYZ(i, 0.09 * tone.getX(i), 0.083 * tone.getY(i), 0.076 * tone.getZ(i))
  const trunk = new T.InstancedMesh(shape, bark, 1)
  trunk.name = 'Old tree in the hanging garden'
  trunk.setMatrixAt(0, new T.Matrix4().setPosition(X, 0, Z))
  trunk.castShadow = trunk.receiveShadow = true
  trunk.renderOrder = 1
  trunk.userData.customFinish = true
  scene.add(trunk)
}

// The tree on the terrace of the architects' club. It leans to the left from its foot and
// parts at 2.5 m into a crooked limb and an upright one. Read off A45607S in the plane of
// its trunk.
export function forkedTree(scene: T.Scene, bark: T.MeshStandardMaterial) {
  const { x: X, z: Z, bearing } = outer.Club
  const { wood, finish } = branchGeometry('core')
  const p = (x: number, y: number, z: number) => new T.Vector3(x, terrace + y, forked.z + z)
  wood(
    [p(5.74, -0.05, 0), p(5.68, 0.25, 0), p(5.59, 0.88, 0.02), p(5.5, 1.45, 0.02), p(5.39, 2.03, 0), p(5.18, 2.46, 0), p(4.97, 2.62, 0.02), p(4.55, 2.98, 0.05), p(4.06, 3.44, 0.06), p(3.62, 3.86, 0.02), p(3.25, 4.28, -0.02), p(2.95, 4.8, -0.04), p(2.9, 5.31, -0.02), p(3.05, 5.75, 0), p(3.06, 6.4, 0)],
    [0.24, 0.185, 0.16, 0.152, 0.165, 0.15, 0.118, 0.108, 0.1, 0.092, 0.086, 0.08, 0.074, 0.07, 0.05],
    18,
    true,
  )
  const limb = (points: T.Vector3[], r: number) =>
    wood(points, points.map((_, i) => r * (1 - (0.6 * i) / (points.length - 1))), 12, true)
  limb([p(5.36, 2.1, 0), p(5.29, 2.75, -0.05), p(5.2, 3.3, -0.09), p(5.14, 3.75, -0.08), p(5.25, 4.3, -0.05), p(5.22, 4.75, 0), p(5.08, 5.2, 0.02), p(5.03, 5.6, 0.03)], 0.098)
  limb([p(3.55, 3.94, 0), p(3.1, 4.12, 0.04), p(2.6, 4.22, 0.08), p(2.28, 4.45, 0.1), p(2.2, 5, 0.1)], 0.07)
  limb([p(2.55, 4.22, 0.08), p(1.9, 4.2, 0.3), p(1.3, 4.3, 0.46), p(0.95, 4.55, 0.5), p(0.9, 5, 0.5)], 0.045)
  limb([p(2.92, 5.0, 0), p(3.3, 5.45, -0.2), p(3.55, 6, -0.35)], 0.035)
  limb([p(5.2, 4.8, 0), p(5.55, 5.2, 0.2), p(5.95, 5.6, 0.42), p(6.05, 6.1, 0.45)], 0.05)
  const shape = finish()
  const tone = shape.getAttribute('color')
  for (let i = 0; i < tone.count; i++)
    tone.setXYZ(i, 0.18 * tone.getX(i), 0.165 * tone.getY(i), 0.145 * tone.getZ(i))
  const trunk = new T.InstancedMesh(shape, bark, 1)
  trunk.name = 'Forked tree on the terrace of the club'
  trunk.setMatrixAt(0, new T.Matrix4().makeRotationY((-bearing * Math.PI) / 180).setPosition(X, 0, Z))
  trunk.castShadow = trunk.receiveShadow = true
  trunk.renderOrder = 1
  trunk.userData.customFinish = true
  scene.add(trunk)
}

// The clear stems of the two trees before the Spanish pavilion, whose crowns start higher
// than a grown tree's. Each ends in the bole of its crown, in the same bark, and carries the
// knots that both plates show.
export function clearStems(scene: T.Scene, bark: T.MeshStandardMaterial) {
  const { x: X, z: Z, bearing } = outer.Espagne
  const position: number[] = [],
    uv: number[] = [],
    leaf: number[] = [],
    index: number[] = []
  for (const { x, z, high, foot, top, knots } of stems) {
    const sides = 28,
      rows = Math.round(high / 0.05),
      start = position.length / 3
    for (let j = 0; j <= rows; j++) {
      const t = j / rows,
        y = -0.05 + (high + 0.05) * t
      // Out of true by a finger's width, and straight again where the crown begins.
      const sway = 0.3 * foot * Math.sin(Math.PI * t)
      const [cx, cz] = [x + sway * Math.sin(5 * t + foot * 20), z + sway * Math.cos(4 * t + foot * 9)]
      for (let i = 0; i <= sides; i++) {
        const a = (2 * Math.PI * (i % sides)) / sides
        let r = T.MathUtils.lerp(foot, top, t ** 0.8) * (1 + 0.035 * Math.sin(3 * a + 2 * y) + 0.02 * Math.sin(5 * a - 3 * y))
        r *= 1 + Math.exp(-Math.max(0, y) * 9) * (0.3 + 0.3 * Math.max(0, Math.sin(3 * a + 0.9)))
        for (const [h, side, size] of knots) {
          const d = Math.hypot((y - h) / 0.07, 1.5 * Math.sin((a - side) / 2) * 2)
          const ring = Math.exp(-(((y - h) / 0.05) ** 2))
          r += size * (Math.exp(-d * d) + 0.35 * ring)
        }
        if (j === rows) r *= 0.9
        position.push(cx + r * Math.cos(a), y, cz + r * Math.sin(a))
        uv.push(i / sides, y / (2 * Math.PI * foot))
        leaf.push(0.3 + 0.2 * Math.min(1, Math.max(0, y)), 0, 0, 0.66)
        if (j && i) {
          const q = start + j * (sides + 1) + i
          index.push(q - sides - 2, q - 1, q - sides - 1, q - sides - 1, q - 1, q)
        }
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('leaf', new T.Float32BufferAttribute(leaf, 4))
  g.setIndex(index)
  g.computeVertexNormals()
  const mesh = new T.InstancedMesh(g, bark, 1)
  mesh.name = 'Stems before the Spanish pavilion'
  mesh.setMatrixAt(0, new T.Matrix4().makeRotationY((-bearing * Math.PI) / 180).setPosition(X, 0, Z))
  mesh.castShadow = mesh.receiveShadow = true
  mesh.userData.customFinish = true
  scene.add(mesh)
}
