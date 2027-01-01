// Whoever jumps comes to a place whose shade and nearest shapes are still on their way for a third of a second. The
// last picture stays before the scene until they are there, and then gives way softly.

/** From so many metres on nothing of a place was in the picture before. */
const leap = 20
/** So many milliseconds it stays at most, whatever is missing by then. */
const longest = 600

type Place = { x: number; y: number; z: number }
export const isLeap = (from: Place | undefined, to: Place) =>
  !!from && Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z) >= leap

/** Where the last picture is copied to, and how it goes away. */
export type Over = { take(then: (is: boolean) => void): void; go(): void; drop(): void }

/** `over` stands before the scene. */
export function lastPicture(over: Over, now = () => performance.now()) {
  let since: number | undefined
  let late: ReturnType<typeof setTimeout> | undefined
  const end = (how: 'go' | 'drop') => {
    if (since === undefined) return
    since = undefined
    clearTimeout(late)
    over[how]()
  }
  return {
    holds: () => since !== undefined,
    /** To be called in the same breath in which the picture of the old place was drawn. */
    stay() {
      if (since !== undefined) return
      since = now()
      over.take((is) => void (is || end('drop')))
      // Nobody may be drawing any more by then.
      late = setTimeout(() => end('go'), longest)
    },
    /** Another picture of the new place is there, `complete` or not. */
    drawn(complete: boolean) {
      if (since !== undefined && (complete || now() - since >= longest)) end('go')
    },
    /** Something else is shown. */
    drop: () => end('drop'),
  }
}
