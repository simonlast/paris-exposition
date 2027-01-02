// For sixty pictures a second, one that comes so many milliseconds after the last is late.
const late = 20
// So long a picture takes at sixty a second, and this many times as much counts at the most.
const even = 1000 / 60,
  slowest = 6
// What pictures in time may take in at most, against the usual, and how much more each allows.
const most = 4,
  step = 0.5

/**
 * How much of a picture's time may go to what could come a picture later as well. A picture that
 * had to do more than usual gives little, and one with less to do gives more, so that together it
 * is as much as if each gave the same. It is measured against the pictures before, not against a
 * number of milliseconds, so it holds for slow and fast machines.
 */
export function budgetOf(clock = () => performance.now()) {
  let begun: number | undefined,
    usual = 0,
    every = even,
    gives = 1
  return {
    /** A picture begins. */
    begin() {
      const now = clock()
      if (begun !== undefined) {
        const took = now - begun
        gives = took > late ? Math.max(1, gives / 2) : Math.min(most, gives + step)
        // One picture that stood still is no measure here either.
        every += 0.1 * (Math.min(took, 3 * every) - every)
      }
      begun = now
    },
    /**
     * How many times longer than at sixty a second each picture takes. What comes in has to get the same
     * share of every second: with the same few milliseconds of each picture, a page three times slower
     * laid in a ninth. One that only just misses sixty gets no more, or that would keep it from getting back:
     * it begins at 40 a second, and from 30 down the share is full.
     */
    pace: () => Math.min(slowest, Math.max(1, Math.min(every / even, 1 + 2 * (every / even - 1.5)))),
    /**
     * How many times as much as usual the pictures could do without coming late, for somebody who waits
     * for a new place and stands still. It grows a little with each that came in time, and halves at once
     * with one that didn't.
     */
    gives: () => gives,
    /** What part of the usual share may be spent now: from a quarter to twice as much. */
    part() {
      // Whoever doesn't tell when a picture begins gives the same each time.
      if (begun === undefined) return 1
      const spent = clock() - begun
      const part = usual ? Math.min(2, Math.max(0.25, 2 - spent / usual)) : 1
      // One picture that stood still, such as behind another window, is no measure.
      usual = usual ? usual + 0.05 * (Math.min(spent, 3 * usual) - usual) : spent
      return part
    },
    /** How many milliseconds are left until this one has worked for `long`, and at least `least`. */
    left(long: number, least: number) {
      return begun === undefined ? long : Math.max(least, begun + long - clock())
    },
  }
}
