import { across } from './sheet.ts'

// Which parts of a picture are taken. A piece lies within one row, so that it can be
// sent at once, or takes whole rows. What is given back joins what is free beside it.
// With a full card two free rows side by side are hardly ever found again: 919 pieces just longer
// than a row once had 28 GB of others thrown out for them. So rows that such a piece had are kept
// for the next one, and some are set aside from the start.
const part = 8
const parts = across / part
const words = parts / 32

/** The next bit from `from` on that is set, or that isn't, or `end`. */
function nextIn(list: Int32Array, from: number, end: number, set: boolean) {
  if (from >= end) return end
  const flip = set ? 0 : -1
  let word = from >> 5,
    bits = (list[word] ^ flip) & (-1 << (from & 31))
  while (!bits) {
    if (++word << 5 >= end) return end
    bits = list[word] ^ flip
  }
  return Math.min(end, (word << 5) + 31 - Math.clz32(bits & -bits))
}

export function roomIn(rows: number) {
  // A bit for each part. Thousands are taken and given back in a picture while shapes come in, and
  // a row is looked through each time, so it goes from one end of a run to the next.
  const taken = new Int32Array(rows * words)
  const next = (from: number, end: number, free: boolean) => nextIn(taken, from, end, !free)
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
  // The rows by how long that is, or finding one would mean to look at all: the first and the last
  // of each length, and before and behind each row. (A `Set` keeps what was deleted for a while,
  // and finding its first one means to pass all of those. With a full card that took 100 ms.)
  const firsts = new Int32Array(parts).fill(-1),
    lasts = new Int32Array(parts).fill(-1)
  const before = new Int32Array(rows),
    behind = new Int32Array(rows)
  function leave(row: number, length: number) {
    const a = before[row],
      b = behind[row]
    if (a < 0) firsts[length] = b
    else behind[a] = b
    if (b < 0) lasts[length] = a
    else before[b] = a
  }
  function enter(row: number, length: number) {
    const last = lasts[length]
    before[row] = last
    behind[row] = -1
    if (last < 0) firsts[length] = row
    else behind[last] = row
    lasts[length] = row
  }
  // Rows that are free as a whole have a bit each, as the one furthest to the front goes first.
  const whole = new Int32Array(Math.ceil(rows / 32)).fill(-1)
  // A bit for each length that some row has. With a full store a place is looked for again after
  // each thing that goes, so the next length has to be found at once.
  const some = new Uint32Array(Math.ceil(parts / 32))
  let top = 0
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
      leave(row, was)
      if (firsts[was] < 0) some[was >> 5] &= ~(1 << (was & 31))
    } else whole[row >> 5] &= ~(1 << (row & 31))
    if (best < parts) {
      enter(row, best)
      some[best >> 5] |= 1 << (best & 31)
    } else whole[row >> 5] |= 1 << (row & 31)
    longest[row] = best
  }
  // Where long pieces were, by how many rows they take, and how many rows that may be.
  const kept: number[][] = []
  let spare = rows >> 4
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
  const room = {
    /** The texels that so many take up. */
    size: (texels: number) =>
      texels > across ? across * Math.ceil(texels / across) : part * Math.ceil(texels / part),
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
          if (bits) best = firsts[32 * k + 31 - Math.clz32(bits & -bits)]
        }
        if (best === undefined) {
          best = nextIn(whole, 0, rows, true)
          if (best === rows) return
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
      }
      const last = kept[high]?.pop()
      if (last !== undefined) {
        spare += high
        return last
      }
      for (let from = nextIn(whole, 0, rows, true); from < rows && at === undefined;) {
        const to = nextIn(whole, from, rows, false)
        if (to - from >= high) at = from * parts
        from = nextIn(whole, to, rows, true)
      }
      if (at === undefined) return
      mark(part * at, high * across, true)
      top = Math.max(top, Math.floor(at / parts) + high)
      return part * at
    },
    give(at: number, texels: number) {
      const from = at / part,
        to = from + Math.ceil(texels / part),
        row = Math.floor(from / parts)
      if (texels > across) {
        const high = Math.ceil(texels / across)
        if (spare < high) return mark(at, high * across, false)
        spare -= high
        return void (kept[high] ??= []).push(at)
      }
      fill(from, to, false)
      join(row, from, to)
    },
    /** The rows that were ever used. */
    rows: () => top,
  }
  // Two rows each, as nearly all long pieces are only a little longer than one.
  const first = Array.from({ length: rows >> 7 }, () => room.take(2 * across)!)
  for (const at of first) room.give(at, 2 * across)
  return room
}
