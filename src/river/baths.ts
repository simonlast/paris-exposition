import type { Vector3Tuple } from 'three'
import { Finish, type Mass } from '../backdrop/mass.ts'

// The two floating baths that lay along the left bank, upstream of the Pont de la
// Concorde, on 24 May 1925: the Bains Deligny, and a smaller one nearer the bridge.
// Plans, roofs, the arcade over the pool, the posts and the ties across the small
// bath are read from A-144_0005, laid on the plan as in tools/concordeWear.py. The
// height of the walls comes from their corners, eaves against waterline. The side to
// the river is out of every picture: it goes on with the plain boards of the ends.
//
// Own axes: x upstream along the bath, z from the river towards the bank, y up from
// the water.
const water = -9
const boards = 0xb5afa0,
  inner = 0xa39c8b,
  dark = 0x4d4a43,
  hull = 0x57534a,
  zinc = 0xa9aaa4,
  deck = 0x9c9280,
  pale = 0xd6d1c3

type Spot = [x: number, z: number]
// Boarded wall from a to b, seen from the left of that way: bays between posts, each
// board bay a little lighter or darker than the next.
function wall(m: Mass, a: Spot, b: Spot, low: number, high: number, color: number, bay = 2.4) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  const n = Math.max(1, Math.round(long / bay))
  const at = (i: number): Spot => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]
  const out: Spot = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long]
  for (let i = 0; i < n; i++) {
    const [p, q] = [at(i), at(i + 1)]
    const tone = shade(color, 1 + 0.025 * Math.sin(i * 2.4 + a[0] + a[1]) + 0.02 * Math.sin(i * 5.3))
    m.quad([p[0], low, p[1]], [q[0], low, q[1]], [q[0], high, q[1]], [p[0], high, p[1]], tone)
    m.box(p[0] + out[0] * 0.03, low, p[1] + out[1] * 0.03, 0.14, high - low, 0.14, shade(color, 0.86))
  }
}
const shade = (color: number, k: number) => {
  const part = (by: number) => Math.min(255, Math.round(((color >> by) & 255) * k)) << by
  return part(16) | part(8) | part(0)
}
// A wing under a low zinc roof that falls from `inside` to `outside`, with the seams of its sheets.
function roof(m: Mass, x: Spot, z: Spot, y: [number, number], alongX: boolean) {
  const [a, b] = x,
    [c, d] = z,
    [p, q] = y
  const long = alongX ? b - a : d - c
  const n = Math.round(long / 2.9)
  for (let i = 0; i < n; i++) {
    const s = i / n,
      t = (i + 1) / n
    const tone = shade(zinc, 1 + 0.03 * Math.sin(i * 1.9 + a) + 0.015 * Math.sin(i * 4.7))
    const corners: Vector3Tuple[] = alongX
      ? [
          [a + (b - a) * s, q, d],
          [a + (b - a) * t, q, d],
          [a + (b - a) * t, p, c],
          [a + (b - a) * s, p, c],
        ]
      : [
          [a, p, c + (d - c) * t],
          [b, q, c + (d - c) * t],
          [b, q, c + (d - c) * s],
          [a, p, c + (d - c) * s],
        ]
    m.quad(corners[0], corners[1], corners[2], corners[3], tone, Finish.lead)
  }
  // The edge board under the sheets.
  const high = Math.min(p, q) - 0.02
  const edge: Spot[] = [
    [a, c],
    [a, d],
    [b, d],
    [b, c],
  ]
  edge.forEach((from, i) => {
    const to = edge[(i + 1) % 4]
    m.quad(
      [from[0], high - 0.2, from[1]],
      [to[0], high - 0.2, to[1]],
      [to[0], high, to[1]],
      [from[0], high, from[1]],
      shade(boards, 0.8),
    )
  })
}

export function baths(m: Mass) {
  m.at(551.7, water, 68, 18.8, () => deligny(m))
  m.at(483.2, water, 66.8, 20.5, () => small(m))
}

