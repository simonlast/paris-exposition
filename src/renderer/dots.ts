// How many dots the scene is drawn with. A MacBook has 6 million, and the card has no time for all
// of them sixty times a second. But whoever stands still sees every one, and then a picture may take
// longer. So the rest of them come as soon as the eye rests.

/**
 * While one moves: so many dots of the picture at most, and so many to a dot of the page. The scene
 * is `drawn` with fewer. Each of those holds four samples that lie apart, and the picture is made of
 * these (stretched.ts), so it is as fine as one with half as many again that is stretched afterwards.
 */
const moving = { dots: 3.4e6, ratio: 1.8, drawn: 1.6e6 }
/** The same where the card has time to spare. */
const more = [moving, { dots: 4.8e6, ratio: 2, drawn: 2.4e6 }, { dots: 4.8e6, ratio: 2, drawn: 3.4e6 }]
/** At rest. As many as a 4K screen has. */
const resting = { dots: 8.3e6, ratio: 3, drawn: 8.3e6 }
/** After so many milliseconds without a change of the view it counts as resting. */
const calm = 150

/** Dots to a dot of the page, for one that is `w` by `h` on a screen of `screen` dots each. */
export function ratioFor(w: number, h: number, screen: number, rests: boolean, stage = 0) {
  const { dots, ratio } = rests ? resting : (more[stage] ?? resting)
  return Math.min(screen, ratio, Math.sqrt(dots / (w * h)))
}
/** The same for the scene: with how many of its dots it is drawn for one of the picture's. */
export function drawnFor(w: number, h: number, screen: number, rests: boolean, stage = 0) {
  const { dots, ratio, drawn } = rests ? resting : (more[stage] ?? resting)
  const most = Math.min(ratio * ratio * (drawn / dots), drawn / (w * h))
  return Math.min(1, most / ratioFor(w, h, screen, rests, stage) ** 2)
}
/**
 * How large the picture counts as for what it mirrors, along each side. A mirror has one look at a
 * dot and is blurred by its ripples, so it gains nothing from a picture that is only laid out larger.
 */
export const mirroredAs = { value: 1 }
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
 * Finds out how many dots there is time for while one moves. How long the card takes for a picture
 * can't be told while the page works on the next one. So where nearly all pictures come in time it is
 * tried, but only when one sets off, as the pictures of another size cost a moment. Fewer come at once.
 */
export function stagesOf() {
  let stage = 0,
    after: number[] = [],
    bad = 0,
    careful = -Infinity
  const share = () => after.filter((ms) => ms > late).length / after.length
  const to = (next: number) => {
    stage = next
    after = []
  }
  return {
    stage: () => stage,
    /** One sets off, on a page of so many dots of its own and with a screen that has more. */
    setsOff(w: number, h: number, screen: number, now: number) {
      if (after.length < lately || stage === more.length || now < careful || share() > 0.05) return
      const dots = (stage: number) =>
        ratioFor(w, h, screen, false, stage) ** 2 * drawnFor(w, h, screen, false, stage)
      if (dots(stage + 1) > 1.01 * dots(stage)) to(stage + 1)
    },
    /** A picture drawn in motion came so long after the one before. */
    took(ms: number, now: number) {
      after.push(ms)
      if (after.length > lately) after.shift()
      if (!stage || after.length < soonest || share() <= 0.15) return
      to(stage - 1)
      careful = now + caution * 2 ** bad++
    },
  }
}
