import type { Hole, Spot } from './swell.ts'

// Measures of the Austrian pavilion by Josef Hoffmann, plot 63, from plan VI of the report, two
// photographs with solved cameras and the view from the air of 24 May 1925. The origin is the
// north-west corner of the long hall, x to the east and z to the river. See
// docs/places/italy-and-outer.md.
export const step = 0.165
// The floor of the covered way, then the terrace, one step higher (plate II-69).
export const deck = 2 * step
export const floor = 3 * step
// The long hall and the reception room at its east end, with the round west end.
export const hall = { l: 0, r: 27.1, n: 0, s: 5.85, apse: { z: 2.95, r: 2.1 }, room: 19.35 }
const { apse } = hall
export const apseLine: Spot[] = Array.from({ length: 25 }, (_, i) => {
  const a = (i / 24) * Math.PI
  return [-apse.r * Math.sin(a), apse.z - apse.r * Math.cos(a)]
})
// The door AUSTRIA on the avenue. In 1925 the ground fell half a metre to this corner and eight
// steps led up. Our ground is level, so five of the same height reach the sill.
export const front = { l: 22.4, r: 23.9, sill: 0.74, top: 2.96 }
export const portico = { l: 20.9, r: 25.4, out: 3.95, rise: 0.148, posts: [21.5, 24.75] }
// The front edge of every step from the lowest, and how far it reaches past the door.
export const porticoSteps = [
  { out: 3.95, l: 20.8, r: 25.5 },
  { out: 3.62, l: 21.2, r: 25.1 },
  { out: 2.75, l: 21.75, r: 24.55 },
  { out: 2.43, l: 21.75, r: 24.55 },
  { out: 2.11, l: 21.75, r: 24.55 },
]
// Showcase halls and service rooms along its south side.
export const cases = { l: 1.45, r: 27, s: 12.15, bend: 19.9, s2: 12.5 }
export const showcase = { a: 3.45, b: 11.6, sill: 0.48, top: 3.45, posts: [5.49, 7.53, 9.56] }
// The covered way to the rooms by the river.
export const way = { l: 13.8, r: 16.1, wall: 15.35, gate: 19.55, posts: [16.62, 18.28] }
export const steps = { l: 13.1, r: 16.9, n: 15.1, s: 20, tread: 0.34 }
export const plinths = [
  [12.72, 13.78],
  [16.12, 17.18],
] as const
export const terrace = { l: -3.2, r: 25.6, n: 20.1, s: 40.3, wall: 21 }
// No photograph shows how one went up from the court. These two steps are inferred.
export const cafeSteps = { l: -0.9, r: 2.3, tread: 0.32 }
export const river = { n: 24.95, s: 27, l: 8.1 }
// Rooms by the river: tapestry room, kitchen, gallery and the stepped cult room.
export const riverLine: Spot[] = [
  [8.1, 27],
  [16, 27],
  [16, 35.3],
  [9.6, 35.3],
]
export const riverSouth: Spot[] = [
  [9.6, 37.4],
  [21.4, 37.4],
  [21.4, 34.95],
  [25.5, 34.95],
  [25.5, 23.75],
  [26.4, 23.75],
  [26.4, 20.1],
  [22.6, 20.1],
  [22.6, 24.95],
  [16.1, 24.95],
  [16.1, 19.55],
]
export const tower: Spot[] = [
  [2.7, 25],
  [4, 25],
  [4, 23.7],
  [6.5, 23.7],
  [6.5, 25],
  [8.2, 25],
  [8.2, 27.2],
  [7.4, 28.9],
  [2.2, 28.9],
  [1.4, 27.3],
]
// The low platform for pots below the shutters of the organ.
export const organStep = { l: 4.2, r: 6.3, n: 22.86, h: 0.44 }
// The glazed porch before its west corner.
export const towerPorch = { l: 1.35, r: 2.8, n: 27.4, s: 28.6, top: 3.6 }
export const towerTop = 10.2
export const pillar = { x: -1.55, z: 21.1, w: 0.44, top: 3.57 }
export const bed = { l: -3.1, r: -1.3, n: 21.4, s: 29.2 }
// The glass house of the café, by Peter Behrens.
export const glass = { l: -3.2, r: 9.6, n: 34.8, s: 40.2 }
// Chestnuts of the avenue and of the court, by plan VI.
export const trees: readonly Spot[] = [
  [-2, -3.3], [4.9, -3.3], [12.2, -3.4], [19.6, -3.3], [26.6, -3.3],
  [-1.9, 13.8], [5.05, 13.75], [11.65, 14.3], [19.9, 13.75], [27, 13.7],
  [2.7, 21.9], [7.7, 21.8], [12.4, 21.8], [17.3, 21.6], [27.2, 21.6],
]
// Names of Austrian artists in raised letters: the wall it is on, its bearing, centre and foot of
// the lowest line, width of the longest. Plate II-69 and two photographs of the museum in Vienna.
export const names: readonly { at: Spot; turn: number; y: number; wide: number; h: number; lines: readonly string[] }[] = [
  { at: [13.8, 14.43], turn: 90, y: 1.8, wide: 0.44, h: 0.115, lines: ['GLÜCK'] },
  { at: [22.6, 23.7], turn: 90, y: 1.77, wide: 0.56, h: 0.105, lines: ['JOHANN', 'STRAUSS'] },
  { at: [20.5, 24.95], turn: 180, y: 1.38, wide: 0.5, h: 0.1, lines: ['FISCHER', 'VON', 'ERLACH'] },
  { at: [2.6, 12.15], turn: 0, y: 1.72, wide: 1.1, h: 0.105, lines: ['WALTER VON', 'DER VOGELWEIDE'] },
]
// The window over the garden room towards the figure in the tub.
export const courtWindow = { n: 23.25, s: 24.7, from: 0.83, to: 3.3 }
export const southHoles: Hole[] = [{ a: showcase.a - cases.l, b: showcase.b - cases.l, from: showcase.sill, to: showcase.top }]

