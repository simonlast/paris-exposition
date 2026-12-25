import type { P } from './alsace.ts'

// Measures of the post office of the exhibition, plot 89, G 86 on plate VII. The plan gives the walls,
// in a frame with x to the east and z to the south. The cameras of notices 00159542 and 00159543
// outside and 00159151 inside were solved on it together, which gives the heights. See
// research/atlas/postes.md.
export const floor = 0.31
export const plinth = 1.05
// The tall hall: its four long sides, and how much the corners cut off.
export const hall = { w: -7.35, e: 3.1, n: -7.95, s: 9.05, cut: 2.65 }
export const eave = { out: 1.03, low: 7.76, high: 8.07 }
export const low = { canopy: 2.95, thick: 0.17, top: 5.1, north: 4.4 }
export const room = { ceiling: 7.35, band: 4.75, head: 3.1, wall: 0.27 }

// `more` takes the cut corners further in than the long sides.
const eight = (by: number, more = 0): P[] => {
  const [w, e, n, s] = [hall.w - by, hall.e + by, hall.n - by, hall.s + by]
  const c = hall.cut + by * (2 - Math.SQRT2) + more * Math.SQRT2
  return [
    [w + c, s],
    [e - c, s],
    [e, s - c],
    [e, n + c],
    [e - c, n],
    [w + c, n],
    [w, n + c],
    [w, s - c],
  ]
}
// Corners of the hall moved outwards, in the order of a visitor who keeps it on the left hand.
export const ring = eight
export const outside = eight(0)
// The corners are thicker, because the doors stand 50 cm deep in them.
const thick = 0.24
export const inside = eight(-room.wall, thick)

