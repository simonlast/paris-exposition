import * as T from 'three'
import { plantTextures } from './plantAtlas.ts'
import { loadTrees } from './trees.ts'
import { barkMaterial } from './treeMaterial.ts'
import { dug, plantGardens, topiary } from './gardens.ts'
import { opens } from './opening.ts'
import { treeFeet } from './treeFeet.ts'
import { growLimbs } from './limbs.ts'
import { leafArea, speciesOf } from './crownNumbers.ts'
import { blockWithShare, coverOf, growth, showGrowth } from './neighbours.ts'
import { crowdingBeside } from './crowdingBeside.ts'
import { limbsOf, plantCrowns } from './treeCrown.ts'

/**
 * The trees as they were grown. `limbs` ends when workers have made their wood. A file that leaves it out
 * has it in `whole`, for a page to which nobody brings it.
 */
export async function grownTrees(url = new URL('./trees.bin', import.meta.url).href, whole?: string) {
  const trees = await loadTrees(url)
  return { trees, limbs: growLimbs(trees, limbsOf, whole) }
}

export async function foliageTexture(growing = grownTrees()) {
  const [plants, grown] = await Promise.all([plantTextures(), growing])
  return { plants, ...grown }
}
export type FoliageTextures = Awaited<ReturnType<typeof foliageTexture>>
export type Planting = {
  x: number
  z: number
  height: number
  angle: number
  width: number
  garden?: boolean
  lean?: number
  // The outline is fitted to a photograph and must not vary.
  exact?: boolean
  // Sheared into a wall that runs along the local x axis.
  wall?: boolean
  // A thin crown of feathered leaves.
  airy?: boolean
  // Tall, loose and forked, with small leaves.
  elm?: boolean
  cedar?: boolean
  // A yew cut into a column, see `cone` in gardens.ts.
  clipped?: boolean
  // A small feathery conifer, see `conifer` in gardens.ts.
  fir?: boolean
  // A young poplar with boughs nearly to the ground, see `poplar` in gardens.ts.
  poplar?: boolean
  // The forked chestnut of the architects' club, grown limb by limb from A45607S.
  forked?: boolean
  // A chestnut traced limb by limb, in tools/plants/tracedTrees.mjs: before Monaco the left and
  // the right one of the front and the one by the fountain (A45403, A46149), and the one that
  // hangs in beside the Spanish pavilion (A45638S). The last is the elm of the garden of the
  // birds (A45409S), and then the three before the court of Provence (A46192S) and the
  // one before the Greek house (A45553). The young one stands before the house of Alsace (A48012),
  // the old one before the Alsatian oratory (A47139). Such a form faces true north.
  traced?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10
  // A chestnut with room around it: a closed dome of round heads (A46137S).
  round?: boolean
  // A narrower chestnut in a closed row, built of upright tufts with dark between them (A45409S).
  tufted?: boolean
  // Limbed up, so its leaves begin at two fifths of its height: where a photograph taken from
  // beside the trunk shows no leaf, and for young trees by a walk.
  high?: boolean
  // Its local x (0) or -x (1) points to a street some 6 m above its foot. The boughs over the
  // footway are cut to walk under.
  street?: 0 | 1
  // A photograph shows its boughs over the house beside it, so nobody cuts it back.
  seen?: boolean
  // Stands in trodden gravel, without a ring of earth round its foot.
  bare?: boolean
  // Height of the crown's foot over a trunk modelled elsewhere.
  lift?: number
  // Inside closed canopy, where other crowns hide most of this one.
  within?: boolean | number
}
/** From this width down a chestnut is of a slim form, which is so much narrower as grown. */
const slim = 0.58,
  asSlim = 1.43
