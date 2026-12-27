// The mausoleum of the battles of Champagne, shown by Reims: R 42a on plan VI, on a mound of lawns
// between two flights of steps. The camera of A47891 was solved on the columns, the ring of steps and
// the tree of the plan, to about 2 of the plate's 2,048 pixels. It gives the heights. x runs along the
// front, z out of it, 0 is the walk below the mound.
type P = readonly [number, number]
export const reims = { x: 101.02, z: -172.974, bearing: -81.4 } as const
// Gravel on top of the mound, and the middle of its ring.
export const top = 0.64
export const ring: P = [0.07, 0.52]
export const gravel = 5.03
export const rings = [
  { r: 3.4, y: 0.78 },
  { r: 3.02, y: 0.92 },
  { r: 2.66, y: 1.07 },
  { r: 2.35, y: 1.21 },
] as const
export const floor = 1.21
// The flight before the door, as the plate has it: narrower and shorter than on the plan.
export const flight = { z: 7.12, foot: 8.64, half: 0.95, wide: [1.18, 1.42], n: 5 } as const
// The flight on the south side, by the plan: middle of its head, way down, length, half the width.
export const south = {
  x: -4.12,
  z: 2.8,
  way: [-0.963, 0.27] as P,
  long: 1.97,
  half: 0.98,
  n: 5,
} as const
// Foot of the lawns, against the walks.
export const edge: readonly P[] = [
  [-1.24, 8.62],
  [-2.02, 9.3],
  [-3.13, 10.0],
  [-4.35, 9.35],
  [-5.73, 4.32],
  [-6.28, 2.31],
  [-7.26, -1.25],
  [-6.99, -1.81],
  [-0.52, -3.95],
  [4.94, -4.8],
  [6.17, -4.56],
  [6.82, -3.58],
  [5.67, 1.38],
  [4.67, 6.87],
  [3.84, 9.4],
  [2.6, 9.05],
  [1.94, 8.8],
  [1.52, 8.62],
]
// The lawn over the walk, on which the photographer stood: a wedge with a round nose on plan VI. Its
// edge along the walk is the one of the plate, which runs up to a metre nearer than on the plan.
export const front: readonly P[] = [
  [-3.77, 11.54],
  [3.4, 10.85],
  [2.45, 16.33],
  [1.68, 19.71],
  [1.2, 20.72],
  [0.4, 21.41],
  [-0.36, 21.54],
  [-1.12, 21.08],
  [-1.61, 20.02],
]
// The dark trunk before the mound, bare to its fork seven metres up and more. Its crown stands on it,
// above the lantern as the camera sees it.
export const tall = {
  x: -2.1,
  z: 5.2,
  high: 6.3,
  foot: 0.29,
  top: 0.24,
  knots: [
    [3.35, 1.7, 0.03],
    [1.9, 3.4, 0.018],
    [5.1, 0.4, 0.02],
  ],
}
const { abs, hypot, min, max } = Math
const inside = (x: number, z: number) => {
  let odd = false
  for (let i = 0, j = edge.length - 1; i < edge.length; j = i++) {
    const [[a, b], [c, d]] = [edge[i], edge[j]]
    if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) odd = !odd
  }
  return odd
}
const rim = (x: number, z: number) => {
  let near = Infinity
  for (let i = 0, j = edge.length - 1; i < edge.length; j = i++) {
    const [[a, b], [c, d]] = [edge[i], edge[j]]
    const t = max(0, min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)))
    near = min(near, hypot(x - a - t * (c - a), z - b - t * (d - b)))
  }
  return near
}
// Along and across the south flight.
const down = (x: number, z: number): P => {
  const [a, b] = south.way
  return [(x - south.x) * a + (z - south.z) * b, (z - south.z) * a - (x - south.x) * b]
}
// The lawns lie a hand higher than the gravel and round off to the walks.
export function lawnAt(x: number, z: number) {
  if (!inside(x, z)) return 0
  const out = rim(x, z),
    back = max(0, hypot(x - ring[0], z - ring[1]) - gravel)
  return 0.02 + (top + 0.08) * (out / (out + 0.9 * back + 1e-6)) ** 0.8
}
export function reimsLevel(x: number, z: number) {
  const round = hypot(x - ring[0], z - ring[1])
  if (z > ring[1]) for (const s of [...rings].reverse()) if (round < s.r) return s.y
  if (round < gravel) return top
  if (abs(x) < flight.half + 0.08 && z < flight.z) return z > 0 ? top : lawnAt(x, z)
  const t = (z - flight.z) / (flight.foot - flight.z)
  if (t >= 0 && t < 1 && x > -flight.wide[0] && x < flight.wide[1])
    return top * (1 - (Math.floor(t * flight.n) + 1) / flight.n) + (t < 0 ? top : 0)
  const [a, b] = down(x, z)
  if (abs(b) < south.half && a > -0.9 && a < south.long)
    return a < 0 ? top : top * (1 - (Math.floor((a / south.long) * south.n) + 1) / south.n)
  return lawnAt(x, z)
}
// The gates stand open, but only the pillar and the dark behind it can be seen, so the door is as
// far as one gets.
export function reimsHit(x: number, z: number, pad: number) {
  const a = abs(x)
  if (z < 1.35 + pad && hypot(x, z + 0.6) < 3.25 + pad) return true
  if (z < 2.6 + pad && a > 0.95 - pad && a < 1.86 + pad && z > 0) return true
  // Low walls that end the steps.
  return abs(z + 0.6) < 0.12 + pad && a < 4.9 + pad && a > 3
}
const own = (x: number, z: number) => {
  const a = (reims.bearing * Math.PI) / 180,
    [dx, dz] = [x - reims.x, z - reims.z]
  return [dx * Math.cos(a) + dz * Math.sin(a), dz * Math.cos(a) - dx * Math.sin(a)] as const
}
export const reimsHeight = (x: number, z: number) => reimsLevel(...own(x, z))
export const byReims = (x: number, z: number) => {
  const [u, v] = own(x, z)
  return hypot(x - reims.x, z - reims.z) < 12 && inside(u, v)
}