function deligny(m: Mass) {
  const [long, deep, eaves] = [86.4, 27, 5.2]
  const pool = { x: [8.6, 78.6] as Spot, z: [4.8, 19.8] as Spot }
  // Hull, and the four outer walls on it.
  m.box(long / 2, 0, 2.4, long + 0.5, 0.7, 5.2, hull)
  m.box(long / 2, 0, 23.4, long + 0.5, 0.7, 7.6, hull)
  m.box(4.3, 0, deep / 2, 9, 0.7, deep, hull)
  m.box(82.5, 0, deep / 2, 8.2, 0.7, deep, hull)
  wall(m, [long, 0], [0, 0], 0.7, eaves, boards)
  wall(m, [0, 0], [0, deep], 0.7, eaves + 0.3, boards)
  wall(m, [0, deep], [8.6, deep], 0.7, eaves + 0.3, boards)
  wall(m, [8.6, 25.6], [long - 8, 25.6], 0.7, eaves - 0.7, boards)
  wall(m, [long - 8, deep], [long, deep], 0.7, eaves, boards)
  wall(m, [long, deep], [long, 0], 0.7, eaves, boards)
  // Roofs: the end by the bridge stands a step above the long wings.
  roof(m, [-0.3, 8.8], [-0.3, deep + 0.3], [eaves + 0.35, eaves + 0.75], false)
  roof(m, [8.8, long - 8], [-0.3, pool.z[0]], [eaves, eaves + 0.45], true)
  roof(m, [8.8, long - 8], [pool.z[1], 25.9], [eaves + 0.45, eaves - 0.6], true)
  roof(m, [long - 8, long + 0.3], [-0.3, deep + 0.3], [eaves + 0.45, eaves], false)
  m.box(8.87, eaves + 0.1, deep / 2, 0.12, 0.66, deep + 0.6, boards)
  // Gallery round the pool. Its river side is an arcade of twenty-four arches.
  const n = 24,
    step = (pool.x[1] - pool.x[0]) / n,
    z = pool.z[0]
  m.quad(
    [pool.x[0], 0.8, z - 2.6],
    [pool.x[1], 0.8, z - 2.6],
    [pool.x[1], eaves, z - 2.6],
    [pool.x[0], eaves, z - 2.6],
    dark,
  )
  m.box((pool.x[0] + pool.x[1]) / 2 - 1.2, 0.55, z - 0.2, pool.x[1] - pool.x[0] - 2.4, 0.28, 4.8, deck)
  for (let i = 0; i < n; i++) {
    const a = pool.x[0] + i * step,
      mid = a + step / 2,
      r = step / 2 - 0.2
    m.box(a, 0.77, z, 0.24, eaves - 0.77, 0.2, inner)
    // Spandrels, from the arch up to the eaves.
    const spring = 2.6
    for (let k = 0; k < 10; k++) {
      const [s, t] = [-1 + k / 5, -1 + (k + 1) / 5]
      const up = (v: number) => spring + r * 1.05 * Math.sqrt(1 - v * v)
      m.quad(
        [mid + s * r, up(s), z + 0.1],
        [mid + t * r, up(t), z + 0.1],
        [mid + t * r, eaves, z + 0.1],
        [mid + s * r, eaves, z + 0.1],
        inner,
      )
    }
    for (const s of [-1, 1])
      m.quad(
        [mid + s * (r + 0.1) - 0.1, 0.8, z + 0.1],
        [mid + s * (r + 0.1) + 0.1, 0.8, z + 0.1],
        [mid + s * (r + 0.1) + 0.1, eaves, z + 0.1],
        [mid + s * (r + 0.1) - 0.1, eaves, z + 0.1],
        inner,
      )
  }
  wall(m, [pool.x[0], pool.z[1]], [pool.x[0], pool.z[0]], 0.6, eaves + 0.3, inner, 2.9)
  wall(m, [pool.x[1], pool.z[0]], [pool.x[1], pool.z[1]], 0.6, eaves + 0.3, inner, 2.9)
  wall(m, [pool.x[1], pool.z[1]], [pool.x[0], pool.z[1]], 0.6, eaves + 0.3, inner, 2.9)
  m.box(pool.x[1] - 1.2, 0.55, 12.3, 2.4, 0.28, 15, deck)
  // Two footways hang across the water from end to end.
  for (const [at, wave] of [
    [9.2, 0.35],
    [12.6, 0.6],
  ]) {
    const line = (k: number): Vector3Tuple => [
      pool.x[0] + ((pool.x[1] - pool.x[0]) * k) / 28,
      0.16,
      at + wave * Math.sin(k * 0.75 + at) * Math.sin((Math.PI * k) / 28),
    ]
    for (let k = 0; k < 28; k++) m.beam(line(k), line(k + 1), 0.34, pale, Finish.stone)
  }
  // Boom that keeps drift off, from the upstream corner to the point of the quay.
  const boom: Vector3Tuple[] = [
    [89.5, 0.3, 3.5],
    [96, 0.3, 11.5],
    [101, 0.3, 19.5],
  ]
  for (let i = 0; i < 2; i++) m.beam(boom[i], boom[i + 1], 0.6, deck, Finish.stone)
  for (const [x, , z] of boom) m.column(x, 0, z, 0.16, 2.6, hull, 6)
}

