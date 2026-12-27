// The Japanese restaurant by the river, R 16 on plan V of the report and a second building of
// plot 62. The plan gives its walls, the square kiosk and the edges of the terrace, the view from
// the air of 24 May 1925 its place and roofs. The origin is the north-west corner of the dining
// hall, x to the east and z to the river. See docs/places/italy-and-outer.md.
export const hall = { r: 10.5, s: 15.2, stub: 1.4 }
export const hallRoof = { l: -2.4, r: 11, n: -0.95, s: 15.55, eave: 2.85, slope: 0.5 }
export const pentRoof = { l: -5.9, r: -2.2, n: 6.2, s: 15.3 }
export const kiosk = { x: -8.69, z: 10.16, half: 3.05, corner: 1.75, eaves: 4, cap: 2.1 }
export const terrace = { l: -13.6, r: 12.1, n: -5, s: 15.9 }
// Between the terrace and Austria the quay below lies open to the sky.
export const gap = { r: 14.8, n: 3.4 }
// White parasols of the garden, as they show from the air.
export const parasols: readonly (readonly [number, number])[] = [
  [-9.1, -0.6],
  [-6.9, 0.6],
  [-12.6, 3.4],
  [-12.5, 6.1],
  [-12.6, 14.4],
  [-12.3, -2.4],
  [-10.6, 2.5],
]
export const shrubs: readonly (readonly [number, number, number])[] = [
  [-4.3, 1.4, 0.8],
  [-3.5, 2.7, 0.62],
  [-4.6, 3.6, 0.7],
  [-3.3, 4.6, 0.55],
  [-12.9, 0.6, 0.6],
  [-6, 4.7, 0.5],
]
export function japonHit(x: number, z: number, pad: number) {
  const box = (l: number, r: number, n: number, s: number) =>
    x > l - pad && x < r + pad && z > n - pad && z < s + pad
  const { r, s, stub } = hall
  // North and east walls, then the returns at the open sides.
  if (box(0, r, 0, 0.16) || box(r - 0.16, r, 0, s) || box(0, 0.16, 0, stub) || box(0, 0.16, s - stub, s))
    return true
  if (box(0, r, s - 0.16, s)) return true
  for (const a of [1.6, 9])
    for (const b of [1.4, 13.7]) if (box(a - 0.1, a + 0.1, b - 0.1, b + 0.1)) return true
  for (const b of [4.4, 7.6, 10.8]) if (box(-0.1, 0.1, b - 0.1, b + 0.1)) return true
  // The kiosk opens in the middle of each side.
  const { half, corner } = kiosk
  const [a, b] = [Math.abs(x - kiosk.x), Math.abs(z - kiosk.z)]
  const near = (t: number) => Math.abs(t - half) < 0.42 + pad
  if (
    (near(a) && b < half + 0.1 && b > half - corner - pad) ||
    (near(b) && a < half + 0.1 && a > half - corner - pad)
  )
    return true
  if (Math.hypot(a, b) < 1 + pad) return true
  const t = terrace
  if (
    box(t.l - 0.1, t.l + 0.1, t.n, t.s) ||
    box(t.l, gap.r, t.s - 0.1, t.s + 0.1) ||
    box(t.r - 0.1, gap.r, gap.n, t.s)
  )
    return true
  for (const [u, v] of parasols) if (Math.hypot(x - u, z - v) < 0.45 + pad) return true
  for (const [u, v, q] of shrubs) if (Math.hypot(x - u, z - v) < q * 0.9 + pad) return true
  return false
}
