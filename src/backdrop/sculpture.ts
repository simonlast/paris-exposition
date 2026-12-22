import * as T from 'three'
import { type Finish, type Mass } from './mass.ts'

// Rooftop sculpture modelled as blended round limbs, then skinned with a
// surface net. Each limb is a tapered capsule: two ends and two radii.
export type Limb = [T.Vector3Tuple, T.Vector3Tuple, number, number]
export type Skin = { position: number[]; normal: number[]; index: number[] }

export function pose(limbs: Limb[], m: T.Matrix4): Limb[] {
  const scale = m.getMaxScaleOnAxis(),
    v = new T.Vector3()
  const move = (p: T.Vector3Tuple) =>
    v
      .set(...p)
      .applyMatrix4(m)
      .toArray() as T.Vector3Tuple
  return limbs.map(([a, b, r, s]) => [move(a), move(b), r * scale, s * scale])
}

export function skin(limbs: Limb[], cell: number, blend = cell * 0.9): Skin {
  const lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9]
  for (const [a, b, r, s] of limbs)
    for (let i = 0; i < 3; i++) {
      lo[i] = Math.min(lo[i], a[i] - r, b[i] - s)
      hi[i] = Math.max(hi[i], a[i] + r, b[i] + s)
    }
  const pad = 2 * cell + blend
  const n = lo.map((l, i) => Math.ceil((hi[i] - l + 2 * pad) / cell) + 1)
  const at = (i: number, j: number, k: number) => i + n[0] * (j + n[1] * k)
  // Sum of exponentials: a smooth union that does not depend on limb order.
  const field = new Float32Array(n[0] * n[1] * n[2])
  for (const [a, b, r, s] of limbs) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      dd = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9
    const reach = Math.max(r, s) + 3 * cell + 3 * blend
    const from = [0, 1, 2].map((i) =>
      Math.max(0, Math.floor((Math.min(a[i], b[i]) - reach - lo[i] + pad) / cell)),
    )
    const to = [0, 1, 2].map((i) =>
      Math.min(n[i] - 1, Math.ceil((Math.max(a[i], b[i]) + reach - lo[i] + pad) / cell)),
    )
    for (let k = from[2]; k <= to[2]; k++)
      for (let j = from[1]; j <= to[1]; j++)
        for (let i = from[0]; i <= to[0]; i++) {
          const x = lo[0] - pad + i * cell - a[0],
            y = lo[1] - pad + j * cell - a[1],
            z = lo[2] - pad + k * cell - a[2]
          const t = Math.min(1, Math.max(0, (x * d[0] + y * d[1] + z * d[2]) / dd))
          const away = Math.hypot(x - d[0] * t, y - d[1] * t, z - d[2] * t) - r - (s - r) * t
          field[at(i, j, k)] += Math.exp((-4 * away) / blend)
        }
  }
  // Surface nets: one vertex in each cell the surface crosses.
  const value = (i: number) => (field[i] > 0 ? Math.log(field[i]) : -40)
  const position: number[] = [],
    normal: number[] = [],
    index: number[] = []
  const id = new Int32Array(field.length).fill(-1)
  const corner = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => at(c & 1, (c >> 1) & 1, c >> 2))
  for (let k = 0; k < n[2] - 1; k++)
    for (let j = 0; j < n[1] - 1; j++)
      for (let i = 0; i < n[0] - 1; i++) {
        const o = at(i, j, k)
        let inside = 0
        for (const c of corner) if (field[o + c] > 1) inside++
        if (!inside || inside === 8) continue
        const f = corner.map((c) => value(o + c))
        const p = [0, 0, 0],
          g = [0, 0, 0]
        let crossings = 0
        for (let c = 0; c < 8; c++)
          for (let axis = 0; axis < 3; axis++) {
            const e = c | (1 << axis)
            if (e === c) continue
            g[axis] -= f[e] - f[c]
            if (f[c] > 0 === f[e] > 0) continue
            const t = f[c] / (f[c] - f[e])
            for (let q = 0; q < 3; q++) p[q] += (c >> q) & 1
            p[axis] += t
            crossings++
          }
        id[o] = position.length / 3
        const length = Math.hypot(g[0], g[1], g[2]) || 1
        for (let q = 0; q < 3; q++) {
          position.push(lo[q] - pad + ([i, j, k][q] + p[q] / crossings) * cell)
          normal.push(g[q] / length)
        }
      }
  const step = [1, n[0], n[0] * n[1]]
  for (let k = 1; k < n[2] - 1; k++)
    for (let j = 1; j < n[1] - 1; j++)
      for (let i = 1; i < n[0] - 1; i++) {
        const o = at(i, j, k)
        for (let axis = 0; axis < 3; axis++) {
          const inside = field[o] > 1
          if (inside === field[o + step[axis]] > 1) continue
          const u = step[(axis + 1) % 3],
            v = step[(axis + 2) % 3]
          const [a, b, c, d] = [id[o - u - v], id[o - v], id[o], id[o - u]]
          if (inside) index.push(a, b, c, a, c, d)
          else index.push(a, c, b, a, d, c)
        }
      }
  return { position, normal, index }
}

