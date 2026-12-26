// How many dots the scene is drawn with. A MacBook has 6 million, and the card has no time for all
// of them sixty times a second. But whoever stands still sees every one, and then a picture may take
// longer. So the rest of them come as soon as the eye rests.

/** While one moves: so many at most, and so many to a dot of the page. */
const moving = { dots: 2.4e6, ratio: 1.5 }
/** At rest. As many as a 4K screen has. */
const resting = { dots: 8.3e6, ratio: 3 }
/** After so many milliseconds without a change of the view it counts as resting. */
const calm = 150

/** Dots to a dot of the page, for one that is `w` by `h` on a screen of `screen` dots each. */
export function ratioFor(w: number, h: number, screen: number, rests: boolean) {
  const { dots, ratio } = rests ? resting : moving
  return Math.min(screen, ratio, Math.sqrt(dots / (w * h)))
}
/** Follows an eye by its numbers, once a picture. Tells whether it rests, and whether it soon may. */
export function restOf() {
  let last = '',
    since = 0
  return (eye: (number | string | undefined)[], now: number) => {
    const text = eye.join()
    if (text !== last) since = now
    last = text
    return { rests: now - since >= calm, soon: now - since < calm }
  }
}
