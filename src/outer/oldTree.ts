import * as T from 'three'
import { branchGeometry } from '../treeGeometry.ts'
import { stems as churchStems } from '../albert/egliseTrees.ts'
import { stems } from './espagnePlan.ts'
import { clubStem } from './clubPlan.ts'
import { outer, outerTrees } from './plan.ts'
import { treeScale } from '../foliage.ts'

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

// The clear stems of young trees whose crowns start higher than a grown tree's: two before the
// Spanish pavilion, the row before the village church and one beside the architects' club. Each ends in the bole of its crown, in the same bark, and carries the
// knots that both plates show. The stem beside the club stands in a gap no plate looks into:
// it is only carried down plainly from the crown.
export function clearStems(scene: T.Scene, bark: T.MeshStandardMaterial) {
  stand(scene, bark, 'Stems before the Spanish pavilion', outer.Espagne, stems)
  stand(scene, bark, 'Stems before the village church', outer.Eglise, churchStems)
  stand(scene, bark, 'Stem beside the architects’ club', outer.Club, [clubStem])
}
// How wide the bole of a planted crown is where it leaves its stem, as `rounded` in
// src/treeMaterial.ts draws it. A stem thinner than that wears its crown like a sleeve.
function boleOf(x: number, z: number) {
  const tree = outerTrees.find((t) => t.lift && Math.hypot(t.x - x, t.z - z) < 0.1)
  if (!tree) throw Error(`No crown stands on the stem at ${x.toFixed(2)}, ${z.toFixed(2)}`)
  const h = treeScale(tree.height),
    gx = h * tree.width
  return 0.245 * Math.sqrt(gx * Math.sqrt(gx * h))
}
type Stem = { x: number; z: number; high: number; foot: number; top: number; knots: readonly (readonly number[])[] }
function stand(scene: T.Scene, bark: T.MeshStandardMaterial, name: string, site: { x: number; z: number; bearing: number }, stems: readonly Stem[]) {
  const { x: X, z: Z, bearing } = site
  const position: number[] = [],
    uv: number[] = [],
    leaf: number[] = [],
    index: number[] = []
  const turn = (bearing * Math.PI) / 180
  for (const stem of stems) {
    const { x, z, high, knots } = stem
    const bole = boleOf(X + x * Math.cos(turn) - z * Math.sin(turn), Z + x * Math.sin(turn) + z * Math.cos(turn))
    const top = Math.max(stem.top, bole),
      foot = Math.max(stem.foot, 1.12 * top)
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
        position.push(cx + r * Math.cos(a), y, cz + r * Math.sin(a))
        uv.push(i / sides, y / (2 * Math.PI * foot))
        leaf.push(0.3 + 0.2 * Math.min(1, Math.max(0, y)), 0, 0, 0.96)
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
  mesh.name = name
  mesh.setMatrixAt(0, new T.Matrix4().makeRotationY((-bearing * Math.PI) / 180).setPosition(X, 0, Z))
  mesh.castShadow = mesh.receiveShadow = true
  mesh.userData.customFinish = true
  scene.add(mesh)
}
