import type { Parcel } from './packed.ts'
import { spent } from './handed.ts'

/**
 * What went to the card last, so that it can go there again without being read. Once there are more than
 * `most` bytes those go that came first, and their room is given back at once. So whoever needs one takes it
 * out: what waits elsewhere for room must not be emptied meanwhile.
 */
export function atHandOf(most: number) {
  const held = new Map<number, Parcel>()
  let bytes = 0
  const take = (name: number) => {
    const parcel = held.get(name)
    if (!parcel) return
    held.delete(name)
    bytes -= parcel.data.byteLength
    return parcel
  }
  return {
    take,
    keep(name: number, parcel: Parcel) {
      const before = take(name)
      if (before && before !== parcel) spent(before.data.buffer)
      held.set(name, parcel)
      bytes += parcel.data.byteLength
      for (const other of held.keys()) {
        if (bytes <= most) break
        spent(take(other)!.data.buffer)
      }
    },
    bytes: () => bytes,
  }
}
