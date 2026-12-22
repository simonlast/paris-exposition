// Edge of the soil of the small lawn by the garden porch, see gantCorner.ts.
export const west = 10.64,
  east = 13.05,
  north = 143.95,
  south = 150.7

export function inGantCorner(x: number, z: number, pad = 0.3) {
  const reach = 0.43 + pad
  if (x < west - reach || x > east + reach || z < north - reach || z > south + reach) return false
  const dx = west + 1.9 - x,
    dz = z - south + 1.9
  return dx < 0 || dz < 0 || Math.hypot(dx, dz) < 1.9 + reach
}
