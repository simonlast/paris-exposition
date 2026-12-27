// The press restaurant and press club, I 109 on plan IV of the report: one low building among the
// trees of the quincunx, whose trunks stand in its walls and come up through its roof. Site metres,
// read from the plan. The trunks of the south wall fall on those of A73233X and A48046S to a hand's
// breadth, which give the heights. Plain data, no three.js.
export const rows = {
  x: [-119.6, -114.1, -108.9, -103.5, -98.2, -92.8, -87.3],
  z: [247.4, 252.5, 257.5, 262.4, 267.6, 272.7, 277.45],
} as const
// Kitchens under a lean-to on the side of the street, then the building itself in four parts.
export const kitchen = { l: -121.95, r: -119.2, n: 242.65, s: 267.95, high: 4.4 } as const
export const blocks = [
  { l: -119.3, r: -92.8, n: 242.65, s: 267.95 },
  { l: -119.65, r: -92.8, n: 267.95, s: 277.3 },
  { l: -92.8, r: -87.1, n: 247.6, s: 252.5 },
  { l: -92.8, r: -87.1, n: 267.6, s: 272.75 },
] as const
export const bay = { x: -92.75, z: 260.05, r: 2.1 } as const
export const hall = { l: -109, r: -98.2, n: 252.5, s: 267.6 } as const
export const heights = {
  roof: 3.78,
  fascia: 3.56,
  head: 3.24,
  transom: 2.86,
  sill: 0.92,
  wing: 3.98,
  hip: 5.4,
} as const
// The lavatories behind a screen on the north side.
export const closets = {
  l: -106.1,
  r: -100.35,
  n: 238.35,
  s: 241.35,
  screen: { l: -107.15, r: -98.95, z: 237.35, s: 238.6 },
} as const

export function presseHit(x: number, z: number, pad: number) {
  const on = (l: number, r: number, n: number, s: number) =>
    x > l - pad && x < r + pad && z > n - pad && z < s + pad
  const { screen: c } = closets
  return (
    on(kitchen.l, kitchen.r, kitchen.n, kitchen.s) ||
    blocks.some((b) => on(b.l, b.r, b.n, b.s)) ||
    Math.hypot(x - bay.x, z - bay.z) < bay.r + pad ||
    on(closets.l, closets.r, closets.n, closets.s) ||
    on(c.l, c.r, c.z - 0.06, c.z + 0.06) ||
    on(c.l - 0.06, c.l + 0.06, c.z, c.s) ||
    on(c.r - 0.06, c.r + 0.06, c.z, c.s)
  )
}
// Trees that stand in the building.
export const inPresse = (x: number, z: number) => x > -123 && x < -86 && z > 246 && z < 279
