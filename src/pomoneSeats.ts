import plan from './places.json' with { type: 'json' }

// Estimates from floor rays in A45587S and A47152S.
// The upper row recedes along z.
export const pomoneSeats = [
  // Right margin of A45587S, facing the path beside the low bed.
  [41.02, 136.91, 104],
  // A47152S and A47153S. Two backs face the camera beside the low bed.
  // The nearer two crossed frames show their seats in profile.
  [26.93, 107.58, 158],
  [26.43, 107.71, 153],
  [25.11, 105.33, -149],
  [21.68, 101.84, -145],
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
// visible opening. A47152S excludes a crown above the end fascia.
// The two sight lines bound the depth without locating the trunk exactly.
export const pomoneTree = { x: 63.79, z: 95.39, lean: 0.063, height: 15.27, width: 0.8, angle: 3.95 }
// Front right of A47152S. The visible widths, heights and sight lines
// constrain the crowns more directly than their distance from the lens.
// Two visible rims in the October exposures. Foot levels are obscured.
// The soil sits below the chamfer, with the root stock inside the fill.
export const soilDepth = 0.019
export const pomonePots = [
  { x: 24.55, z: 106.78, width: 1.61, height: 1.46, top: 3.76, radius: 0.51, rim: 0.97 },
  { x: 22.17, z: 104.7, width: 1.97, height: 1.87, top: 4.075, radius: 0.51, rim: 0.865 },
]
// The stair beds share a darker stone than the plaster above them.
// Finish and hue estimated from the relative value of the two rims.
export const bedStone = 0x908679
const site = plan.find((p) => p.kind === 'pomone')!
function hallPoint(u: number, r: number) {
  return { x: site.x - (u + r) / Math.SQRT2, z: site.z + (u - r) / Math.SQRT2 }
}
// Rear hedge in A47152S and A47153S. Return the stair bed into
// the recess against the right salon. Depth is an estimate.
export const pomoneReturn = {
  ...hallPoint(8.56, 6.91),
  length: 2.14,
  width: 0.96,
}
// A47152S and A47153S. The clipped row runs from the left margin
// to the stair bed. The depth and the unseen end are estimates.
export const pomoneHedge = {
  ...hallPoint(-9.735, 6.02),
  length: 4.5,
  width: 0.96,
  rim: 0.42,
}
// Round foreground seats, from October A47152S floor rays at y=.44 m.
export const wireSeats = [
  [20.027, 100.368, 59],
  [19.655, 100.641, 93],
  [19.017, 100.845, 119],
]
// Low rim behind three wire chairs, visible through the gaps in A47152S.
// Aligned with the tubs. Only the near edge and left end are resolved.
export const pomoneBorder = {
  x: pomonePots[1].x + (-2.855 + 0.505) * Math.SQRT1_2,
  z: pomonePots[1].z + (-2.855 - 0.505) * Math.SQRT1_2,
  length: 1.65,
  width: 0.49,
  rim: 0.164,
}
const borders = [pomoneHedge, pomoneReturn, pomoneBorder]
export function hitsPomoneGarden(x: number, z: number) {
  if (x < 18 || x > 65 || z < 94 || z > 138) return false
  if (z < 102 && wireSeats.some(([u, v]) => (x - u) ** 2 + (z - v) ** 2 < 0.6 ** 2)) return true
  if ((x - pomoneTree.x) ** 2 + (z - pomoneTree.z) ** 2 < 1.02 ** 2) return true
  if (x > 34.32 && x < 44.55 && z > 119.72 && z < 123.2) return true
  if (x > 33.61 && x < 36.04 && z > 122.65 && z < 133.24) return true
  for (const bed of borders) {
    const dx = x - bed.x,
      dz = z - bed.z
    if (
      Math.abs(dz - dx) < (bed.length / 2 + 0.39) * Math.SQRT2 &&
      Math.abs(dz + dx) < (bed.width / 2 + 0.39) * Math.SQRT2
    )
      return true
  }
  if (pomonePots.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < 0.977 ** 2)) return true
  return pomoneSeats.some(([u, v]) => (x - u) ** 2 + (z - v) ** 2 < 0.55 ** 2)
}

// Local paving around the October seating group. Chart z decreases northward.
export const aisleChart = { x: 17.5, z: 109.5, y: 0, width: 11, height: 11, density: 64, reach: 1.1 }