// The lower rooms, from the south-west corner to the telephone cabins, and round the north.
export const south: P[] = [
  [-17.4, -8.2],
  [-17.4, 9.6],
  [-15.15, 11.9],
  [-6.75, 11.9],
  [-4.75, 9.97],
]
export const north: P[] = [
  [0.45, -7.95],
  [0.5, -8.75],
  [1.2, -9.4],
  [1.2, -11.7],
  [0.42, -12.35],
  [0.42, -13.4],
  [-7.4, -13.4],
  [-7.4, -11.5],
  [-10.6, -11.5],
  [-10.6, -10.6],
  [-14.4, -10.6],
  [-17.4, -8.2],
]
// Five cabins with pointed fronts, valley and point by turns.
export const cabins: P[] = [
  [-4.6, 9.97],
  [-4.05, 10.55],
  [-3.45, 9.97],
  [-2.95, 10.55],
  [-2.45, 9.97],
  [-1.92, 10.52],
  [-1.42, 9.97],
  [-0.98, 10.5],
  [-0.52, 9.97],
  [0, 10.55],
  [0.5, 9.97],
]
// The three windows of the east front: the middle of each, and half their width.
export const bays = { z: [3.33, 0.82, -1.87], half: 0.6, sill: 1.56, head: 2.88, front: 3.62 } as const
// Both doors stand in the cut corners.
export const door = { half: 0.875, head: 3.7, outer: 1.2, deep: 0.5 }
export const pylons: readonly P[] = [
  [4.2, 5.75],
  [4.2, -3.85],
]
// Pavement and steps before the cut corners.
export const pavement: P[] = [
  [-6.4, 13],
  [-5.05, 11.55],
  [0.75, 11.55],
  [4.75, 7.55],
  [4.75, -5.5],
  [1.3, -9.3],
  [0, -7],
  [0, 9],
  [-10, 11.8],
  [-10, 13],
]
export const flights: { level: number; line: P[] }[] = [
  {
    level: 0.19,
    line: [
      [0.4, 10.3],
      [1.4, 10.3],
      [4.42, 7.25],
      [4.42, 6],
      [2.6, 6],
      [0.4, 8.6],
    ],
  },
  {
    level: floor,
    line: [
      [0.4, 10],
      [1.1, 10],
      [4.1, 6.95],
      [4.1, 6],
      [2.6, 6],
      [0.4, 8.6],
    ],
  },
  {
    level: 0.19,
    line: [
      [0.3, -7.6],
      [3, -4.1],
      [4.42, -4.1],
      [4.42, -5.4],
      [1.05, -9.05],
      [0.45, -8.75],
    ],
  },
  {
    level: floor,
    line: [
      [0.3, -7.6],
      [3, -4.1],
      [4.05, -4.1],
      [4.05, -5.15],
      [0.75, -8.75],
      [0.45, -8.7],
    ],
  },
]
// The plan draws the counter to and fro. Notice 00159151 shows it straight, so it was built that way.
export const counter: P[] = [
  [-7.1, 6.2],
  [-3.83, 6.2],
  [-3.83, -0.4],
  [-7.1, -0.4],
]
// Its posts, read off the same photograph.
export const posts = [4.95, 3.75, 2.47, 1.2]
// A line moved outwards. Outside lies to the right of the way, seen from above with z down the page.
export const offset = (line: readonly P[], by: number, closed = false): P[] => {
  const n = line.length
  const side = (i: number): P | undefined => {
    if (!closed && (i < 0 || i > n - 2)) return
    const [a, b] = [line[(i + n) % n], line[(i + 1 + n) % n]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
  }
  return line.map(([x, z], i): P => {
    const s = side(i - 1) ?? side(i)!,
      t = side(i) ?? s
    const k = by / (1 + s[0] * t[0] + s[1] * t[1])
    return [x + k * (s[0] + t[0]), z + k * (s[1] + t[1])]
  })
}
export const inLine = (line: readonly P[], x: number, z: number) => {
  let odd = false
  line.forEach(([a, b], i) => {
    const [c, d] = line[(i + 1) % line.length]
    if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) odd = !odd
  })
  return odd
}
// Distance from a cut corner's wall, and the way along it from the middle of the door.
const corner = (x: number, z: number) => {
  const m = [hall.e - hall.cut / 2, z > 0 ? hall.s - hall.cut / 2 : hall.n + hall.cut / 2]
  const s = z > 0 ? 1 : -1
  return {
    out: (x - m[0] + s * (z - m[1])) * Math.SQRT1_2,
    along: (x - m[0] - s * (z - m[1])) * Math.SQRT1_2,
  }
}
const body: P[] = [
  ...south,
  ...cabins.slice(1),
  [0.45, 9.05],
  ...outside.slice(2, 5),
  ...north.slice(1, -1),
]
export function postesHit(x: number, z: number, pad = 0) {
  const p = Math.max(pad, 0)
  if (x < -18.6 - p || x > 5 + p || z < -13.6 - p || z > 13 + p) return false
  for (const [a, b] of pylons) if (Math.abs(x - a) < 0.33 + p && Math.abs(z - b) < 0.27 + p) return true
  // The three bays with their gables.
  if (x > 3 && x < bays.front + 0.04 + p && bays.z.some((m) => Math.abs(z - m) < 0.92 + p)) return true
  // Letter boxes under the middle window.
  if (x < 4.02 + p && x > 3 && z > -1.05 - p && z < 2.35 + p) return true
  if (Math.abs(z) > 3) {
    const { out, along } = corner(x, z)
    // Only the south-east door stands open.
    if (Math.abs(out) < 1.1 && Math.abs(along) < door.half - 0.06 - p)
      return z < 0 && out > -door.deep - 0.1 - p && out < -door.deep + 0.1 + p
  }
  const within = (by: number) => inLine(eight(by, thick), x, z)
  if (within(-room.wall - p)) {
    if (inLine(counter, x, z)) return true
    for (let i = 1; i < counter.length; i++)
      if (near(x, z, counter[i - 1], counter[i]) < 0.06 + p) return true
    // The writing shelf along the windows, and two benches.
    if (x > 2.2 - p && z > -1.65 - p && z < 4.6 + p) return true
    if (Math.abs(x - chest.x) < 0.4 + p && Math.abs(z - chest.z) < 0.3 + p) return true
    return benches.some(([a, b, turn]) => {
      const [c, s] = [Math.cos(turn), Math.sin(turn)]
      const [u, v] = [(x - a) * c + (z - b) * s, -(x - a) * s + (z - b) * c]
      return Math.abs(u) < 0.62 + p && Math.abs(v) < 0.32 + p
    })
  }
  if (Math.abs(x + 2.32) < 1.47 - p && z < -7.2 && z > -9) return false
  if (x > -7.2 + p && x < 0.2 - p && z < -8.2 - p && z > -11.9 + p) return false
  if (inLine(body, x, z)) return true
  for (let i = 0; i < body.length; i++)
    if (near(x, z, body[i], body[(i + 1) % body.length]) < 0.05 + p) return true
  return x < -17.3 && x > -18.6 - p && z > -1.6 - p && z < 2.9 + p
}
// A low chest with papers on it stands beside the second bench.
export const chest = { x: 0.45, z: 3.3 }
// Benches of slats in the hall: middle, and the turn of their length in radians.
export const benches: readonly (readonly [number, number, number])[] = [
  [0.15, 4.9, 1.25],
  [-0.3, 2.1, 1.25],
]
const near = (x: number, z: number, [a, b]: P, [c, d]: P) => {
  const [u, v] = [c - a, d - b]
  const t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)))
  return Math.hypot(x - a - u * t, z - b - v * t)
}
export function postesLevel(x: number, z: number) {
  if (inLine(outside, x, z) || (x > -7.4 && x < 1 && z < -7.8 && z > -13.4)) return floor
  let y = inLine(pavement, x, z) ? 0.07 : 0
  for (const { level, line } of flights) if (inLine(line, x, z)) y = Math.max(y, level)
  return y
}
