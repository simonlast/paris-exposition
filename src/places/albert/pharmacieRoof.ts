import type { Form, XYZ } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { gable, house, roof, shop } from './pharmaciePlan.ts'

// Roofs of the pharmacy: flat glazed tiles with a raised roll down one side, and black caps in
// waves on every hip and ridge (A45698S, A45651S).
const silver = [0x7b7974, 0x827f79, 0x73716d, 0x88857e, 0x777570, 0x6c6a67]
const brown = [0x6d4c3d, 0x775545, 0x5f4236, 0x805e4b]
const black = 0x34343a
// A place on a roof: u along the eave, s up the slope, and how far it stands off the boards.
export type Slope = (u: number, s: number, lift: number) => XYZ
type Limit = (s: number) => number
type Tiling = {
  wide: number
  long: number
  colours: readonly number[]
  finish?: 'glaze' | 'tile'
  shade?: number
  wave?: boolean
}
const flat: Tiling = { wide: 0.182, long: 0.262, colours: silver, shade: 0.42 }

// Across an interlocking tile, from its left edge: part of its width, height over the pan.
const profile: readonly P[] = [
  [0, 0.004],
  [0.07, 0.022],
  [0.17, 0.035],
  [0.29, 0.035],
  [0.4, 0.02],
  [0.5, 0.004],
  [0.68, 0],
  [0.76, 0.011],
  [0.84, 0.011],
  [0.92, 0],
  [1, 0.004],
]
// Tiles between two limits, cut where they meet a hip or a valley.
export function tiles(
  f: Form,
  at: Slope,
  left: Limit,
  right: Limit,
  top: number,
  { wide, long, colours, finish = 'glaze', shade = 0, wave = false }: Tiling = flat,
) {
  const rows = Math.ceil(top / long - 0.05)
  for (let j = 0; j < rows; j++) {
    const s = j * long,
      e = Math.min(top, s + long + 0.03)
    const from = Math.floor(Math.min(left(s), left(e)) / wide),
      to = Math.ceil(Math.max(right(s), right(e)) / wide)
    // Dark boards show wherever two slopes do not quite meet.
    f.use('plaster', 0x2a2826)
    f.quad(at(left(s), s, -0.01), at(right(s), s, -0.01), at(right(e), e, -0.01), at(left(e), e, -0.01))
    for (let i = from; i < to; i++) {
      const cut = (u: number, h: number) => Math.min(right(h), Math.max(left(h), u))
      const [a, b, c, d] = [
        cut(i * wide, s),
        cut((i + 1) * wide - 0.004, s),
        cut((i + 1) * wide - 0.004, e),
        cut(i * wide, e),
      ]
      if (b - a < 0.004 && c - d < 0.004) continue
      const [hex, k] = [colours[Math.floor(f.random() * colours.length)], f.vary(0.05)]
      f.use(finish, hex, k)
      if (wave) {
        // One piece from side to side: a round roll, a hollow and a low rib. Its foot casts
        // the scalloped shadow that runs along every course.
        const lift = 0.03 + 0.004 * f.random()
        const n = profile.length - 1
        for (let m = 0; m < n; m++) {
          const [[t0, h0], [t1, h1]] = [profile[m], profile[m + 1]]
          const [u0, u1] = [(i + t0) * wide, (i + t1) * wide]
          const [p, q, r, t] = [cut(u0, s), cut(u1, s), cut(u1, e), cut(u0, e)]
          if (q - p < 1e-4 && r - t < 1e-4) continue
          f.paint(hex, k)
          f.quad(at(p, s, lift + h0), at(q, s, lift + h1), at(r, e, h1 - 0.004), at(t, e, h0 - 0.004))
          // The front edge lies in the shadow of its own nose.
          f.paint(hex, 0.62 * k)
          f.quad(at(p, s, -0.005), at(q, s, -0.005), at(q, s, lift + h1), at(p, s, lift + h0))
        }
        if (e < top) {
          f.paint(colours[0], shade || 0.5)
          const h = e - 0.03
          for (let k = 0; k < n; k++) {
            const [[t0, h0], [t1, h1]] = [profile[k], profile[k + 1]]
            const [p, q] = [cut((i + t0) * wide, h), cut((i + t1) * wide, h)]
            const up = (0.07 / (e - s)) * lift + 0.004
            if (q - p > 1e-4)
              f.quad(
                at(p, h - 0.04, h0 + up),
                at(q, h - 0.04, h1 + up),
                at(q, h, h1 + 0.006),
                at(p, h, h0 + 0.006),
              )
          }
        }
        continue
      }
      const [low, high] = [0.042 + 0.005 * f.random(), 0.008]
      f.quad(at(a, s, low), at(b, s, low), at(c, e, high), at(d, e, high))
      f.quad(at(a, s, 0), at(b, s, 0), at(b, s, low), at(a, s, low))
      // Where the next course lies over a tile, little light gets in.
      if (shade && e < top) {
        const h = e - 0.03,
          k = (h - 0.045 - s) / (e - s)
        f.paint(colours[0], shade)
        const [l, r] = [cut(i * wide, h), cut((i + 1) * wide - 0.004, h)]
        if (r - l > 0.01)
          f.quad(
            at(l, h - 0.045, low + (high - low) * k + 0.003),
            at(r, h - 0.045, low + (high - low) * k + 0.003),
            at(r, h, high + 0.008),
            at(l, h, high + 0.008),
          )
      }
      // The roll, and the lesser rib beside it.
      for (const [off, r] of [
        [0.03, 0.026],
        [wide - 0.022, 0.008],
      ]) {
        const [p, q] = [i * wide + off, i * wide + off]
        if (p - r < a || p + r > b || q - r < d || q + r > c) continue
        const n = r > 0.01 ? 5 : 2
        const ring = (k: number, h: number, base: number): XYZ => {
          const t = Math.PI * (1 - k / n)
          return at(p + r * Math.cos(t), h, base + r * Math.sin(t))
        }
        for (let k = 0; k < n; k++)
          f.quad(ring(k, s, low), ring(k + 1, s, low), ring(k + 1, e, high), ring(k, e, high))
        const mouth: XYZ = at(p, s, low)
        for (let k = 0; k < n; k++) f.tri(ring(k + 1, s, low), ring(k, s, low), mouth)
      }
    }
  }
}
const swell = (t: number) =>
  0.5 + 0.5 * Math.cos(2 * Math.PI * (t - 0.4 - 0.08 * Math.sin(2 * Math.PI * t)))
