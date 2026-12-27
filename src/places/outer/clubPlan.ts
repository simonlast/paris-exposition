// Measures of the Club des architectes diplômés by Pierre Tournon. The origin is the middle of
// its six-sided hall, z runs out over the terrace and x to its right. The plan follows plan VI
// of the official report, where the club is R44, and the drawing printed in La Construction moderne of
// 29 November 1925. Heights come from the camera of A45607S, solved on the two. All heights
// here count from the terrace. See docs/places/club.md.
import { courtRise, floorOf, fromClub } from './morancePlan.ts'
import { villeCourt } from './villePlan.ts'

export type Point = readonly [x: number, z: number]
export const terrace = 0.75
export const floor = 0.45
export const high = 5.4
// The two walks: the lower one before the hedge, and the edge of the terrace over it.
export const edge = { z: 17.5, left: -24.5, right: 16.2 }
export const stairs = [
  { left: 7.6, right: 11.55 },
  { left: -11.55, right: -7.9 },
] as const
export const risers = { count: 5, high: 0.15, tread: 0.36 }
// Corners of the front, from the middle to the right.
export const front = { half: 2.9, z: 5.6, turn: 6.35, wing: 7.9, end: 7.78 }
// The way through on either side, under a gable. Its room is round.
export const porch = { x: 9.8, half: 1.95, z: 5.45, r: 2.0, pier: 13.35, spring: 4.5, crown: 6.25 }
// The rear, round the salon to the right of the hall. Points as seen from above, clockwise.
export const salon = { x: 6.35, z: -3.35, r: 3.05 }
export const planters = [
  { x: 6.7, z: 15.9, w: 1.4, d: 1.95 },
  { x: 12.26, z: 15.9, w: 1.4, d: 1.95 },
  { x: -5.85, z: 15.9, w: 1.4, d: 1.95 },
  { x: -12.4, z: 15.9, w: 1.0, d: 1.95 },
] as const
// By plan VI the plinth stood 2.7 m further right. The ray of A45607S wins.
export const statue = { x: 12.05, z: 11.2, half: 0.55 }
// The tree on the terrace that forks at the height of a man's chest (A45607S), and the
// chestnut that grew on in the gap between the hall and the right porch.
export const forked = { x: 5.65, z: 8.4 }
export const kept = { x: 7.46, z: 4.6 }
export const clubStem = { ...kept, high: 4.95, foot: 0.3, top: 0.24, knots: [] }
// Fountain of the right porch and the radius of its basin.
export const jet = { x: 9.6, z: 5.17, r: 0.68 }
// Outer walls behind the right porch, from the terrace round to the salon.
export const shell: Point[] = [
  [13.0, 4.59],
  [10.9, 1.24],
  [9.75, 1.25],
  [8.6, -0.8],
]

// Ground of the terrace, then a slope of gravel down to the court behind.
export function level(x: number, z: number, built = true) {
  const inside = built && Math.abs(x) < 10 && Math.abs(z) < 14 ? gateLevel(x, z) : undefined
  if (inside !== undefined) return terrace + inside
  // The house of Morancé stands in the slope on the left, and its court on the terrace.
  const beside = x < -14 ? fromClub(x, z) : undefined
  if (beside && built) {
    const y = floorOf(...beside)
    if (y !== undefined) return y
  }
  if (z > edge.z) {
    if (x < edge.left || x > edge.right) return 0
    const { count, high, tread } = risers
    if (stairs.some((s) => x > s.left - 0.2 && x < s.right + 0.2))
      return Math.max(0, terrace - high * Math.ceil((z - edge.z) / tread + 0.001))
    return 0
  }
  // Left of the club the slope draws forward to the shrubs behind plot 96.
  const draw = Math.max(0, Math.min(1, (-12 - x) / 8)),
    back = slopes.back + 10.5 * draw * draw * (3 - 2 * draw)
  const off = Math.max(back - z, slopes.left - x, x - slopes.right, 0)
  const t = Math.min(1, off / slopes.run)
  const y = Math.max(terrace * (1 - t * t * (3 - 2 * t)), beside ? courtRise(...beside) : 0)
  // The court behind lies three steps lower. The ways through slope down to it.
  const ease = (v: number) => {
    const k = Math.max(0, Math.min(1, v))
    return k * k * (3 - 2 * k)
  }
  return Math.min(y, terrace - 0.55 * ease((-4.5 - x) / 1.5) * ease((2.6 - z) / 4.4))
}
export const slopes = { back: -7.5, left: -24.5, right: 16.2, run: 7.5 }

// Gruber's window looks out on the side away from the hall.
export const gruber = { at: 62, half: 1.23, sill: floor + 0.72, side: 2.37, head: 2.88, top: 0.55 }
// The court door, from post to post, and the inside of the walls all round the hall, its
// gallery and the round salon.
export const gate = { p: [-5.6, -5.7] as Point, q: [-8, -1.3] as Point }
const arcOf = (r: number, from: number, to: number, n: number): Point[] =>
  Array.from({ length: n + 1 }, (_, i): Point => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
    return [salon.x + r * Math.sin(a), salon.z - r * Math.cos(a)]
  })