export function place(m: Mass, s: Skin, color: number, finish: Finish) {
  const { position: p, normal: n } = s
  const ids: number[] = []
  for (let i = 0; i < p.length; i += 3)
    ids.push(m.vertex(p[i], p[i + 1], p[i + 2], n[i], n[i + 1], n[i + 2], p[i], p[i + 1], color, finish))
  for (let i = 0; i < s.index.length; i += 3)
    m.triangle(ids[s.index[i]], ids[s.index[i + 1]], ids[s.index[i + 2]])
}

// A draped standing figure one metre high, right arm raised if asked.
export function person(raised: boolean): Limb[] {
  const arm: Limb[] = raised
    ? [
        [[-0.11, 0.8, 0], [-0.23, 0.92, 0.03], 0.042, 0.032],
        [[-0.23, 0.92, 0.03], [-0.27, 1.12, 0.06], 0.032, 0.022],
      ]
    : [
        [[-0.11, 0.79, 0], [-0.19, 0.62, 0.02], 0.042, 0.033],
        [[-0.19, 0.62, 0.02], [-0.1, 0.55, 0.14], 0.032, 0.024],
      ]
  return [
    [[0, 0.93, 0.015], [0, 0.965, 0.02], 0.052, 0.05],
    [[0, 0.84, 0], [0, 0.9, 0.01], 0.034, 0.03],
    [[-0.07, 0.79, 0], [0.07, 0.79, 0], 0.062, 0.062],
    [[0, 0.76, 0.01], [0, 0.6, 0], 0.1, 0.075],
    [[0, 0.56, 0], [0.02, 0.45, 0.01], 0.1, 0.12],
    // Weight on one leg, with drapery falling behind and beside it.
    [[-0.05, 0.45, 0.01], [-0.06, 0.03, 0], 0.09, 0.06],
    [[0.06, 0.45, 0.03], [0.1, 0.24, 0.1], 0.085, 0.06],
    [[0.1, 0.24, 0.1], [0.1, 0.03, 0.02], 0.055, 0.045],
    [[0, 0.44, -0.04], [0.02, 0.02, -0.09], 0.11, 0.13],
    [[0.09, 0.74, -0.05], [0.15, 0.1, -0.08], 0.05, 0.075],
    [[0.11, 0.79, 0], [0.18, 0.62, 0.05], 0.042, 0.033],
    [[0.18, 0.62, 0.05], [0.12, 0.52, 0.16], 0.032, 0.026],
    ...arm,
  ]
}

const cache = new Map<string, Skin>()
const once = (key: string, make: () => Skin) => {
  let s = cache.get(key)
  if (!s) cache.set(key, (s = make()))
  return s
}
export const statue = (raised: boolean) =>
  once('statue' + raised, () => skin(person(raised), 0.045, 0.035))

const e = new T.Euler(),
  q = new T.Quaternion()
const put = (limbs: Limb[], at: T.Vector3Tuple, turn: T.Vector3Tuple, size: number) =>
  pose(
    limbs,
    new T.Matrix4().compose(
      new T.Vector3(...at),
      q.setFromEuler(e.set(turn[0], turn[1], turn[2], 'YXZ')),
      new T.Vector3().setScalar(size),
    ),
  )

