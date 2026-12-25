import { levels } from './quayLevels.ts'

// The insulated house on plate XI, metres of the plate. Its floor lies six steps
// over the quay. The height of its two floors is inferred.
const floor = levels.quay + 0.96
export const house = {
  x0: -61.4,
  x1: -50.4,
  z0: 13.7,
  z1: 21.6,
  floor,
  top: floor + 6.1,
  door: { x0: -57.9, x1: -53.8, z: 20.35, point: 22.3 },
  terrace: [-61.5, -50.3, 21.6, 23.9], // from x, to x, from z, to z
  ends: [-63.3, -48.3], // foot of both flights
} as const
export function houseHit(u: number, v: number, pad: number) {
  const { x0, x1, z0, z1, door, terrace, ends } = house
  if (u > ends[0] - pad && u < ends[1] + pad && v > terrace[3] - pad && v < terrace[3] + 0.3 + pad)
    return true
  return u > x0 - pad && u < x1 + pad && v > z0 - pad && v < z1 + pad
    ? true
    : Math.abs(u - (door.x0 + door.x1) / 2) < 0.3 + pad && v < door.point + pad && v > z0
}
export function houseHeight(u: number, v: number) {
  const [a, b, c, d] = house.terrace,
    { ends } = house
  if (v < c - 0.5 || v > d || u < ends[0] || u > ends[1]) return
  const down = Math.max(0, a - u, u - b) / (a - ends[0])
  return floor + (levels.quay - floor) * down
}
