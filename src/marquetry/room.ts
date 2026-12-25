import { across } from './sheet.ts'

// Which parts of a picture are taken. A piece lies within one row, so that it can be
// sent at once, or takes whole rows. What is given back joins what is free beside it.
const part = 8
const parts = across / part
const words = parts / 32

export function roomIn(rows: number) {
  // A bit for each part. Thousands are taken and given back in a picture while shapes come in, and
  // a row is looked through each time, so it goes from one end of a run to the next.
  const taken = new Int32Array(rows * words)
  /** The next part from `from` on that is taken, or that is free, or `end`. */
  function next(from: number, end: number, free: boolean) {
    if (from >= end) return end
    const flip = free ? -1 : 0
    let word = from >> 5,
      bits = (taken[word] ^ flip) & (-1 << (from & 31))
    while (!bits) {
      if (++word << 5 >= end) return end
      bits = taken[word] ^ flip
    }
    return Math.min(end, (word << 5) + 31 - Math.clz32(bits & -bits))
  }
  function fill(from: number, to: number, as: boolean) {
    for (let word = from >> 5; word << 5 < to; word++) {
      const first = Math.max(from - (word << 5), 0),
        last = Math.min(to - (word << 5), 32)
      const bits = (last - first === 32 ? -1 : (1 << (last - first)) - 1) << first
      if (as) taken[word] |= bits
      else taken[word] &= ~bits
    }
  }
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
    const end = (row + 1) * parts
    let best = 0
    for (let at = next(row * parts, end, true); at < end;) {
      const to = next(at, end, false)
      best = Math.max(best, to - at)
      at = next(to, end, true)
    }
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
  const mark = (at: number, texels: number, as: boolean) => {
    const from = at / part,
      to = from + Math.ceil(texels / part)
    fill(from, to, as)
    for (let row = Math.floor(from / parts); row * parts < to; row++) measure(row)
  }
  // What is free now joins what is free beside it, and nothing else in its row changes.
  function join(row: number, from: number, to: number) {
    const begin = row * parts,
      end = begin + parts
    to = next(to, end, false)
    // The last one before it that is taken.
    let word = (from - 1) >> 5,
      bits = from & 31 ? taken[word] & ((1 << (from & 31)) - 1) : taken[word]
    while (!bits && word << 5 > begin) bits = taken[--word]
    from = from === begin || !bits ? begin : (word << 5) + 32 - Math.clz32(bits)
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
        for (let from = next(best * parts, end, true); from < end;) {
          const to = next(from, end, false),
            free = to - from
          if (free >= wanted && free < least) {
            if (least < Infinity) other = Math.max(other, least)
            least = free
            at = from
          } else if (free > other) other = free
          from = next(to, end, true)
        }
        if (at === undefined) return
        fill(at, at + wanted, true)
        know(best, Math.max(other, least - wanted))
        top = Math.max(top, best + 1)
        return part * at
      } else
        for (let row = first, run = 0; row < rows && at === undefined; row++) {
          run = longest[row] === parts ? run + 1 : 0
          if (run === high) at = (row + 1 - high) * parts
        }
      if (at === undefined) return
      mark(part * at, texels, true)
      top = Math.max(top, Math.floor(at / parts) + high)
      return part * at
    },
    give(at: number, texels: number) {
      const from = at / part,
        to = from + Math.ceil(texels / part),
        row = Math.floor(from / parts)
      if (to > (row + 1) * parts) return mark(at, texels, false)
      fill(from, to, false)
      join(row, from, to)
    },
    /** The rows that were ever used. */
    rows: () => top,
  }
}
