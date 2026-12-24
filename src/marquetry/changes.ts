// A long list that is made anew for each picture is often mostly as it was. Holding it against
// what was sent last takes a fraction of the time that sending it takes.

/** Numbers that are held against each other at once, 4 KB. */
export const step = 1024
/** So many blocks may be the same before another one that isn't and still be sent along. */
const gap = 4

/**
 * Where `now` differs from `sent` among its first `length` numbers, as starts and ends one after
 * the other. Brings `sent` up to date.
 */
export function changes(sent: Float32Array, now: Float32Array, length: number) {
  const runs: number[] = []
  for (let from = 0; from < length; from += step) {
    const to = Math.min(length, from + step)
    let i = from
    while (i < to && sent[i] === now[i]) i++
    if (i === to) continue
    sent.set(now.subarray(from, to), from)
    if (runs.length && from - runs[runs.length - 1] <= gap * step) runs[runs.length - 1] = to
    else runs.push(from, to)
  }
  return runs
}
