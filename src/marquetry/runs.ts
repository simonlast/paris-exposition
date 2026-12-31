// The pieces of a shape lie from rough to fine, so of most chunks only the first few can matter from where one
// stands. Only so many runs of this many are looked at. Four runs, of any chunks, share a group of the card.
export const run = 16

/**
 * The error under which none of these pieces can matter, given the errors of what takes them away. `less` is the
 * same from the second run on, from the third and from the last, each a byte: a share of that, rounded up.
 */
export function runsOf(errors: number[]) {
  const from = (n: number) => errors.slice(n * run).reduce((most, v) => Math.max(most, v), 0)
  const error = from(0)
  const share = (n: number) => (error ? Math.min(255, Math.ceil((255 * from(n)) / error + 0.01)) : 0)
  return { error, less: share(1) | (share(2) << 8) | (share(3) << 16) }
}
