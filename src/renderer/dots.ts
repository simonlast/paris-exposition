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

/** Milliseconds from the begin of a picture until the card is done, for sixty of them a second. */
const enough = 13,
  tooLong = 16
/** So many pictures tell how long they take, and this long nothing is tried again after a bad try. */
const lately = 40,
  caution = 20_000
/**
 * Finds out how many dots there is time for while one moves. More of them are only given when one
 * sets off, as the pictures of another size cost a moment. Fewer come at once.
 */
export function stagesOf() {
  let stage = 0,
    took: number[] = [],
    careful = -Infinity
  const inOrder = () => [...took].sort((a, b) => a - b)
  const to = (next: number) => {
    stage = next
    took = []
  }
  return {
    stage: () => stage,
    /** One sets off, on a page of so many dots of its own and with a screen that has more. */
    setsOff(w: number, h: number, screen: number, now: number) {
      if (took.length < lately || stage === more.length || now < careful) return
      const dots = (stage: number) => ratioFor(w, h, screen, false, stage) ** 2
      const grows = dots(stage + 1) / dots(stage)
      // As if all of the time went into dots, which is more than it can be.
      if (grows > 1.01 && inOrder()[Math.floor(0.9 * took.length)] * grows < enough) to(stage + 1)
    },
    /** A picture drawn in motion took so long. */
    took(ms: number, now: number) {
      took.push(ms)
      if (took.length > lately) took.shift()
      if (!stage || took.length < lately / 2 || inOrder()[took.length >> 1] <= tooLong) return
      to(stage - 1)
      careful = now + caution
    },
  }
}
