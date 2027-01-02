/**
 * What a picture that is kept still waits for. It asks for shapes only as it is drawn, so it has to hear of each
 * what became of it. What has come is news: drawn again the picture is finer. What was given up, for want of room
 * or as it waited too long behind others, is news as well, or the picture would wait for what nobody fetches any
 * more. And what nobody fetches at all, as it was turned down at once, is not waited for.
 */
export function missesOf(news: () => void) {
  const waits = new Set<number>()
  return {
    /** A step that is missing in the picture. `state` is 0 if nobody fetches it (`state`, store.ts). */
    miss(step: number, here: boolean, state: number) {
      if (here) news()
      else if (state) waits.add(step)
    },
    /** A step has another state now: 0 if nobody fetches it, 1 if it is on its way, and more once it is there. */
    turned(step: number, state: number) {
      if (state !== 1 && waits.delete(step)) news()
    },
    clear: () => waits.clear(),
    /** How many are on their way. */
    many: () => waits.size,
  }
}
