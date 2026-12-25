import { across } from './sheet.ts'

// Which parts of a picture are taken. A piece lies within one row, so that it can be
// sent at once, or takes whole rows. What is given back joins what is free beside it.
const part = 8
const parts = across / part

export function roomIn(rows: number) {
  const taken = new Uint8Array(rows * parts),
    fours = new Uint32Array(taken.buffer)
  // The longest free run in each row.
  const longest = new Uint16Array(rows).fill(parts)
  // The rows by how long that is, or finding one would mean to look at all. Rows that are
  // free as a whole are only known by the first, since those to the front go first.
  const like = Array.from({ length: parts }, () => new Set<number>())
  // A bit for each length that some row has. With a full store a place is looked for again after
  // each thing that goes, so the next length has to be found at once.
  const some = new Uint32Array(Math.ceil(parts / 32))
  let top = 0,
    first = 0
  function measure(row: number) {
    let best = 0,
      run = 0
    for (let i = row * parts; i < (row + 1) * parts; i++)
      if (taken[i]) run = 0
      else if (++run > best) best = run
    know(row, best)
  }
  function know(row: number, best: number) {
    const was = longest[row]
    if (best === was) return
    if (was < parts) {
      like[was].delete(row)
      if (!like[was].size) some[was >> 5] &= ~(1 << (was & 31))
    }
    if (best < parts) {
      like[best].add(row)
      some[best >> 5] |= 1 << (best & 31)
    } else first = Math.min(first, row)
    longest[row] = best
  }
  const mark = (at: number, texels: number, as: number) => {
    const from = at / part,
      to = from + Math.ceil(texels / part)
    taken.fill(as, from, to)
    for (let row = Math.floor(from / parts); row * parts < to; row++) measure(row)
  }
  // What is free now joins what is free beside it, and nothing else in its row changes.
  function join(row: number, from: number, to: number) {
    const begin = row * parts,
      end = begin + parts
    while (from > begin && !taken[from - 1]) from--
    while (to < end && !taken[to]) to++
    if (to - from > longest[row]) know(row, to - from)
  }
  return {
    /** The texels that so many take up. */
    size: (texels: number) => part * Math.ceil(texels / part),
    /** Where so many texels may go, or nothing. */
    take(texels: number): number | undefined {
      const wanted = Math.ceil(texels / part)
      const high = Math.ceil(wanted / parts)
      let at: number | undefined
      if (high === 1) {
        // Where the least is left over, or the room falls into parts too small for anything.
        let best: number | undefined
        for (let k = wanted >> 5; k < some.length && best === undefined; k++) {
          const bits = k === wanted >> 5 ? some[k] & (-1 << (wanted & 31)) : some[k]
          // The lowest of them.
          if (bits) best = like[32 * k + 31 - Math.clz32(bits & -bits)].values().next().value
        }
        if (best === undefined) {
          while (first < rows && longest[first] < parts) first++
          if (first === rows) return
          best = first
        }
        const end = (best + 1) * parts
        let least = Infinity,
          // The longest run but for the one it goes to.
          other = 0
        for (let i = best * parts, free = 0; i <= end; i++) {
          // Most is taken, so four at a time.
          if (!free && !(i & 3) && fours[i >> 2] === 0x01010101) {
            i += 3
            continue
          }
          if (i < end && !taken[i]) {
            free++
            continue
          }
          if (free >= wanted && free < least) {
            if (least < Infinity) other = Math.max(other, least)
            least = free
            at = i - free
          } else if (free > other) other = free
          free = 0
        }
        if (at === undefined) return
        taken.fill(1, at, at + wanted)
        know(best, Math.max(other, least - wanted))
        top = Math.max(top, best + 1)
        return part * at
      } else
        for (let row = first, run = 0; row < rows && at === undefined; row++) {
          run = longest[row] === parts ? run + 1 : 0
          if (run === high) at = (row + 1 - high) * parts
        }
      if (at === undefined) return
      mark(part * at, texels, 1)
      top = Math.max(top, Math.floor(at / parts) + high)
      return part * at
    },
    give(at: number, texels: number) {
      const from = at / part,
        to = from + Math.ceil(texels / part),
        row = Math.floor(from / parts)
      if (to > (row + 1) * parts) return mark(at, texels, 0)
      taken.fill(0, from, to)
      join(row, from, to)
    },
    /** The rows that were ever used. */
    rows: () => top,
  }
}
