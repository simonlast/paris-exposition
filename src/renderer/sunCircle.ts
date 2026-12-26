/**
 * How much of the crisp shadows around a visitor shows (streetShadows in shadow.ts): 1 for all, 0 for
 * none. Around that circle, and so everywhere at 0, the large map of the whole site has the shade. That
 * one was drawn ahead from the finest shapes. The crisp one is drawn here from whatever has come, so
 * right after a leap a tree throws the shadow of a block. So the circle stays shut until its shapes are
 * there, and then opens within half a second.
 */
export function sunCircle(most = 8000, opens = 500) {
  // Since when it is shut, for how many pictures nothing was missing, and since when it opens.
  let shut: number | undefined,
    calm = 0,
    opening: number | undefined
  /** Whether it still changes, so that another picture is wanted. */
  const moves = () => shut !== undefined || opening !== undefined
  return {
    moves,
    /**
     * To be told in every picture. `fresh` is whether the visitor has just leapt there or nobody looks yet,
     * `ready` whether the large map has all it can show close by, `lacks` whether a crisp shadow
     * would still get finer.
     */
    share(now: number, { fresh, ready, lacks }: { fresh: boolean; ready: boolean; lacks: boolean }) {
      if (fresh && ready) {
        shut = now
        calm = 0
        opening = undefined
      }
      if (shut !== undefined) {
        calm = lacks || fresh ? 0 : calm + 1
        // It asks anew every few pictures, and between two of those nothing seems to be missing.
        if (calm < 6 && now - shut < most) return 0
        shut = undefined
        opening = now
      }
      if (opening === undefined) return 1
      const share = Math.min(1, (now - opening) / opens)
      if (share === 1) opening = undefined
      return share
    },
  }
}
