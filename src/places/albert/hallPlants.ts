import { Matrix4, Vector3 } from 'three'
import { grow, type Seedling } from '../../plants/bedding.ts'
import { cone, globe, hedge, lawn, soil } from '../../plants/gardens.ts'
import { within } from '../../kit/kit.ts'
import { hall } from './hallPlan.ts'

// Beds round the Horticulture hall. Their outlines and the places of the
// shrubs are on plate IX. The clipped trees of the west front are A46205's:
// pairs of dark balls and squares on stems, cones, low balls and shrubs with
// white leaves. The other sides repeat them more loosely, which is inferred.
export const hallFrame = () =>
  new Matrix4().makeRotationY((-hall.bearing * Math.PI) / 180).setPosition(hall.x, 0, hall.z)
const both = [-1, 1]
export const rise = 0.09 // of the turf over the paving
type Bed = { x: number; z: number; w: number; d: number }
const { half, long, doors } = hall
const west = 1.7,
  north = 2.7,
  south = 1.1
// Between the doors, along one side.
function runs(gaps: readonly (readonly number[])[], ends: number) {
  const edge = [-ends, ...gaps.flatMap(([a, b]) => [a - 0.1, b + 0.1]), long + ends]
  return Array.from({ length: edge.length / 2 }, (_, i) => [edge[2 * i], edge[2 * i + 1]])
}
export const beds: Bed[] = [
  ...runs(doors.north, west).map(([a, b]) => ({
    x: (a + b) / 2,
    z: -half - north / 2 - 0.05,
    w: b - a,
    d: north,
  })),
  ...runs(doors.south, west).map(([a, b]) => ({
    x: (a + b) / 2,
    z: half + south / 2 + 0.05,
    w: b - a,
    d: south,
  })),
  ...both.flatMap((s) =>
    [-west / 2 - 0.13, long + west / 2 + 0.13].map((x) => ({
      x,
      z: s * (half + 3.3) * 0.5,
      w: west,
      d: half - 3.3,
    })),
  ),
]
// Dark standing stems, for the workshop: x, z, foot, head, thickness.
export const stems: [number, number, number, number, number][] = []
type Clip = 'ball' | 'square' | 'cone' | 'low' | 'white'
// From the doorway outwards along one half of the front: how far, and what.
export const row: [number, Clip, number?][] = [
  [3.7, 'low', 0.8],
  [4.05, 'ball', 0.92],
  [4.2, 'white', 0.85],
  [5.2, 'cone'],
  [6.3, 'square'],
  [6.75, 'low'],
  [7.9, 'cone', 1.08],
  [8.5, 'white', 1.15],
  [9.15, 'ball'],
  [9.95, 'low', 1.1],
]
const standing = (kind: Clip) => kind === 'ball' || kind === 'square'
const spots: { x: number; z: number; kind: Clip; size: number }[] = []
for (const e of both)
  for (const s of both)
    for (const [u, kind, size = 1] of row) {
      const out = standing(kind) ? 0.62 : kind === 'cone' ? 0.52 : kind === 'low' ? 0.78 : 0.86
      spots.push({ x: e < 0 ? -out : long + out, z: s * u, kind, size })
    }
for (const { x, z, w } of beds.filter((b) => Math.abs(b.z) > half && b.w > 5))
  if (z > 0) {
    const n = Math.round(w / 2.6)
    for (let i = 0; i < n; i++)
      spots.push({
        x: x + ((i + 0.5) / n - 0.5) * (w - 1.4),
        z,
        kind: (['cone', 'low', 'ball', 'low'] as const)[i % 4],
        size: 0.95,
      })
  }
for (const { x, z, kind, size } of spots)
  if (standing(kind)) stems.push([x, z, rise - 0.05, rise + 1.32 * size, 0.022 * size])
export const mullions = [-1, 1].flatMap((s) =>
  [3.55, 5.4, 7.3, 9.3, 11.3].map((u) => ({ x: -west + 0.12, z: s * u })),
)

const dice = (i: number) => {
  const v = Math.sin(i * 127.1 + 3.7) * 43758.5453
  return v - Math.floor(v)
}
export function hallPlants() {
  within(hallFrame(), () => {
    for (const { x, z, w, d } of beds) lawn(x, z, w, d, rise)
    soil(spots, 0.5)
    let n = 0
    const white: Seedling[] = []
    for (const { x, z, kind, size } of spots) {
      if (kind === 'ball') globe(x, z, 0.8 * size, 0.44 * size, rise + 1.27 * size, 0.32)
      if (kind === 'square') hedge(x, z, 0.6, 0.94, 0.38, rise + 1.16)
      if (kind === 'cone') cone(x, z, 0.36 * size, 1.2 * size, rise)
      if (kind === 'low') globe(x, z, 0.62 * size, 0.46 * size, rise - 0.03, 0.3)
      if (kind === 'white')
        for (let i = 0; i < 34; i++) {
          const a = i * 2.39996,
            r = 0.24 * size * Math.sqrt((i + 0.3) / 34)
          n++
          white.push({
            x: x + r * Math.sin(a),
            y: rise,
            z: z + r * Math.cos(a),
            size: 0.5 * size * (0.8 + 0.4 * dice(n)),
            height: 1.25 * size * (0.8 + 0.4 * dice(n + 50)),
            turn: 6.28 * dice(n + 90),
            tilt: new Vector3(3 * r * Math.sin(a), 1, 3 * r * Math.cos(a)).normalize(),
          })
        }
    }
    grow('pallid', white)
    // Three clumps of taller shrubs to each long bed on the north, as drawn.
    const shrubs: Seedling[] = []
    for (const b of beds.filter((q) => q.z < -half && q.w > 5))
      for (let i = 0; i < 3; i++) {
        const x = b.x + ((i + 0.5) / 3 - 0.5) * (b.w - 1.5) + 0.8 * (dice(++n) - 0.5)
        for (let k = 0; k < 3; k++)
          shrubs.push({
            x: x + 0.45 * Math.sin(k * 2.1 + i),
            y: rise,
            z: b.z - 0.1 + 0.4 * Math.cos(k * 2.1 + i),
            size: 0.8 + 0.25 * dice(++n),
            height: 1.05 + 0.5 * dice(n + 7),
            turn: 6.28 * dice(n + 13),
          })
      }
    grow('laurel', shrubs)
    soil(shrubs, 0.7)
  })
}