// Tables of the café: place, half width, and whether a parasol stands over it. The view from
// the air shows about this many, in the court, by the river and along the west side.
export const tables: readonly [number, number, boolean][] = [
  [9.3, 29.6, true], [11.7, 28.9, false], [13.9, 29.5, true], [10.4, 32.2, false], [13.1, 32.3, true],
  [0.6, 24.9, false], [0.1, 30.4, true], [2.6, 32.4, false], [4.8, 30.9, false], [4.2, 33.2, true],
  [12.4, 38.9, true], [15, 38.9, false], [17.6, 38.9, true], [20.2, 38.9, false], [23.7, 36.3, false], [23.6, 38.7, true],
]
export const tubs: readonly { x: number; z: number; kind: 'laurel' | 'cone' | 'bush'; h: number; r: number }[] = [
  { x: 13.2, z: 20.74, kind: 'laurel', h: 2.35, r: 0.58 },
  { x: 12.95, z: 23.75, kind: 'cone', h: 3, r: 0.55 },
  { x: 1.82, z: 26.9, kind: 'cone', h: 2.7, r: 0.42 },
  { x: -0.4, z: 13.4, kind: 'cone', h: 3.5, r: 0.55 },
  { x: -1.95, z: 31.6, kind: 'bush', h: 3.1, r: 1.05 },
  { x: -1.9, z: 33.6, kind: 'bush', h: 2.4, r: 0.95 },
  // On and before the platform of the organ.
  { x: 4.7, z: 23.3, kind: 'laurel', h: 1.25, r: 0.32 },
  { x: 5.75, z: 23.25, kind: 'bush', h: 1.3, r: 0.45 },
  { x: 3.3, z: 23.6, kind: 'bush', h: 1.15, r: 0.5 },
  { x: 6.9, z: 23.2, kind: 'laurel', h: 1.75, r: 0.5 },
  { x: 7.6, z: 24, kind: 'bush', h: 1.35, r: 0.5 },
  { x: 6.3, z: 34, kind: 'bush', h: 1.4, r: 0.6 },
  { x: 20.6, z: 13.4, kind: 'laurel', h: 2.1, r: 0.48 },
]
const inside = (line: readonly Spot[], x: number, z: number) => {
  let odd = false
  line.forEach(([a, b], i) => {
    const [c, d] = line[(i + 1) % line.length]
    if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) odd = !odd
  })
  return odd
}
const near = (line: readonly Spot[], x: number, z: number, pad: number) =>
  line.some(([a, b], i) => {
    const [c, d] = line[(i + 1) % line.length]
    const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)))
    return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t) < pad
  })
