/**
 * How many pictures the page may hand the card ahead of the one it works on. Where the card needs
 * longer for a picture than the page, they queue up to the browser's own limit of five, and each shows
 * where one looked a tenth of a second ago.
 */
export const waiting = 1
/** Nobody waits longer than this, in milliseconds, whatever the card says. */
const patience = 200

/** `idle` ends when the card has done all it was handed so far. */
export function inTime(
  idle: () => Promise<unknown> | undefined,
  most: () => number,
  /** Hears how long the card was at work on each picture. It works on one after the other. */
  took?: (ms: number) => void,
) {
  let under = 0,
    done = 0,
    since: number | undefined,
    next: (() => void) | undefined
  return {
    /** Whether the next picture has to wait. `time` is that of the frame. */
    full(time: number) {
      if (under <= most()) since = undefined
      else {
        since ??= time
        if (time - since < patience) return true
        since = undefined
      }
      return false
    },
    /** What to do as soon as there is room. Waiting for the screen's next turn would leave the card idle. */
    then(go: (() => void) | undefined) {
      next = go
    },
    /** Call it after each picture. */
    handed() {
      under++
      const begun = performance.now()
      const over = () => {
        const now = performance.now()
        took?.(now - Math.max(begun, done))
        done = now
        under--
        if (under <= most()) next?.()
      }
      // The renderer hands over the last part of a picture once the page's own work is done
      // (`present` in marquetry/gl.ts). Asked before that, the card would count it as finished too early.
      Promise.resolve().then(idle).then(over, over)
    },
  }
}
