// So often in a row in any case.
const often = 6

/**
 * When a picture that is kept, such as the map of the sun, is drawn again because finer shapes have come.
 *
 * With a full store what comes for one part of a scene may push out that of another, and to draw for it brings
 * the next. So there it is done ever more seldom, the longer it goes on. All of that belongs to the place where
 * it happened: whoever leaps sees another map, drawn from the little that was there, and what comes next is
 * what it lacks. A wall would stand in the shade of its own rough shape until then.
 */
export function renewals() {
  let last = 0,
    // How often in a row, each time soon after the one before.
    row = 0
  return {
    /** How long ago the last one was. */
    since: (now: number) => now - last,
    /** Whether it may be drawn again now, if one shall come after `pause` at the soonest. `holes` can't wait longer. */
    due(now: number, pause: number, crowded: boolean, holes = false) {
      const least = holes || !crowded ? pause : pause * 2 ** Math.min(8, Math.max(0, row - often))
      if (now - last < least) return false
      row = now - last > 4 * least || !crowded ? 1 : row + 1
      last = now
      return true
    },
    /** Whether the next one comes as soon as it may, and not ever more seldom. Only then is it worth waiting for. */
    soon: (crowded: boolean) => !crowded || row <= often,
    /** The eye is elsewhere all at once. */
    leapt: () => void (row = 0),
    /** The next one need not wait. */
    forget: () => void (last = -Infinity),
  }
}