const riverRooms: Spot[] = [...riverLine, ...riverSouth, [13.8, 19.55], [13.8, 24.95], [8.1, 24.95]]
export function onTerrace(x: number, z: number) {
  return x > terrace.l && x < terrace.r + 1 && z > terrace.n && z < terrace.s + 0.2
}
export function autricheLevel(x: number, z: number) {
  if (onTerrace(x, z)) return floor
  // The covered way and its two steps on each side.
  if (z > steps.n && z < terrace.n + 0.1) {
    if (x > steps.l + steps.tread && x < steps.r - steps.tread) return deck
    if (x > steps.l && x < steps.r) return step
  }
  // Steps up to the terrace beside the café pillar.
  const { l, r, tread } = cafeSteps
  if (x > l && x < r && z > terrace.n - 2 * tread && z <= terrace.n) return z > terrace.n - tread ? 2 * step : step
  if (z < 0) return portico.rise * porticoSteps.filter((s) => z > -s.out && x > s.l && x < s.r).length
  return 0
}
export function autricheHit(x: number, z: number, pad: number) {
  const box = (l: number, r: number, n: number, s: number) => x > l - pad && x < r + pad && z > n - pad && z < s + pad
  const wall = pad + 0.06
  if (box(hall.l, hall.r, hall.n, hall.s + 0.1) || box(cases.l, cases.r, hall.s, cases.s) || box(cases.bend, cases.r, hall.s, cases.s2)) return true
  if (Math.hypot(x - hall.l, z - apse.z) < apse.r + wall) return true
  for (const e of [way.l + 0.14, way.r - 0.14]) if (box(e - 0.16, e + 0.16, cases.s, way.wall)) return true
  for (const p of way.posts) for (const e of [way.l + 0.17, way.r - 0.17]) if (box(e - 0.17, e + 0.17, p - 0.17, p + 0.17)) return true
  for (const [a, b] of plinths) if (box(a, b, 14.2, 15.15)) return true
  if (inside(riverRooms, x, z) || near(riverRooms, x, z, wall)) return true
  // The flower bed along the west parapet, then the porch of the tower.
  if (box(bed.l, bed.r, bed.n, bed.s) || box(towerPorch.l, towerPorch.r, towerPorch.n, towerPorch.s)) return true
  if (inside(tower, x, z) || near(tower, x, z, wall)) return true
  if (box(organStep.l, organStep.r, organStep.n, 23.8)) return true
  if (box(glass.l, glass.r, glass.n, glass.s)) return true
  // Posts and rails of the portico, then the parapets of the terrace.
  for (const p of portico.posts) if (box(p - 0.15, p + 0.15, -3.55, -3.25)) return true
  for (const p of [porticoSteps[2].l, porticoSteps[2].r]) if (box(p - 0.05, p + 0.05, -2.75, 0)) return true
  if (onTerrace(x, z)) for (const [a, b] of tables) if (Math.hypot(x - a, z - b) < 0.42 + pad) return true
  for (const t of tubs) if (Math.hypot(x - t.x, z - t.z) < (t.kind === 'bush' ? 0.8 * t.r : 0.26) + pad) return true
  const { l, r, s, n } = terrace
  if (box(l - 0.1, l + 0.12, n, s) || box(l, r, s - 0.1, s + 0.1) || box(r - 0.1, r + 0.1, 34.9, s)) return true
  if (box(l, pillar.x + 0.35, terrace.wall - 0.15, terrace.wall + 0.15)) return true
  return false
}
