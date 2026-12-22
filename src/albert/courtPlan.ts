import { toPlate } from './plan.ts'

// The flower court between Indochina, Colonial Art and West Africa, on plate
// XI in metres: x east, z south. Lines follow the plate. Each corner is moved
// by up to half a metre to where A45446S, A46140S and A46204S show it.
export type P2 = readonly [number, number]
// Round bed with its basin and vase (A46203S, A46204S).
export const bed = { x: 5.6, z: -0.42, kerb: 2.27, rim: 1.48, pier: 2.08 } as const
export const pierSpots = [45, 135, 225, 315].map((turn) => {
  const a = (turn * Math.PI) / 180
  return { x: bed.x + bed.pier * Math.sin(a), z: bed.z + bed.pier * Math.cos(a), turn }
})
export const wall = 0.31 // top of the brick borders
export const turf = 0.24
// Half circle of the sunk seat at the west end of the walk.
const bow: P2[] = Array.from({ length: 13 }, (_, i) => {
  const a = (i / 12) * Math.PI
  return [-8.9 - 1.85 * Math.sin(a), -15.6 - 1.85 * Math.cos(a)] as const
}).reverse()
export const borders: P2[][] = [
  // North-west.
  [[-4.2, -4.85], [-2.8, -4.85], [0, -7.65], [1.05, -7.65], [1.05, -10.05], [-1.65, -10.05], [-1.65, -11.2], [-4.75, -11.2], [-4.75, -11.9], [-7.55, -11.9], [-7.55, -12.95], [-8.9, -12.95], ...bow, [-8.9, -18.3], [-7.55, -18.3], [-7.55, -19.15], [-1.7, -19.15], [-1.7, -20.1], [12.3, -20.1], [12.3, -19.1], [19.2, -18.8], [19.2, -18.2]],
  // South-west.
  [[-4.05, 4.2], [-2.75, 4.2], [0.35, 7.5], [2.65, 7.5], [2.65, 8.9]],
  // North-east.
  [[19.1, -12.7], [19.1, -11.9], [15.9, -11.9], [15.9, -11.2], [12.8, -11.2], [12.8, -10.1], [9.6, -10.1], [9.6, -7.8]],
  [[10.7, -7.8], [13.4, -5.1], [13.4, -4]],
  // South-east.
  [[8.3, 9.5], [8.3, 8.1], [9.7, 8.1], [13.3, 4.5], [13.3, 3.5]],
]
// Square piers in the corners. `tile` is the bearing of the side with a tile.
export type Pier = { x: number; z: number; holds: 'jar' | 'elephant' | 'vase' | 'nothing'; tile?: number }
export const piers: Pier[] = [
  { x: 0.6, z: -8.05, holds: 'jar', tile: 270 },
  { x: -3.5, z: -4.85, holds: 'jar', tile: 270 },
  { x: -3.6, z: 4.53, holds: 'jar', tile: 180 },
  { x: 2.05, z: 8.2, holds: 'jar', tile: 180 },
  { x: 10.1, z: -8.2, holds: 'jar', tile: 90 },
  { x: 13.75, z: -4.1, holds: 'jar', tile: 90 },
  { x: 8.9, z: 8.55, holds: 'jar', tile: 180 },
  { x: 13.7, z: 3.5, holds: 'jar', tile: 180 },
  { x: 19.5, z: -12.6, holds: 'elephant' },
  { x: 19.7, z: -18.4, holds: 'elephant' },
  { x: -8.1, z: -12.75, holds: 'vase' },
  { x: -8.1, z: -18.5, holds: 'nothing' },
  { x: -2.2, z: -19.35, holds: 'nothing' },
  { x: 12.85, z: -19.3, holds: 'nothing' },
]
// Oak benches: place, bearing, and whether the wood is still pale.
export const benches: { x: number; z: number; bearing: number; pale?: boolean; tag?: boolean }[] = [
  { x: 14.2, z: -11.65, bearing: 182, tag: true },
  { x: 14.35, z: -5.7, bearing: 90 },
  { x: 14.35, z: 6.4, bearing: 90 },
  { x: -3.2, z: -11.68, bearing: 180, pale: true, tag: true },
  { x: -10.15, z: -15.6, bearing: 270, pale: true },
  { x: -0.2, z: 6, bearing: 212, pale: true, tag: true },
]
export const lamps: [number, number, number][] = [
  [-5.67, -9.03, 4.45],
  [-5.82, 8.25, 4.45],
  [6.35, -17.6, 6.4],
  [53, 8.2, 4.45],
]
export const poplars: P2[] = [[-3.3, 11.7], [-8.5, 11.8], [12, 11.9], [17, 11.9], [22.2, 12.1], [27.3, 12.4], [32.3, 12.4]]
// Grass behind the borders.
export const greens: P2[][] = [
  [[-4.2, -4.85], [-2.8, -4.85], [0, -7.65], [1.05, -7.65], [1.05, -10.05], [-1.65, -10.05], [-1.65, -11.2], [-4.75, -11.2], [-4.75, -11.9], [-7.55, -11.9], [-7.55, -12.95], [-11.9, -12.95], [-11.9, -7.7], [-7.7, -7.7], [-7.7, -9.3], [-7, -9.8], [-5, -9.8], [-4.2, -9.3]],
  [[-4.05, 4.2], [-2.75, 4.2], [0.35, 7.5], [2.65, 7.5], [2.65, 9.2], [-4.05, 9.2]],
  [[9.6, -7.8], [9.6, -10.1], [12.8, -10.1], [12.8, -11.2], [15.9, -11.2], [15.9, -11.9], [19.1, -11.9], [19.1, -9.7], [15.8, -9.3], [15, -8.8], [15, -4], [13.4, -4], [13.4, -5.1], [10.7, -7.8]],
  [[8.3, 9.2], [8.3, 8.1], [9.7, 8.1], [13.3, 4.5], [13.3, 3.5], [14.9, 3.5], [14.9, 8.4], [16, 9.2]],
]
export function courtHit(px: number, pz: number, pad: number) {
  const [u, v] = toPlate('XI', px, pz)
  if (Math.hypot(u - bed.x, v - bed.z) < bed.kerb + 0.1 + pad) return true
  if (piers.some((p) => Math.abs(u - p.x) < 0.26 + pad && Math.abs(v - p.z) < 0.26 + pad)) return true
  // Knee-high borders stop a walker too.
  return borders.some((line) =>
    line.some((b, i) => {
      if (!i) return false
      const a = line[i - 1],
        d = [b[0] - a[0], b[1] - a[1]]
      const t = Math.max(0, Math.min(1, ((u - a[0]) * d[0] + (v - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2)))
      return Math.hypot(u - a[0] - t * d[0], v - a[1] - t * d[1]) < 0.1 + pad
    }),
  )
}