// Black caps along a line. Each swells in the middle, so that the ridge runs in waves.
export function caps(f: Form, line: readonly XYZ[], r = 0.06, pitch = 0.36) {
  const run = [0]
  for (let i = 1; i < line.length; i++)
    run.push(run[i - 1] + Math.hypot(...line[i].map((v, k) => v - line[i - 1][k])))
  const long = run[run.length - 1],
    waves = Math.max(1, Math.round(long / pitch)),
    n = waves * 8
  const points: XYZ[] = []
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * long
    let k = 1
    while (k < run.length - 1 && run[k] < s) k++
    const t = (s - run[k - 1]) / (run[k] - run[k - 1])
    const [a, b] = [line[k - 1], line[k]]
    // Each cap rises slowly from the one below and drops at its upper end (A45698S).
    const hump = swell((i / n) * waves)
    points.push([
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t + 0.034 + 0.026 * hump,
      a[2] + (b[2] - a[2]) * t,
    ])
  }
  f.use('tile', black)
  f.tube(points, (t) => (t < 0.001 || t > 0.999 ? 0.004 : r + 0.018 * swell(t * waves)), 12)
}

const { east, south, west } = shop
const { out, eave, ridge, inEast, inSouth } = roof
const rise = ridge - eave
// Height of the edge of the gable at a distance from the corner, and the way back.
const lipAt = (y: number, side: 0 | 1) => {
  const top = gable.outer.findIndex((p) => p[1] === Math.max(...gable.outer.map((q) => q[1])))
  const line = side ? gable.outer.slice(top) : [...gable.outer.slice(0, top + 1)].reverse()
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    if (y >= b[1]) return b[0] + (a[0] - b[0]) * Math.min(1, (y - b[1]) / (a[1] - b[1]))
  }
  return line[line.length - 1][0]
}
// The ridge of the gable runs level into the main slope.
const climb = 0
const top = Math.max(...gable.outer.map((p) => p[1]))
export function shopRoof(f: Form) {
  const steep = Math.hypot(rise, inEast),
    long = Math.hypot(rise, inSouth)
  // Towards the street, u is the distance from the corner.
  const front: Slope = (u, s, lift) => [
    east + out - (inEast * s) / steep + (lift * rise) / steep,
    eave + (rise * s) / steep + (lift * inEast) / steep,
    south - u,
  ]
  const hip = (s: number) => -out + (inSouth * s) / steep
  const far = shop.south - shop.north
  const y = (s: number) => eave + (rise * s) / steep
  // The valley lies where the gable's own roof has the height of this slope.
  const meet = (s: number, side: 0 | 1) => {
    const back = (inEast * s) / steep
    return lipAt(y(s) - climb * back, side)
  }
  const crown = (top - eave) / (rise / steep - (climb * inEast) / steep)
  tiles(f, front, hip, (s) => Math.max(hip(s), meet(s, 0) + 0.08), crown)
  tiles(
    f,
    front,
    (s) => Math.min(far - hip(s), meet(s, 1) - 0.08),
    (s) => far - hip(s),
    crown,
  )
  tiles(
    f,
    (u, s, lift) => front(u, s + crown, lift),
    (s) => hip(s + crown),
    (s) => far - hip(s + crown),
    steep - crown,
  )
  // Towards the river and the yard, u runs west from the corner on one and east on the other.
  const side =
    (z: number, way: 1 | -1): Slope =>
    (u, s, lift) => [
      way > 0 ? u : -u,
      eave + (rise * s) / long + (lift * inSouth) / long,
      z - way * ((inSouth * s) / long - (lift * rise) / long),
    ]
  // The tall house cuts the roof off, except where its eave runs past the front of the house.
  const limit = (s: number) => {
    const [h, depth] = [eave + (rise * s) / long, (inSouth * s) / long - out]
    return depth < south - house.south ? west - 0.12 : houseEdge(h) - 0.25
  }
  const edge = (s: number) => east + out - (inEast * s) / long
  tiles(f, side(south + out, 1), limit, edge, long)
  tiles(
    f,
    side(shop.north - out, -1),
    (s) => -edge(s),
    (s) => -houseEdge(eave + (rise * s) / long) + 0.25,
    long,
  )
  // The gable's own two slopes. s runs up the edge, u back from the street.
  const summit = gable.outer.findIndex((p) => p[1] === top)
  for (const way of [0, 1] as const) {
    const line = way ? [...gable.outer.slice(summit)].reverse() : gable.outer.slice(0, summit + 1)
    const run = [0]
    for (let i = 1; i < line.length; i++)
      run.push(run[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
    const place = (s: number): [P, P] => {
      let k = 1
      while (k < run.length - 1 && run[k] < s) k++
      const t = (s - run[k - 1]) / (run[k] - run[k - 1])
      const [a, b] = [line[k - 1], line[k]]
      const w = run[k] - run[k - 1]
      return [
        [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
        [(way ? 1 : -1) * ((b[1] - a[1]) / w), Math.abs(b[0] - a[0]) / w],
      ]
    }
    const slope: Slope = (u, s, lift) => {
      const back = way ? u : -u
      const [[d, h], [nx, ny]] = place(Math.min(s, run[run.length - 1]))
      // The tiles lie behind the pale band and no higher, so that its edge stands against the sky.
      return [east + out - back, h + climb * back + (lift - 0.06) * ny, south - d - (lift - 0.06) * nx]
    }
    // How far back this slope runs before it meets the roof behind.
    const depth = (s: number) => {
      const h = place(Math.min(s, run[run.length - 1]))[0][1]
      return Math.max(0.04, (h - eave) / (rise / inEast - climb))
    }
    if (way) tiles(f, slope, () => 0.05, depth, run[run.length - 1])
    else
      tiles(
        f,
        slope,
        (s) => -depth(s),
        () => -0.05,
        run[run.length - 1],
      )
    // A black border against the pale band.
    f.use('glaze', black)
    const n = 30
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i / n) * run[run.length - 1], ((i + 1) / n) * run[run.length - 1]]
      const q = (u: number, s: number, lift: number) => slope(way ? u : -u, s, lift)
      const [p0, p1, p2, p3] = [q(0, a, 0.064), q(0.09, a, 0.072), q(0.09, b, 0.072), q(0, b, 0.064)]
      if (way) f.quad(p0, p1, p2, p3)
      else f.quad(p1, p0, p3, p2)
    }
  }
  const crest = (back: number): XYZ => [east + out - back, top + climb * back - 0.04, south - 3.18]
  const end = (top - eave) / (rise / inEast - climb)
  caps(f, [crest(0.08), crest(end + 0.1)], 0.075, 0.62)
  const peak: XYZ = [east + out - inEast, ridge, south + out - inSouth]
  caps(f, [[east + out - 0.05, eave + 0.05, south + out - 0.09], peak], 0.075, 0.62)
  caps(f, [[east + out - 0.05, eave + 0.05, shop.north - out + 0.09], peak], 0.075, 0.62)
  caps(f, [peak, [houseEdge(ridge) - 0.2, ridge, peak[2]]])
  caps(f, [crest(end - 0.05), peak], 0.075, 0.62)
}

