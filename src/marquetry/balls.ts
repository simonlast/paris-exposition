// Balls round copies that stay on the card. What stands still keeps its balls, while the list of
// the copies that are drawn is new in each picture. So the balls lie in pages, one for all that
// belongs to one thing, and each copy tells by a number of its own which ball it stays in: the
// page, and below it the place in the page. While somebody walks, nothing has to be sent but the
// pages of what is new.
import type { Balls } from './gl.ts'

export type BallPages = ReturnType<typeof ballPages>
/**
 * Room for so many pages, of at most 2 ** `bits` balls each. `name` is the attribute, one float
 * a copy, that says page * 2 ** `bits` + place.
 */
export function ballPages(pages: number, name: string, bits: number) {
  // Where each page begins comes first, four to a ball's place.
  const head = Math.ceil(pages / 4)
  const sizes = new Uint32Array(pages)
  // Places that were given back, by their size.
  const free = new Map<number, number[]>()
  const own: Balls & { used: number; changed: number[] } = {
    at: new Float32Array(4 * (head + 1024)),
    version: 1,
    used: 4 * head,
    changed: [0, 4 * head],
    by: { name, bits },
  }
  /** Tell that the balls from one place to another have changed. */
  function touch(from: number, to: number) {
    const { changed } = own
    if (changed[changed.length - 1] === 4 * from) changed[changed.length - 1] = 4 * to
    else changed.push(4 * from, 4 * to)
    own.version++
  }
  return {
    own,
    touch,
    /**
     * Has all balls from one place to another be the same one, for copies that nobody has measured yet.
     * Whoever arrives somewhere asks for very many at once, and `set` for each takes twelve times as long.
     */
    fill([x, y, z, r]: number[], from: number, to: number) {
      const { at } = own
      for (let i = 4 * from; i < 4 * to; i += 4) {
        at[i] = x
        at[i + 1] = y
        at[i + 2] = z
        at[i + 3] = r
      }
      touch(from, to)
    },
    /** Where a page begins, or 0 for one that has no room. */
    begins: (page: number) => own.at[page],
    /** How many balls it has room for. */
    room: (page: number) => sizes[page],
    /** Gives a page room for so many and keeps what it holds. Tells where it begins. */
    take(page: number, count: number) {
      if (sizes[page] >= count) return own.at[page]
      const size = 2 ** Math.ceil(Math.log2(Math.max(64, count)))
      let from = free.get(size)?.pop()
      if (from === undefined) {
        from = own.used / 4
        own.used += 4 * size
        if (own.at.length < own.used) {
          const longer = new Float32Array(Math.ceil(1.5 * own.used))
          longer.set(own.at)
          own.at = longer
        }
      }
      const before = own.at[page],
        held = sizes[page]
      if (held) {
        own.at.copyWithin(4 * from, 4 * before, 4 * (before + held))
        touch(from, from + held)
        this.drop(page)
      }
      own.at[page] = from
      sizes[page] = size
      touch(page >> 2, (page >> 2) + 1)
      return from
    },
    /** Gives back its room. No copy may name it any more. */
    drop(page: number) {
      if (!sizes[page]) return
      const list = free.get(sizes[page])
      if (list) list.push(own.at[page])
      else free.set(sizes[page], [own.at[page]])
      sizes[page] = 0
    },
  }
}
