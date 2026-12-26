import type { P } from './alsace.ts'

// Measures of the pavilion of the Commissariat général, plot 114, G 76 on plate VII. The origin is
// the middle of the salon, x runs to the north-east and z out of the porch to the south-east. The
// plan gives the walls. Notices 00159175 and 00159176 were each solved on it, which gives the
// heights. See research/atlas/commissariat.md.
export const floor = 0.48
// The tall eight-sided part: half its length and depth, and where its short sides begin.
export const hall = { x: 8.63, z: 6.73, cut: 2.53, top: 7 }
export const eave = { out: 0.95, low: 6.92, high: 7.46 }
export const low = 4.3
// The walls of the salon inside it.
export const salon = { x: 7.3, z: 5.66, cut: 2.28, ceiling: 6.21 }
export const column = { x: 3.95, z: 4, X: 5.72, Z: 2.35, top: 5.14 }

const eight = (x: number, z: number, cut: number): P[] => [
  [-x + cut, z],
  [x - cut, z],
  [x, z - cut],
  [x, -z + cut],
  [x - cut, -z],
  [-x + cut, -z],
  [-x, -z + cut],
  [-x, z - cut],
]
// Corners in the order a visitor meets them who keeps the building on the left hand.
export const outside = eight(hall.x, hall.z, hall.cut)
export const inside = eight(salon.x, salon.z, salon.cut)

// The porch bows out between two blocks of wall. All its curved edges run alike.
export const porch = {
  half: 4.4,
  door: 8.95,
  bow: (x: number) => 11.56 - 0.07 * x * x,
  block: 2.9,
  column: 1.08,
  ceiling: 4.74,
  top: 5.8,
}
// Doorways in the wall behind the porch. The middle one stands open.
export const doorways: readonly P[] = [
  [-2.68, -1.38],
  [-0.66, 0.66],
  [1.38, 2.68],
]
export const doorHead = 3.62
// The front edge of the top step, which swings forward in the middle like the porch.
export const steps = { half: 4.8, going: 0.36, rise: 0.16, count: 3 }
export const stepEdge = (x: number, k: number) => {
  const wide = steps.half + k * steps.going
  const t = Math.min(1, Math.abs(x) / wide)
  return 11.3 + k * steps.going + 0.6 * (1 + Math.cos(Math.PI * t))
}
export const vestibule = { half: 3.92, back: 5.98, front: 8.78, ceiling: 4.2 }

// The low wings, each as an outline that keeps the tall part on its open side.
export const wings = {
  east: [
    [hall.x, 4.42],
    [11.8, 4.42],
    [11.8, -4.42],
    [hall.x, -4.42],
  ],
  west: [
    [-hall.x, -4.12],
    [-11.4, -4.12],
    [-11.4, 4.8],
    [-hall.x, 4.8],
  ],
  north: [
    [6.1, -hall.z],
    [6.1, -11.4],
    [2.9, -11.4],
    [2.9, -12.5],
    [-3.05, -12.5],
    [-3.05, -11.4],
    [-6.3, -11.4],
    [-6.3, -hall.z],
  ],
  right: [
    [4.4, 9.98],
    [6.12, 9.98],
    [6.12, hall.z],
  ],
  left: [
    [-6.12, hall.z],
    [-6.12, 9.98],
    [-4.4, 9.98],
  ],
} satisfies Record<string, P[]>

const within = (x: number, z: number, l: number, r: number, a: number, b: number) =>
  x > l && x < r && z > a && z < b
// The way in: up the steps, through the middle door and the vestibule, into the salon.
export function commissariatHit(x: number, z: number, pad = 0) {
  const p = Math.max(pad, 0)
  const near = (l: number, r: number, a: number, b: number) => within(x, z, l - p, r + p, a - p, b + p)
  // Outside everything.
  if (!near(-11.5, 11.9, -12.6, 13.2)) return false
  if (z > porch.door - 0.42) {
    const X = Math.abs(x)
    if (Math.hypot(X - porch.column, z - 11.3) < 0.24 + p) return true
    if (near(porch.block, porch.half, 9.7, 11.05) || near(-porch.half, -porch.block, 9.7, 11.05))
      return true
    if (X < porch.half - p && z > porch.door + p) return false
    if (X < 0.66 - p) return false
    if (z < vestibule.front - p) return X > vestibule.half - p
    return X < porch.half + p ? z < 11.05 + p : X < 6.12 + p && z < 9.98 + p
  }
  if (Math.abs(x) < 0.66 - p && z > vestibule.front - p - 0.01) return false
  if (z > salon.z - p - 0.01 && z < vestibule.front - p && Math.abs(x) < 3.05 - p) return false
  if (z > vestibule.back + p && z < vestibule.front - p && Math.abs(x) < vestibule.half - p) return false
  // The salon and its furniture.
  const [X, Z] = [Math.abs(x), Math.abs(z)]
  if (X < salon.x - p && Z < salon.z - p && X + Z < salon.x + salon.z - salon.cut - p * 1.42) {
    for (const [a, b] of [
      [column.x, column.z],
      [column.X, column.Z],
    ])
      if (Math.hypot(X - a, Z - b) < 0.2 + p) return true
    return furniture.some(([l, r, a, b]) => near(l, r, a, b))
  }
  const [tx, tz] = [hall.x + p, hall.z + p]
  if (X < tx && Z < tz && X + Z < hall.x + hall.z - hall.cut + p * 1.42) return true
  return (
    near(hall.x, 11.8, -4.42, 4.42) ||
    near(-11.4, -hall.x, -4.12, 4.8) ||
    near(-6.3, 6.1, -11.4, -hall.z) ||
    near(-3.05, 2.9, -12.5, -11.4) ||
    near(-6.12, 6.12, hall.z, porch.door)
  )
}
// The long table and the pieces along the walls: left, right, back and front.
export const furniture: readonly (readonly [number, number, number, number])[] = [[-1.6, 2, -1.75, 0.35]]
export function commissariatLevel(x: number, z: number) {
  if (z < 11.3 && Math.abs(x) < steps.half) return floor
  if (z < 11.5) {
    const over = Math.abs(x) - steps.half
    if (z > 11 && over < steps.going * 2)
      return Math.max(0, floor - steps.rise * Math.ceil(Math.max(0, over) / steps.going))
    return 0
  }
  for (let k = 0; k < steps.count; k++)
    if (Math.abs(x) < steps.half + k * steps.going && z < stepEdge(x, k)) return floor - k * steps.rise
  return 0
}
