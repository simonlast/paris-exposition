/**
 * Has pictures drawn until some in a row have come at a pace at which one can move, or `longest` milliseconds
 * have passed: a slow computer never gets there, and nobody should wait for it for ever. `picture` ends
 * once the card has drawn one.
 */
export async function runsEvenly(
  picture: () => Promise<unknown>,
  { row = 3, each = 50, longest = 1000, now = () => performance.now() } = {},
) {
  const begun = now()
  for (let even = 0, last = begun; even < row && last - begun < longest;) {
    await picture()
    const time = now()
    even = time - last <= each ? even + 1 : 0
    last = time
  }
}
