/**
 * How many pictures the page may hand the card ahead of the one it works on. Where the card needs
 * longer for a picture than the page, they queue up to the browser's own limit of five, and each shows
 * where one looked a tenth of a second ago.
 */
export const waiting = 1
/** One turn of a screen, in milliseconds. A card that needs less for a picture has none waiting. */
const aTurn = 1000 / 60
/** How many pictures tell how long the next one takes. */
const some = 5
/** Nobody waits longer than this, in milliseconds, whatever the card says. */
const patience = 200

/** `idle` ends when the card has done all it was handed so far. */
export function inTime(
  idle: () => Promise<unknown> | undefined,
  most: () => number,
  /** Hears how long the card was at work on each picture. It works on one after the other. */
  took?: (ms: number) => void,
  /**
   * So many milliseconds at least a picture lies ready before the card turns to it. Where the card is the slow
   * one, the page begins no sooner than that takes, as each picture shows where one looked when it was begun.
   * Below 0 it begins as soon as there is room.
   */
  ready: () => number = () => -1,
) {
  let under = 0,
    done = 0,
    since: number | undefined,
    next: (() => void) | undefined,
    soon: (() => void) | undefined,
    timer: ReturnType<typeof setTimeout> | undefined,
    // When the card turned to the picture it works on, and what the last ones took it and the page.
    turned = 0,
    card: number[] = [],
    page: number[] = [],
    // What is added to `ready` since a picture came late, and whether the last one was held back.
    wary = 0,
    held = false,
    // Since when that one has been ready.
    lies: number | undefined
  /** From now on more is kept in hand, and with each picture less again. */
  const late = () => void (wary = Math.min(12, wary + 4))
  const ranked = (list: number[]) => [...list].sort((a, b) => a - b)
  /** Until when the next picture can wait, or 0. */
  function until() {
    const least = ready()
    if (least < 0 || !under || under > most() || card.length < some || page.length < some) return 0
    // Sooner rather than later: a card that runs out of work costs more than a picture that waits.
    const long = ranked(card)[1],
      own = ranked(page)[some - 2]
    return long > aTurn + 0.5 ? turned + under * long - own - least - wary : 0
  }
  function goes() {
    clearTimeout(timer)
    const when = until()
    if (!when) return next?.()
    held = true
    // The screen's next turn may come too late to ask.
    timer = setTimeout(() => (next ?? soon)?.(), Math.max(0, when - performance.now()))
  }
  return {
    /** For timing: what is kept in hand beyond `ready`, and how long the next picture still has to wait. */
    told: () => ({ wary, waits: Math.max(0, until() - performance.now()), card, page }),
    /** Whether the next picture has to wait. `time` is that of the frame. */
    full(time: number) {
      const waits = under <= most() && until() > performance.now()
      if (waits) held = true
      if (under <= most() && !waits) since = undefined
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
      if (!go) {
        soon = go
        clearTimeout(timer)
      }
      // Who asked while the card was at work already may have to wait for the right moment only.
      if (go && under <= most()) goes()
    },
    /** Call it after each picture, with the time when the page began it, and with what begins the next one. */
    handed(from?: number, go?: () => void) {
      const begun = performance.now()
      if (from !== undefined) page = [...page, begun - from].slice(-some)
      // The card had nothing to do.
      if (held && !under && begun - done < 3 * aTurn) late()
      lies = held ? begun : undefined
      held = false
      if (!under++) turned = begun
      const over = () => {
        const now = performance.now()
        const long = now - Math.max(begun, done)
        took?.(long)
        card = [...card, long].slice(-some)
        done = turned = now
        under--
        // By a share and with every picture, or a few late ones a second would keep it at its most.
        wary *= 0.98
        // The page hears of it only once its own work is done. So the next one came late if it has just come.
        if (under && lies !== undefined && now - lies < 1) late()
        lies = undefined
        if (under <= most()) goes()
      }
      soon = go
      if (under <= most()) goes()
      // The renderer hands over the last part of a picture once the page's own work is done
      // (`present` in marquetry/gl.ts). Asked before that, the card would count it as finished too early.
      Promise.resolve().then(idle).then(over, over)
    },
  }
}