// One of the great bronze horses in metres, rearing towards +z, the origin in the
// middle of the barrel. A46137S shows the near one in profile: a deep arched
// neck, the head tucked in, both forelegs pawing. `lead` swaps the higher leg.
function charger(lead: number): Limb[] {
  const limbs: Limb[] = [
    // Croup, barrel, chest.
    [[0, 0.08, -1.75], [0, -0.05, -0.5], 0.8, 0.78],
    [[0, -0.05, -0.5], [0, 0.05, 0.75], 0.78, 0.82],
    [[0, 0.1, 0.75], [0, 0.42, 1.12], 0.8, 0.66],
    // The neck narrows from the shoulders to the poll, deepest below the crest.
    [[0, 0.62, 0.92], [0, 1.45, 1.42], 0.66, 0.47],
    [[0, 1.45, 1.42], [0, 2.08, 1.72], 0.46, 0.32],
    [[0, 0.75, 0.55], [0, 1.75, 1.12], 0.4, 0.27],
    [[0, 1.75, 1.12], [0, 2.32, 1.62], 0.27, 0.2],
    // Head: brow, cheek, long nose, nostrils and lip.
    [[0, 2.27, 1.86], [0, 2.02, 2.16], 0.27, 0.25],
    [[0, 1.93, 1.92], [0, 1.72, 2.08], 0.28, 0.22],
    [[0, 2.02, 2.16], [0, 1.32, 2.42], 0.23, 0.15],
    [[0, 1.32, 2.42], [0, 1.16, 2.43], 0.18, 0.15],
    [[0, 1.6, 2.12], [0, 1.2, 2.3], 0.15, 0.1],
    // Tail thrown up behind.
    [[0, 0.5, -2.35], [0.1 * lead, 0.75, -2.85], 0.2, 0.25],
    [[0.1 * lead, 0.75, -2.85], [0.3 * lead, -0.4, -3.35], 0.25, 0.06],
  ]
  for (const s of [-1, 1]) {
    limbs.push([[0.12 * s, 2.42, 1.74], [0.17 * s, 2.72, 1.78], 0.1, 0.03])
    limbs.push([[0.14 * s, 1.36, 2.46], [0.13 * s, 1.26, 2.5], 0.09, 0.07])
    // Shoulder, forearm, cannon and hoof.
    const up = s === lead ? 0.42 : 0
    limbs.push([[0.4 * s, 0.15, 0.85], [0.47 * s, -0.32 + up * 0.5, 1.45], 0.46, 0.32])
    limbs.push([[0.47 * s, -0.32 + up * 0.5, 1.45], [0.46 * s, -0.1 + up, 2.25], 0.3, 0.19])
    limbs.push([[0.46 * s, -0.1 + up, 2.25], [0.44 * s, -0.72 + up, 2.62], 0.17, 0.1])
    limbs.push([[0.44 * s, -0.72 + up, 2.62], [0.44 * s, -0.86 + up, 2.84], 0.11, 0.15])
    // Haunch, gaskin, hock and hoof.
    const back = s === lead ? 0.35 : 0
    limbs.push([[0.36 * s, 0, -1.8], [0.44 * s, -0.85, -1.35 - back], 0.62, 0.38])
    limbs.push([[0.44 * s, -0.85, -1.35 - back], [0.45 * s, -1.5, -2.05 - back], 0.32, 0.17])
    limbs.push([[0.45 * s, -1.5, -2.05 - back], [0.45 * s, -2.25, -1.8 - back], 0.15, 0.11])
    limbs.push([[0.45 * s, -2.25, -1.8 - back], [0.45 * s, -2.42, -1.62 - back], 0.13, 0.17])
  }
  // The mane flies back in locks from the whole crest.
  for (let i = 0; i < 9; i++) {
    const t = i / 8
    const y = 1.35 + 1.12 * t,
      z = 0.62 + 0.98 * t
    const side = (i % 2 ? 0.16 : -0.14) * (1 + 0.4 * Math.sin(i * 2.3))
    const long = 0.5 + 0.16 * Math.sin(i * 1.7)
    limbs.push([[0.4 * side, y, z], [side, y + 0.14, z - long * 0.6], 0.15, 0.1])
    limbs.push([[side, y + 0.14, z - long * 0.6], [1.5 * side, y - 0.02, z - long * 1.15], 0.1, 0.03])
  }
  return limbs
}

