// The pavilion of the Compagnie royale asturienne des Mines, R 42b on plan VI: a square body whose
// front looks south-east, with a fountain at each front corner. The camera of A47889 was solved on
// the plan and on the symmetry of the front, to about 3 of the plate's 2,000 pixels. It gives the
// heights. x runs along the front, z out of it, 0 is the ground.
type P = readonly [number, number]
export const asturiennePlace = { x: 113.35, z: -187.93, bearing: -51.78 } as const
export const face = 3.95
export const front = 2.42
export const tower = { x: 3.3, z: 3.35 } as const
// Half the body, its cut corners at the back, and the low room behind.
export const body = { half: 3.9, cut: 2.62, high: 5.25 } as const
export const annexe = { half: 2.25, back: -6.45, high: 3.2 } as const
export const steps = [
  { y: 0.15, z: 4.52, wide: 1.45, short: 1.15 },
  { y: 0.07, z: 4.85, wide: 1.8, short: 1.4 },
] as const
// Rim of the great basin on the right, the other is its mirror image.
export const basin: readonly P[] = [
  [3.05, 4.2],
  [3.32, 5.22],
  [4.85, 5.22],
  [5.22, 4.85],
  [5.22, 3.32],
  [4.2, 3.05],
]
export const asturienneLevel = (x: number, z: number) => {
  if (z > face) for (const s of steps) if (Math.abs(x) < s.wide && z < s.z) return s.y
  return 0
}
// No source shows the room, so the doors are shut.
export function asturienneHit(x: number, z: number, pad: number) {
  const a = Math.abs(x)
  if (
    a < body.half + pad &&
    Math.abs(z) < body.half + 0.1 + pad &&
    a - z < body.half + body.cut + 1.4 * pad
  )
    return true
  if (a < annexe.half + pad && z < 0 && z > annexe.back - pad) return true
  // Fountains with their wire, and the round shrubs before the front.
  if (a > 2.7 - pad && a < 5.6 + pad && z > 2.7 - pad && z < 5.6 + pad) return true
  return Math.hypot(a - 2.33, z - 5) < 0.55 + pad
}
const own = (x: number, z: number) => {
  const a = (asturiennePlace.bearing * Math.PI) / 180,
    [dx, dz] = [x - asturiennePlace.x, z - asturiennePlace.z]
  return [dx * Math.cos(a) + dz * Math.sin(a), dz * Math.cos(a) - dx * Math.sin(a)] as const
}
export const asturienneHeight = (x: number, z: number) => asturienneLevel(...own(x, z))
export const byAsturienne = (x: number, z: number) => {
  const [u, v] = own(x, z)
  return Math.abs(u) < 5.7 && v > -7 && v < 5.7
}
