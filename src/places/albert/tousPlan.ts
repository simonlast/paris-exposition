import type { P } from '../outer/alsace.ts'

// La Maison de Tous of the French village, in the frame of plate IX of the official plans:
// metres, x to the east and z to the river. Solved from A47987S, A47995, A45438 and a postcard
// together; most marks meet within 7 of 2048 pixels, about 2 cm on the wall. What no
// photograph shows is marked as inferred.
export const wall = { east: 18.13, north: 4.46, south: 16.85, west: 7.32, thick: 0.28 }
// Underside of the upper floor, the floor on it and the ceilings.
export const floor = { under: 3.0, upper: 3.3, head: 6.47, tea: 0.12, loggia: 0.72 }
// It stands out less over the river wall. A45438.
export const roof = { under: 6.47, top: 6.76, out: 0.58, river: 0.35 }
// The tea room under the upper floor has a sawtooth of windows, each with its flowers above.
// Points lie outside, on the edge of the ceiling, and valleys lie a tooth deep.
export const tooth = 0.94
export const saw: readonly P[] = [
  [wall.east - 0.18, 11.8],
  [wall.east - 0.18 - tooth, 11.64],
  [wall.east - 0.18, 10.7],
  [wall.east - 0.18 - tooth, 9.76],
  [wall.east - 0.18, 8.82],
  [wall.east - 0.18 - tooth, 7.88],
  [wall.east - 0.18, 6.95],
  [15.92, 4.92],
  [14.96, 5.88],
  [14.0, 4.92],
  [13.06, 5.88],
  [12.12, 4.92],
  [11.16, 5.88],
]
// Heights in the tea room windows.
export const pane = { sill: 0.2, panel: 0.71, bars: [1.21, 1.67], head: 2.18 }
// Every face of the front, by the point and the valley it runs between. Windows and trellis are
// measured from the point; `right` faces have the point at their right hand, seen from outside.
type Tooth = { point: P; valley: P; right?: boolean; windows: readonly P[]; trellis?: P }
const one: readonly P[] = [[0.1, 0.93]]
const beside: P = [1.04, 1.22]
export const teeth: readonly Tooth[] = [
  { point: saw[2], valley: saw[1], right: true, windows: one, trellis: beside },
  { point: saw[2], valley: saw[3], windows: one },
  { point: saw[4], valley: saw[3], right: true, windows: one, trellis: beside },
  { point: saw[4], valley: saw[5], windows: one },
  { point: saw[6], valley: saw[5], right: true, windows: one, trellis: beside },
  {
    point: saw[6],
    valley: saw[7],
    windows: [
      [0.1, 0.9],
      [1.0, 1.84],
      [1.93, 2.78],
    ],
  },
  { point: saw[7], valley: saw[8], windows: one },
  { point: saw[9], valley: saw[8], right: true, windows: one, trellis: beside },
  { point: saw[9], valley: saw[10], windows: one },
  { point: saw[11], valley: saw[10], right: true, windows: one, trellis: beside },
  { point: saw[11], valley: saw[12], windows: one },
]
// The trough before the wide face at the corner runs from the point toward the column (A47995).
export const cornerBed: readonly [P, P, P] = [saw[6], [16.7, 5.7], [17.25, 5.6]]
// A pale kerb a stride wide lies between the gravel and the foot of the front, from the column round to
// the side of the porch (A47995, read off the ground and good to about 10 cm). Past the column nobody
// photographed it.
export const kerb: readonly P[] = [
  [17.8, 7],
  [17.85, 4.9],
  [18.75, 4.9],
  [18.78, 8.6],
  [18.66, 10.4],
  [18.52, 11.3],
  [20.1, 12.8],
  [19.75, 13.5],
  [17.9, 11.9],
]
export const column = { x: 17.92, z: 4.75, r: 0.265, base: 0.65, step: 0.24 }
// The porch at the river end, which stands out to the street with a slanting side.
export const porch = {
  east: 19.8,
  north: 13.5,
  in: 11.8,
  // The door in the slanting side, from its inner end.
  door: [0.65, 2.03],
  roofs: [
    { under: 4.97, top: 5.15, east: 20.1, south: 17.15, north: 11.41, inner: 11.41 },
    // The upper one is cut on the slant, like the side with the door below it (A47995).
    { under: 5.46, top: 5.62, east: 19.2, south: 17.15, north: 13.9, inner: 12.5 },
  ],
}
export const loggia = { from: 14.2, to: 16.33, head: 3.08, wall: [14.2, 15.38], top: 1.3 }
export const upper = {
  sill: 4.25,
  head: 5.81,
  east: [
    [6.79, 10.76],
    [5.14, 6.2],
  ] as P[],
  north: [
    [16.63, 17.59],
    [12.4, 16.12],
  ] as P[],
}
// Slits in the river wall, stepping up with the stair behind them: x, x, foot, head. These and
// the rest of the river wall were measured on A47106S, good to about 5 cm.
export const slits = [
  [18.14, 18.6, 2.53, 4.39],
  [17.53, 18.0, 2.89, 4.75],
  [16.93, 17.38, 3.29, 5.13],
  [16.33, 16.79, 3.65, 5.48],
  [15.72, 16.2, 3.94, 5.83],
] as const
// The shop on the river side: four folding leaves, a glazed show window and, upstairs, three
// tall windows deep in the wall.
export const river = {
  door: { from: 7.62, to: 10.67, head: 2.51, z: wall.south - 0.09 },
  show: { from: 11.03, to: 12.55, out: 0.31, sill: 0.88, bars: [1.95, 2.21], head: 2.42 },
  tall: {
    at: [
      [8.39, 9.7],
      [9.84, 11.07],
      [11.16, 12.45],
    ] as P[],
    sill: 4.46,
    head: 5.87,
  },
  vent: { from: 15.94, to: 16.18, foot: 1.94, head: 2.19 },
  // Top of the plinth, from the door to the porch.
  plinth: [0.66, 0.52],
  sill: { z: 17.03, y: 0.47 },
  step: { z: 17.47, y: 0.24, to: 10.75 },
}
// Pots of flowers in the show window: x, z, height.
export const vases = [
  [river.show.from + 0.15, wall.south + 0.16, 0.24],
  [river.show.to - 0.42, wall.south - 0.1, 0.5],
] as const
// The bay window over the entrance, from A47996S: it steps out to the street and ends short of
// the town hall.
export const bay = { from: 8.95, mid: 10.25, to: 10.7, out: 0.46, low: 2.85, sill: 3.33, head: 5.9 }
// The door of the tea room stands at the back of a porch under the bay window.
export const stepEdge = (x: number) => 3.62 + (x - 9.25) * 0.47
export const entry = { back: saw[saw.length - 1][1], from: 9.95 }
export const steps = [
  // Front edge, and where the right end is.
  [20.2, 14.5],
  [20.6, 14.4],
  [21.0, 14.3],
  [21.4, 14.25],
  [21.75, 14.05],
] as const
// The outline of the main roof, which follows the bay window.
export const roofLine: readonly P[] = [
  [wall.west, wall.south + roof.river],
  [wall.east + roof.out, wall.south + roof.river],
  [wall.east + roof.out, wall.north - roof.out],
  [bay.to + 0.33, wall.north - roof.out],
  [bay.mid + 0.33, wall.north - bay.out - roof.out],
  [bay.from - 0.45, wall.north - bay.out - roof.out],
  [bay.from - 0.45, wall.north - 0.25],
  [wall.west, wall.north - 0.25],
]
// LA MAISON DE TOUS. The glazed grounds between the letters, 420 to a metre from the top left
// corner of the band, as tools/tous.py reads them. The same words fit the north side when they
// are a little narrower.
export const letters = {
  from: wall.south - 10.77,
  to: wall.south - 4.47,
  wide: 6.3,
  low: 3.2,
  high: 3.96,
  shrink: 0.915,
  // prettier-ignore
  grounds: [
    [[2, 13], [59, 13], [59, 298], [2, 298]],
    [[107, 13], [288, 13], [222, 298], [199, 298], [199, 258], [107, 258]],
    [[310, 132], [332, 227], [283, 227]],
    [[277, 261], [344, 261], [354, 299], [267, 299]],
    [[329, 13], [494, 13], [494, 299], [402, 299]],
    [[545, 13], [633, 13], [590, 155]],
    [[541, 158], [541, 299], [587, 299]],
    [[634, 158], [634, 299], [591, 299]],
    [[680, 13], [766, 13], [700, 299], [678, 299]],
    [[786, 145], [810, 224], [766, 224]],
    [[757, 263], [822, 263], [832, 299], [746, 299]],
    [[804, 13], [895, 13], [893, 299], [878, 299]],
    [[940, 14], [958, 14], [955, 113], [1044, 113], [1040, 260], [953, 261], [950, 300], [938, 300]],
    [[1002, 54], [1091, 54], [1091, 14], [1109, 14], [1100, 300], [1083, 300], [1088, 80], [1002, 80]],
    [[1152, 54], [1205, 54], [1197, 260], [1146, 260]],
    [[1247, 14], [1264, 14], [1264, 300], [1244, 300]],
    [[1305, 54], [1361, 54], [1361, 118]],
    [[1308, 119], [1361, 195], [1361, 300], [1306, 300]],
    [[1404, 14], [1552, 14], [1552, 300], [1402, 300]],
    [[1596, 56], [1658, 56], [1657, 260], [1595, 260]],
    [[1702, 14], [1719, 14], [1720, 300], [1702, 300]],
    [[1762, 55], [1825, 55], [1825, 15], [1934, 15], [1934, 55], [1989, 55], [1993, 300], [1865, 300], [1864, 261], [1762, 261], [1762, 138], [1825, 138], [1825, 97], [1762, 97]],
    [[2034, 55], [2086, 55], [2086, 15], [2104, 15], [2107, 300], [2038, 300]],
    [[2149, 55], [2194, 55], [2200, 260], [2153, 260]],
    [[2239, 15], [2257, 15], [2262, 300], [2244, 300]],
    [[2301, 15], [2349, 15], [2353, 260], [2307, 260]],
    [[2392, 15], [2408, 15], [2410, 113], [2497, 113], [2499, 260], [2413, 260], [2414, 300], [2396, 300]],
    [[2454, 55], [2540, 55], [2540, 15], [2636, 15], [2636, 300], [2543, 300], [2540, 80], [2454, 80]],
  ] as P[][],
}
// The walls behind the windows, inferred from the doors and windows.
export const rooms = {
  back: 11.8,
  lobby: { west: 14.7 },
  loggia: { west: 14.7, north: 13.9 },
  // The bar of the shop, whose glasses show through the open door on A47106S.
  bar: { x: 13.35, from: 13.1, to: 15.3 },
}
export const stair = { from: 18.7, to: 15.3, near: 15.45, count: 15 }
// Tables behind the windows of the tea room: x, z, bearing and chairs.
export const tables: readonly (readonly [number, number, number, number])[] = [
  [15.95, 10.35, 20, 3],
  [15.7, 8.35, 70, 3],
  [15.0, 6.95, 130, 3],
  [13.15, 7.05, 40, 3],
]
// Square tubs with shrubs, and the folding chairs of A45617 on the street.
export const tubs: readonly P[] = [
  [21.01, 17.36],
  [20.2, 13.68],
]
export const chairs: readonly (readonly [number, number, number])[] = [
  [14.35, 3.35, 172],
  [13.7, 3.42, 186],
  [13.05, 3.36, 178],
  [12.4, 3.45, 190],
]
type Line = readonly [ax: number, az: number, bx: number, bz: number]
const line = (a: P, b: P): Line => [a[0], a[1], b[0], b[1]]
const part = (a: P, b: P, from: number, to: number): Line => {
  const w = Math.hypot(b[0] - a[0], b[1] - a[1]),
    at = (u: number): P => [a[0] + ((b[0] - a[0]) * u) / w, a[1] + ((b[1] - a[1]) * u) / w]
  return line(at(from), at(to))
}
const slant: readonly [P, P] = [
  [wall.east - 0.13, porch.in],
  [porch.east, porch.north],
]
const deep = wall.south - 0.15
const leafWide = (river.door.to - river.door.from) / 4
const last = saw[saw.length - 1]
// Everything a visitor cannot walk through, as lines.
const solid: readonly Line[] = [
  ...teeth.map((t) => line(t.point, t.valley)),
  // The troughs of flowers across the hollows.
  line(saw[2], saw[4]),
  line(saw[4], saw[6]),
  line(saw[7], saw[9]),
  line(saw[9], saw[11]),
  part(...slant, 0, 2.476),
  line([porch.east - 0.15, porch.north], [porch.east - 0.15, loggia.wall[1]]),
  line([porch.east - 0.15, loggia.to + 0.05], [porch.east - 0.15, deep]),
  // Two leaves stand open as in A47106S, but nobody can go in.
  line([wall.west, deep], [21.2, deep]),
  // The red leaf stands open against the wall.
  line([river.door.to - leafWide, river.door.z], [river.door.to - 0.07, river.door.z + 0.26]),
  line([river.show.from, wall.south + river.show.out], [river.show.to, wall.south + river.show.out]),
  line([wall.west + 0.1, wall.north], [wall.west + 0.1, deep]),
  line([rooms.lobby.west, rooms.loggia.north - 0.06], [porch.east, rooms.loggia.north - 0.06]),
  // The stair is seen but not climbed: the tea room lies under the floor it leads to.
  line([stair.from, stair.near + 0.1], [stair.to, stair.near + 0.1]),
  line([stair.from, stair.near + 0.1], [stair.from, deep]),
  line([last[0], entry.back], [wall.west, entry.back]),
  line([bay.from, entry.back], [bay.from, wall.north - bay.out]),
  line([bay.from, wall.north], [wall.west, wall.north]),
]
const round: readonly (readonly [number, number, number])[] = [
  [column.x, column.z, column.r],
  ...tubs.map(([x, z]): [number, number, number] => [x, z, 0.32]),
]
export function tousHit(x: number, z: number, wide: number, pad = Math.min(wide, 0.25)) {
  if (x < wall.west - 0.5 || x > 22 || z < 3 || z > 18.5) return false
  if (round.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + pad)) return true
  return solid.some(([a, b, c, d]) => {
    const [u, v] = [c - a, d - b]
    const t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v)))
    return Math.hypot(x - a - u * t, z - b - v * t) < 0.08 + pad
  })
}
// Height of the floor above the road.
export function tousLevel(x: number, z: number) {
  const { loggia: room, back } = rooms
  if (z > 13.9 && z < 16.66 && x > porch.east - 0.05) {
    for (
      let i = steps.length - 1, y = floor.loggia / steps.length;
      i >= 0;
      i--, y += floor.loggia / steps.length
    )
      if (x > (i ? steps[i - 1][0] : 0) && x <= steps[i][0]) return z > steps[i][1] ? y : 0
    return 0
  }
  if (Math.hypot(x - column.x, z - column.z) < column.base) return column.step
  if (x > wall.west && z > back) {
    const { sill, step } = river
    if (z < wall.south && x < room.west) return sill.y
    if (z >= wall.south && x < step.to && z < step.z) return z < sill.z ? sill.y : step.y
  }
  if (x < wall.west || x > porch.east || z > wall.south) return 0
  if (z > room.north && x > room.west) return floor.loggia
  const beyond =
    (x - porch.east) * (porch.in - porch.north) - (z - porch.north) * (wall.east - 0.13 - porch.east)
  if (z > back && x > room.west) return beyond < 0 ? 0 : 0.2
  // Inside the folded front.
  let within = false
  const ring: readonly P[] = [
    ...saw.slice(1),
    [wall.west, entry.back],
    [wall.west, back],
    [saw[1][0], back],
  ]
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = [ring[i], ring[j]]
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0])
      within = !within
  }
  if (within) return floor.tea
  return x > bay.from && x < last[0] + 0.8 && z < last[1] && z > stepEdge(x) ? 0.12 : 0
}