// Limbs one metre tall, bare to the waist, the left arm flung up and the
// right held out (A73794X). Hair and a scarf stream back from the head.
const victor: Limb[] = [
  [[0, 0.935, 0.02], [0, 0.965, 0.03], 0.055, 0.05],
  [[0, 0.96, -0.03], [-0.06, 0.99, -0.13], 0.045, 0.014],
  [[0.02, 0.94, -0.03], [0.06, 0.92, -0.14], 0.042, 0.012],
  [[0, 0.83, 0], [0, 0.9, 0.01], 0.038, 0.034],
  [[-0.085, 0.79, 0], [0.085, 0.8, 0], 0.056, 0.056],
  [[0, 0.76, 0.012], [0, 0.6, 0], 0.095, 0.068],
  [[0, 0.56, 0], [0.01, 0.48, 0], 0.082, 0.096],
  [[-0.05, 0.46, 0], [-0.07, 0.25, 0.04], 0.078, 0.052],
  [[-0.07, 0.25, 0.04], [-0.07, 0.02, -0.02], 0.05, 0.032],
  [[0.05, 0.46, 0.01], [0.1, 0.27, 0.12], 0.078, 0.052],
  [[0.1, 0.27, 0.12], [0.11, 0.05, 0.02], 0.05, 0.032],
  // The raised arm bends a little at the elbow and ends in an open hand.
  [[0.11, 0.81, 0], [0.2, 0.93, 0.03], 0.046, 0.036],
  [[0.2, 0.93, 0.03], [0.25, 1.09, 0.03], 0.036, 0.024],
  [[0.25, 1.09, 0.03], [0.27, 1.15, 0.05], 0.03, 0.022],
  [[-0.11, 0.8, 0], [-0.25, 0.76, 0.05], 0.046, 0.036],
  [[-0.25, 0.76, 0.05], [-0.4, 0.81, 0.09], 0.034, 0.026],
  // Drapery round the hips, blown behind.
  [[-0.08, 0.5, -0.04], [0.12, 0.46, -0.08], 0.05, 0.055],
  [[0.12, 0.46, -0.08], [0.26, 0.34, -0.24], 0.055, 0.05],
  [[0.26, 0.34, -0.24], [0.36, 0.33, -0.44], 0.05, 0.016],
  [[-0.02, 0.44, -0.08], [-0.04, 0.12, -0.16], 0.08, 0.06],
]

// Four horses leap out over the corner, side by side and turned apart, the outer
// pair lower. The victor stands in the car behind them, and beaten figures slide
// over the edge of the stand below. Heights are read off A73794X at 44 pixels to
// the metre and off A46137S at 54: heads at 7.4 and 8 m, the raised hand at 10.6.
export const chariot = () =>
  once('chariot', () => {
    const parts: Limb[] = [
      ...put(charger(1), [-2.75, 4.75, 0.5], [-0.22, -0.98, 0.1], 1),
      ...put(charger(-1), [-1.15, 5.25, 1.15], [-0.34, -0.3, 0.04], 1),
      ...put(charger(1), [1.15, 5.2, 1.25], [-0.3, 0.32, -0.04], 1),
      ...put(charger(-1), [2.75, 4.85, 0.5], [-0.26, 1.0, -0.1], 1),
      ...put(victor, [-0.1, 6.2, -1.3], [0.08, 0, 0], 3.8),
      ...put(person(false), [1.2, 5.6, -2], [0.05, 0.5, 0], 3.2),
      // Beaten figures, one on his back and two that slide off the edge.
      ...put(victor, [-2, 1.9, 0.7], [1.75, 0.9, 0], 3),
      ...put(victor, [2.1, 2.1, 0.6], [1.6, -0.8, 0.3], 3),
      ...put(person(false), [0.4, 3.5, 0.9], [2.35, 0.2, 0], 3),
      // Car: its floor, a curved front and two sides.
      [[-0.6, 5.95, -1.6], [0.6, 5.95, -1.6], 0.5, 0.5],
      [[-1, 5.9, -0.6], [1, 5.9, -0.6], 0.42, 0.42],
      [[-1.1, 6, -0.7], [-1.05, 5.8, -2.4], 0.36, 0.26],
      [[1.1, 6, -0.7], [1.05, 5.8, -2.4], 0.36, 0.26],
    ]
    for (const s of [-1.6, 1.6])
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 2 * Math.PI,
          b = ((i + 1) / 12) * 2 * Math.PI
        parts.push([
          [s, 4.6 + 1.15 * Math.sin(a), -2 + 1.15 * Math.cos(a)],
          [s, 4.6 + 1.15 * Math.sin(b), -2 + 1.15 * Math.cos(b)],
          0.13,
          0.13,
        ])
        if (i % 2 === 0)
          parts.push([[s, 4.6, -2], [s, 4.6 + 1.1 * Math.sin(a), -2 + 1.1 * Math.cos(a)], 0.1, 0.08])
      }
    // Rock and cloud carry the weight down to the stand.
    for (let i = 0; i < 96; i++) {
      const a = i * 2.4,
        h = i / 96,
        r = (1.3 - 0.35 * h) * (0.9 + 0.2 * Math.sin(i * 1.7))
      const x = 1.95 * r * Math.cos(a),
        z = 1.2 * r * Math.sin(a) - 0.5,
        y = 0.1 + 4.3 * h
      parts.push([
        [x, y, z],
        [
          x * 0.9 + 0.6 * Math.sin(i * 2.1),
          y + 0.35 + 0.4 * Math.sin(i * 5.3) ** 2,
          z + 0.5 * Math.cos(i * 1.3),
        ],
        0.4 - 0.08 * h,
        0.12 + 0.14 * Math.sin(i) ** 2,
      ])
    }
    parts.push([[0, 0.4, -0.6], [0, 4.4, -0.9], 1.3, 0.95])
    return skin(parts, 0.1, 0.1)
  })

