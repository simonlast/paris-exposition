import { across } from './sheet.ts'
import { tall } from './shelves.ts'

// Which parts of the store are taken. Pieces lie one behind the other in it, and a piece may go on
// in the next row. What is given back joins what is free before and behind it. A new piece goes to
// the shortest free run that holds it, so that long ones stay whole.
//
// Pieces once had to lie within a row. Then the ends of rows were lost, and one that was a little
// longer than a row had thousands of others thrown out until two rows side by side were free.
//
// The room stands on shelves (shelves.ts), and only the first is open. No piece goes on from one to the next.
const part = 8
// Runs up to this long have a list for each length, longer ones for each power of two.
const exact = 1024
const lists = exact + 32
// Hardly any piece takes more texels.
const large = 512

/** `high` is how many rows of a shelf are used. Each begins `tall` rows after the one before it all the same. */
export function roomIn(rows: number, high = tall) {
  const apart = (tall * across) / part,
    all = Math.ceil(rows / high)
  const rowsOf = (shelf: number) => Math.min(high, rows - shelf * high)
  const endOf = (shelf: number) => shelf * apart + (rowsOf(shelf) * across) / part
  let shelves = 0
  // The free runs, by number from 1 on: where each begins, how long it is, and who is before and
  // behind it in the list of its length.
  let from = new Int32Array(1024),
    long = new Int32Array(1024),
    before = new Int32Array(1024),
    behind = new Int32Array(1024)
  let many = 1
  const unused: number[] = []
  // The number of the free run at its first and at its last part.
  const ends = new Int32Array(endOf(all - 1))
  const first = new Int32Array(lists),
    last = new Int32Array(lists)
  // A bit for each list with something in it.
  const some = new Int32Array(Math.ceil(lists / 32))
  // The parts of the first shelf that were ever used.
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
  /** Opens the next shelf. False if all are open. */
  function more() {
    if (shelves === all) return false
    enter(shelves * apart, endOf(shelves) - shelves * apart)
    shelves++
    return true
  }
  more()
  return {
    more,
    /** Whether there is another shelf to open. */
    grows: () => shelves < all,
    /** How many are open, and the rows of all of these or of one. */
    shelves: () => shelves,
    height: () => Math.min(rows, shelves * high),
    rowsOf,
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
          if (at < apart) top = Math.max(top, at + wanted)
          return part * at
        }
    },
    give(at: number, texels: number) {
      let start = at / part,
        end = start + Math.ceil(texels / part)
      const shelf = Math.floor(start / apart)
      const left = start > shelf * apart && ends[start - 1],
        right = end < endOf(shelf) && ends[end]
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
    /** The rows of the first shelf that were ever used. */
    rows: () => Math.ceil((top * part) / across),
  }
}
