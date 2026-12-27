// How many dots the scene is drawn with. A MacBook has 6 million, and the card has no time for all
// of them sixty times a second. But whoever stands still sees every one, and then a picture may take
// longer. So the rest of them come as soon as the eye rests.

/** While one moves: so many at first, and so many to a dot of the page at most. */
const moving = { dots: 2.4e6, ratio: 1.5 }
<<<<<<< HEAD
/** The numbers to choose from in motion, by how long the card takes. */
const steps = [1.6e6, 1.9e6, 2.4e6, 3e6, 3.7e6, 4.6e6, 5.9e6, 8.3e6]
const first = steps.indexOf(moving.dots)
=======
/**
 * The stages: where the card falls behind, as before, and where it has time to spare. In the first the
 * scene is drawn with half as many dots as the picture has. Each holds four samples that lie apart, and
 * the picture is made of these (stretched.ts), which looks finer than half the dots do.
 */
const more = [{ ...moving, drawn: 0.5 }, moving, { dots: 3.4e6, ratio: 2 }, { dots: 4.8e6, ratio: 2 }]
/** Where it begins. */
const usual = 1
>>>>>>> 7c9150fff0f98e30992c74f72c0c1669015c7770
/** At rest. As many as a 4K screen has. */
const resting = { dots: 8.3e6, ratio: 3 }
/** After so many milliseconds without a change of the view it counts as resting. */
const calm = 150

/** Dots to a dot of the page, for one that is `w` by `h` on a screen of `screen` dots each. */
<<<<<<< HEAD
export function ratioFor(w: number, h: number, screen: number, rests: boolean, stage = first) {
  const { dots, ratio } = rests
    ? resting
    : { dots: steps[stage], ratio: stage > first ? 2 : moving.ratio }
=======
export function ratioFor(w: number, h: number, screen: number, rests: boolean, stage = usual) {
  const { dots, ratio } = rests ? resting : (more[stage] ?? resting)
>>>>>>> 7c9150fff0f98e30992c74f72c0c1669015c7770
  return Math.min(screen, ratio, Math.sqrt(dots / (w * h)))
}
/** With how many of its dots the scene is drawn for one of the picture's. */
export const drawnAt = (stage: number) => (more[stage] as { drawn?: number })?.drawn ?? 1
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
<<<<<<< HEAD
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
=======
 * To the first stage it goes only where the card is behind for long, as in a large garden: twice in a
 * row half of all `lately` pictures took more than this. A burst while something loads is not enough.
 */
const behind = 19,
  rounds = 2
/** All dots are tried again so many metres on, or after `caution`. Each time it fails, twice as far. */
const further = 15

/**
 * Finds out how many dots there is time for while one moves. How long the card takes for a picture
 * can't be told while the page works on the next one. So where nearly all pictures come in time it is
 * tried, but only when one sets off, as the pictures of another size cost a moment. Fewer come at once.
 */
export function stagesOf() {
  let stage = usual,
>>>>>>> 7c9150fff0f98e30992c74f72c0c1669015c7770
    after: number[] = [],
    took: number[] = [],
    // What the card tells now was still drawn with the number before.
    skips = 0,
    bad = 0,
    careful = -Infinity,
<<<<<<< HEAD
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
=======
    seen = 0,
    slow = 0,
    fell = -1,
    down: { x: number; z: number; now: number } | undefined
  const middle = () => [...after].sort((a, b) => a - b)[after.length >> 1]
  const share = () => after.filter((ms) => ms > late).length / after.length
  const to = (next: number) => {
    stage = next
    after = []
    seen = slow = 0
  }
  return {
    stage: () => stage,
    /** One sets off from a place, on a page of so many dots of its own and with a screen that has more. */
    setsOff(w: number, h: number, screen: number, now: number, { x, z } = { x: 0, z: 0 }) {
      if (after.length < lately || stage === more.length) return
      if (!stage) {
        const { now: since, x: a, z: b } = down!
        const far = Math.hypot(x - a, z - b) > further * 2 ** fell
        if ((far || now - since > caution) && share() <= 0.1) to(usual)
        return
      }
      if (now < careful || share() > 0.05) return
      const dots = (stage: number) => ratioFor(w, h, screen, false, stage) ** 2
      if (dots(stage + 1) > 1.01 * dots(stage)) to(stage + 1)
    },
    /** A picture drawn in motion from there came so long after the one before. */
    took(ms: number, now: number, { x, z } = { x: 0, z: 0 }) {
      after.push(ms)
      if (after.length > lately) after.shift()
      if (!stage || after.length < soonest) return
      if (stage > usual) {
        if (share() <= 0.15) return
        to(stage - 1)
        careful = now + caution * 2 ** bad++
      } else if (++seen >= lately) {
        seen = 0
        if (middle() <= behind) {
          // It held, so the next slow place is the first again.
          slow = 0
          fell = -1
          return
        }
        if (++slow < rounds) return
        fell = Math.min(3, fell + 1)
        to(0)
        down = { x, z, now }
>>>>>>> 7c9150fff0f98e30992c74f72c0c1669015c7770
      }
    },
  }
}
