// What nobody uses, in the order in which it may go. What was used longest ago goes first, but what one
// missed twice as much without it may wait twice as long. So a place left behind gets a little coarser with
// time, and nothing in it is gone while finer detail of another still lies there.
//
// Times come from an answer of the card that tells of a hundred thousand things at once, so to sort them each
// time would cost a picture. They stand in one set for each second and doubling instead, and whoever finds one
// that was used since moves it on.
const second = 1000
/** How many doublings are told apart. */
export const doublings = 8
/** As how much missed something counts that was so many times too rough without it. */
export const doublingOf = (by: number) =>
  by > 1 ? Math.min(doublings - 1, Math.floor(Math.log2(by))) : 0

export function lineOf() {
  const placeOf = new Map<number, number>()
  const places = Array.from({ length: doublings }, () => new Map<number, Set<number>>())
  const numberOf = (time: number, missed: number) => Math.floor(time / second) * doublings + missed
  const line = {
    /**
     * Puts it where `time` belongs, in milliseconds, among those `missed` as many doublings, or leaves it where it
     * is if that is as late. Whether it moved.
     */
    put(name: number, time: number, missed = 0) {
      const was = placeOf.get(name)
      let to = numberOf(time, missed)
      if (was !== undefined) {
        const late = Math.max(Math.floor(was / doublings), Math.floor(time / second))
        to = late * doublings + missed
        if (to === was) return false
      }
      line.delete(name)
      placeOf.set(name, to)
      const at = Math.floor(to / doublings)
      const place = places[missed].get(at)
      if (place) place.add(name)
      else places[missed].set(at, new Set([name]))
      return true
    },
    delete(name: number) {
      const is = placeOf.get(name)
      if (is === undefined) return
      placeOf.delete(name)
      const some = places[is % doublings],
        at = Math.floor(is / doublings)
      const place = some.get(at)!
      place.delete(name)
      if (!place.size) some.delete(at)
    },
    has: (name: number) => placeOf.has(name),
    /** All of them in their order at `now`. They may be put elsewhere or deleted on the way. */
    *walk(now = 0) {
      const last = places.map(() => -1)
      for (;;) {
        let next = -1,
          at = 0,
          longest = -Infinity
        places.forEach((some, missed) => {
          let first = Infinity
          for (const one of some.keys()) if (one > last[missed] && one < first) first = one
          // A second more, so that of what was used just now the least missed is still the first.
          const age = (Math.max(0, now / second - first) + 1) / 2 ** missed
          if (first < Infinity && age > longest) [next, at, longest] = [missed, first, age]
        })
        if (next < 0) return
        last[next] = at
        yield* places[next].get(at)!
      }
    },
  }
  return line
}
