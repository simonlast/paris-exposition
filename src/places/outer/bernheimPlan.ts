// Two small houses side by side on the Cours-la-Reine, between Yugoslavia and the Soviet Union, on
// plan VII of the official report. Plain data, no three.js. Each frame has its origin at the
// middle of the front, x to the east and z out to the avenue by the river.
//
// The ministry's photograph 00159163 shows the western one with the name of the art publishers
// Bernheim-Jeune, and the bay with a niche between two doors that the plan draws there. The report
// has the two names the wrong way round.
export const bernheim = { x: -128.44, z: -107.71, bearing: -6.3 } as const
export const maison = { x: -113.81, z: -108.9, bearing: -6.2 } as const

export const house = { half: 4.02, deep: 13.4, top: 5, cornice: 5.28 } as const
// Corners of the bay's walls, from the wall in the west round to the east.
export const bay = [
  [-2.24, 0],
  [-2.24, 0.68],
  [-1.2, 1.56],
  [1.2, 1.56],
  [2.24, 0.68],
  [2.24, 0],
] as const
export const plate = [
  [-2.62, 0],
  [-2.62, 0.86],
  [-1.5, 1.9],
  [1.5, 1.9],
  [2.62, 0.86],
  [2.62, 0],
] as const

// The house of the artists: 7.9 m to the frame over its roof, 4.4 m to the top of the white walls.
export const artists = {
  half: 4.16,
  deep: 14.9,
  wall: 4.4,
  top: 7.9,
  stairs: -10,
  court: { half: 2.1, back: -20 },
} as const
export const artistsBay = [
  [-2.4, 0],
  [-1.2, 1.12],
  [1.2, 1.12],
  [2.4, 0],
] as const

const inside = (x: number, z: number, line: readonly (readonly [number, number])[], pad: number) => {
  // A convex outline whose corners run anticlockwise seen from above with z down.
  let hit = true
  line.forEach(([a, b], i) => {
    const [c, d] = line[(i + 1) % line.length]
    const long = Math.hypot(c - a, d - b)
    if (((c - a) * (z - b) - (d - b) * (x - a)) / long > pad) hit = false
  })
  return hit
}
export const bernheimHit = (x: number, z: number, pad: number) =>
  (Math.abs(x) < house.half + 0.08 + pad && z < 0.1 + pad && z > -house.deep - 0.35 - pad) ||
  (z >= 0 && inside(x, z, plate, pad))
export function maisonHit(x: number, z: number, pad: number) {
  const { half, deep, court } = artists
  return (
    (Math.abs(x) < half + 0.1 + pad && z < 0.1 + pad && z > -deep - 0.1 - pad) ||
    (z >= 0 && inside(x, z, artistsBay, pad)) ||
    (Math.abs(x) < court.half + 0.1 + pad && z > court.back - 0.1 - pad && z < -deep)
  )
}