// Where the tall house's roof stands at a height, as x. Its right side runs down to the shop.
const right: readonly P[] = [
  [62.34, 3.3],
  [62.11, 3.77],
  [61.21, 5.2],
  [60.58, 6.13],
  [59.8, 7.32],
  [59.35, 7.95],
]
export function houseEdge(y: number) {
  for (let i = 1; i < right.length; i++) {
    const [a, b] = [right[i - 1], right[i]]
    if (y <= b[1] || i === right.length - 1) return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])
  }
  return right[0][0]
}
export const houseLine = {
  right,
  crown: [58.75, 8.33] as P,
  left: [58.35, 8.2] as P,
  foot: [54.2, 6.05] as P,
}
// Brown tiles on the steep side, and a gentler slope to the west (its tiles are inferred).
export function houseRoof(f: Form) {
  const { south: z, north } = house
  const rows: Tiling = { wide: 0.24, long: 0.34, colours: brown }
  const deep = z - north
  const plane = (a: P, b: P): [Slope, number] => {
    const w = Math.hypot(b[0] - a[0], b[1] - a[1]),
      [c, s] = [(b[0] - a[0]) / w, (b[1] - a[1]) / w]
    const sign = c < 0 ? 1 : -1
    return [
      (u, t, lift) => [
        a[0] + c * t + sign * s * lift,
        a[1] + s * t + sign * -c * lift,
        sign > 0 ? z - u : north + u,
      ],
      w,
    ]
  }
  const [east, w] = plane([62.2, 3.55], [59.05, 8.3])
  tiles(
    f,
    east,
    () => 0.3,
    () => deep,
    w,
    rows,
  )
  const [west, v] = plane(houseLine.foot, [59.05, 8.3])
  tiles(
    f,
    west,
    () => 0,
    () => deep - 0.3,
    v,
    rows,
  )
  caps(
    f,
    [
      [59.05, 8.32, z - 0.25],
      [59.05, 8.32, north + 0.05],
    ],
    0.09,
  )
}
