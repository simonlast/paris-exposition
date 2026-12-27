// The Village du jouet, plan I.127 of the official report, between the porte
// de Latour-Maubourg and the station. Eight Auguste Léon plates solved
// together give the heights. See docs/places/toy-village.md.
// Lengths run in the frame of the village: x along its long axis, z to the south.
export const village = { x: -175, z: 132.5, bearing: -6.2 }
// Middle of each shop front. The bearing turns its +z, the way out to the
// visitor, clockwise from the south.
export type Stall = { x: number; z: number; turn: number; w: number; d: number }
const row = (xs: number[], z: number, turn: number): Stall[] =>
  xs.map((x) => ({ x, z, turn, w: 2.45, d: 2.65 }))
export const north = row(
  [4.15, 7.72, 10.36, 13.95, 17.34, 19.99, 23.3, -5.1, -15.2, -18.3, -21.4],
  -8.3,
  0,
)
// Two pairs stand wall to wall, so their roofs meet in a valley and share a post of the rail
// (A47188S, A47198S). The plan draws them evenly spaced.
export const pairs = [
  [1, 2],
  [4, 5],
] as const
for (const pair of pairs) for (const i of pair) north[i].w = 2.63
export const south = row(
  [-21.4, -18.2, -14.9, -5.1, -2.1, 1.05, 4.1, 7.3, 10.4, 13.5, 16.6, 19.7, 22.6],
  10.35,
  180,
)
export const turned: Stall[] = [
  { x: 26.55, z: -7.39, turn: 36, w: 2.45, d: 2.2 },
  { x: 25.59, z: 8.75, turn: 139, w: 2.25, d: 2.4 },
  { x: -24.78, z: -7.38, turn: -28, w: 2.45, d: 2.5 },
  { x: -27.31, z: -5.64, turn: -43.5, w: 2.4, d: 2.3 },
  { x: -29.13, z: -3.37, turn: -63, w: 2.4, d: 2.3 },
  { x: -29.15, z: 4.84, turn: -114, w: 2.4, d: 2.3 },
  { x: -27.22, z: 7.42, turn: -135, w: 2.35, d: 2.3 },
  { x: -24.62, z: 9.31, turn: -158, w: 2.4, d: 2.5 },
]
// These two show their backs to the street, on either side of the east arch.
export const ends: Stall[] = [
  { x: 27.5, z: -4.36, turn: 90, w: 2.45, d: 2.9 },
  { x: 27.3, z: 5.4, turn: 90, w: 2.45, d: 2.8 },
]
export const great: Stall = { x: -29.5, z: 0.55, turn: -90, w: 4.5, d: 2.7 }
export const stalls = [...north, ...south, ...turned, ...ends, great]

// Middle and front of the arches. The larger opening of the north arch faces
// the village and that of the east arch faces the street.
export const arches = {
  north: { x: 0.45, z: -8.02, turn: 0 },
  east: { x: 30.88, z: 0.39, turn: -90 },
}
// Wall round the back of the stalls, clockwise from the north arch.
export const ring: readonly (readonly [number, number])[][] = [
  [
    [3.9, -11.35],
    [25.4, -11.35],
    [27.4, -11.2],
    [29.2, -10.7],
    [30.2, -10.1],
    [30.55, -9.6],
    [30.55, -5.75],
  ],
  [
    [30.2, 6.8],
    [30, 9],
    [28.9, 11.6],
    [26.6, 13.2],
    [23.6, 13.5],
    [-22, 13.5],
    [-26.8, 12.4],
    [-30.6, 9.3],
    [-32.8, 5],
    [-33.2, 0.4],
    [-32.5, -4.3],
    [-30, -8.5],
    [-26.4, -10.9],
    [-22, -11.35],
    [-3, -11.35],
  ],
]
// Lamps, solved from five plates.
export const lamps = [
  [4.51, -3.61],
  [-3.04, -3.41],
  [-22.47, -3.8],
  [4.96, 5.23],
  [-1.58, 5.37],
  [20.23, -3.19],
] as const
// The columns stand 4.4 m apart across it: both A47186S and A47224S fit only so (tools/toyCase.py).
export const platform = { left: 4.7, right: 18.75, far: -2.13, near: 3.73, y: 0.29 }
export const mill = { x: -9.05, z: 0.9, left: -14.8, right: -4.4, far: -2.4, near: 4.3, y: 0.62 }
export const columns = [
  [5.42, -1.41],
  [18.28, -1.41],
  [5.45, 3.01],
  [18.28, 3.01],
] as const
// Wire basket by the pavilion (A47247).
export const basket = [6.1, 5.35] as const
// Picket fences of the two lawns, with their cut-out figures.
export const pickets = [
  { from: [-1.25, 1.8], to: [4.5, 1.7] },
  { from: [18.95, -0.38], to: [24.9, -0.9] },
] as const

