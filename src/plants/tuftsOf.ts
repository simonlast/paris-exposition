import { raiseNear } from './bedding.ts'
import { cells, type Stretch } from './stretches.ts'
import { leavesOf, packed, shown, standing, tufts } from './tufts.ts'

/** The tufts of a hedge, a step for each width of cells. It takes seconds, so a worker does it (stretches.ts). */
export function tuftsOf({ kind, places, which, dim }: Stretch) {
  const forms = Array.from({ length: 1 + which.reduce((a, b) => Math.max(a, b), 0) }, (_, form) => {
    const { attributes: a, index } = raiseNear(kind, form)
    const three = (from: typeof a.position) =>
      Float32Array.from({ length: 3 * from.count }, (_, i) =>
        from.getComponent(Math.floor(i / 3), i % 3),
      )
    const leaves = leavesOf(
      three(a.position as typeof a.position),
      three(a.normal as typeof a.position),
      (v) => [a.data.getX(v), a.tone.getX(v) ** 2, a.tone.getY(v) ** 2, a.tone.getZ(v) ** 2],
      index!.array,
    )
    // Half as wide as the finest cells is fine enough to begin with, and far fewer than triangles.
    return tufts(leaves, undefined, cells[0] / 1.6)
  })
  const all = standing(forms, places, which, dim)
  const see = shown(all)
  return cells.map((cell) => packed(tufts(all, see, cell)))
}