// A row is one species. Chestnuts line the Cours-la-Reine and the
// esplanade (A45403, A45415, A45677). Elms stand along the south quay.
export const treeForm = ({
  x,
  z,
  angle,
  wall,
  airy,
  cedar,
  clipped,
  fir,
  elm,
  poplar,
  forked,
  round,
  tufted,
  traced,
  high,
  street,
  width = 1,
}: Pick<
  Planting,
  | 'x'
  | 'z'
  | 'angle'
  | 'wall'
  | 'airy'
  | 'cedar'
  | 'clipped'
  | 'fir'
  | 'elm'
  | 'poplar'
  | 'forked'
  | 'round'
  | 'tufted'
  | 'traced'
  | 'high'
  | 'street'
> & { width?: number }) => {
  if (street !== undefined) return (elm ? 23 : 25) + street
  // The tufted chestnut has the number after the elm.
  if (traced === 9) return 27
  if (traced === 10) return 30
  if (traced !== undefined) return 11 + traced + Number(traced > 4)
  if (high) return 21 + T.MathUtils.euclideanModulo(Math.floor(angle / Math.PI), 2)
  if (forked) return 9
  if (round) return 10
  if (tufted) return 16
  if (poplar) return 8
  if (fir) return 7
  if (clipped) return 6
  if (cedar) return 5
  if (airy) return 4
  if (wall) return 3
  if (elm || (z > 0 && z + 0.1 * x < 75 && Math.abs(x) > 40)) return 2
  // A grown tree pressed that narrow is a column with a mast in it, so slim ones are grown apart.
  return (width < slim ? 28 : 0) + T.MathUtils.euclideanModulo(Math.floor(angle / Math.PI), 2)
}
/** How wide its crown is drawn, as a share of its form as grown. */
export const widthOf = (tree: Planting) => tree.width * ([28, 29].includes(treeForm(tree)) ? asSlim : 1)
// The surveyed heights were read against crowns whose leaves reach 0.89 of
// the nominal height. The grown forms stand 12.9 m, so this keeps every
// registered skyline.
export const treeScale = (height: number) => height / 14.5
// Every tree of the finished scene, without the plants of the gardens, for
// tests/treesClear.mjs.
export const standing: { tree: Planting; form: number; matrix: T.Matrix4 }[] = []
export const treeDepth = (angle: number) => 1 + 0.13 * Math.sin(angle * 5.8)
export function* grove(
  scene: T.Scene,
  { plants, trees: grown }: FoliageTextures,
  trees: Planting[],
  decorate?: (scene: T.Scene, bark: T.MeshStandardMaterial) => void,
) {
  const clock = { value: 0 }
  const bole = barkMaterial(plants.bark, plants.barkSlopes, clock)
  decorate?.(scene, bole)

  const matrixOf = (tree: Planting) => {
    const { x, z, height, angle, lean, wall, forked, traced, lift = 0 } = tree,
      width = widthOf(tree)
    const h = treeScale(height)
    const matrix = new T.Matrix4()
      .makeRotationY(angle)
      .scale(
        new T.Vector3(
          h * width,
          h,
          h * width * (wall || forked || traced !== undefined ? 1 : treeDepth(angle)),
        ),
      )
    if (lean) matrix.premultiply(new T.Matrix4().makeRotationZ(lean))
    return matrix.setPosition(x, lift, z)
  }
  standing.length = 0
  for (const tree of trees) standing.push({ tree, form: treeForm(tree), matrix: matrixOf(tree) })
  // Neighbours share their room. What is clipped keeps the shape it was given, and what was grown
  // for a closed row, or bough by bough from a plate, its leaves.
  const free = standing.filter(
    ({ form, tree }) => grown[form] && !tree.clipped && !tree.fir && !tree.tufted && tree.traced !== 4,
  )
  const forms = grown.map((tree, form) => ({
    ...tree,
    cover: coverOf(tree, leafArea[speciesOf(form)]),
  }))
  const stands = free.map(({ form, matrix }) => ({ matrix, tree: forms[form] }))
  const beside = crowdingBeside(stands)
  // Where nobody else gets a turn, as in some tools, no worker could be heard either.
  let heard = false
  if (beside) setTimeout(() => (heard = true))
  // The sky and geometry tools plant no grown trees.
  yield
  if (grown.length) treeFeet(scene, trees, dug)
  yield
  const showGardens = yield* plantGardens(scene, plants, clock)
  yield
  const until = performance.now() + 2000
  while (heard && beside!.waits() && performance.now() < until) yield
  const left = beside?.told() ?? (yield* growth(stands))
  showGrowth(left)
  yield
  const reachLeaves = plantCrowns(
    scene,
    grown,
    grown.map((_, form) => trees.concat(topiary).filter((t) => treeForm(t) === form)),
    bole,
    clock,
    matrixOf,
    {
      blocks: left.blocks,
      of: new Map(free.map(({ tree }, i) => [tree, blockWithShare(left.of[i], left.share[i])])),
    },
  )
  yield

  let zoom = 0
  return (
    seconds: number,
    eye: T.Vector3,
    frustum: T.Frustum,
    /** How much of the view's height the window shows. The rest makes nothing look smaller. */
    inner = 1,
  ) => {
    clock.value = seconds
    // Judge distance by apparent size, so a long lens or an enlarged
    // plate gets the detail its magnification shows.
    const [, , under, over] = frustum.planes
    const now = opens(under, over, inner)
    // It comes from two slanted planes, so it differs by a hair whenever the eye turns, and
    // then every bed was looked at again.
    if (Math.abs(now - zoom) > 1e-6) zoom = now
    // In pieces only the leaves within reach follow the visitor. All else is right from anywhere.
    showGardens(eye, zoom, frustum)
    reachLeaves(eye, frustum, zoom)
  }
}
