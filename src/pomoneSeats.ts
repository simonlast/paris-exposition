// Estimates from floor rays in A45587S and A47152S.
// The upper row recedes along z.
export const pomoneSeats = [
  // Right margin of A45587S, facing the path beside the low bed.
  [41.02, 136.91, 104],
  // The two unobscured slatted backs to the right of A47152S.
  [26.66, 107.54, -123],
  [26.32, 107.94, -117],
  [37.08, 130.03, -81],
  [37.95, 123.77, -9],
  [38.49, 123.78, -4],
  [39.03, 123.76, 4],
  [39.53, 123.77, 1],
  [40.04, 123.82, 6],
  [46.29, 122.08, 87],
  [46.25, 122.61, 83],
  [46.29, 123.13, 95],
  [46.31, 123.65, 90],
  [46.26, 124.24, 86],
]
// A45587S shows a crown above the cornice and foliage in the first
// visible opening. Keep the crown behind the left wing in A47152S.
// The two sight lines bound the depth without locating the trunk exactly.
export const pomoneTree = { x: 55.78, z: 107.81, height: 11.71, width: 0.873, angle: 3.916 }
// Front right of A47152S. The visible widths, heights and sight lines
// constrain the crowns more directly than their distance from the lens.
export const pomonePots = [
  { x: 24.61, z: 106.78, width: 1.93, height: 1.89, top: 4.26, radius: 0.567 },
  { x: 22.21, z: 104.7, width: 1.97, height: 1.878, top: 4.028, radius: 0.567 },
]
export function hitsPomoneGarden(x: number, z: number) {
  if (x < 20 || x > 61 || z < 101 || z > 138) return false
  if ((x - pomoneTree.x) ** 2 + (z - pomoneTree.z) ** 2 < 0.81 ** 2) return true
  if (x > 34.32 && x < 44.55 && z > 119.72 && z < 123.2) return true
  if (x > 33.61 && x < 36.04 && z > 122.65 && z < 133.24) return true
  if (pomonePots.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < 0.977 ** 2)) return true
  return pomoneSeats.some(([u, v]) => (x - u) ** 2 + (z - v) ** 2 < 0.55 ** 2)
}
