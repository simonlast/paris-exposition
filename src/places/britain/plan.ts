// Rooms of the British pavilion that the public could enter, in the frame of the
// entrance: +z out of the door, the river to the left (-x), metres from the axis
// of the street door. The drawing of them is in rooms.ts.
export const floor = 1
export const hall = { half: 6.85, near: -2.05, far: -10.2, top: 7.6 }
export const opening = { half: 1.37, top: 3.87, back: -10.62 }
export const gallery = {
  aisle: 1.33,
  half: 5.68,
  far: -29.9,
  step: 0.08,
  piers: [-14.85, -19.51, -24.19, -28.86],
  // Heights over the floor.
  beam: 3.07,
  cove: 4.02,
  lip: 4.32,
  apex: 5.44,
  bay: 6.3,
}
export const columns = [
  [-1.89, -9.62],
  [1.89, -9.62],
]
// Glazed roof lights, dark in the air photograph of 24 May 1925.
export const lights = {
  hall: { half: 4.7, near: -3, far: -9.3 },
  gallery: { left: 0.15, right: 3.1, half: 1.8 },
}
// Walls and furniture that stop a visitor, in the frame of the entrance.
export function britishHit(x: number, z: number, pad: number) {
  const a = Math.abs(x)
  const block = (l: number, r: number, near: number, far: number) =>
    x > l - pad && x < r + pad && z < near + pad && z > far - pad
  if (z > -1) return a > 2.3 - pad
  // The photographer of A47908 stood right against the wall of the street.
  if (z > hall.near - 0.1) return a > 1.05 - pad
  if (z > hall.far + pad) {
    if (a > hall.half - pad) return true
    for (const [cx, cz] of columns) if (Math.hypot(x - cx, z - cz) < 0.28 + pad) return true
    return (
      block(-0.85, 1.05, -4.05, -5.17) ||
      block(-2.17, -0.67, -7.59, -8.21) ||
      Math.hypot(x - 2.36, z + 8.62) < 0.17 + pad
    )
  }
  if (z > opening.back - pad) return a > opening.half - pad
  if (z < gallery.far + pad || a > gallery.half - pad) return true
  // Bays open to the aisle between the piers.
  const g = gallery
  for (const p of g.piers) if (a > g.aisle - pad && Math.abs(z - p) < 0.15 + pad) return true
  const k = g.piers.findIndex((p) => z > p)
  if (k < 0) return false
  const from = k ? g.piers[k - 1] : opening.back,
    to = g.piers[k]
  if (k === 0) return Math.abs(a - 2.35) < 0.31 + pad && Math.abs(z - to - 1.15) < 0.21 + pad
  const mid = (from + to) / 2 - 0.5
  return Math.abs(a - g.aisle - 0.95) < 0.63 + pad && Math.abs(z - mid) < 0.3 + pad
}

// Height of the ground, the five steps and the floors within.
export function britishHeight(x: number, z: number) {
  const a = Math.abs(x)
  if (z > 0.35) return a < 2.85 ? floor * Math.min(1, Math.max(0, (1.925 - z) / 1.75)) : 0
  if (z < gallery.far - 1 || a > hall.half) return 0
  const g = gallery
  if (z < g.piers[0] && z > g.far && a > g.aisle) return floor + g.step
  return floor
}

// The corner turns forward in four narrow steps, each deeper than the last.
export const steps = [
  { x: 3.62, z: 0 },
  { x: 3.85, z: -0.27 },
  { x: 4.01, z: -0.66 },
  { x: 4.1, z: -1.16 },
] as const
