// Estimates from floor rays in A45587S and A47152S.
// The upper row recedes along z.
export const pomoneSeats = [
  // Right margin of A45587S, facing the path beside the low bed.
  [42.22, 143.41, 104],
  // A47152S and A47153S. Two backs face the camera beside the low bed.
  // The nearer two crossed frames show their seats in profile.
  [28.13, 114.08, 158],
  [27.63, 114.21, 153],
  [26.31, 111.83, -149],
  [22.88, 108.34, -145],
  [38.28, 136.53, -81],
  [39.15, 130.27, -9],
  [39.69, 130.28, -4],
  [40.23, 130.26, 4],
  [40.73, 130.27, 1],
  [41.24, 130.32, 6],
  [47.49, 128.58, 87],
  [47.45, 129.11, 83],
  [47.49, 129.63, 95],
  [47.51, 130.15, 90],
  [47.46, 130.74, 86],
]
// A45587S shows a crown above the cornice and foliage in the first
// visible opening. A47152S excludes a crown above the end fascia.
// The two sight lines bound the depth without locating the trunk exactly.
export const pomoneTree = { x: 64.99, z: 101.89, lean: 0.063, height: 15.07, width: 0.8, angle: 4.9 }
// Front right of A47152S. The visible widths, heights and sight lines
// constrain the crowns more directly than their distance from the lens.
// Two visible rims in the October exposures. Foot levels are obscured.
// The soil sits below the chamfer, with the root stock inside the fill.
export const soilDepth = 0.019
export const pomonePots = [
  { x: 25.75, z: 113.28, width: 1.61, height: 1.46, top: 3.76, radius: 0.51, rim: 0.97 },
  { x: 23.37, z: 111.2, width: 1.97, height: 1.87, top: 4.075, radius: 0.51, rim: 0.865 },
]
// The stair beds share a darker stone than the plaster above them.
// Finish and hue estimated from the relative value of the two rims.
export const bedStone = 0x908679
// The general plan sets the hall about 6 m too far north. This centre comes
// from A47096S solved with the Lambert plates, and the aerial plate of 24 May
// 1925 agrees to about half a metre. Stairs, beds and gallery follow it.
export const pomoneSite = { x: 41.28, z: 117.42 }
function hallPoint(u: number, r: number) {
  return { x: pomoneSite.x - (u + r) / Math.SQRT2, z: pomoneSite.z + (u - r) / Math.SQRT2 }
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
  [21.227, 106.868, 59],
  [20.855, 107.141, 93],
  [20.217, 107.345, 119],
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
// The planting goes on from that bed to the outer corner of the garden room and back along its
// end wall. The kerb of plate CNAM-II-4, taken in June, lies on the ground at u = 10.95, with its corner
// near r = 7.5 and its far end near r = -3.6. A47152S has the dark hedge against the plinth too.
// Lengths run along u and widths along r.
const plot = (u0: number, u1: number, r0: number, r1: number) => ({
  ...hallPoint((u0 + u1) / 2, (r0 + r1) / 2),
  length: u1 - u0,
  width: r1 - r0,
})
export const pomoneCorner = {
  rim: 0.34,
  end: plot(9.99, 10.95, -3.6, 7.39),
  front: plot(7.49, 9.99, 4.36, 6.43),
  gap: plot(9.63, 9.99, 6.43, 7.39),
}
// Beyond the tubs, along the paving: a hedge as high as the chest, of broad dark leaves, in June
// (CNAM-II-4). A47152S, in October, looks past its end. Its foot is read through the chairs, to
// about half a metre. Another arm towards the avenue is left out: October has loose flowers there.
export const pomoneScreen = { rim: 0.12, ...plot(9.9, 10.85, 12.6, 20.2) }
const borders = [
  pomoneScreen,
  pomoneHedge,
  pomoneReturn,
  pomoneBorder,
  pomoneCorner.end,
  pomoneCorner.front,
  pomoneCorner.gap,
]
export function hitsPomoneGarden(x: number, z: number) {
  if (x < 19.2 || x > 66.2 || z < 100.5 || z > 144.5) return false
  if (z < 108.5 && wireSeats.some(([u, v]) => (x - u) ** 2 + (z - v) ** 2 < 0.6 ** 2)) return true
  if ((x - pomoneTree.x) ** 2 + (z - pomoneTree.z) ** 2 < 1.02 ** 2) return true
  if (x > 35.52 && x < 45.75 && z > 126.22 && z < 129.7) return true
  if (x > 34.81 && x < 37.24 && z > 129.15 && z < 139.74) return true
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
export const aisleChart = { x: 18.7, z: 116, y: 0, width: 11, height: 11, density: 64, reach: 1.1 }
