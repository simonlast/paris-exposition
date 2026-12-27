// How many dots the scene is drawn with. A MacBook has 6 million, and the card has no time for all
// of them sixty times a second. But whoever stands still sees every one, and then a picture may take
// longer. So the rest of them come as soon as the eye rests.

/** While one moves: so many at first, and so many to a dot of the page at most. */
const moving = { dots: 2.4e6, ratio: 1.5 }
/** The numbers to choose from in motion, by how long the card takes. */
const steps = [1.6e6, 1.9e6, 2.4e6, 3e6, 3.7e6, 4.6e6, 5.9e6, 8.3e6]
const first = steps.indexOf(moving.dots)
/** At rest. As many as a 4K screen has. */
const resting = { dots: 8.3e6, ratio: 3 }
/** After so many milliseconds without a change of the view it counts as resting. */
const calm = 150

/** Dots to a dot of the page, for one that is `w` by `h` on a screen of `screen` dots each. */
export function ratioFor(w: number, h: number, screen: number, rests: boolean, stage = first) {
  const { dots, ratio } = rests
    ? resting
    : { dots: steps[stage], ratio: stage > first ? 2 : moving.ratio }
  return Math.min(screen, ratio, Math.sqrt(dots / (w * h)))
}
/**
 * Follows an eye by its numbers, once a picture. Tells whether it rests, and whether it soon may.
 * Whoever `pushes` on doesn't rest, even if a wall holds them.
 */
export function restOf() {
  let last = '',
    since = 0
  return (eye: (number | string | undefined)[], now: number, pushes = false) => {
    const text = eye.join()
    if (text !== last || pushes) since = now
    last = text
    return { rests: now - since >= calm, soon: now - since < calm }
  }
}

/** A picture that comes this many milliseconds after the one before is late, for sixty a second. */
const late = 20
/** So many pictures tell whether there is time to spare, and so few whether there is not. */
const lately = 40,
  soonest = 12
/**
 * With sixty pictures a second each may take the card 16.7 ms. Over `full` it is close to too much.
 * Under `spare` after the next step there is room for it.
 */
const full = 15,
  spare = 13.5
/** How much of the card's time goes by the number of dots, at most. The rest is for shapes. */
const byDots = 0.75
/** A number of dots that was too much isn't tried again for so long, and twice as long each time. */
const caution = 10_000
const middle = (list: number[]) => [...list].sort((a, b) => a - b)[list.length >> 1]
/**
 * Chooses how many dots the scene is drawn with while one moves, by how long the card works on each
 * picture (src/marquetry/clock.ts). A slow machine or a rich view gets fewer, so that it stays
 * smooth, and where there is time to spare one sees more. A card that doesn't tell its time keeps
 * to what it began with.
 */
export function stagesOf() {
  let stage = first,
    after: number[] = [],
    took: number[] = [],
    // What the card tells now was still drawn with the number before.
    skips = 0,
    bad = 0,
    careful = -Infinity,
    tooMany = Infinity
  const to = (next: number) => {
    stage = next
    after = []
    took = []
    skips = 5
  }
  return {
    stage: () => stage,
    /** The card worked so many milliseconds on a picture. */
    worked(ms: number, moves: boolean) {
      if (!moves) skips = 5
      else if (skips) skips--
      else if (took.push(ms) > lately) took.shift()
    },
    /**
     * A picture drawn in motion came so long after the one before. The page has `dots(stage)` of them
     * for each stage: a small one may have no use for more.
     */
    came(ms: number, now: number, dots: (stage: number) => number) {
      if (after.push(ms) > lately) after.shift()
      if (took.length < soonest || after.length < soonest) return
      const share = after.filter((ms) => ms > late).length / after.length
      const card = middle(took)
      if (card > full && share > 0.1 && stage) {
        // As many steps as it takes, for one at a time would leave it slow for long.
        let next = stage - 1
        while (next && card * (1 - byDots * (1 - dots(next) / dots(stage))) > full) next--
        if (dots(next) >= dots(stage)) return
        tooMany = stage
        careful = now + caution * 2 ** Math.min(5, bad++)
        to(next)
        // Where only the page is late, or shows thirty a second at most, more dots don't hold it up.
      } else if (took.length === lately && (share < 0.05 || card < 12) && stage < steps.length - 1) {
        const more = dots(stage + 1) / dots(stage)
        if (more < 1.01 || (stage + 1 >= tooMany && now < careful)) return
        if (card * (1 + byDots * (more - 1)) < spare) to(stage + 1)
      }
    },
  }
}
