// Measures of the pavilion of the publisher Albert Morancé and the coffee house Corcellet, by
// Joseph Marrast: plot 96, "R48A" on plan VI of the report. The plan gives walls, basin and
// pergola. Every height, the two gables and the arch come from A45711S and A48038, whose
// cameras were solved on it together. The origin is the middle of the front, x to the right as
// seen from the avenue and z towards it. Lengths are metres. See docs/places/club.md.
export type Point = readonly [x: number, z: number]
export const half = 4.675
// The middle of the front in site metres, and the way it looks.
export const origin = { x: 138.07, z: -171.9, bearing: -5.53 }
// From measures taken from the left corner of the front and inwards.
const at = (u: number, v: number): Point => [u - half, -v]

// The right half of a gable, from the ground to the start of its cap, then the cap's arch.
export const frontGable: Point[] = [
  [4.675, 0],
  [4.675, 4.06],
  [4.42, 4.13],
  [4.175, 4.25],
  [3.925, 4.44],
  [3.675, 4.7],
  [3.425, 5.02],
  [3.175, 5.42],
  [2.975, 5.85],
  [2.79, 6.32],
  [2.675, 6.72],
  [2.61, 7.1],
  [2.575, 7.48],
  [2.2, 7.63],
  [1.8, 7.77],
  [1.35, 7.89],
  [0.9, 7.97],
  [0.45, 8.02],
  [0, 8.035],
]
export const rearGable: Point[] = [
  [4.95, 0],
  [4.95, 3.93],
  [4.86, 4.17],
  [4.73, 4.65],
  [4.6, 5.17],
  [4.46, 5.8],
  [4.35, 6.42],
  [4.27, 7.0],
  [4.2, 7.6],
  [4.1, 8.42],
  [3.6, 8.94],
  [3.05, 9.38],
  [2.5, 9.65],
  [1.9, 9.84],
  [1.3, 9.96],
  [0.65, 10.01],
  [0, 10.02],
]
// Points of the outline before the cap starts.
export const shoulder = { front: 13, rear: 10 }
export const thick = 0.36
// The great arch narrows on a slant of 45 degrees to the wall with the door.
export const arch = { r: 2.08, spring: 3.2, inner: 1.17, deep: 0.87 }
export const door = { half: 0.935, spring: 1.95, deep: 0.28 }
export const shops = [
  { l: -4.115, r: -2.655 },
  { l: 2.575, r: 4.105 },
] as const
export const shop = { low: 0.88, high: 1.7 }
// The long windows of the two shops, from the front inwards.
export const long = { from: 1.51, to: 5.42, low: 2.03, high: 2.96 }
export const block = 5.96
export const eave = { x: 4.83, y: 3.16 }
export const ridge = 7.66
// The passage, then the round hall under its half dome.
export const passage = 1.12
export const high = 2.9
export const hall = { x: 0.175, z: -10.6, r: 4.1, wall: 0.4, spring: 2.6 }
export const basin = { x: -0.075, z: -10.57, r: 1.52, inner: 0.78 }
// Degrees round the hall from the front, where a wall stands. Between the first two one leaves
// under the low eave to the west.
export const arcs = [
  [-128, -70],
  [-40, -16],
  [16, 128],
] as const
// The rear gable stands square to the court, which is turned to the club.
export const rear = { x: 0.475, z: -10.55, bearing: 23.5, thick: 0.42, arch: 3.55, off: -0.3 }
const turn = (rear.bearing * Math.PI) / 180
export const fromRear = (s: number, n: number): Point => [
  rear.x + s * Math.cos(turn) - n * Math.sin(turn),
  rear.z + s * Math.sin(turn) + n * Math.cos(turn),
]
export const toRear = (x: number, z: number): Point => [
  (x - rear.x) * Math.cos(turn) + (z - rear.z) * Math.sin(turn),
  (z - rear.z) * Math.cos(turn) - (x - rear.x) * Math.sin(turn),
]
// The court lies on the terrace of the club. The steps up to it are ours: neither plan nor
// photograph shows how one got there.
export const terrace = 0.75
export const flight = { from: -2.15, tread: 0.36, count: 5, half: 3.5 }

