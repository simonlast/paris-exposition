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
export const turf = 0.08
// Half circle of the sunk seat at the west end of the walk.
const bow: P2[] = Array.from({ length: 13 }, (_, i) => {
  const a = (i / 12) * Math.PI
  return [-8.9 - 1.85 * Math.sin(a), -15.6 - 1.85 * Math.cos(a)] as const
}).reverse()
// The jars' piers stand in the line of the borders, which run into their sides (A45405, A45446S, A46139S).
export const borders: P2[][] = [
  // North-west.
  [
    [-4.2, -4.85],
    [-3.74, -4.85],
  ],
  [
    [-3.26, -4.85],
    [-2.8, -4.85],
    [0.36, -7.95],
  ],
  [
    [0.9, -8.28],
    [1.05, -10.05],
    [-1.65, -10.05],
    [-1.65, -11.2],
    [-4.75, -11.2],
    [-4.75, -11.9],
    [-7.55, -11.9],
    [-7.55, -12.95],
    [-8.9, -12.95],
    ...bow,
    [-8.9, -18.3],
    [-7.55, -18.3],
    [-7.55, -19.15],
    [-1.7, -19.15],
    [-1.7, -20.1],
    [12.3, -20.1],
    [12.3, -19.1],
    [19.85, -18.75],
    [19.85, -17.95],
  ],
  // South-west.
  [
    [-3.36, 4.4],
    [-2.75, 4.2],
    [0.35, 7.5],
    [1.81, 8.1],
  ],
  // North-east.
  [
    [19.4, -12.85],
    [19.4, -11.55],
    [15.5, -11.55],
    [15.5, -10.83],
    [13.1, -10.83],
    [13.1, -10.05],
    [9.6, -10.05],
    [9.82, -8.44],
  ],
  [
    [10.34, -8.12],
    [13.4, -5.1],
    [13.6, -4.34],
  ],
  // South-east.
  [
    [9.14, 8.4],
    [13.3, 4.5],
    [13.46, 3.72],
  ],
]
// Square piers in the corners. `tile` is the bearing of the side with a tile.
export type Pier = {
  x: number
  z: number
  holds: 'jar' | 'elephant' | 'vase' | 'nothing'
  tile?: number
}
export const piers: Pier[] = [
  { x: 0.6, z: -8.05, holds: 'jar', tile: 270 },
  { x: -3.5, z: -4.85, holds: 'jar', tile: 270 },
  { x: -3.6, z: 4.53, holds: 'jar', tile: 180 },
  { x: 2.05, z: 8.2, holds: 'jar', tile: 180 },
  { x: 10.1, z: -8.2, holds: 'jar', tile: 90 },
  { x: 13.75, z: -4.1, holds: 'jar', tile: 90 },
  { x: 8.9, z: 8.55, holds: 'jar', tile: 180 },
  { x: 13.7, z: 3.5, holds: 'jar', tile: 180 },
  { x: 19.7, z: -13.08, holds: 'elephant' },
  { x: 19.75, z: -17.68, holds: 'elephant' },
  { x: -8.1, z: -12.75, holds: 'vase' },
  { x: -8.1, z: -18.5, holds: 'vase' },
  { x: -2.2, z: -19.35, holds: 'vase' },
  { x: 12.85, z: -19.3, holds: 'nothing' },
]
// Smaller elephants on blocks before the north wing (A45446S): place, top of the
// block, heading from +z towards +x, scale, glaze. A46141S shows two of them grey green.
export const strays = [
  { x: -1, z: -8.75, y: 0.32, turn: 90, scale: 0.62, tusks: true, glaze: 'verdigris' },
  { x: -8.5, z: -10.5, y: 0.42, turn: 280, scale: 1.08, tusks: false, glaze: 'verdigris' },
  { x: -8.6, z: -12.05, y: 0.47, turn: 90, scale: 0.8, tusks: true, glaze: 'treacle' },
] as const
// Dark standing log on the north-east lawn, on gravel behind a low wire. A45449
// and A45446S cut it at the edge of the plate, A45405 shows all of its width.
export const log = { x: 15.7, z: -7.66, radius: 0.44, top: 1.37, ring: 0.8 } as const
// Oak benches: place, bearing, and whether the wood is still pale.
export const benches: {
  x: number
  z: number
  bearing: number
  pale?: boolean
  worn?: boolean
  tag?: boolean
}[] = [
  { x: 16.85, z: -18.2, bearing: 0 },
  { x: 11.35, z: -10.4, bearing: 188, tag: true }, // A45449 and A45405 agree on it to 30 cm
  { x: 15.2, z: -6.1, bearing: 272 }, // Seen in A45405; the log hides it in A45449
  { x: 14.35, z: 6.4, bearing: 90 },
  { x: -3.2, z: -11.68, bearing: 180, pale: true, tag: true },
  { x: -4.08, z: -7.51, bearing: 60, worn: true }, // Its back to the court, by the steps (A46141S, A48004S)
  { x: -10.15, z: -15.6, bearing: 270, pale: true },
  { x: -0.2, z: 6, bearing: 212, pale: true, tag: true },
]
export const lamps: [number, number, number][] = [
  [-5.67, -9.03, 5.1],
  [-5.82, 8.25, 5.1],
  [6.6, -18.12, 4.9], // Just outside A46141S
  [17, -7.84, 5.25], // A45405
  [53, 8.2, 5.1],
]
export const poplars: P2[] = [
  [-3.3, 11.7],
  [-8.5, 11.8],
  [12, 11.9],
  [17, 11.9],
  [22.2, 12.1],
  [27.3, 12.4],
  [32.3, 12.4],
]
// Grass behind the borders.
export const greens: P2[][] = [
  [
    [-4.2, -4.85],
    [-2.8, -4.85],
    [0.36, -7.95],
    [0.9, -8.28],
    [1.05, -10.05],
    [-1.65, -10.05],
    [-1.65, -11.2],
    [-4.75, -11.2],
    [-4.75, -11.9],
    [-7.55, -11.9],
    [-7.55, -12.95],
    [-11.9, -12.95],
    [-11.9, -7.7],
    [-7.4, -7.7],
    [-7.4, -9.7],
    [-4.4, -9.7],
    [-4.4, -4.85],
  ],
  [
    [-4.05, 4.2],
    [-2.75, 4.2],
    [0.35, 7.5],
    [1.81, 8.1],
    [2.2, 9.2],
    [-4.05, 9.2],
  ],
  [
    [9.82, -8.44],
    [9.6, -10.05],
    [13.1, -10.05],
    [13.1, -10.83],
    [15.5, -10.83],
    [15.5, -11.55],
    [19.1, -11.55],
    [19.1, -7.2],
    [15.1, -7.2],
    [15.1, -4],
    [13.6, -4.34],
    [13.4, -5.1],
    [10.34, -8.12],
  ],
  [
    [8.9, 9.2],
    [9.14, 8.4],
    [13.3, 4.5],
    [13.46, 3.72],
    [13.6, 3.5],
    [14.8, 3.5],
    [14.8, 9.2],
  ],
]
export function courtHit(px: number, pz: number, pad: number) {
  const [u, v] = toPlate('XI', px, pz)
  if (Math.hypot(u - bed.x, v - bed.z) < bed.kerb + 0.1 + pad) return true
  if (
    piers.some(
      (p) =>
        Math.abs(u - p.x) < (p.holds === 'elephant' ? 0.37 : 0.26) + pad &&
        Math.abs(v - p.z) < 0.26 + pad,
    )
  )
    return true
  if (Math.hypot(u - log.x, v - log.z) < log.ring + pad) return true
  // Knee-high borders stop a walker too.
  return borders.some((line) =>
    line.some((b, i) => {
      if (!i) return false
      const a = line[i - 1],
        d = [b[0] - a[0], b[1] - a[1]]
      const t = Math.max(
        0,
        Math.min(1, ((u - a[0]) * d[0] + (v - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2)),
      )
      return Math.hypot(u - a[0] - t * d[0], v - a[1] - t * d[1]) < 0.1 + pad
    }),
  )
}
