// Smooth value noise and finishes shared by the Sèvres group.
import { clamp, dice, ease } from '../../kit/southKit.ts'

const lattice = (() => {
  const roll = dice(1377)
  return Float32Array.from({ length: 4096 }, roll)
})()
export function noise(x: number, y: number) {
  const i = Math.floor(x),
    j = Math.floor(y)
  const u = ease(0, 1, x - i),
    v = ease(0, 1, y - j)
  const at = (a: number, b: number) => lattice[(((a % 64) + 64) % 64) + 64 * (((b % 64) + 64) % 64)]
  return (
    (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
    (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
  )
}
export function mix(a: number, b: number, t: number) {
  t = clamp(t)
  let r = 0
  for (const s of [16, 8, 0]) r |= Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s
  return r
}
export const white = 0xf4f0e6

// Runoff under a ledge, visible on every plinth in A46215S.
export function streaked(along: number, below: number, tone = white) {
  // Narrow threads close together, each of its own length, in a few places along the ledge. The
  // darkest have hardly more than half the tone of the stone beside them.
  const thread = ease(0.5, 0.85, noise(along * 20, 7.3)) * ease(0.35, 0.65, noise(along * 1.1, 2.1))
  const long = 0.2 + 0.75 * noise(along * 16, 4.4)
  const run = thread * (1 - ease(0.35 * long, long, below))
  const wash = 0.12 * noise(along * 1.6, below * 1.3) + 0.1 * (1 - ease(0, 0.1, below))
  return mix(tone, 0x6f6a5f, wash + 0.6 * run)
}
