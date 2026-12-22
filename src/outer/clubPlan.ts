// Measures of the Club des architectes diplômés by Pierre Tournon. The origin is the middle of
// its six-sided hall, z runs out over the terrace and x to its right. The plan follows plan VI
// of the official report, where the club is R44, and the drawing printed in La Construction moderne of
// 29 November 1925. Heights come from the camera of A45607S, solved on the two. All heights
// here count from the terrace. See docs/places/club.md.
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
export const front = { half: 2.9, z: 5.6, turn: 6.35, wing: 7.9, end: 7.95 }
// The way through on either side, under a gable. Its room is round.
export const porch = { x: 9.8, half: 1.83, z: 5.45, r: 2.0, pier: 13.35, spring: 4.5, crown: 6.25 }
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
export function level(x: number, z: number) {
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
  const y = terrace * (1 - t * t * (3 - 2 * t))
  // The court behind lies three steps lower. The ways through slope down to it.
  const ease = (v: number) => {
    const k = Math.max(0, Math.min(1, v))
    return k * k * (3 - 2 * k)
  }
  return Math.min(y, terrace - 0.55 * ease((-4.5 - x) / 1.5) * ease((2.6 - z) / 4.4))
}
export const slopes = { back: -7.5, left: -24.5, right: 16.2, run: 7.5 }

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
  if (z > edge.z - 0.35 - pad && z < edge.z + 1.25 + pad && x > edge.left - slopes.run && x < edge.right + slopes.run)
    return !stairs.some((s) => x > s.left + pad * 0.7 && x < s.right - pad * 0.7)
  // The hedge that rounds off the terrace behind the statue.
  if (x > 14.2 - pad && x < 16.4 + pad && z > 6 && z < 16.4) return Math.hypot(x - 11.4, z - 11.2) > 4.0 - pad
  return false
}
// Gruber's window looks out on the side away from the hall.
export const gruber = { at: 62, half: 1.23, sill: floor + 0.72, side: 2.37, head: 2.88, top: 0.55 }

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
// gravel, raked even (A45607S). GLSL for `raked`, 0 to 1, at a place on the ground in world metres.
export const walks = (place: string) => `
    vec2 club=mat2(.3665,.9304,-.9304,.3665)*(${place}-vec2(135.98,-211.7));
    float clubWalk=smoothstep(-24.,-23.,club.x)*(1.-smoothstep(26.,28.,club.x))*smoothstep(16.,16.5,club.y)*(1.-smoothstep(26.4,27.2,club.y));
    clubWalk=max(clubWalk,smoothstep(26.,26.5,club.y)*(1.-smoothstep(48.,50.,club.y))*(1.-smoothstep(8.,8.5,abs(club.x))));`
