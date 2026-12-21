// Smooth value noise and finishes shared by the Sèvres group.
import { clamp, dice, ease } from '../southKit.ts'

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
  const run = ease(0.55, 0.9, noise(along * 5.5, 7.3)) * ease(0.35, 0.7, noise(along * 1.1, 2.1))
  const wash = 0.09 * noise(along * 1.6, below * 1.3)
  return mix(tone, 0x6f6a5f, wash + 0.62 * run * Math.exp(-below * 2.1) * ease(0, 0.03, below))
}
// Griotte: brown-red ground broken by pale, mostly horizontal veins.
export function griotte(x: number, y: number) {
  const bend = noise(x * 2.3, y * 2.3) * 1.6
  const n = noise(x * 8 + bend, y * 19 + bend * 2.2),
    m = noise(x * 9 - bend + 31, y * 27 + bend)
  const vein = Math.max(
    ease(0.07, 0.015, Math.abs(n - 0.5)),
    0.75 * ease(0.07, 0.01, Math.abs(m - 0.42)),
  )
  const ground = mix(0xab998a, 0x7c6b5f, 1.5 * noise(x * 8, y * 10 + 5) - 0.25)
  return mix(ground, 0xe0d3c2, vein * ease(0.2, 0.5, noise(x * 3 + 9, y * 4)) * 0.68)
}