export const wallTop = 3.66
export const west: Point[] = [at(0.5, 12.6), at(0.98, 18.18)]
export const westEnd: Point[] = [at(1.06, 19.07), at(3.78, 25.27)]
export const shed: Point[] = [at(0.6, 13.74), at(-0.77, 14.41), at(0.93, 18.1)]
export const north: Point[] = [
  at(3.78, 25.27),
  at(4.44, 26.46),
  // Plan VI draws this block up to the club. It ends within the wall of the club's porch, whose
  // niche it would fill otherwise.
  at(5.58, 26.1),
  at(6.69, 25.54),
  at(7.15, 25.3),
  at(7.5, 25.13),
  at(7.83, 24.96),
  at(7.42, 23.93),
  at(7.17, 24.05),
  at(7.02, 24.95),
  at(5.08, 25.68),
  at(4.59, 24.38),
]
// The kitchen, whose front follows the court.
export const kitchen: Point[] = [
  at(2.2, 13.2),
  at(4.59, 18.2),
  at(2.0, 19.35),
  at(1.02, 19.0),
  at(0.5, 12.6),
]
export const posts: Point[] = [at(5.44, 20.14), at(6.45, 22.23)]
export const annexe: Point[] = [
  at(9.2, 5.9),
  at(10.94, 7.44),
  at(12.03, 8.5),
  at(12, 11.38),
  at(11.65, 12.04),
  at(9.45, 12.75),
  at(8.6, 11.6),
  at(8.6, 6.4),
]
// Pairs across the walk of the pergola, from the club round to the hall.
export const pergola: readonly (readonly [Point, Point])[] = [
  [at(8.6, 21.16), at(9.58, 23.13)],
  [at(10.73, 20.11), at(11.64, 22.09)],
  [at(12.67, 19.06), at(13.67, 21.08)],
  [at(14.8, 17.92), at(15.78, 20.02)],
  [at(11.72, 17.02), at(13.8, 15.87)],
  [at(10.66, 14.95), at(12.79, 13.81)],
]
export const trough = { a: at(15.2, 21.5), b: at(16.8, 20.7), w: 0.85 }
// Bay trees in tubs before the front (A45711S).
export const tubs: Point[] = [at(0.29, -0.32), at(2.25, -0.36), at(6.75, -0.7), at(8.84, -0.67)]
// Two lamps of the avenue and the seats of the coffee house, laid on the ground through the
// camera of A45711S. Plan VI has the shrubs on the right.
export const lamps: Point[] = [
  [-6.4, -0.34],
  [7.0, -0.04],
]
export const cafe = {
  tables: [
    [6.35, -0.75],
    [7.75, -0.85],
  ] as Point[],
  chairs: [
    [5.3, 0.2, 60],
    [5.75, -0.95, 110],
    [6.85, 0.95, 200],
    [7.3, 0.35, 215],
    [8.45, -0.45, 250],
  ] as [number, number, number][],
}
export const shrubs: [number, number, number, number][] = [
  [5.55, -1.35, 0.55, 1.5],
  [6.6, -2.3, 0.8, 1.7],
  [8.1, -2.5, 0.8, 1.5],
  [9.3, -2.0, 0.7, 1.2],
  [-5.35, -1.5, 0.45, 1.15],
  [-5.5, -2.4, 0.5, 1.3],
]
export const chair = { x: -5.29, z: 0.38, turn: 8 }

function inPoly(line: readonly Point[], x: number, z: number) {
  let odd = false
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [[a, b], [c, d]] = [line[i], line[j]]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) odd = !odd
  }
  return odd
}
function away([a, b]: Point, [c, d]: Point, x: number, z: number) {
  const l = (c - a) ** 2 + (d - b) ** 2
  const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l))
  return Math.hypot(x - a - t * (c - a), z - b - t * (d - b))
}
const near = (line: readonly Point[], x: number, z: number, pad: number) =>
  inPoly(line, x, z) || line.some((p, i) => away(p, line[(i + 1) % line.length], x, z) < pad)

