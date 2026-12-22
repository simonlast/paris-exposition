import { across } from './sheet.ts'

// Which parts of a picture are taken. A piece lies within one row, so that it can be
// sent at once, or takes whole rows. What is given back joins what is free beside it.
const part = 32
const parts = across / part

export function roomIn(rows: number) {
  const taken = new Uint8Array(rows * parts)
  // The longest free run in each row.
  const longest = new Uint8Array(rows).fill(parts)
  let top = 0
  function measure(row: number) {
    let best = 0,
      run = 0
    for (let i = row * parts; i < (row + 1) * parts; i++)
      if (taken[i]) run = 0
      else if (++run > best) best = run
    longest[row] = best
  }
  const mark = (at: number, texels: number, as: number) => {
    const from = at / part,
      to = from + Math.ceil(texels / part)
    taken.fill(as, from, to)
    for (let row = Math.floor(from / parts); row * parts < to; row++) measure(row)
  }
  return {
    /** The texels that so many take up. */
    size: (texels: number) => part * Math.ceil(texels / part),
    /** Where so many texels may go, or nothing. */
    take(texels: number): number | undefined {
      const wanted = Math.ceil(texels / part)
      const high = Math.ceil(wanted / parts)
      const need = Math.min(wanted, parts)
      for (let row = 0, run = 0; row < rows; row++) {
        run = longest[row] >= need ? run + 1 : 0
        if (run < high) continue
        let at = (row + 1 - high) * parts
        if (high === 1)
          for (let i = at, free = 0; free < wanted; i++) {
            free = taken[i] ? 0 : free + 1
            at = i + 1 - free
          }
        at *= part
        mark(at, texels, 1)
        top = Math.max(top, row + 1)
        return at
      }
    },
    give: (at: number, texels: number) => mark(at, texels, 0),
    /** The rows that were ever used. */
    rows: () => top,
  }
}
