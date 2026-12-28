/** Nothing stands closer to somebody on foot than this. */
const least = 0.12
/** So many steps lie between one distance and twice as much. */
const steps = 3

/**
 * How far off the near side of the view lies for an eye at this height, in metres. Aloft nothing stands
 * close, and the depth of far things is told apart better the farther off it is. It goes in steps: the
 * river's mirror, the choice of shapes and more are kept for one lens, and with a new one for every bit of
 * height all of it was made anew in every picture while somebody rose.
 */
export function nearFrom(height: number) {
  const near = Math.max(least, height * 0.01, (height - 50) * 0.1)
  return least * 2 ** (Math.floor(steps * Math.log2(near / least) + 1e-6) / steps)
}
