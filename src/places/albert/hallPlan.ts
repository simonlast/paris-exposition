import { toSite } from './plan.ts'

// The Horticulture hall on plate IX. Plain data. The hall runs a little off
// the axis of its plate, so it has a bearing of its own.
const west = -131.85,
  middle = 10.85
const [x, z] = toSite('IX', west, middle)
const gaps = (list: number[][]) => list.map(([a, b]) => [a - west, b - west])
const turn = (-6.39 * Math.PI) / 180
export const hall = {
  x,
  z,
  bearing: -6.39,
  half: 10.35,
  peak: 10.7,
  // Middle of the plot.
  box: { x: x + 30.4 * Math.cos(turn), z: z + 30.4 * Math.sin(turn) },
  long: 60.8,
  // Doors in the long sides, metres from the west front.
  doors: {
    north: gaps([
      [-118.6, -116.9],
      [-102.2, -100.9],
      [-85.9, -84.5],
    ]),
    south: gaps([
      [-118.3, -116.75],
      [-102.1, -100.4],
      [-85.7, -84.25],
    ]),
  },
} as const
// From the hall to the site.
export function fromHall(u: number, v: number): [number, number] {
  const a = (hall.bearing * Math.PI) / 180
  return [hall.x + u * Math.cos(a) - v * Math.sin(a), hall.z + u * Math.sin(a) + v * Math.cos(a)]
}
export function hallHit(px: number, pz: number, pad: number) {
  const a = (hall.bearing * Math.PI) / 180,
    dx = px - hall.x,
    dz = pz - hall.z
  const u = dx * Math.cos(a) + dz * Math.sin(a),
    v = dz * Math.cos(a) - dx * Math.sin(a)
  return u > -0.15 - pad && u < hall.long + 0.15 + pad && Math.abs(v) < hall.half + pad
}
// The doorway of the west front, metres from its middle, read from A46205.
export const portal = { half: 3.24, side: 6.43, peak: 8.64, front: 0.12 }
export const frame = {
  half: 2.28,
  foot: 2.89,
  side: 6.02,
  peak: 7.57,
  in: 1.97,
  sill: 3.58,
  inSide: 5.86,
  inPeak: 7.15,
}
// How far the carving lies behind the front.
export const sunk = 0.08
// Where the casts of tools/horticulture.py stand, in the frame of the hall:
// distance out of the west wall, sideways to the south, and up.
export const casts = [
  { cast: 'horticulture-frame', out: portal.front - sunk - 0.004, side: 0, y: frame.foot },
  ...[-1, 1].map((s) => ({
    cast: 'horticulture-block',
    out: portal.front - 0.012,
    side: s * 2.74,
    y: 4.95,
  })),
]
