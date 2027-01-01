/**
 * How much of the crisp shadows around a visitor shows (streetShadows in shadow.ts): 1 for all, 0 for
 * none. Around that circle, and so everywhere at 0, the large map of the whole site has the shade. That
 * one was drawn ahead from the finest shapes. The crisp one is drawn here from whatever has come, so
 * as the door opens a tree throws the shadow of a block. So the circle stays shut until its shapes are
 * there, and then opens within half a second. After a leap it shuts again if something there lacks its outline.
 */
export function sunCircle(most = 8000, opens = 500, longest = 60_000) {
  // Since when it is shut, for how many pictures nothing was missing, and since when it opens.
  let shut: number | undefined,
    calm = 0,
    opening: number | undefined
  /** Whether it still changes, so that another picture is wanted. */
  const moves = () => shut !== undefined || opening !== undefined
  return {
    moves,
    /**
     * To be told in every picture. `fresh` is whether nobody looks yet,
     * `ready` whether the large map has all it can show close by, `lacks` whether a crisp shadow
     * would still get finer, and `crude` whether something would throw the shadow of a block. That
     * must never be seen, however long it takes, not even where the large map has nothing yet.
     * While something stands before the scene (`covered`) nobody sees it open, so it does at once.
     */
    share(
      now: number,
      {
        fresh,
        ready,
        lacks,
        crude = false,
        covered = false,
      }: { fresh: boolean; ready: boolean; lacks: boolean; crude?: boolean; covered?: boolean },
    ) {
      if ((fresh && ready) || crude) {
        shut = now
        calm = 0
        opening = undefined
      }
      if (shut !== undefined) {
        calm = lacks || fresh ? 0 : calm + 1
        // It asks anew every few pictures, and between two of those nothing seems to be missing.
        if (calm < (covered ? 2 : 6) && now - shut < (ready ? longest : most)) return 0
        shut = undefined
        opening = now
      }
      if (opening === undefined) return 1
      const share = covered ? 1 : Math.min(1, (now - opening) / opens)
      if (share === 1) opening = undefined
      return share
    },
  }
}
