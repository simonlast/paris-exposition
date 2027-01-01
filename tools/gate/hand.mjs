// The inputs of a person: uneven, in whole pixels, not in step with the screen. The same seed gives the same hand,
// so two builds are led along the same way. Runs in Node and in a page.
// Each function gives [ms, how far] in the order in which the events come: pixels for a mouse, or a wheel's delta.

export function chance(seed = 7) {
  let last = seed
  return () => (last = (last * 16807) % 2147483647) / 2147483647
}

/** A mouse held down and led sideways, at about so many pixels a second. It speeds up, slows down and turns back. */
export function mouse({ speed, ms = 6000, hz = 125, seed = 7 }) {
  const by = chance(seed)
  const events = []
  let is = 0,
    told = 0
  for (let t = 0; t < ms;) {
    const step = (1000 / hz) * (0.5 + by())
    // Two seconds one way, two the other, with a hand's own slower and quicker waves on it.
    const way = Math.floor(t / 2000) % 2 ? -1 : 1
    is += (way * speed * (1 + 0.35 * Math.sin(t / 110) + 0.25 * Math.sin(t / 47)) * step) / 1000
    t += step
    const pixel = Math.round(is)
    if (pixel !== told) events.push([t, pixel - told])
    told = pixel
  }
  return events
}

/**
 * Two fingers on a trackpad: small steps sixty times a second that begin quickly and run out. It begins upwards, as
 * the wheel does: who stands on the ground can't go down, and pictures at rest would count as late ones.
 */
export function trackpad({ strokes = 5, far = 60, seed = 7 } = {}) {
  const by = chance(seed)
  const events = []
  for (let n = 0, t = 0; n < strokes; n++, t += 250 + 150 * by())
    for (let left = far; left >= 1; left *= 0.88) {
      t += (1000 / 60) * (0.8 + 0.4 * by())
      events.push([t, (n % 2 ? -1 : 1) * Math.round(left)])
    }
  return events
}

/** A mouse's wheel: a few notches close together, then none for a moment. */
export function wheel({ notches = 24, seed = 7 } = {}) {
  const by = chance(seed)
  const events = []
  for (let n = 0, t = 0; n < notches; n++) {
    t += n % 6 ? 35 + 50 * by() : 350
    events.push([t, n < notches / 2 ? 100 : -100])
  }
  return events
}

/**
 * How the view that was shown follows the one that was asked for, both told once for each turn of the screen.
 * `off` is how far apart they were in the worst twentieth of turns, `held` the share of turns in which the hand
 * went on and the view did not or went back, `uneven` how much rougher the steps were than those asked for.
 */
export function follows(asked, shown) {
  const steps = (list) => list.slice(1).map((v, i) => v - list[i])
  const rough = (list) => Math.sqrt(steps(steps(list)).reduce((sum, n) => sum + n * n, 0))
  const a = steps(asked),
    s = steps(shown)
  const apart = asked.map((v, i) => Math.abs(v - shown[i])).sort((x, y) => x - y)
  const moves = a.map((n, i) => [n, s[i]]).filter(([n]) => Math.abs(n) > 0.02)
  return {
    off: apart[Math.floor(0.95 * (apart.length - 1))],
    held: moves.filter(([n, m]) => m * n <= 0).length / (moves.length || 1),
    uneven: rough(shown) / (rough(asked) || 1),
  }
}
