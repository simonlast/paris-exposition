import type * as T from 'three'

/**
 * A mirror is often a narrow strip of a view, or a few panes in one picture. What stands outside all of
 * its windows need not go to the card.
 */

/**
 * The sides that cut through a box, for each window that it stands in. None at all if one window has it
 * whole, and nothing if it stands in no window.
 */
export function cutsOf({ min, max }: T.Box3, windows: readonly T.Frustum[]) {
  const cuts: T.Plane[][] = []
  for (const { planes } of windows) {
    let out = false
    const cut = planes.filter(({ normal: { x, y, z }, constant }) => {
      const far = (x > 0 ? max.x : min.x) * x + (y > 0 ? max.y : min.y) * y + (z > 0 ? max.z : min.z) * z
      const near =
        (x > 0 ? min.x : max.x) * x + (y > 0 ? min.y : max.y) * y + (z > 0 ? min.z : max.z) * z
      out ||= far + constant < 0
      return near + constant < 0
    })
    if (out) continue
    if (!cut.length) return cut as never[]
    cuts.push(cut)
  }
  return cuts.length ? cuts : undefined
}

/** Whether a ball, four numbers of a list, shows between the sides of any window. */
export const between = (balls: ArrayLike<number>, at: number, cuts: readonly T.Plane[][]) =>
  cuts.some((cut) =>
    cut.every(
      ({ normal: { x, y, z }, constant }) =>
        x * balls[at] + y * balls[at + 1] + z * balls[at + 2] + constant > -balls[at + 3],
    ),
  )
