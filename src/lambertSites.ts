// Lawn edges in Lambert's garden. The September view locates the west
// curb and two planters. Outer extents are estimates from A45593S.
export const plots = [
  { west: 10.54, east: 21.8, north: 148.62, south: 167.5 },
  { west: 20.2, east: 29.83, north: 137.27, south: 141.33 },
]
export const tubs = [
  [12.22, 151.53],
  [12.45, 155.03],
]
export const spires = [137.84, 151.81, 154.62, 160.81, 162.22]
export const freestanding = 20.82,
  paired = 20.47
export function inLambert(x: number, z: number) {
  if (x < 10 || x > 31 || z < 136 || z > 169) return false
  for (const p of plots)
    if (x > p.west - 0.35 && x < p.east + 0.35 && z > p.north - 0.35 && z < p.south + 0.35) return true
  return false
}
