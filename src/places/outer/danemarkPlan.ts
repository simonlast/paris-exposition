// Measures of the Danish pavilion by Kay Fisker, plot 79. The outline is on plan VII of the
// report, the heights come from plate II-73 and from the brick courses behind the Greek house in
// A47119S. The origin is the middle of the house, x to the east and z to the river. Everything
// is repeated by a half turn. See docs/places/italy-and-outer.md.
export const half = { x: 6.95, z: 6 }
// One course of bricks on edge and one of white stone. Every height is a number of these.
export const course = 0.19
export const brick = 0.105
export const low = 22
export const high = 53
export const sill = 7
export const head = 44
// Half widths of the two arms of the tall cross, and of the openings in their ends.
export const arm = { x: 2.83, z: 2.79 }
export const door = { half: 0.92, deep: 1.2 }
export const light = { half: 0.9, deep: 1.25, sill: 8 }
// The platform before each door and its stair, which widens to one side. Distances are taken
// along the wall, positive towards the platform.
export const stair = { out: 1.35, end: 2.8, start: -1.23, tread: 0.605, steps: 7 }
// How far the outer edge lies from the wall: straight along the platform, then running out.
export function flare(s: number) {
  const t = 0.25 - s
  return stair.out + (t > 0 ? 0.43 * (t < 1 ? t * t * 0.5 : t - 0.5) : 0)
}
// The front edge of a step, d from the wall. The lower ones turn towards the avenue.
export const nosing = (k: number, d: number) =>
  stair.start - k * stair.tread + (0.24 * k * d) / stair.steps
export function danemarkLevel(x: number, z: number) {
  // The half turn, then the distance from the wall and the place along it.
  const k = Math.sign(x) || 1
  const [d, s] = [k * x - half.x, k * z]
  const { end, steps } = stair
  if (d > flare(s) || s > end || s < nosing(steps, d)) return 0
  if (d < -door.deep + 0.1) return 0
  let n = 0
  while (s < nosing(n, d)) n++
  return Math.max(0.05, (sill - n) * course)
}
export function danemarkHit(x: number, z: number, pad: number) {
  const k = Math.sign(x) || 1
  const [d, s] = [k * x - half.x, k * z]
  // The deep doorways are open, the doors behind them shut.
  if (Math.abs(s) < door.half - pad && d > -door.deep + 0.06 + pad)
    return d < stair.out + 0.2 && d > stair.out - 0.05 - pad
  if (Math.abs(x) < half.x + pad && Math.abs(z) < half.z + pad) return true
  // The edge of the platform and the rail along it.
  const { end, start, tread, steps } = stair
  if (s > start - tread * (steps - 1) + 0.6 && s < end + pad) {
    if (s > end - 0.05 && d < stair.out + pad) return true
    if (Math.abs(d - flare(s) + 0.08) < 0.06 + pad) return true
  }
  return false
}
