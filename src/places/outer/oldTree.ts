import * as T from 'three'
import { branchGeometry } from '../../plants/treeGeometry.ts'
import { stems as churchStems } from '../albert/egliseTrees.ts'
import { stems } from './espagnePlan.ts'
import { tall } from '../../world/reims.ts'
import { clubStem } from './clubPlan.ts'
import { outer, outerTrees } from './plan.ts'
import { treeScale } from '../../plants/foliage.ts'

// The old tree that L'Esprit Nouveau was built around, in the bark of the
// other trees. It forks just under the round eye of the roof and is bare below
// it, as both front views of 1925 show. The grown crown stands on the larger limb above the roof, from outerTrees in plan.ts.
export function oldTree(scene: T.Scene, bark: T.MeshStandardMaterial) {
  const { x: X, z: Z } = outer["L'Esprit Nouveau"]
  const { wood, finish } = branchGeometry('core')
  const p = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
  // Widths and leans are measured on plate II-65, with the camera of its comparison.
  wood(
    [
      p(2.66, 0.25, -4.08),
      p(2.64, 1.12, -4.09),
      p(2.65, 1.75, -4.11),
      p(2.61, 2.7, -4.08),
      p(2.63, 3.6, -4.13),
      p(2.59, 4.4, -4.1),
      p(2.5, 5.2, -4.12),
      p(2.45, 5.95, -4.13),
      p(2.47, 6.6, -4.15),
      p(2.48, 7.6, -4.17),
      p(2.66, 8.9, -4.2),
      p(2.87, 10.4, -4.2),
    ],
    [0.42, 0.33, 0.31, 0.305, 0.31, 0.3, 0.265, 0.25, 0.225, 0.205, 0.18, 0.13],
    24,
    true,
  )
  const limb = (points: T.Vector3[], r: number, end = 0.3) =>
    wood(
      points,
      points.map((_, i) => r * (1 - ((1 - end) * i) / (points.length - 1))),
      14,
      true,
    )
  limb(
    [
      p(2.44, 5.7, -4.1),
      p(2.23, 6.25, -4.06),
      p(2.06, 6.8, -4),
      p(1.92, 7.6, -3.94),
      p(1.7, 8.6, -3.85),
      p(1.4, 10, -3.7),
    ],
    0.185,
    0.4,
  )
  // Stubs of lopped shoots, which the plate shows against the white wall.
  for (const [x, y, dx, dy] of [
    [2.32, 5.35, -0.4, 0.14],
    [2.32, 4.36, -0.16, 0.03],
    [2.32, 4.98, -0.14, 0.12],
  ])
    limb([p(x, y, -4.05), p(x + dx * 0.5, y + dy * 0.3, -4), p(x + dx, y + dy, -3.97)], 0.03, 0.6)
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
// Spanish pavilion, the row before the village church, one beside the architects' club and one before
// the mausoleum of Champagne (A47891). Each ends in the bole of its crown, in the same bark, and carries the
// knots that the plates show. The stem beside the club stands in a gap no plate looks into:
// it is only carried down plainly from the crown.
export function clearStems(scene: T.Scene, bark: T.MeshStandardMaterial) {
  stand(scene, bark, 'Stems before the Spanish pavilion', outer.Espagne, stems)
  stand(scene, bark, 'Stems before the village church', outer.Eglise, churchStems)
  stand(scene, bark, 'Stem beside the architects’ club', outer.Club, [clubStem])
  stand(scene, bark, 'Stem before the mausoleum of Champagne', outer.Mausolée, [tall])
}
// How wide the bole of a planted crown is where it leaves its stem, as `rounded` in
// src/plants/treeMaterial.ts draws it. A stem thinner than that wears its crown like a sleeve.
function boleOf(x: number, z: number) {
  const tree = outerTrees.find((t) => t.lift && Math.hypot(t.x - x, t.z - z) < 0.1)
  if (!tree) throw Error(`No crown stands on the stem at ${x.toFixed(2)}, ${z.toFixed(2)}`)
  const h = treeScale(tree.height),
    gx = h * tree.width
  return 0.245 * Math.sqrt(gx * Math.sqrt(gx * h))
}
type Stem = {
  x: number
  z: number
  high: number
  foot: number
  top: number
  knots: readonly (readonly number[])[]
}
function stand(
  scene: T.Scene,
  bark: T.MeshStandardMaterial,
  name: string,
  site: { x: number; z: number; bearing: number },
  stems: readonly Stem[],
) {
  const { x: X, z: Z, bearing } = site
  const position: number[] = [],
    uv: number[] = [],
    leaf: number[] = [],
    index: number[] = []
  const turn = (bearing * Math.PI) / 180
  for (const stem of stems) {
    const { x, z, high, knots } = stem
    const bole = boleOf(
      X + x * Math.cos(turn) - z * Math.sin(turn),
      Z + x * Math.sin(turn) + z * Math.cos(turn),
    )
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
        let r =
          T.MathUtils.lerp(foot, top, t ** 0.8) *
          (1 + 0.035 * Math.sin(3 * a + 2 * y) + 0.02 * Math.sin(5 * a - 3 * y))
        // A stem wider than the bole narrows to it at the last, or it ends in a collar (A47891).
        r *= 1 - (1 - Math.min(1, bole / top)) * T.MathUtils.smoothstep(y, high - 2.4, high - 0.3)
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
