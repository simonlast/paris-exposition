// Measures of the Turkish pavilion, "G 104" on plan V of the report. The plan gives its walls and
// piers. A postcard by A. Noyer, solved against it, gives every height and the whole front to the
// garden. The origin is the north-west corner, x to the east and z to the river. See
// docs/places/italy-and-outer.md.
export type Spot = readonly [number, number]
export const long = 18.1
export const deep = 12.3
export const wall = 0.3
// The domed block to the west, then the lower hall.
export const block = { r: 8.2, top: 7.75 }
export const eave = 5.6
export const dome = { x: 3.95, z: 6.2, half: 3.75, side: 1.95, line: 10.73, eave: 11.75, foot: 12.35, top: 15.7 }
// Heights shared by all fronts: a plinth line, a band and the foot of the arches.
export const plinth = 0.65
export const band = { y: 2.61, h: 0.14 }
export const spring = 2.94
// Sunk panels between broad piers, along each side from the west end, and the porches.
export const panels: readonly Spot[] = [
  [8.35, 10.2],
  [11.8, 13.5],
  [15.6, 17.1],
]
export const porch = { a: 2.25, b: 5.3, out: 0.9 }
export const gate = { a: 4.45, b: 8.15 }
export const piers: readonly (readonly [number, number, number, number])[] = [
  [11.35, 3.5, 1, 0.24],
  [14.8, 3.5, 1, 0.24],
  [11.35, 8.55, 1, 0.24],
  [14.8, 8.55, 1, 0.24],
]
// Corners of the octagon under the dome: a stout pier on each diagonal side.
export const corners: readonly Spot[] = [
  [1.55, 3.7],
  [6.6, 3.7],
  [1.55, 8.7],
  [6.6, 8.7],
]
// Two white tents on stars of posts in the garden, and the striped mast.
export const tents: readonly Spot[] = [
  [26.9, 2.7],
  [37.1, 2.3],
]
export const tent = { r: 2.45, legs: 1.45 }
export const mast: Spot = [22.9, 5.5]
export const boxes: readonly Spot[] = [
  [long + 0.65, 8.65],
  [long + 0.65, 3],
]
export function turquieHit(x: number, z: number, pad: number) {
  const box = (l: number, r: number, n: number, s: number) => x > l - pad && x < r + pad && z > n - pad && z < s + pad
  const door = (a: number, b: number, at: number) => at > a + pad && at < b - pad
  // The three doors stand open: to the avenue, to the river and to the garden.
  const middle = (porch.a + porch.b) / 2
  if ((box(0, long, 0, wall) || box(0, long, deep - wall, deep)) && !door(middle - 0.8, middle + 0.8, x)) return true
  if (box(0, wall, 0, deep)) return true
  if (box(long - wall, long, 0, deep) && !door(deep - 6.87, deep - 5.58, z)) return true
  for (const [a, b, w, d] of piers) if (box(a - w / 2, a + w / 2, b - d / 2, b + d / 2)) return true
  for (const [a, b] of corners) if (Math.hypot(x - a, z - b) < 0.62 + pad) return true
  for (const [a, b] of boxes) if (box(a - 0.35, a + 0.35, b - 0.95, b + 0.95)) return true
  if (Math.hypot(x - mast[0], z - mast[1]) < 0.12 + pad) return true
  for (const [a, b] of tents) {
    const d = Math.hypot(x - a, z - b)
    if (d < tent.legs + 0.1 + pad && d > tent.legs - 0.1 - pad) {
      const e = (Math.atan2(x - a, z - b) * 6) / (2 * Math.PI)
      if (Math.abs(e - Math.round(e)) < 0.1 + pad * 0.35) return true
    }
  }
  return false
}
