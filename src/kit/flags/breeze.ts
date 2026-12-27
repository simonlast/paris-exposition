import { MathUtils } from 'three'

// When each flag moves. On a still summer day the flags hang without moving, and every
// so often a light breeze crosses the fair and stirs them, one a moment after the other.
// Everything follows from the clock alone.

// The air of the whole fair moves along the line of the trees and the river. It
// comes from the west, as the flags in A45530 and A73765X show.
export const windBearing = (Math.atan2(-0.36, 0.93) * 180) / Math.PI

// In every recording the cloth is at rest at its start and halfway, with one breeze after
// each rest. Seconds. A test holds this against tools/flags/kinds.mjs.
export const stretch = 14.4
// A breeze walks across the fair at this speed, in metres a second, and comes this often,
// in seconds, give or take `uneven`.
const pace = 3,
  often = 42,
  uneven = 9
// A flag comes to a full stop, and leaves it, within this time.
const ease = 2

const roll = (n: number) => MathUtils.euclideanModulo(Math.sin(n * 127.1 + 11.7) * 43758.5453, 1)
const comes = (n: number) => often * n + 2 * uneven * (roll(n) - 0.5)
const [along, across] = [Math.cos, Math.sin].map((f) => f((windBearing * Math.PI) / 180))

// How far a flag is through a movement of `long` seconds, `t` seconds after it began.
const stop = (t: number, long: number) => {
  const slow = Math.min(ease, long),
    before = long - slow / 2
  if (t <= before) return t
  return t >= long + slow / 2 ? long : t - (t - before) ** 2 / (2 * slow)
}
const go = (t: number) => (t < ease ? t ** 2 / (2 * ease) : t - ease / 2)

// Where a flag is in its recording, in seconds. It is at `begin` when the clock is at 0,
// as in a comparison, plays on to the next rest and waits there. `own` is a number of its
// own, so that two flags on one line across the wind do not start as one.
export function moment(seconds: number, begin: number, size: number, x: number, z: number, own: number) {
  // Small cloths swing faster than large ones, like short pendulums.
  const clock = Math.max(0, seconds) / Math.sqrt(size)
  const rest = Math.ceil(begin / stretch) * stretch
  const first = begin + stop(clock, rest - begin)
  const late = (x * along + z * across) / pace + 2 * roll(own + 0.5)
  // The first breeze that finds it at rest.
  const free = (rest - begin + ease) * Math.sqrt(size)
  let from = Math.floor((free - late) / often) - 1
  while (comes(from) + late < free) from++
  let last = Math.ceil((seconds - late) / often) + 1
  while (comes(last) + late > seconds) last--
  if (last < from) return first
  const since = (seconds - late - comes(last)) / Math.sqrt(size)
  return rest + (last - from) * stretch + stop(go(since), stretch)
}
