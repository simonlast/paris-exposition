// Measures of the pavilion of Swiss tourism, plot 81, "G 110" on plan V of the report. The plan
// gives walls, benches and beds; photograph 00159149 of the ministry, solved against it, the
// heights. Lengths are those of the plan; `outerSize` enlarges the whole. The origin is the south-west corner, x to the east and z to the river. See
// docs/places/italy-and-outer.md.
export const wide = 12.6
export const deep = 10.8
export const wall = 0.16
export const floor = 0.1
export const sill = 0.75
export const beam = { y: 2.14, h: 0.2, side: 1.75, front: 0.27 }
export const eave = { out: 0.76, y: 3.02 }
export const slope = 1.06
// A room in each corner, and the glazed cases that narrow both doors to the hall.
export const room = { w: 3.9, d: 2.9 }
export const mouth = { a: 4, b: 5.2, d: 1.15 }
export const beds = { n: -8.1, s: -2.75, out: 1.05 }
export const benches: readonly (readonly [number, number, number])[] = [
  [-0.45, -1.35, -90],
  [-0.45, -9.4, -90],
  [wide + 0.45, -1.35, 90],
  [wide + 0.45, -9, 90],
  [2.2, 0.75, 0],
  [wide - 2.2, 0.75, 0],
]
export const pots: readonly (readonly [number, number])[] = [
  [4.15, 0.62],
  [wide - 4.15, 0.62],
]
export const poles: readonly (readonly [number, number])[] = [
  [-3.6, -0.8],
  [wide + 2.2, -8.55],
]
// The long folding bench and the folding chairs, placed by the feet that the photograph shows.
export const slatBench = { x: -4.4, n: -2.06, s: 0.82, h: 0.4 }
export const seats: readonly (readonly [number, number, number])[] = [
  [-3.35, 0.45, -75],
  [-3.3, -1.75, -100],
  [-2.9, 2.3, -30],
  [-0.9, 4.6, 160],
]
export function suisseHit(x: number, z: number, pad: number) {
  const box = (l: number, r: number, n: number, s: number) => x > l - pad && x < r + pad && z > n - pad && z < s + pad
  // By symmetry one quarter is enough for the house.
  const u = Math.min(x, wide - x)
  const v = Math.min(-z, deep + z)
  const quarter = (l: number, r: number, n: number, f: number) => u > l - pad && u < r + pad && v > n - pad && v < f + pad
  if (quarter(-beds.out * (z > beds.n && z < beds.s ? 1 : 0), wall, 0, deep)) return true
  if (quarter(0, mouth.a, 0, wall) || quarter(mouth.a, mouth.b, mouth.d * 0.5, mouth.d)) return true
  if (quarter(room.w - 0.1, room.w, 0, room.d) || quarter(0, 0.9, room.d - 0.1, room.d) || quarter(2.6, room.w, room.d - 0.1, room.d)) return true
  for (const [a, b, turn] of benches) if (turn ? box(a - 0.25, a + 0.25, b - 1, b + 1) : box(a - 1, a + 1, b - 0.25, b + 0.25)) return true
  if (box(slatBench.x - 0.2, slatBench.x + 0.2, slatBench.n, slatBench.s)) return true
  for (const [a, b] of seats) if (Math.hypot(x - a, z - b) < 0.25 + pad) return true
  for (const [a, b] of pots) if (Math.hypot(x - a, z - b) < 0.3 + pad) return true
  for (const [a, b] of poles) if (Math.hypot(x - a, z - b) < 0.12 + pad) return true
  return false
}