// The stone groups on the two stands of the main entrance: a robed woman with
// a staff points across the avenue, a child at her side, and others sit on the
// rock below her feet (A47920). In metres, 9.3 to the top of the staff.
export const muses = () =>
  once('muses', () => {
    const lady = person(false).slice(0, 12)
    const parts: Limb[] = [
      // Hair, gathered in a knot behind.
      [[0, 8.45, -0.12], [0, 8.6, -0.3], 0.3, 0.24],
      ...put(lady, [0, 3.9, -0.1], [0, 0.25, 0], 4.9),
      [[0.5, 7.75, 0], [1.2, 7.6, 0.4], 0.21, 0.16],
      [[1.2, 7.6, 0.4], [2.1, 7.45, 0.9], 0.15, 0.09],
      [[-0.5, 7.75, 0], [-1.05, 7.1, 0.35], 0.21, 0.16],
      [[-1.05, 7.1, 0.35], [-1.15, 7.7, 0.75], 0.15, 0.1],
      // Staff, and the cloak that hangs from both arms.
      [[-1.1, 4.4, 0.7], [-1.2, 9.2, 0.85], 0.11, 0.09],
      [[1, 7.5, 0.2], [0.8, 5.6, -0.3], 0.16, 0.3],
      [[-0.9, 7.2, 0.1], [-0.8, 4.6, -0.4], 0.2, 0.4],
      ...put(person(true), [1.35, 3.1, 0.7], [0, 0.4, 0.1], 2.3),
    ]
    // Seated figures lean against the rock on three sides.
    for (const [x, z, turn, size] of [
      [-1.35, 1.1, -0.5, 3.1],
      [1.2, 1.5, 0.45, 3.1],
      [-0.3, -1.6, 2.9, 3],
    ]) {
      const c = Math.cos(turn),
        s = Math.sin(turn)
      const at = (a: number, y: number, b: number): T.Vector3Tuple => [
        x + size * (a * c + b * s),
        1.1 + size * y,
        z + size * (b * c - a * s),
      ]
      for (const l of person(false).slice(0, 5).concat(person(false).slice(10)))
        parts.push([
          at(l[0][0], l[0][1] - 0.42, l[0][2]),
          at(l[1][0], l[1][1] - 0.42, l[1][2]),
          l[2] * size,
          l[3] * size,
        ])
      for (const side of [-1, 1]) {
        parts.push([at(0.06 * side, 0.06, 0.02), at(0.09 * side, 0.08, 0.27), 0.3, 0.2])
        parts.push([at(0.09 * side, 0.08, 0.27), at(0.08 * side, -0.3, 0.3), 0.2, 0.13])
      }
      parts.push([at(0, 0.02, 0.24), at(0, -0.28, 0.24), 0.3, 0.42])
    }
    // Rock, broken into ledges.
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4,
        h = i / 46,
        r = 1.95 - 1.35 * h,
        y = 0.1 + 3.6 * h
      const x = r * Math.cos(a),
        z = r * Math.sin(a) * 0.85
      parts.push([
        [x, y, z],
        [x * 0.7 + 0.4 * Math.sin(i * 3.1), y + 0.35, z * 0.7 + 0.4 * Math.cos(i * 1.9)],
        0.42 - 0.12 * h,
        0.24,
      ])
    }
    parts.push([[0, 0, 0], [0, 3.6, 0], 1.3, 0.55])
    return skin(parts, 0.13, 0.07)
  })