type Box = readonly [l: number, r: number, far: number, near: number]
const boxes: readonly Box[] = [
  [8.9, 14.45, -0.78, 2.38],
  [14.3, 14.75, -0.37, 1.97],
  // With the steps and the turf before the house.
  [mill.left - 4.2, mill.right + 0.9, mill.far, mill.near],
  [-13, -7, -11, -7.3],
  [-13, -7, 9.4, 13],
  // Legs and leaves of the arches.
  [-2.95, -1.45, -9.7, -8],
  [2.35, 3.85, -9.7, -8],
  [-1.5, 2.4, -9.4, -9],
  [29.3, 30.9, -2.95, -1.5],
  [29.3, 30.9, 2.3, 3.7],
  [30.35, 30.6, -1.5, -0.75],
  [30.35, 30.6, 1.65, 2.3],
  // The two lawns.
  [-1.35, 4.6, -2.2, 5.2],
  [19.2, 25.6, -2.5, 3.3],
  // Railing on the street.
  [30.4, 31.4, -10, -4.4],
]
// The island round the village and the open square before its arch, seen from
// the air on 24 May 1925. Estimated trees give way to the trunks below.
export function jouetClearing(x: number, z: number) {
  const a = (village.bearing * Math.PI) / 180,
    dx = x - village.x,
    dz = z - village.z
  const u = dx * Math.cos(a) + dz * Math.sin(a),
    v = dz * Math.cos(a) - dx * Math.sin(a)
  return u > -42 && u < 60 && v > -21 && v < 21
}
// Trunks from the plan. The photograph from the air tells old trees from young.
export const jouetTrees = (
  [
    [-194.7, 119, 0],
    [-156.9, 116, 1],
    [-151.1, 115.6, 1],
    [-145.6, 114.9, 1],
    [-203.6, 146.1, 1],
    [-197.7, 151.7, 1],
    [-191.9, 151.6, 1],
    [-186.2, 150.9, 0],
    [-180.6, 149.9, 0],
    [-175, 149.2, 0],
    [-169.7, 148.7, 1],
    [-164, 148, 1],
  ] as const
).map(([x, z, old], i) => ({
  x,
  z,
  height: (old ? 14.5 : 7.5) + ((i * 0.618) % 1) * 2,
  width: old ? 0.92 : 0.8,
  angle: i * 2.4,
}))
export function jouetHit(x: number, z: number, pad: number) {
  const dx = x - village.x,
    dz = z - village.z
  if (Math.abs(dx) > 37 || Math.abs(dz) > 18) return false
  const a = (village.bearing * Math.PI) / 180
  const u = dx * Math.cos(a) + dz * Math.sin(a),
    v = dz * Math.cos(a) - dx * Math.sin(a)
  for (const [l, r, far, near] of boxes)
    if (u > l - pad && u < r + pad && v > far - pad && v < near + pad) return true
  for (const s of stalls) {
    const b = (s.turn * Math.PI) / 180,
      p = (u - s.x) * Math.cos(b) + (v - s.z) * Math.sin(b),
      q = (v - s.z) * Math.cos(b) - (u - s.x) * Math.sin(b)
    // The rail stands 0.7 m before the front.
    if (Math.abs(p) < s.w / 2 + 0.33 + pad && q > -s.d - pad && q < 0.62 + pad) return true
  }
  for (const [p, q] of [...lamps, ...columns, basket])
    if (Math.hypot(u - p, v - q) < 0.42 + pad) return true
  for (const line of ring)
    for (let i = 1; i < line.length; i++) {
      const [p, q] = line[i - 1],
        e = line[i][0] - p,
        g = line[i][1] - q
      const t = Math.max(0, Math.min(1, ((u - p) * e + (v - q) * g) / (e * e + g * g)))
      if (Math.hypot(u - p - e * t, v - q - g * t) < pad + 0.12) return true
    }
  return false
}

// The café La Pergola in front of the village, square with the streets.
// x runs east from the middle of its front, z south from its face.
export const cafe = {
  x: -133.25,
  z: 132.25,
  half: 4.4,
  pier: { w: 0.98, d: 0.85 },
  hall: { wall: 3.95, rear: 4.95 },
  back: 10.65,
  canopy: -9.5,
  posts: [
    [-8.95, 0.4],
    [-8.95, 5.35],
    [-8.95, 9.8],
  ],
  railing: { x: -10.55, from: 3.2, to: 8.2 },
}
const solids = [
  [0, cafe.back - 2.95, cafe.half, 2.95],
  ...[-1, 1].flatMap((e) => [
    [e * 3.55, 0.3, 0.9, 0.35],
    [e * 2.7, 0.24, 0.85, 0.35],
    [e * 4.1, 2.1, 0.32, 1.9],
  ]),
  ...cafe.posts.map(([x, z]) => [x, z, 0.1, 0.1]),
  [cafe.railing.x, 5.1, 0.2, 3.15],
]
export function cafeHit(x: number, z: number, pad: number) {
  const u = x - cafe.x,
    v = z - cafe.z
  if (Math.abs(u) > 13 || v < -3 || v > 13) return false
  return solids.some(([a, b, w, d]) => Math.abs(u - a) < w + pad && Math.abs(v - b) < d + pad)
}
