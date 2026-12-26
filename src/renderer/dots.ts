// How many dots the scene is drawn with. A MacBook has 6 million, and the card has no time for all
// of them sixty times a second. But whoever stands still sees every one, and then a picture may take
// longer. So the rest of them come as soon as the eye rests.

/** While one moves: so many at most, and so many to a dot of the page. */
const moving = { dots: 2.4e6, ratio: 1.5 }
/** The same where the card has time to spare. */
const more = [moving, { dots: 3.4e6, ratio: 2 }, { dots: 4.8e6, ratio: 2 }]
/** At rest. As many as a 4K screen has. */
const resting = { dots: 8.3e6, ratio: 3 }
/** After so many milliseconds without a change of the view it counts as resting. */
const calm = 150

/** Dots to a dot of the page, for one that is `w` by `h` on a screen of `screen` dots each. */
export function ratioFor(w: number, h: number, screen: number, rests: boolean, stage = 0) {
  const { dots, ratio } = rests ? resting : (more[stage] ?? resting)
  return Math.min(screen, ratio, Math.sqrt(dots / (w * h)))
}
/**
 * With ?gathers in the address the page always has all dots of the screen. While one moves the scene
 * is drawn with fewer, and the others are gathered from the pictures before (steady.ts).
 */
export const gathers =
  typeof location !== 'undefined' && new URLSearchParams(location.search).has('gathers')
/** The share of the page's dots, each way, that the present picture is drawn with. */
export const drawn = { share: 1 }
export const dotsOf = ({ domElement: { width, height } }: { domElement: HTMLCanvasElement }) => ({
  width: Math.round(width * drawn.share),
  height: Math.round(height * drawn.share),
})
/** How many levels finer pictures are read then, as each picture has only a part of the dots. */
export const finer = (share: number) => (share < 1 ? Math.log2(share) : 0)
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
      const dots = (stage: number) => ratioFor(w, h, screen, false, stage) ** 2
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
