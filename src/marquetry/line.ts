// What nobody uses, that which was used longest ago first. Times come from an answer of the card that tells
// of a hundred thousand things at once, so to sort them each time would cost a picture. They stand in one
// set for each second instead, and whoever finds one that was used since moves it on.
const second = 1000

export function lineOf() {
  const placeOf = new Map<number, number>()
  const places = new Map<number, Set<number>>()
  const line = {
    /** Puts it where `time` belongs, in milliseconds, or leaves it where it is if that is as late. Whether it moved. */
    put(name: number, time: number) {
      const to = Math.floor(time / second)
      if ((placeOf.get(name) ?? -1) >= to) return false
      line.delete(name)
      placeOf.set(name, to)
      const place = places.get(to)
      if (place) place.add(name)
      else places.set(to, new Set([name]))
      return true
    },
    delete(name: number) {
      const at = placeOf.get(name)
      if (at === undefined) return
      placeOf.delete(name)
      const place = places.get(at)!
      place.delete(name)
      if (!place.size) places.delete(at)
    },
    has: (name: number) => placeOf.has(name),
    /** All of them in their order. They may be put elsewhere or deleted on the way. */
    *walk() {
      for (let last = -1; ;) {
        let next = Infinity
        for (const at of places.keys()) if (at > last && at < next) next = at
        if (next === Infinity) return
        yield* places.get(next)!
        last = next
      }
    },
  }
  return line
}