// Under the roofs the ground is that of the avenue. Undefined outside.
export function floorOf(x: number, z: number): number | undefined {
  if (z > 0 || Math.abs(x) > 8 || z < -16) return undefined
  const [s, n] = toRear(x, z)
  if (n > flight.from) {
    const west = z < -block ? -half - 0.35 : -half
    return x > west && x < 7.4 && (z > -8.6 || x < 7.5) ? 0 : undefined
  }
  const step = Math.floor((flight.from - n) / flight.tread) + 1
  return step <= flight.count && s > -4.2 && s < 4.4 ? (step * terrace) / flight.count : undefined
}
// The court lies level with the terrace of the club and falls away round its edge.
export function courtRise(x: number, z: number) {
  const [s, n] = toRear(x, z)
  const off = Math.hypot(Math.max(-6 - s, s - 9, 0), Math.max(-15 - n, n + 3.6, 0))
  const t = Math.min(1, off / 3.5)
  return terrace * (1 - t * t * (3 - 2 * t))
}
// From the frame of the club, whose gravel runs up to these walls.
export function fromClub(u: number, v: number): Point {
  const [c, s] = [Math.cos((-68.5 * Math.PI) / 180), Math.sin((-68.5 * Math.PI) / 180)]
  const [dx, dz] = [135.98 + u * c - v * s - origin.x, -211.7 + u * s + v * c - origin.z]
  const [C, S] = [Math.cos((origin.bearing * Math.PI) / 180), Math.sin((origin.bearing * Math.PI) / 180)]
  return [dx * C + dz * S, dz * C - dx * S]
}
export function moranceHit(x: number, z: number, pad: number) {
  const disc = ([a, b]: Point, r: number) => Math.hypot(x - a, z - b) < r + pad
  if (
    tubs.some((p) => disc(p, 0.17)) ||
    disc([chair.x, chair.z], 0.24) ||
    disc([basin.x, basin.z], basin.r)
  )
    return true
  if (
    lamps.some((p) => disc(p, 0.3)) ||
    cafe.tables.some((p) => disc(p, 0.3)) ||
    cafe.chairs.some(([a, b]) => disc([a, b], 0.2)) ||
    shrubs.some(([a, b, r]) => disc([a, b], 0.7 * r))
  )
    return true
  if (pergola.flat().some((p) => disc(p, 0.14)) || posts.some((p) => disc(p, 0.12))) return true
  if (away(trough.a, trough.b, x, z) < trough.w / 2 + pad) return true
  // The front, its slanted reveal with the open gates, and the shops on both sides of the way in.
  if (z < pad && z > -block - pad && Math.abs(x) < half + pad) {
    const free =
      z > -arch.deep ? arch.r - 0.14 - Math.max(0, -z) : z > -arch.deep - door.deep ? door.half : passage
    return Math.abs(x) > free - pad
  }
  const [s, n] = toRear(x, z)
  if (
    n < pad &&
    n > -rear.thick - pad &&
    Math.abs(s) < rearGable[0][0] + pad &&
    Math.abs(s - rear.off) > rear.arch - pad
  )
    return true
  const [dx, dz] = [x - hall.x, z - hall.z]
  const [r, a] = [Math.hypot(dx, dz), (Math.atan2(dx, dz) * 180) / Math.PI]
  const spread = ((pad / hall.r) * 180) / Math.PI
  if (
    r > hall.r - pad &&
    r < hall.r + hall.wall + pad &&
    arcs.some(([p, q]) => a > p - spread && a < q + spread)
  )
    return true
  return (
    [kitchen, shed, north, annexe].some((line) => near(line, x, z, pad)) ||
    away(westEnd[0], westEnd[1], x, z) < 0.15 + pad
  )
}