const mirror = (line: readonly Point[]) => [...line].reverse().map(([x, z]): Point => [-x, z])
const side: Point[] = [
  [6.77, 7.27],
  [7.05, 7.0],
  [7.15, 3.4],
  [8.3, 1.9],
  [8.15, -0.7],
]
export const lining: Point[] = [
  ...side,
  ...arcOf(2.72, 112, gruber.at + 27, 4),
  ...arcOf(2.72, gruber.at - 27, -8, 7),
  [3.3, -7.3],
  [3.3, -9.3],
  [2.45, -9.5],
  [2.45, -11.7],
  [1.3, -13],
  [-1.3, -13],
  [-2.45, -11.7],
  [-2.45, -9.5],
  [-3.3, -9.3],
  [-3.3, -7.3],
  [-5.1, -5.44],
  [-7.52, -1.04],
  ...mirror(side).slice(1),
  [-3.12, 4.84],
  [3.12, 4.84],
]
// The hall lies 40 cm over the court door. Inside the leaves a landing as wide as the door
// comes first, then two steps. Lengths are out from the middle of the outer wall.
export const landing = { half: 1.5, foot: 0.05, inner: -1.5, tread: 0.3 }
export const doorway = { leaf: 0.83, z: -0.42 }
const [ux, uz] = [gate.q[0] - gate.p[0], gate.q[1] - gate.p[1]].map(
  (d) => d / Math.hypot(gate.q[0] - gate.p[0], gate.q[1] - gate.p[1]),
)
// Along the court door and out from it.
export const atGate = (x: number, z: number): Point => {
  const [a, b] = [x - (gate.p[0] + gate.q[0]) / 2, z - (gate.p[1] + gate.q[1]) / 2]
  return [a * ux + b * uz, a * -uz + b * ux]
}
export const hexApothem = 4.72
export const pierHalf = 1.74
// Chairs against the piers by the court door, along and out from it as above.
export const chairs = [-2.42, -1.98, 1.98, 2.42].map((u) => ({ u, w: -1.62 }))
function distance(line: readonly Point[], x: number, z: number, skip?: (a: Point, b: Point) => boolean) {
  let within = false,
    near = Infinity
  line.forEach(([a, b], i) => {
    const [c, d] = line[(i + 1) % line.length]
    if (b > z !== d > z && x < a + ((z - b) / (d - b)) * (c - a)) within = !within
    if (skip?.([a, b], [c, d])) return
    const l = (c - a) ** 2 + (d - b) ** 2,
      t = l && Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l))
    near = Math.min(near, Math.hypot(x - a - t * (c - a), z - b - t * (d - b)))
  })
  return { within, near }
}
const leaves = (a: Point) => a[0] === -5.1
// Inside the club: undefined outside, else whether something stands there.
export function hallHit(x: number, z: number, pad: number): boolean | undefined {
  const [u, w] = atGate(x, z)
  const through = Math.abs(u) < doorway.leaf - 0.06 - pad * 0.8
  if (w > -1.35 && w < 0.35 + pad && through) return false
  const { within, near } = distance(lining, x, z, (a) => leaves(a) && through)
  if (!within) return undefined
  if (near < pad) return true
  // The open leaves and the lights beside them.
  if (w > -1.35 - pad && Math.abs(u) < landing.half + pad) return !through
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    const [s, d] = [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)]
    if (Math.abs(d - hexApothem) < 0.55 + pad && Math.abs(s) > pierHalf - pad && Math.abs(s) < 3.1)
      return true
  }
  if (chairs.some((c) => Math.hypot(u - c.u, w - c.w) < 0.26 + pad)) return true
  // The radiator under the window of the salon, and its stools.
  const a = (gruber.at * Math.PI) / 180
  const [p, q] = [x - salon.x, z - salon.z]
  const [side, out] = [p * Math.cos(a) + q * Math.sin(a), p * Math.sin(a) - q * Math.cos(a)]
  return out > 1.62 - pad && Math.abs(side) < 1.75 + pad
}
// Floors in and before the court door, over the terrace.
function gateLevel(x: number, z: number) {
  const [u, w] = atGate(x, z)
  if (w > -0.62 && w < 1.75 && Math.abs(u) < 2.3 - Math.max(0, 0.65 - w) * 0.3) {
    if (w < 0.65) return landing.foot
    return landing.foot - 0.15 * Math.ceil((w - 0.65) / 0.35)
  }
  if (!distance(lining, x, z).within) return undefined
  if (Math.abs(u) < landing.half && w > landing.inner - landing.tread)
    return w > landing.inner ? landing.foot : (landing.foot + floor) / 2
  return floor
}

