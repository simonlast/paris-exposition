/**
 * How many pictures the page may hand the card ahead of the one it works on. Where the card needs
 * longer for a picture than the page, they queue up to the browser's own limit of five, and each shows
 * where one looked a tenth of a second ago.
 */
export const waiting = 1
/** One turn of a screen, in milliseconds. Pictures that follow each other sooner would not all be shown. */
const aTurn = 1000 / 60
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
    next: (() => void) | undefined,
    // What to do shortly before the card runs out of work, how long before, and not sooner than when.
    soon: { go: () => void; lead: number; from: number } | undefined,
    timer: ReturnType<typeof setTimeout> | undefined,
    // Since when the card has been at the picture it works on, and how long the last ones took it.
    at = 0,
    lately: number[] = []
  function plan() {
    clearTimeout(timer)
    if (!soon || !under || under > most() || !lately.length) return
    const { go, lead, from } = soon
    const long = [...lately].sort((a, b) => a - b)[lately.length >> 1]
    const when = at + long - lead
    // A card with time to spare keeps to the screen.
    if (when > from - 3) timer = setTimeout(go, Math.max(from, when) - performance.now())
  }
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
    /**
     * Has the next picture begun so long before the card is through with this one. The screen's next turn may
     * only come once it is, and then the card has nothing to do until the page has thought of something. Call it
     * after each picture that took the page from `began` on, or without anything to forget it.
     */
    soon(go?: () => void, began = 0, lead = 0) {
      soon = go && { go, lead, from: began + aTurn }
      plan()
    },
    /** Call it after each picture. */
    handed() {
      const begun = performance.now()
      if (!under++) at = begun
      const over = () => {
        const now = performance.now()
        const long = now - Math.max(begun, done)
        took?.(long)
        lately = [...lately, long].slice(-5)
        done = at = now
        under--
        if (under <= most()) next?.()
        plan()
      }
      // The renderer hands over the last part of a picture once the page's own work is done
      // (`present` in marquetry/gl.ts). Asked before that, the card would count it as finished too early.
      Promise.resolve().then(idle).then(over, over)
    },
  }
}
