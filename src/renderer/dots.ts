// How many dots the scene is drawn with. A MacBook has 6 million, and the card has no time for all
// of them sixty times a second. But whoever stands still sees every one, and then a picture may take
// longer. So the rest of them come as soon as the eye rests.

/** While one moves: so many at most, and so many to a dot of the page. */
const moving = { dots: 2.4e6, ratio: 1.5 }
/**
 * The stages: where the card falls behind, as before, and where it has time to spare. In the first the
 * scene is drawn with half as many dots as the picture has. Each holds four samples that lie apart, and
 * the picture is made of these (stretched.ts), which looks finer than half the dots do.
 */
const more = [{ ...moving, drawn: 0.5 }, moving, { dots: 3.4e6, ratio: 2 }, { dots: 4.8e6, ratio: 2 }]
/** Where it begins. */
const usual = 1
/** At rest. As many as a 4K screen has. */
const resting = { dots: 8.3e6, ratio: 3 }
/** After so many milliseconds without a change of the view it counts as resting. */
const calm = 150

/** Dots to a dot of the page, for one that is `w` by `h` on a screen of `screen` dots each. */
export function ratioFor(w: number, h: number, screen: number, rests: boolean, stage = usual) {
  const { dots, ratio } = rests ? resting : (more[stage] ?? resting)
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
/** This long nothing is tried again after a bad try, and twice as long after each further one. */
const caution = 60_000
/**
 * To the first stage it goes only where the card is behind for long, as in a large garden: twice in a
 * row half of all `lately` pictures took more than this. A burst while something loads is not enough.
 */
const behind = 19,
  rounds = 2
/**
 * Whoever has leapt so many metres, or tries all dots again, knows nothing of the place. There the first
 * pictures of a walk decide, if so large a share of them took more than that. In a burst some are quick.
 */
const leap = 15,
  first = 20,
  nearlyAll = 0.7
/**
 * Sooner still where it is plain: of so many in a row all but one took more than `behind`, and without the
 * longest they took so long in the middle. A place that just about holds has some that are quick, or its
 * late ones are hardly so.
 */
const plainly = 8,
  plain = 20.5
/** All dots are tried again so many metres on, or after `caution`. Each time it fails, twice as far. */
const further = 15

/**
 * Finds out how many dots there is time for while one moves. How long the card takes for a picture
 * can't be told while the page works on the next one. So where nearly all pictures come in time it is
 * tried, but only when one sets off, as the pictures of another size cost a moment. Fewer come at once.
 */
export function stagesOf() {
  let stage = usual,
    after: number[] = [],
    bad = 0,
    careful = -Infinity,
    seen = 0,
    slow = 0,
    fell = -1,
    // Whether the first pictures at a place are still to come, and where the last one was.
    fresh = false,
    last: { x: number; z: number } | undefined,
    leapt = false,
    down: { x: number; z: number; now: number } | undefined,
    // Where it had to be fewer, as whoever comes back there needs no slow pictures to find out again.
    known: { x: number; z: number }[] = []
  const near = (x: number, z: number) => (at: { x: number; z: number }) =>
    Math.hypot(x - at.x, z - at.z) < further
  const middle = () => [...after].sort((a, b) => a - b)[after.length >> 1]
  const share = () => after.filter((ms) => ms > late).length / after.length
  const plainlySlow = () => {
    const [, ...rest] = after.slice(-plainly).sort((a, b) => b - a)
    return (
      rest.length === plainly - 1 &&
      rest.at(-1)! > behind &&
      rest.reduce((sum, ms) => sum + ms, 0) > plain * rest.length
    )
  }
  const to = (next: number) => {
    stage = next
    after = []
    seen = slow = 0
  }
  const fall = (x: number, z: number, now: number) => {
    fell = Math.min(3, fell + 1)
    to(0)
    down = { x, z, now }
    if (!known.some(near(x, z))) known.push({ x, z })
  }
  /** Begins to count anew after a leap. One after the other is a fast flight, and that counts on. */
  const goes = (x: number, z: number, now: number) => {
    const far = last ? Math.hypot(x - last.x, z - last.z) : 0
    last = { x, z }
    const again = leapt
    leapt = far > leap
    if (!leapt || again) return
    seen = slow = 0
    fresh = true
    if (known.some(near(x, z))) {
      fell = -1
      return fall(x, z, now)
    }
    // That the last place was slow says nothing of this one.
    if (stage) return
    to(usual)
    fell = -1
  }
  return {
    stage: () => stage,
    /** One sets off from a place, on a page of so many dots of its own and with a screen that has more. */
    setsOff(w: number, h: number, screen: number, now: number, { x, z } = { x: 0, z: 0 }) {
      goes(x, z, now)
      if (after.length < lately || stage === more.length) return
      if (!stage) {
        const { now: since, x: a, z: b } = down!
        const far = Math.hypot(x - a, z - b) > further * 2 ** fell
        if ((far || now - since > caution) && share() <= 0.1) {
          to(usual)
          fresh = true
        }
        return
      }
      if (now < careful || share() > 0.05) return
      const dots = (stage: number) => ratioFor(w, h, screen, false, stage) ** 2
      if (dots(stage + 1) > 1.01 * dots(stage)) to(stage + 1)
    },
    /** A picture drawn in motion from there came so long after the one before. */
    took(ms: number, now: number, { x, z } = { x: 0, z: 0 }) {
      goes(x, z, now)
      after.push(ms)
      if (after.length > lately) after.shift()
      if (!stage) return
      if (stage > usual) {
        if (after.length < soonest || share() <= 0.15) return
        to(stage - 1)
        careful = now + caution * 2 ** bad++
        return
      }
      seen++
      if (fresh && seen >= plainly && seen < first && plainlySlow()) {
        fresh = false
        return fall(x, z, now)
      }
      if (fresh && seen === first) {
        fresh = false
        if (after.slice(-first).filter((ms) => ms > behind).length >= nearlyAll * first)
          return fall(x, z, now)
      }
      if (seen >= lately) {
        seen = 0
        if (middle() <= behind) {
          // It held, so the next slow place is the first again.
          slow = 0
          fell = -1
          if (known.length) known = known.filter((at) => !near(x, z)(at))
          return
        }
        if (++slow < rounds) return
        fall(x, z, now)
      }
    },
  }
}
