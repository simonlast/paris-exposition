import { across } from './sheet.ts'

// Which parts of the store are taken. Pieces lie one behind the other in it, and a piece may go on
// in the next row. What is given back joins what is free before and behind it. A new piece goes to
// the shortest free run that holds it, so that long ones stay whole.
//
// Pieces once had to lie within a row. Then the ends of rows were lost, and one that was a little
// longer than a row had thousands of others thrown out until two rows side by side were free.
const part = 8
// Runs up to this long have a list for each length, longer ones for each power of two.
const exact = 1024
const lists = exact + 32
// Hardly any piece takes more texels.
const large = 512

export function roomIn(rows: number) {
  // There is no room yet, see `grow`.
  let parts = 0
  // The free runs, by number from 1 on: where each begins, how long it is, and who is before and
  // behind it in the list of its length.
  let from = new Int32Array(1024),
    long = new Int32Array(1024),
    before = new Int32Array(1024),
    behind = new Int32Array(1024)
  let many = 1
  const unused: number[] = []
  // The number of the free run at its first and at its last part.
  let ends = new Int32Array(0)
  const first = new Int32Array(lists),
    last = new Int32Array(lists)
  // A bit for each list with something in it.
  const some = new Int32Array(Math.ceil(lists / 32))
  let top = 0
  // The parts of free runs that hold any piece.
  let open = 0
  const holds = (length: number) => (length >= large / part ? length : 0)
  const listOf = (length: number) => (length < exact ? length : exact + 31 - Math.clz32(length))

  function enter(at: number, length: number) {
    const one = unused.pop() ?? many++
    if (one >= from.length)
      [from, long, before, behind] = [from, long, before, behind].map((old) => {
        const more = new Int32Array(2 * old.length)
        more.set(old)
        return more
      })
    open += holds(length)
    from[one] = at
    long[one] = length
    ends[at] = ends[at + length - 1] = one
    const list = listOf(length)
    before[one] = last[list]
    behind[one] = 0
    if (last[list]) behind[last[list]] = one
    else first[list] = one
    last[list] = one
    some[list >> 5] |= 1 << (list & 31)
  }
  function leave(one: number) {
    const at = from[one],
      length = long[one],
      list = listOf(length)
    open -= holds(length)
    if (before[one]) behind[before[one]] = behind[one]
    else first[list] = behind[one]
    if (behind[one]) before[behind[one]] = before[one]
    else last[list] = before[one]
    if (!first[list]) some[list >> 5] &= ~(1 << (list & 31))
    ends[at] = ends[at + length - 1] = 0
    unused.push(one)
  }
  /** The next list from this one on that has something in it. */
  function next(list: number) {
    for (let k = list >> 5; k < some.length; k++) {
      const bits = k === list >> 5 ? some[k] & (-1 << (list & 31)) : some[k]
      if (bits) return 32 * k + 31 - Math.clz32(bits & -bits)
    }
    return lists
  }
  /** So many rows from now on, never fewer than before. */
  function grow(rows: number) {
    const start = parts,
      end = (rows * across) / part
    if (end <= start) return
    const more = new Int32Array(end)
    more.set(ends)
    ends = more
    parts = end
    // What was free at the end goes on.
    const last = start && ends[start - 1]
    const begin = last ? from[last] : start
    if (last) leave(last)
    enter(begin, end - begin)
  }
  grow(rows)
  return {
    grow,
    /** The texels that so many take up. */
    size: (texels: number) => part * Math.ceil(texels / part),
    /** Where so many texels may go, or nothing. */
    take(texels: number): number | undefined {
      const wanted = Math.ceil(texels / part)
      for (let list = next(listOf(wanted)); list < lists; list = next(list + 1))
        for (let one = first[list]; one; one = behind[one]) {
          const at = from[one],
            rest = long[one] - wanted
          // Of long runs only the length to a power of two is known.
          if (rest < 0) continue
          leave(one)
          if (rest) enter(at + wanted, rest)
          top = Math.max(top, at + wanted)
          return part * at
        }
    },
    give(at: number, texels: number) {
      let start = at / part,
        end = start + Math.ceil(texels / part)
      const left = start && ends[start - 1],
        right = end < parts ? ends[end] : 0
      if (left) {
        start = from[left]
        leave(left)
      }
      if (right) {
        end += long[right]
        leave(right)
      }
      enter(start, end - start)
    },
    /** So many texels are free where any piece fits, and not in small gaps. */
    open: () => part * open,
    /** The rows that were ever used. */
    rows: () => Math.ceil((top * part) / across),
  }
}