// Closed ground: the building itself, piers, planters, statue and the low wall over the hedge.
const body: Point[] = [
  [-front.end, front.wing],
  [-front.turn, front.wing],
  [-front.half, front.z],
  [front.half, front.z],
  [front.turn, front.wing],
  [front.end, front.wing],
  [7.75, 5.5],
  [8.35, 3.6],
  [9.4, 2.95],
  [10.5, 3.1],
  [10.9, 1.24],
  [9.75, 1.25],
  [8.6, -0.8],
  [9.4, -3.4],
  [6.4, -6.4],
  [3.7, -9],
  [2.8, -11.9],
  [1.5, -13.4],
  [-1.5, -13.4],
  [-2.8, -11.9],
  [-3.7, -9],
  [-5.5, -5.9],
  [-8.6, -0.8],
  [-9.75, 1.25],
  [-10.9, 1.24],
  [-10.5, 3.1],
  [-9.4, 2.95],
  [-8.35, 3.6],
  [-7.75, 5.5],
]
// Outer pier of each porch, seen on the right.
const outer: Point[] = [
  [11.72, 5.1],
  [13.0, 4.59],
  [13.35, 5.15],
  [13.35, 7.9],
  [11.7, 7.9],
]
function touches(line: readonly Point[], x: number, z: number, pad: number) {
  let within = false,
    near = Infinity
  line.forEach(([a, b], i) => {
    const [c, d] = line[(i + 1) % line.length]
    if (b > z !== d > z && x < a + ((z - b) / (d - b)) * (c - a)) within = !within
    const l = (c - a) ** 2 + (d - b) ** 2,
      t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l))
    near = Math.min(near, Math.hypot(x - a - t * (c - a), z - b - t * (d - b)))
  })
  return within || near < pad
}
export function clubHit(x: number, z: number, pad: number) {
  const inside = hallHit(x, z, pad)
  if (inside !== undefined) return inside
  if (touches(body, x, z, pad) || touches(outer, Math.abs(x), z, pad)) return true
  const on = (l: number, r: number, far: number, close: number) =>
    x > l - pad && x < r + pad && z > far - pad && z < close + pad
  if (planters.some((p) => on(p.x - p.w / 2, p.x + p.w / 2, p.z - p.d / 2, p.z + p.d / 2))) return true
  if (on(statue.x - statue.half, statue.x + statue.half, statue.z - statue.half, statue.z + statue.half))
    return true
  if (Math.hypot(x - forked.x, z - forked.z) < 0.17 + pad) return true
  const a = Math.abs(x)
  if (Math.hypot(a - jet.x, z - jet.z) < jet.r + pad) return true
  // The edge of the terrace, open at its two stairs.
  if (
    z > edge.z - 0.35 - pad &&
    z < edge.z + 1.25 + pad &&
    x > edge.left - slopes.run &&
    x < edge.right + slopes.run
  )
    return !stairs.some((s) => x > s.left + pad * 0.7 && x < s.right - pad * 0.7)
  // The hedge that rounds off the terrace behind the statue.
  if (x > 14.2 - pad && x < 16.4 + pad && z > 6 && z < 16.4)
    return Math.hypot(x - 11.4, z - 11.2) > 4.0 - pad
  return false
}

// The carved fields over the three doors. Each stands on the sunk wall of its bay, with its
// foot where the arch begins.
export const recess = { half: 1.64, deep: 0.11 }
export const field = { foot: 3.57, half: 1.64 }
export const clubCasts = (
  [
    ['club-elements', 'Les Éléments', [-front.turn, front.wing], [-front.half, front.z]],
    ['club-centre', 'Figure with lions', [-front.half, front.z], [front.half, front.z]],
    ['club-flora', 'La Flore', [front.half, front.z], [front.turn, front.wing]],
  ] as const
).map(([cast, name, [a, b], [c, d]]) => {
  const l = Math.hypot(c - a, d - b),
    bearing = (Math.atan2(d - b, c - a) * 180) / Math.PI
  return {
    cast,
    name,
    u: (a + c) / 2 + ((d - b) / l) * recess.deep,
    v: (b + d) / 2 - ((c - a) / l) * recess.deep,
    y: terrace + field.foot,
    bearing,
  }
})

// The walks before the terrace and on both sides of the parterre on its axis had fresh pale
// gravel, raked even (A45607S), and so had the garden of the Ville de Paris. GLSL for `raked`, 0 to 1, at a place on the ground in world metres.
export const walks = (place: string) => `
    vec2 club=mat2(.3665,.9304,-.9304,.3665)*(${place}-vec2(135.98,-211.7));
    float clubWalk=smoothstep(-24.,-23.,club.x)*(1.-smoothstep(26.,28.,club.x))*smoothstep(17.4,17.5,club.y)*(1.-smoothstep(27.4,28.2,club.y));
    clubWalk=max(clubWalk,smoothstep(26.,26.5,club.y)*(1.-smoothstep(48.,50.,club.y))*(1.-smoothstep(8.,8.5,abs(club.x))));${villeCourt(place)}
    clubWalk=max(clubWalk,villeWalk);`
