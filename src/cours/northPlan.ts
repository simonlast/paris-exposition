// Two pavilions from plan VI of the official report and the air photograph
// A-144_0025: the restaurant Le Clos-Normand (R 24) and the café of E. Ringuet et
// Cie (R 26), which also stands behind Sweden in A45691. In metres, x east along the
// rows of trees and z south.
type P = [number, number]
const turn = 6.7
const rad = (turn * Math.PI) / 180
const frame =
  (site: { x: number; z: number }) =>
  (x: number, z: number): P => {
    const dx = x - site.x,
      dz = z - site.z
    return [dx * Math.cos(rad) - dz * Math.sin(rad), dx * Math.sin(rad) + dz * Math.cos(rad)]
  }

// 0, 0 is the middle between the two revolving doors.
export const ringuet = {
  site: { x: 123.33, z: -138.62 },
  turn,
  hall: { x0: -5.5, x1: 5.5, half: 4.65, top: 5.62 },
  loggia: 9.75,
  // Terrace to the north with its boxes of clipped shrubs.
  terrace: { x0: -7.7, x1: 9.45, z: -15.05 },
  boxes: [
    ...Array.from({ length: 12 }, (_, i): P => [-6.9 + i * 1.48, -15.05]),
    // The plan goes on with two more, where A47895S shows open ground and chairs.
    ...Array.from({ length: 3 }, (_, i): P => [-7.7, -14.25 + i * 1.42]),
    ...Array.from({ length: 6 }, (_, i): P => [9.45, -13.55 + i * 1.48]),
  ],
}
// 0, 0 is half-way through the building.
export const clos = {
  site: { x: 153.83, z: -141.99 },
  turn,
  // West room with the terrace on its roof, and its round end to the north.
  west: { x0: -9.99, x1: -3.61, z0: -6.8, z1: 6.67, top: 3.3 },
  round: { x: -6.1, z: -11.6, r: 3.9 },
  main: { x0: 0, x1: 9.35, z0: -6.8, z1: 6.67, top: 3.3 },
  wing: { x0: 9.35, x1: 15.2, z0: -6.95, z1: 5.7, top: 3.3 },
  bay: { x0: 7.75, x1: 11.45, z: -10.45, top: 3.3 },
  court: {
    x1: 15.64,
    z: -15.8,
    gate: [-13.17, -9.26] as P,
    gates: [
      [-1.3, 1.1],
      [3.8, 6.2],
    ] as P[],
  },
  doors: [1.19, 4.38],
}
export const ringuetFrame = frame(ringuet.site)
export const closFrame = frame(clos.site)
const inside = (x: number, z: number, pad: number, x0: number, x1: number, z0: number, z1: number) =>
  x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad

export function ringuetHit(x: number, z: number, pad: number) {
  const { hall, loggia, boxes } = ringuet
  return (
    inside(x, z, pad, hall.x0 - 0.3, loggia, -hall.half - 0.3, hall.half + 0.3) ||
    boxes.some(([a, b]) => Math.max(Math.abs(x - a), Math.abs(z - b)) < 0.24 + pad)
  )
}
export function closHit(x: number, z: number, pad: number) {
  const { west, round, main, wing, bay, court } = clos
  if (inside(x, z, pad, west.x0 - 0.5, main.x1, west.z0, west.z1 + 0.4)) return true
  if (inside(x, z, pad, west.x0 - 0.5, west.x1, round.z, west.z0)) return true
  if (inside(x, z, pad, wing.x0, wing.x1 + 0.4, wing.z0, wing.z1 + 0.3)) return true
  if (inside(x, z, pad, bay.x0, bay.x1, bay.z, wing.z0)) return true
  if (Math.hypot(x - round.x, z - round.z) < round.r + 0.4 + pad) return true
  // The fence of the court, open where the plan leaves gaps.
  if (Math.abs(z - court.z) < 0.25 + pad && x > -5 && x < court.x1 + pad)
    return !court.gates.some(([a, b]) => x > a + pad && x < b - pad)
  if (Math.abs(x - court.x1) < 0.25 + pad && z > court.z && z < wing.z0)
    return !(z > court.gate[0] + pad && z < court.gate[1] - pad)
  return false
}
// For shade and flight.
const solid = (
  site: { x: number; z: number },
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  h: number,
) => {
  const [u, v] = [(x0 + x1) / 2, (z0 + z1) / 2]
  return {
    x: site.x + u * Math.cos(rad) + v * Math.sin(rad),
    z: site.z - u * Math.sin(rad) + v * Math.cos(rad),
    w: x1 - x0,
    d: z1 - z0,
    h,
    rot: -turn,
  }
}
export const northSolids = [
  solid(ringuet.site, -5.5, 5.5, -4.65, 4.65, 5.62),
  solid(ringuet.site, 5.5, 9.75, -4.65, 4.65, 3.4),
  solid(clos.site, clos.west.x0, 0, clos.west.z0, clos.west.z1, 3.3),
  solid(clos.site, clos.round.x - 3.4, clos.round.x + 3.4, -15, -6.8, 3.3),
  solid(clos.site, 0, clos.main.x1, clos.main.z0, clos.main.z1, 3.3),
  solid(clos.site, clos.wing.x0, clos.wing.x1, clos.wing.z0, clos.wing.z1, 3.3),
  // The high roof, and the lower one with the chimneys.
  solid(clos.site, -2, 8.3, -3, 3, 8.4),
  solid(clos.site, 8.3, 14.3, -3, 3, 6.4),
]