function small(m: Mass) {
  const [long, eaves] = [52.4, 3.9]
  m.box(2.4, 0, 9.25, 5.1, 0.6, 18.8, hull)
  m.box(long / 2, 0, 2.4, long, 0.6, 4, hull)
  m.box(long / 2, 0, 17, long, 0.6, 3.6, hull)
  m.box(50.4, 0, 9.25, 4.2, 0.6, 17, hull)
  // The cabins at the bridge end stand higher than the rest.
  wall(m, [4.8, 0], [0, 0], 0.6, eaves + 1, boards)
  wall(m, [0, 0], [0, 18.5], 0.6, eaves + 1, boards)
  wall(m, [0, 18.5], [4.8, 18.5], 0.6, eaves + 1, boards)
  wall(m, [4.8, 18.5], [4.8, 0], 0.6, eaves + 1, inner)
  roof(m, [-0.25, 2.4], [-0.25, 18.75], [eaves + 1, eaves + 1.35], false)
  roof(m, [2.4, 5.05], [-0.25, 18.75], [eaves + 1.35, eaves + 1], false)
  // A shed along the river, open to the pool between slender posts.
  wall(m, [long, 0.8], [4.8, 0.8], 0.6, eaves, boards)
  m.quad([4.8, 0.6, 0.9], [48.4, 0.6, 0.9], [48.4, eaves, 0.9], [4.8, eaves, 0.9], dark)
  roof(m, [4.8, 48.4], [0.5, 4.2], [eaves, eaves + 0.3], true)
  m.box(26.6, 0.55, 3.4, 43.6, 0.2, 5, deck)
  for (let i = 0; i < 14; i++) m.box(7.7 + i * 3.04, 0.7, 4.05, 0.14, eaves - 0.6, 0.14, pale)
  wall(m, [48.4, 4], [48.4, 15], 0.6, eaves, inner)
  wall(m, [long, 17.7], [long, 0.8], 0.6, eaves, boards)
  roof(m, [48.2, long + 0.25], [0.5, 18], [eaves + 0.3, eaves], false)
  // Low dressing rooms along the bank, and four ties across the pool that hold them.
  wall(m, [48.4, 15], [4.8, 15], 0.6, 2.9, inner)
  wall(m, [4.8, 18.2], [48.4, 18.2], 0.6, 2.3, boards)
  roof(m, [4.8, 48.4], [14.8, 18.5], [2.95, 2.3], true)
  for (const x of [11.2, 14.9, 23.7, 36.9])
    for (let k = 0; k < 5; k++) {
      const spot = (t: number): Vector3Tuple => [
        x + 0.5 * t,
        eaves + 0.25 - 0.95 * t - 0.7 * t * (1 - t),
        4.2 + 10.7 * t,
      ]
      m.beam(spot(k / 5), spot((k + 1) / 5), 0.24, pale, Finish.stone)
    }
}
