import { Vector3 } from 'three'
import { Form, type XYZ } from '../cours/form.ts'
import { grow, type Seedling } from '../../plants/bedding.ts'
import { clippedBlock, heap, shaggyRim, woodbineWall } from '../../plants/flowerBeds.ts'
import { dice, grassPlot } from '../../plants/gardens.ts'
import { group } from '../../kit/kit.ts'
import { alsaceStairs, court } from './plan.ts'

// Maison d'Alsace by Haug, plot 119 of the scene. Metres in the house's own frame:
// x runs north along the front, z comes out of it towards the east, y is up. Four
// plates of the Musée Albert-Kahn were solved together: A45704S, A45706S, A48012 and
// A48013. Rooms and the west side rest on the plan of the official report and on the
// air photographs. See research/atlas/alsace.md.
const ochre = 0xdacdaa
const pale = 0xe9dfc6
const white = 0xe3dfd4
const cement = 0xc4c3ba
const boards = 0xd9d2c0
const zinc = 0x8d918e
const iron = 0x9aa3a6
const black = 0x2c2d2b
const tiles = [0xaeaca0, 0xa7a598, 0xb4b1a4, 0xa29f92, 0xafaa9c, 0xb0aea5, 0xa8a294]

// Where the axes of the two wings run, and how far the storeys reach.
const wing = { south: -7, north: 7, half: 2.8, jetty: 0.24 }
const outer = { south: -9.58, north: 9.52, back: -15.2 }
const main = { z: -10.6, front: -6 }
const cornice = { foot: 3.69, band: 3.75, top: 3.97 }

export type P = readonly [number, number]
// From the left foot along the sill and back over the crown.
export const arch = (
  x: number,
  half: number,
  foot: number,
  spring: number,
  crown: number,
  n = 32,
): P[] => [
  [x - half, foot],
  [x + half, foot],
  ...Array.from({ length: n + 1 }, (_, i): P => {
    const a = (i * Math.PI) / n
    return [x + half * Math.cos(a), spring + (crown - spring) * Math.sin(a)]
  }),
]
export const ellipse = (x: number, y: number, rx: number, ry: number, n = 40): P[] =>
  Array.from({ length: n }, (_, i): P => {
    const a = (i * 2 * Math.PI) / n
    return [x + rx * Math.cos(a), y + ry * Math.sin(a)]
  })
export const rect = (l: number, b: number, r: number, t: number): P[] => [
  [l, b],
  [r, b],
  [r, t],
  [l, t],
]
// The reveal between two outlines with as many points. It is seen from inside.
export function reveal(f: Form, a: P[], b: P[], za: number, zb: number, open = false) {
  for (let i = open ? 1 : 0; i < a.length - (open ? 1 : 0); i++) {
    const j = (i + 1) % a.length
    f.quad(
      [a[i][0], a[i][1], za],
      [a[j][0], a[j][1], za],
      [b[j][0], b[j][1], zb],
      [b[i][0], b[i][1], zb],
    )
  }
}
// A wooden or iron frame that follows an outline.
export function rim(f: Form, line: P[], inner: P[], z: number, depth: number) {
  for (let i = 0; i < line.length; i++) {
    const j = (i + 1) % line.length
    const [a, b, c, d] = [line[i], line[j], inner[j], inner[i]]
    f.quad([a[0], a[1], z], [b[0], b[1], z], [c[0], c[1], z], [d[0], d[1], z])
    f.quad([d[0], d[1], z], [c[0], c[1], z], [c[0], c[1], z - depth], [d[0], d[1], z - depth])
    f.quad([b[0], b[1], z], [a[0], a[1], z], [a[0], a[1], z - depth], [b[0], b[1], z - depth])
    f.quad(
      [d[0], d[1], z - depth],
      [c[0], c[1], z - depth],
      [b[0], b[1], z - depth],
      [a[0], a[1], z - depth],
    )
  }
}
export const wall = (f: Form, line: P[], z: number, thick: number, holes: P[][] = []) =>
  f.slab(
    line.map((p) => [...p]),
    z - thick,
    thick,
    holes.map((h) => h.map((p) => [...p])),
    true,
  )

// Section of a roof from the eaves to the ridge, as distance from its axis and height.
type Section = P[]
const steep: Section = [
  [3.23, 8.06],
  [2.86, 8.21],
  [2.5, 8.49],
  [2.15, 8.97],
  [1.8, 9.63],
  [1.45, 10.4],
  [1.1, 11.2],
  [0.76, 12.06],
  [0, 13.67],
]
// The great roof. Its ridge stands at 15 m by the skyline of A47985 and A47106S.
const broad: Section = [
  [5, 8.06],
  [4.55, 8.25],
  [4.05, 8.66],
  [3.5, 9.31],
  [2.8, 10.28],
  [2.1, 11.34],
  [1.4, 12.54],
  [0.76, 13.71],
  [0, 15],
]
function measured(section: Section) {
  const run = [0]
  for (let i = 1; i < section.length; i++)
    run.push(
      run[i - 1] + Math.hypot(section[i][0] - section[i - 1][0], section[i][1] - section[i - 1][1]),
    )
  const length = run[run.length - 1]
  const at = (s: number): P => {
    const t = Math.min(length, Math.max(-0.2, s))
    let i = 1
    while (i < run.length - 1 && run[i] < t) i++
    const k = (t - run[i - 1]) / (run[i] - run[i - 1])
    const [a, b] = [section[i - 1], section[i]]
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
  }
  return { length, at }
}
const half = (section: Section, y: number) => {
  for (let i = 1; i < section.length; i++)
    if (y <= section[i][1]) {
      const [a, b] = [section[i - 1], section[i]]
      return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])
    }
  return 0
}

const gauge = 0.152,
  width = 0.172
// One course of beaver-tail tiles. `place` gives a point from the distance along the
// course, the distance up the slope and the height above it. The round tails are cut
// where a visitor can see them, the far roofs keep square ones.
function course(
  f: Form,
  from: number,
  to: number,
  s: number,
  odd: boolean,
  round: boolean,
  place: (u: number, s: number, h: number) => XYZ,
) {
  const n = Math.max(1, Math.round((to - from) / width)),
    w = (to - from) / n
  for (let i = odd ? -0.5 : 0; i < n; i++) {
    const l = Math.max(from, from + i * w),
      r = Math.min(to, from + (i + 1) * w)
    if (r - l < 0.03) continue
    const lift = 0.021 + 0.007 * f.random(),
      tail = s - 0.012 - 0.01 * f.random()
    f.use('tile', tiles[Math.floor(f.random() * tiles.length)], f.vary(0.05))
    const g = 0.004
    const top = [place(l + g, s + gauge + 0.03, 0.002), place(r - g, s + gauge + 0.03, 0.002)]
    const edge = round
      ? [0, 0.12, 0.5, 0.88, 1].map((t): [number, number] => [
          l + g + (r - l - 2 * g) * t,
          tail + 0.058 * (1 - Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))) ** 0.8,
        ])
      : [0, 1].map((t): [number, number] => [l + g + (r - l - 2 * g) * t, tail])
    const front = edge.map(([u, v]) => place(u, v, lift)),
      under = edge.map(([u, v]) => place(u, v, lift - 0.017))
    const m = front.length - 1
    // Fan from the head of the tile.
    f.tri(top[0], front[0], front[1])
    for (let k = 1; k < m; k++) f.tri(k < m / 2 ? top[0] : top[1], front[k], front[k + 1])
    f.tri(top[0], front[Math.ceil(m / 2)], top[1])
    f.paint(0x6d6254, f.vary(0.1))
    for (let k = 0; k < m; k++) f.quad(under[k], under[k + 1], front[k + 1], front[k])
  }
}
// Half-round ridge tiles, each lapping over the next.
function ridge(f: Form, a: XYZ, b: XYZ, r = 0.12) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    n = Math.max(1, Math.round(l / 0.34))
  const at = (t: number): XYZ => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ]
  for (let i = 0; i < n; i++) {
    f.use('tile', tiles[Math.floor(f.random() * tiles.length)], f.vary(0.1))
    const [p, q, m] = [at(i / n), at((i + 1.12) / n), at((i + 0.1) / n)]
    f.tube([p, m, q], (t) => (t < 0.3 ? r * 1.1 : r * 0.9), 10)
    f.tube([p, at((i + 0.004) / n)], (t) => (t ? r * 1.1 : 0.02), 10)
  }
}

// A steep roof whose ridge runs back from its front gable. The top of the gable is cut
// by a small hip. Frame: the axis at x = 0, the gable wall facing +z at `jetty`.
function roof(
  f: Form,
  section: Section,
  back: number,
  { round = true, hip = 12.06, verge = 0.8, face = wing.jetty } = {},
) {
  const { length, at } = measured(section)
  const crest = section[section.length - 1][1]
  const set = 0.9 // how far the hip leans back
  const limit = (y: number) => (y <= hip ? verge : verge - (set * (y - hip)) / (crest - hip))
  for (const side of [-1, 1]) {
    const place = (u: number, s: number, h: number): XYZ => {
      const [e, y] = at(s),
        [e2, y2] = at(s + 0.05),
        l = Math.hypot(e2 - e, y2 - y) || 1
      // Right of the axis the course runs back, left of it forward, so that both face out.
      const z = side > 0 ? -u : u
      return [side * (e + (h * (y2 - y)) / l), y - (h * (e2 - e)) / l, z]
    }
    for (let i = 0; i * gauge < length - 0.05; i++) {
      const s = i * gauge,
        front = limit(at(s)[1])
      // Behind the first steps nobody can tell a round tail from a square one.
      const near = round ? Math.min(front - back, 10) : 0
      const spans: [number, number, boolean][] = [
        [front - near, front, true],
        [back, front - near, false],
      ]
      for (const [a, b, fine] of spans)
        if (b - a > 0.1) {
          if (side > 0) course(f, -b, -a, s, i % 2 === 1, fine, place)
          else course(f, a, b, s, i % 2 === 1, fine, place)
        }
    }
    // What closes the gaps between the tiles is as pale as they are: in A48012 their joints hardly show.
    // From afar, and before all tiles have come, it is what one sees of the roof.
    f.use('wood', 0x8f8b80)
    for (let i = 1; i < section.length; i++) {
      const [a, b] = [section[i - 1], section[i]]
      const [za, zb] = [limit(a[1]) - 0.02, limit(b[1]) - 0.02]
      const [p, q, u, v]: XYZ[] = [
        [side * (a[0] - 0.01), a[1] - 0.006, za],
        [side * (a[0] - 0.01), a[1] - 0.006, back],
        [side * (b[0] - 0.01), b[1] - 0.006, back],
        [side * (b[0] - 0.01), b[1] - 0.006, zb],
      ]
      if (side > 0) f.quad(p, q, u, v)
      else f.quad(v, u, q, p)
    }
    // Boarded underside, from the eaves to the wall and behind the verge.
    f.use('wood', boards, 0.92)
    for (let i = 1; i < section.length - 1; i++) {
      const [a, b] = [section[i - 1], section[i]]
      const [x0, y0, x1, y1] = [side * (a[0] - 0.05), a[1] - 0.05, side * (b[0] - 0.05), b[1] - 0.05]
      const rows = Math.max(1, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.17))
      for (let k = 0; k < rows; k++) {
        const [t, u] = [k / rows, (k + 1) / rows]
        const p = (q: number, z: number): XYZ => [x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, z]
        f.paint(boards, f.vary(0.05))
        const quad: [XYZ, XYZ, XYZ, XYZ] = [
          p(t, face - 0.05),
          p(t, verge - 0.03),
          p(u, verge - 0.03),
          p(u, face - 0.05),
        ]
        if (side > 0) f.quad(...quad)
        else f.quad(quad[3], quad[2], quad[1], quad[0])
      }
    }
    // Soffit of the long eaves with a gutter on iron hooks.
    const [e, y] = section[0]
    f.use('wood', boards)
    f.box(side * (e - 0.25), y - 0.09, (back + verge) / 2, 0.52, 0.05, verge - back - 0.04)
    f.use('zinc', zinc)
    const gutter = Array.from({ length: 7 }, (_, k): P => {
      const q = Math.PI + (k * Math.PI) / 6
      return [side * (e + 0.05) + 0.07 * Math.cos(q), y - 0.0 + 0.075 * Math.sin(q)]
    })
    for (let k = 0; k < 6; k++) {
      const [p, q] = [gutter[k], gutter[k + 1]]
      f.quad(
        [p[0], p[1], back],
        [q[0], q[1], back],
        [q[0], q[1], verge - 0.02],
        [p[0], p[1], verge - 0.02],
      )
      f.quad(
        [q[0], q[1], back],
        [p[0], p[1], back],
        [p[0], p[1], verge - 0.02],
        [q[0], q[1], verge - 0.02],
      )
    }
    for (let z = verge - 0.4; z > back; z -= 0.9)
      f.bar([side * (e + 0.125), y - 0.02, z], [side * (e + 0.125), y + 0.012, z], 0.03, 0.012)
    // White barge board. Its foot sweeps out into a small ear.
    f.use('wood', white)
    const line = section.slice(0, -1)
    for (let i = 0; i < line.length; i++) {
      const [a, b] = [line[Math.max(0, i - 1)], line[i]]
      if (i) f.bar([side * a[0], a[1] - 0.03, verge], [side * b[0], b[1] - 0.03, verge], 0.045, 0.17)
    }
    f.bar(
      [side * (e - 0.1), y - 0.02, verge + 0.012],
      [side * (e + 0.13), y - 0.2, verge + 0.012],
      0.05,
      0.13,
    )
  }
  ridge(f, [0, crest + 0.02, verge - set], [0, crest + 0.02, back], 0.125)
  // The small hip and its two rows of heavy tiles.
  const w = half(section, hip) + 0.1,
    lean = Math.hypot(crest - hip, set)
  const face0 = (u: number, s: number, h: number): XYZ => {
    const t = s / lean
    return [
      u,
      hip - 0.06 + (crest - hip) * t + (h * set) / lean,
      verge + 0.1 - set * t + (h * (crest - hip)) / lean,
    ]
  }
  for (let i = 0; (i + 0.6) * gauge < lean; i++) {
    const r = w * (1 - (i * gauge) / lean)
    course(f, -r, r, i * gauge, i % 2 === 1, round, face0)
  }
  f.use('wood', boards, 0.9)
  f.quad(
    [w, hip - 0.1, face - 0.05],
    [w, hip - 0.1, verge + 0.08],
    [-w, hip - 0.1, verge + 0.08],
    [-w, hip - 0.1, face - 0.05],
  )
  for (const s of [-1, 1])
    ridge(f, [s * (w - 0.02), hip - 0.02, verge + 0.09], [0, crest + 0.03, verge - set + 0.04], 0.125)
}
// A strip of tiles that sheds the rain over a window, on a boarded soffit.
function penthouse(f: Form, y: number, w: number, face: number, out = 0.56, rows = 3) {
  const rise = 0.24,
    l = Math.hypot(out, rise)
  const place = (u: number, s: number, h: number): XYZ => [
    u,
    y + (rise * s) / l + (h * out) / l,
    face + out - (out * s) / l + (h * rise) / l,
  ]
  for (let i = 0; i < rows; i++) course(f, -w, w, (i * l) / rows, i % 2 === 1, true, place)
  f.use('wood', white)
  f.box(0, y - 0.075, face + out - 0.05, 2 * w, 0.07, 0.05)
  f.use('wood', boards, 0.95)
  f.quad(
    [-w, y - 0.05, face + out - 0.06],
    [-w, y + 0.03, face],
    [w, y + 0.03, face],
    [w, y - 0.05, face + out - 0.06],
  )
}

// Painted wooden window in a wall that faces +z.
function lights(
  f: Form,
  [l, b, r, t]: number[],
  z: number,
  { cols = 3, transom = 0, bars = [0, 0] as number[], curtain = false, dim = 1.2 } = {},
) {
  f.use('wood', white)
  const w = 0.075
  f.box((l + r) / 2, b, z, r - l, w, 0.1, 0.008)
  f.box((l + r) / 2, t - w, z, r - l, w, 0.1, 0.008)
  for (let i = 0; i <= cols; i++) {
    const x = l + ((r - l) * i) / cols
    f.box(i ? (i === cols ? x - w / 2 : x) : x + w / 2, b, z, i % cols ? 0.1 : w, t - b, 0.11, 0.008)
  }
  if (transom) f.box((l + r) / 2, transom - 0.05, z + 0.01, r - l, 0.1, 0.12, 0.008)
  const parts = transom
    ? [
        [b + w, transom - 0.05],
        [transom + 0.05, t - w],
      ]
    : [[b + w, t - w]]
  for (let i = 0; i < cols; i++) {
    const [x0, x1] = [l + ((r - l) * i) / cols + 0.05, l + ((r - l) * (i + 1)) / cols - 0.05]
    for (const [y0, y1] of parts) {
      // The casement in its frame, with thin bars.
      f.use('wood', white, 0.97)
      for (const x of [x0 + 0.022, x1 - 0.022]) f.box(x, y0, z - 0.012, 0.045, y1 - y0, 0.05)
      for (const y of [y0, y1 - 0.045]) f.box((x0 + x1) / 2, y, z - 0.012, x1 - x0, 0.045, 0.05)
      for (let k = 1; k <= bars[0]; k++)
        f.box(x0 + ((x1 - x0) * k) / (bars[0] + 1), y0, z - 0.012, 0.022, y1 - y0, 0.03)
      for (let k = 1; k <= bars[1]; k++)
        f.box((x0 + x1) / 2, y0 + ((y1 - y0) * k) / (bars[1] + 1), z - 0.012, x1 - x0, 0.022, 0.03)
    }
  }
  f.use('pane', 0x9aa8a4)
  f.quad([l, b, z - 0.02], [r, b, z - 0.02], [r, t, z - 0.02], [l, t, z - 0.02])
  if (curtain) checks(f, l, r, b + w, (transom || t) - 0.05, z - 0.13, cols)
  if (dim) {
    f.use('wood', 0x3d382f)
    f.quad(
      [l - 0.6, b - 0.4, z - dim],
      [r + 0.6, b - 0.4, z - dim],
      [r + 0.6, t + 0.3, z - dim],
      [l - 0.6, t + 0.3, z - dim],
    )
    f.quad(
      [r + 0.6, b - 0.4, z - dim - 0.01],
      [l - 0.6, b - 0.4, z - dim - 0.01],
      [l - 0.6, t + 0.3, z - dim - 0.01],
      [r + 0.6, t + 0.3, z - dim - 0.01],
    )
  }
}
// Checked cotton at the first-floor windows, drawn back a little in each light (A45706S).
function checks(f: Form, l: number, r: number, b: number, t: number, z: number, cols: number) {
  const n = 9
  for (let c = 0; c < cols; c++) {
    const w = (r - l) / cols,
      x0 = l + c * w
    for (const s of [0, 1]) {
      const at = (i: number): [number, number] => {
        const u = i / n
        return [
          s ? x0 + w - u * w * 0.36 : x0 + u * w * 0.36,
          z + 0.028 * Math.sin(u * 21 + 2 * s + c) - 0.02 * u,
        ]
      }
      const rows = Math.round((t - b) / 0.065)
      for (let i = 0; i < n; i++)
        for (let j = 0; j < rows; j++) {
          const [p, q] = s ? [at(i + 1), at(i)] : [at(i), at(i + 1)]
          const [y0, y1] = [b + ((t - b) * j) / rows, b + ((t - b) * (j + 1)) / rows]
          f.use('plaster', [0xf1ebdc, 0xe2cfa6, 0xc9a266][(i % 2) + (j % 2)])
          f.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]])
        }
    }
  }
}
// Plank box on two brackets. Its flowers are planted by alsaceGarden.
export function flowerBox(f: Form, x: number, y: number, z: number, w: number, h = 0.24, d = 0.27) {
  f.use('wood', 0xb9b39f)
  f.box(x, y, z + d / 2, w, h, d, 0.01)
  f.paint(0x9d9784)
  for (const s of [-1, 1]) f.box(x + s * (w / 2 - 0.3), y - 0.09, z + d / 2 - 0.02, 0.06, 0.09, d)
  f.use('stone', 0x3a3024)
  f.box(x, y + h - 0.01, z + d / 2, w - 0.05, 0.012, d - 0.05)
}

// Front of a wing: jettied storey, gable and its own roof. Frame: the axis at x = 0.
function gable(f: Form, back: number, round: boolean, panes: boolean) {
  const z = wing.jetty,
    h = wing.half
  const [b, t] = [4.87, 7.52]
  f.use('roughcast', ochre)
  wall(f, rect(-h, cornice.top, h, 8.2), z, 0.34, [rect(-1.55, b, 1.55, t)])
  // A fine groove divides the wall from its frieze.
  f.use('wood', 0x6f6448)
  f.box(0, 7.72, z + 0.001, 2 * h, 0.014, 0.004)
  lights(f, [-1.55, b, 1.55, t], z - 0.17, {
    transom: 6.28,
    bars: panes ? [1, 2] : [0, 0],
    curtain: panes,
  })
  f.use('plaster', pale)
  f.box(0, b - 0.07, z + 0.03, 3.3, 0.08, 0.2, 0.01)
  flowerBox(f, 0, 4.52, z + 0.02, 3.3)
  penthouse(f, 8.1, half(steep, 8.32) + 0.1, z)
  // Wall between the verges, with the small window of the loft.
  f.use('roughcast', ochre)
  const line: P[] = []
  for (const y of [8.2, 8.5, 9, 9.6, 10.3, 11.1, 12.02]) line.push([half(steep, y) - 0.04, y])
  wall(f, [...line, ...line.map(([x, y]): P => [-x, y]).reverse()], z, 0.3, [
    rect(-0.85, 9.3, 0.85, 10.32),
  ])
  lights(f, [-0.85, 9.3, 0.85, 10.32], z - 0.12, { cols: 3, bars: [1, 2], dim: 0.6 })
  flowerBox(f, 0, 8.98, z + 0.02, 2, 0.22, 0.25)
  penthouse(f, 10.82, half(steep, 10.9) - 0.02, z)
  roof(f, steep, back, { round })
}

// Stepped plaster bracket of the pent roof. Four rolls, each set back under the last.
function corbel(f: Form, x: number) {
  f.at(x, 0, 0, -90, () => {
    // Turned so that the profile lies in x and y: +x here is into the wall.
    const line: P[] = [[0, 3.82]]
    let y = 3.82
    for (const reach of [0.47, 0.37, 0.27, 0.17]) {
      line.push([-reach, y], [-reach - 0.01, y - 0.03])
      line.push([-reach + 0.018, y - 0.045], [-reach + 0.018, y - 0.13])
      line.push([-reach + 0.05, y - 0.172])
      y -= 0.18
    }
    line.push([0, y])
    f.use('plaster', pale)
    wall(f, line, 0.105, 0.21)
  })
}

// Wrought iron of the ovals: two hoops tied by scrolls round a basket of flowers.
export const rod = (f: Form, line: P[], z: number, r = 0.008, sides = 5) =>
  f.tube(
    line.map(([x, y]): XYZ => [x, y, z]),
    r,
    sides,
  )
const scroll = (x: number, y: number, r: number, turns: number, from: number, sense = 1): P[] =>
  Array.from({ length: 15 }, (_, i): P => {
    const t = i / 14,
      a = from + sense * t * turns * 2 * Math.PI,
      q = r * (1 - 0.82 * t)
    return [x + q * Math.cos(a), y + q * Math.sin(a)]
  })
function blossom(f: Form, x: number, y: number, r: number, z: number, n = 6) {
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n + x * 9,
      m = 0.62 * r
    const tip: XYZ = [x + r * Math.cos(a), y + r * Math.sin(a), z + 0.012]
    const l: XYZ = [x + m * Math.cos(a - 0.5), y + m * Math.sin(a - 0.5), z + 0.02]
    const k: XYZ = [x + m * Math.cos(a + 0.5), y + m * Math.sin(a + 0.5), z + 0.02]
    f.tri([x, y, z + 0.004], l, tip)
    f.tri([x, y, z + 0.004], tip, k)
    f.tri(tip, l, [x, y, z + 0.004])
    f.tri(k, tip, [x, y, z + 0.004])
  }
}
function basket(f: Form, x: number, y: number, z: number) {
  const hoop = (rx: number, ry: number, r: number) => {
    const line = ellipse(x, y, rx, ry, 44)
    rod(f, [...line, line[0], line[1]], z, r, 6)
  }
  f.use('metal', iron)
  hoop(0.4, 0.67, 0.012)
  hoop(0.3, 0.54, 0.011)
  // Ties: a coil at head and foot and a small one on each flank.
  rod(f, scroll(x, y + 0.605, 0.055, 1.4, -Math.PI / 2), z, 0.007)
  for (const s of [-1, 1]) {
    rod(f, scroll(x + s * 0.045, y - 0.6, 0.05, 1.3, Math.PI / 2 + s, s), z, 0.007)
    rod(f, scroll(x + s * 0.35, y + 0.0, 0.045, 1.3, s > 0 ? Math.PI : 0, s), z, 0.007)
    for (const [a, b] of [
      [0.72, 0.44],
      [0.66, -0.47],
    ])
      rod(
        f,
        [
          [x + s * 0.3 * a, y + 0.54 * Math.sqrt(1 - a * a) * Math.sign(b)],
          [x + s * 0.4 * a, y + 0.67 * Math.sqrt(1 - a * a) * Math.sign(b)],
        ],
        z,
        0.008,
      )
  }
  // The basket: a toothed rim, ribs drawn together at the foot.
  for (const h of [-0.02, -0.1]) f.box(x, y + h, z, 0.52, 0.016, 0.02)
  for (let i = -4; i <= 4; i++) f.box(x + i * 0.06, y - 0.1, z, 0.012, 0.09, 0.012)
  for (let i = -4; i <= 4; i++) {
    const top = i * 0.058
    rod(
      f,
      [0, 0.35, 0.7, 1].map((t): P => [x + top * (1 - t * t * 0.8), y - 0.1 - 0.37 * t]),
      z,
      0.006,
    )
  }
  for (const s of [-1, 1])
    rod(
      f,
      [0, 0.25, 0.5, 0.75, 1].map((t): P => [
        x + s * 0.24 * Math.cos((t * Math.PI) / 2),
        y + 0.52 * Math.sin((t * Math.PI) / 2),
      ]),
      z,
      0.005,
    )
  // Stems, then beaten leaves and roses heaped over the rim.
  for (const [u, v] of [
    [0, 0.34],
    [-0.05, 0.25],
    [0.07, 0.22],
    [-0.14, 0.2],
    [0.15, 0.18],
    [-0.1, 0.3],
    [0.12, 0.29],
  ])
    rod(
      f,
      [0, 0.5, 1].map((t): P => [x + u * t ** 1.6, y - 0.02 + (v + 0.02) * t]),
      z,
      0.005,
    )
  for (const [u, v, r] of [
    [0, 0.13, 0.075],
    [-0.12, 0.08, 0.06],
    [0.11, 0.07, 0.065],
    [-0.05, 0.25, 0.06],
    [0.07, 0.22, 0.055],
    [-0.19, 0.03, 0.045],
    [0.19, 0.01, 0.045],
    [-0.14, 0.2, 0.05],
    [0.15, 0.18, 0.04],
    [0.02, 0.035, 0.05],
    [-0.01, 0.34, 0.035],
    [-0.1, 0.3, 0.04],
    [0.12, 0.29, 0.04],
    [-0.21, 0.12, 0.04],
    [0.21, 0.1, 0.04],
    [0.04, 0.29, 0.035],
    [-0.08, 0.16, 0.05],
    [0.09, 0.14, 0.045],
  ])
    blossom(f, x + u, y + v, r, z + 0.008, r > 0.05 ? 7 : 5)
}

// The iron arch. Its flat band carries the name of the house in open letters.
export const strokes: Record<string, P[][]> = {
  M: [
    [
      [0, 0],
      [0.06, 1],
      [0.5, 0.25],
      [0.94, 1],
      [1, 0],
    ],
  ],
  A: [
    [
      [0, 0],
      [0.5, 1],
      [1, 0],
    ],
    [
      [0.2, 0.36],
      [0.8, 0.36],
    ],
  ],
  I: [
    [
      [0.5, 0],
      [0.5, 1],
    ],
  ],
  S: [
    [
      [0.95, 0.82],
      [0.72, 0.98],
      [0.32, 0.98],
      [0.1, 0.78],
      [0.24, 0.57],
      [0.76, 0.44],
      [0.92, 0.23],
      [0.7, 0.02],
      [0.3, 0.02],
      [0.05, 0.18],
    ],
  ],
  R: [
    [
      [0, 0],
      [0, 1],
      [0.6, 1],
      [0.92, 0.86],
      [0.92, 0.62],
      [0.6, 0.48],
      [0, 0.48],
    ],
    [
      [0.5, 0.48],
      [1, 0],
    ],
  ],
  T: [
    [
      [0, 1],
      [1, 1],
    ],
    [
      [0.5, 1],
      [0.5, 0],
    ],
  ],
  O: [
    Array.from({ length: 17 }, (_, i): P => {
      const a = (i * Math.PI) / 8
      return [0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)]
    }),
  ],
  N: [
    [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ],
  ],
  D: [
    [
      [0, 0],
      [0, 1],
      [0.5, 1],
      [0.88, 0.8],
      [1, 0.5],
      [0.88, 0.2],
      [0.5, 0],
      [0, 0],
    ],
  ],
  L: [
    [
      [0, 1],
      [0, 0],
      [0.9, 0],
    ],
  ],
  C: [
    [
      [0.95, 0.8],
      [0.7, 0.98],
      [0.35, 0.96],
      [0.07, 0.7],
      [0.02, 0.4],
      [0.2, 0.1],
      [0.5, 0],
      [0.95, 0.18],
    ],
  ],
  E: [
    [
      [0.95, 1],
      [0, 1],
      [0, 0],
      [0.95, 0],
    ],
    [
      [0, 0.52],
      [0.75, 0.52],
    ],
  ],
}
function ironArch(f: Form, z: number) {
  const out = { a: 1.45, b: 1.41 },
    within = { a: 1.2, b: 1.14 },
    mid = 2.03,
    impost = 1.64
  const on = (deg: number, k: number): P => {
    const a = (deg * Math.PI) / 180
    return [
      -Math.cos(a) * (within.a + (out.a - within.a) * k),
      mid + Math.sin(a) * (within.b + (out.b - within.b) * k),
    ]
  }
  f.use('metal', iron)
  for (const k of [0, 0.1, 0.93, 1.03]) {
    const line: P[] = [[on(0, k)[0], impost + 0.05]]
    for (let d = 0; d <= 180; d += 5) line.push(on(d, k))
    line.push([on(180, k)[0], impost + 0.05])
    for (let i = 1; i < line.length; i++)
      f.bar([...line[i - 1], z], [...line[i], z], k === 0 || k > 1 ? 0.05 : 0.022, 0.014)
  }
  // Six letters, the D of the crown, six letters. O and D are read in A48012 and
  // A45706S, the rest follow from the name and their even spacing.
  const pitch = 13.4
  ;[...'MAISONDALSACE'].forEach((ch, i) => {
    const c = 90 + (i - 6) * pitch
    const w = ch === 'I' ? 2 : ch === 'M' || ch === 'O' ? 4.1 : 3.4
    for (const line of strokes[ch])
      for (let k = 1; k < line.length; k++) {
        const p = on(c + (line[k - 1][0] - 0.5) * 2 * w, 0.2 + 0.62 * line[k - 1][1]),
          q = on(c + (line[k][0] - 0.5) * 2 * w, 0.2 + 0.62 * line[k][1])
        f.bar([...p, z], [...q, z], 0.02, 0.022)
      }
    if (i === 12) return
    // Rolled tendrils fill the band above and below, as densely as on the plate.
    for (const [k, turn] of [
      [0.2, 1],
      [0.82, -1],
    ]) {
      const [u, v] = on(c + pitch / 2, k)
      rod(f, scroll(u, v, 0.034, 1.3, turn * 1.2, turn), z, 0.006)
      for (const e of [-1, 1]) blossom(f, ...on(c + pitch / 2 + e * 3.1, k), 0.02, z, 4)
    }
    // A small square flower stands between two letters.
    const [x, y] = on(c + pitch / 2, 0.51)
    for (const a of [0, Math.PI / 2])
      f.bar(
        [x - 0.026 * Math.cos(a + 0.78), y - 0.026 * Math.sin(a + 0.78), z],
        [x + 0.026 * Math.cos(a + 0.78), y + 0.026 * Math.sin(a + 0.78), z],
        0.02,
        0.02,
      )
  })
  for (const s of [-1, 1]) {
    // Moulded impost, then a pierced jamb plate of rolling scrolls between two posts.
    const x0 = s * (within.a - 0.01),
      x1 = s * (out.a + 0.03),
      c = (x0 + x1) / 2
    f.use('metal', iron, 1.1)
    for (const [y, w, h] of [
      [impost - 0.02, 0.34, 0.03],
      [impost + 0.01, 0.4, 0.035],
      [impost + 0.045, 0.35, 0.025],
    ])
      f.box(c, y, z, w, h, 0.1, 0.006)
    f.use('metal', iron)
    f.box(x0, 0, z, 0.055, impost, 0.055)
    f.box(x1, 0, z, 0.04, impost, 0.04)
    f.box(c, 0.02, z, 0.24, 0.05, 0.03)
    for (const x of [x0 + s * 0.045, x1 - s * 0.035]) f.box(x, 0.05, z, 0.01, impost - 0.07, 0.02)
    for (let i = 0; i < 9; i++) {
      const y = 0.155 + i * 0.168,
        t = i % 2 ? 1 : -1
      rod(f, scroll(c + t * 0.012, y, 0.076, 1.5, (t * Math.PI) / 2, t), z, 0.0075)
      rod(
        f,
        [
          [c - t * 0.075, y - 0.03],
          [c - t * 0.05, y + 0.06],
          [c + t * 0.02, y + 0.095],
        ],
        z,
        0.007,
      )
      blossom(f, c - t * 0.052, y + 0.05, 0.03, z, 4)
    }
  }
}

// Leaded panel hung in the side lights of the great window: a bowl of flowers.
function leaded(f: Form, x: number, y: number, z: number, turn: number) {
  const [w, h] = [0.46, 0.34]
  f.use('wood', 0x9a7b45)
  for (const s of [-1, 1]) {
    f.box(x + s * (w / 2), y, z, 0.025, h, 0.025)
    f.box(x, y + (s > 0 ? h - 0.0125 : -0.0125), z, w + 0.025, 0.025, 0.025)
  }
  f.use('metal', 0xc9cdc6)
  const at = (u: number, v: number): P => [x + turn * u * w, y + v * h]
  const line = (points: P[]) =>
    rod(
      f,
      points.map(([u, v]) => at(u, v)),
      z,
      0.004,
      4,
    )
  line([
    [-0.5, 0.2],
    [-0.16, 0.2],
  ])
  line([
    [0.2, 0.2],
    [0.5, 0.2],
  ])
  line([
    [-0.5, 0.56],
    [-0.33, 0.56],
  ])
  line([
    [0.34, 0.56],
    [0.5, 0.56],
  ])
  // Bowl.
  line([
    [-0.2, 0.32],
    [-0.17, 0.14],
    [-0.1, 0.05],
    [0.14, 0.05],
    [0.2, 0.14],
    [0.23, 0.32],
    [-0.2, 0.32],
  ])
  const petal = (u: number, v: number, r: number, k: number) =>
    line(
      Array.from({ length: k * 3 + 1 }, (_, i): P => {
        const a = (i * 2 * Math.PI) / (k * 3)
        const q = r * (i % 3 ? 1.05 : 0.8)
        return [u + q * Math.cos(a), v + q * 1.35 * Math.sin(a)]
      }),
    )
  petal(0, 0.62, 0.15, 5)
  petal(0, 0.62, 0.06, 3)
  petal(-0.24, 0.5, 0.11, 4)
  petal(0.25, 0.48, 0.11, 4)
  petal(-0.17, 0.79, 0.08, 4)
  petal(0.18, 0.78, 0.08, 4)
  petal(0.01, 0.86, 0.07, 4)
  petal(-0.36, 0.66, 0.07, 3)
  petal(0.36, 0.64, 0.07, 3)
  petal(-0.1, 0.42, 0.06, 3)
  petal(0.11, 0.4, 0.06, 3)
  petal(-0.36, 0.4, 0.05, 3)
  petal(0.37, 0.38, 0.05, 3)
  f.use('pane', 0xa9b3a0)
  f.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z])
}
// Arched shop window with its stepped plaster reveal. Centre x, facing +z at z = 0.
function greatWindow(f: Form, x: number, thick: number) {
  const outer = arch(x, 1.62, 0.73, 1.97, 3.24),
    step = arch(x, 1.46, 0.73, 1.97, 3.13),
    frame = arch(x, 1.3, 0.87, 1.97, 3.01)
  f.use('roughcast', ochre)
  reveal(f, outer, outer, 0, -0.13, true)
  for (let i = 1; i < outer.length - 1; i++) {
    const [a, b, c, d] = [outer[i], outer[i + 1], step[i + 1], step[i]]
    f.quad([a[0], a[1], -0.13], [b[0], b[1], -0.13], [c[0], c[1], -0.13], [d[0], d[1], -0.13])
  }
  f.use('plaster', pale, 0.96)
  reveal(f, step, frame, -0.13, -0.3, true)
  reveal(f, frame, frame, -0.3, -thick, true)
  f.use('plaster', white)
  f.box(x, 0.73, -0.14, 3.3, 0.14, 0.5, 0.015)
  // Painted bars, too thin for the grain to show.
  f.use('plaster', white, 1.02)
  const inner = arch(x, 1.255, 0.915, 1.97, 2.965)
  rim(f, frame, inner, -0.27, 0.09)
  const top = (u: number) => 1.97 + 1.04 * Math.sqrt(Math.max(0, 1 - (u / 1.3) ** 2))
  for (const u of [-0.6, 0.58]) f.box(x + u, 0.93, -0.31, 0.045, top(u) - 0.96, 0.08, 0.006)
  f.box(x - 0.01, 2.17, -0.305, 1.18, 0.045, 0.08, 0.006)
  for (const [l, r] of [
    [-1.27, -0.6],
    [0.58, 1.27],
  ])
    f.box(x + (l + r) / 2, 1.94, -0.305, r - l, 0.045, 0.08, 0.006)
  f.use('pane', 0x9aa8a4)
  // One upright rectangle, so that it gets a true mirror. The wall hides its upper corners.
  f.quad(
    [x - 1.27, 0.9, -0.31],
    [x + 1.27, 0.9, -0.31],
    [x + 1.27, 2.98, -0.31],
    [x - 1.27, 2.98, -0.31],
  )
  leaded(f, x - 0.94, 1.56, -0.36, 1)
  leaded(f, x + 0.93, 1.56, -0.36, -1)
}

const steps = alsaceStairs
// One of the two outside stairs. `s` is 1 for the north side of the court.
function stair(f: Form, s: number) {
  const { foot, rise, tread, count, near, far, turn } = steps
  const end = s > 0 ? 4.36 : 4.2
  const box = (x0: number, x1: number, y: number, h: number, z0: number, z1: number, arris = 0) =>
    f.box((s * (x0 + x1)) / 2, y, (z0 + z1) / 2, x1 - x0, h, Math.abs(z1 - z0), arris)
  const stone = 0xc9c4b4
  for (let k = 1; k <= count; k++) {
    const x = foot + tread * k
    // The two lowest treads run out in front of the pier.
    const left = k < 3 ? far - 0.3 : far
    f.use('stone', stone, 0.9)
    box(x, x + tread + 0.02, 0, rise * k - 0.05, near, left)
    f.paint(stone, f.vary(0.05) * 1.06)
    box(x - 0.035, x + tread + 0.02, rise * k - 0.05, 0.05, near, left - (k < 3 ? 0.02 : 0), 0.012)
  }
  const top = foot + tread * (count + 1),
    level = rise * count
  f.use('stone', stone)
  box(top, end, 0, level, near, turn)
  // Cheek of smooth cement in two heights. Each carries a box of geraniums.
  f.use('plaster', cement)
  const cheek = far - 0.25
  box(2, 2.56, 0, 1.76, far, cheek, 0.01)
  box(2.56, 3.1, 0, 2.5, far, cheek, 0.01)
  box(3.1, 3.3, 0, level, cheek, turn, 0)
  for (const [x, y] of [
    [2.12, 1.76],
    [2.83, 2.5],
  ]) {
    f.use('wood', 0x77736a)
    box(x - 0.36, x + 0.36, y, 0.27, far + 0.03, far - 0.3, 0.008)
    f.use('stone', 0x3a3024)
    box(x - 0.33, x + 0.33, y + 0.26, 0.012, far, far - 0.27)
  }
  // The upper flight climbs west along the wing on a cement string.
  const n = 13,
    run = 0.25,
    side = 3.1
  for (let j = 1; j <= n; j++) {
    const z = turn - run * (j - 1),
      y = level + rise * j
    f.use('stone', stone, f.vary(0.04))
    box(side + 0.1, end, y - 0.06, 0.06, z + 0.03, z - run, 0.01)
    f.paint(stone, 0.85)
    box(side + 0.1, end, y - rise, rise - 0.06, z, z - 0.04)
  }
  const slope = rise / run
  const line: P[] = [
    [0, level + 0.38],
    [n * run, level + 0.38 + n * rise],
    [n * run, level - 0.14 + n * rise],
    [0.1, level - 0.16],
  ]
  f.at(s * side, 0, turn + 0.05, 90 * s, () => {
    // Along +x or -x the string runs back from the landing.
    const face = line.map(([u, y]): P => [-s * u, y])
    f.use('plaster', cement)
    wall(f, face, 0.06, 0.12)
  })
  const at = (u: number, h: number): XYZ => [s * side, level + 0.38 + slope * u + h, turn + 0.05 - u]
  f.use('plaster', white)
  f.bar(at(-0.02, 0.02), at(n * run, 0.02), 0.17, 0.05)
  // Railing: straight bars at each end, a panel of scrolls and flowers between.
  f.use('metal', black)
  f.bar(at(0.12, 0.76), at(n * run, 0.76), 0.04, 0.02)
  f.bar(at(0.12, 0.12), at(n * run, 0.12), 0.02, 0.012)
  for (let u = 0.15; u < n * run; u += 1.08) {
    f.bar(at(u, 0.02), at(u, 0.78), 0.022)
    f.bar(at(u + 0.09, 0.12), at(u + 0.09, 0.76), 0.012)
    f.bar(at(u + 0.99, 0.12), at(u + 0.99, 0.76), 0.012)
    const c = u + 0.54
    const put = (points: P[], r = 0.007) =>
      f.tube(
        points.map(([a, b]) => at(c + a, b)),
        r,
        5,
      )
    for (const q of [-1, 1]) {
      put([
        [0, 0.14],
        [q * 0.17, 0.2],
        [q * 0.29, 0.36],
        [q * 0.26, 0.54],
        [q * 0.12, 0.62],
      ])
      put(scroll(q * 0.15, 0.53, 0.09, 1.4, q > 0 ? 1.2 : 1.9, q).map(([a, b]): P => [a, b]))
      put(scroll(q * 0.1, 0.25, 0.07, 1.3, -1.5, q))
      put(scroll(q * 0.38, 0.42, 0.055, 1.2, q > 0 ? Math.PI : 0, -q))
      put([
        [q * 0.05, 0.13],
        [q * 0.09, 0.36],
        [q * 0.03, 0.56],
      ])
    }
    for (const [a, b, r] of [
      [0, 0.52, 0.055],
      [-0.09, 0.44, 0.04],
      [0.09, 0.44, 0.04],
      [0, 0.38, 0.035],
    ])
      put(
        Array.from({ length: 9 }, (_, i): P => {
          const t = (i * Math.PI) / 4
          return [a + r * Math.cos(t), b + r * Math.sin(t)]
        }),
        0.006,
      )
  }
}

function lamp(f: Form, x: number, z: number) {
  f.use('stone', 0xc9c2ae)
  f.box(x, 0, z, 0.52, 0.3, 0.52, 0.02)
  f.use('metal', 0x747a74)
  f.lathe(
    x,
    z,
    [
      [0.3, 0.21],
      [0.36, 0.21],
      [0.36, 0.185],
      [1.12, 0.165],
      [1.12, 0.19],
      [1.2, 0.185],
      [1.3, 0.12],
      [1.3, 0.112],
      [6.62, 0.072],
      [6.62, 0.084],
      [6.7, 0.084],
      [6.7, 0.07],
    ],
    20,
  )
  f.use('metal', 0xc9ccc2)
  f.lathe(
    x,
    z,
    [
      [6.7, 0.066],
      [7.42, 0.056],
      [7.42, 0],
    ],
    16,
  )
  // Three webbed arms carry the reflector.
  for (let i = 0; i < 3; i++)
    f.at(x, 0, z, 120 * i + 25, () => {
      const web: P[] = [
        [0.04, 6.86],
        [0.1, 7.05],
        [0.2, 7.28],
        [0.34, 7.5],
        [0.4, 7.72],
        [0.37, 7.72],
        [0.3, 7.53],
        [0.16, 7.42],
        [0.04, 7.4],
      ]
      wall(f, web, 0.008, 0.016)
    })
  f.use('metal', 0x7c837f)
  const dish = [
    [7.68, 0.555],
    [7.7, 0.56],
    [7.78, 0.42],
    [7.86, 0.3],
    [7.88, 0.27],
    [7.98, 0.235],
    [8.07, 0.14],
    [8.11, 0],
  ]
  f.lathe(x, z, dish, 28)
  f.lathe(
    x,
    z,
    [...dish].reverse().map(([y, r]) => [y - 0.012, Math.max(0, r - 0.01)]),
    28,
  )
  f.use('glass', 0xe9e6d8)
  f.lathe(
    x,
    z,
    [
      [7.44, 0.02],
      [7.48, 0.07],
      [7.57, 0.09],
      [7.68, 0.06],
      [7.72, 0.04],
    ],
    12,
  )
}
// Folding garden chair of slats on flat iron.
export function chair(
  f: Form,
  x: number,
  z: number,
  bearing: number,
  slats = 0xcdbf97,
  frame = 0x5c5a4c,
) {
  f.at(x, 0, z, bearing, () => {
    f.use('metal', frame)
    for (const s of [-0.19, 0.19]) {
      f.bar([s, 0, 0.24], [s, 0.84, -0.2], 0.022, 0.009)
      f.bar([s * 0.92, 0, -0.24], [s * 0.92, 0.45, 0.2], 0.022, 0.009)
    }
    f.use('wood', slats)
    for (let i = 0; i < 6; i++) f.box(0, 0.44, 0.2 - i * 0.068, 0.42, 0.018, 0.05, 0.004)
    for (const [y, d] of [
      [0.66, -0.115],
      [0.78, -0.178],
    ])
      f.box(0, y, d, 0.42, 0.055, 0.014, 0.004)
  })
}

// The turret astride the great ridge, over the roofs of the village in A47985, A47106S
// and A47999, and from the air in A-144_0024 and 0025. The west side was photographed,
// the other three repeat it. Two small stacks stand behind the ridge (A-144_0024).
function turret(f: Form) {
  const { z } = main,
    crest = 15
  const ball = (x: number, y: number, w: number, r: number) => {
    f.use('plaster', 0xa5a29a)
    const line = Array.from({ length: 11 }, (_, i): [number, number] => {
      const a = 0.35 + ((Math.PI - 0.35) * i) / 10
      return [y + r - r * Math.cos(a), r * Math.sin(a)]
    })
    f.lathe(x, w, [[y - 0.05, r * 0.6], ...line], 20)
  }
  // The block that rides on the ridge, a ball on each corner of its ledge.
  f.use('roughcast', pale)
  f.box(0, crest - 1.1, z + 0.14, 2.05, 2.6, 1.4, 0.02)
  f.use('plaster', pale)
  f.box(0, crest + 1.5, z + 0.14, 2.13, 0.07, 1.46, 0.02)
  for (const s of [-1, 1])
    for (const t of [-1, 1]) ball(s * 0.84, crest + 1.6, z + 0.14 + t * 0.52, 0.17)
  // The shaft, with a window of small panes on each side.
  const wide = 0.56,
    foot = crest + 1.57,
    neck = crest + 2.28
  f.use('roughcast', pale)
  f.box(0, foot, z, 2 * wide, neck - foot, 2 * wide, 0.01)
  const [eave, top, out] = [crest + 2.52, crest + 3.74, 0.74]
  for (const b of [0, 90, 180, 270])
    f.at(0, 0, z, b, () => {
      const [l, r, low, high] = [-0.35, 0.35, foot + 0.2, foot + 0.68]
      f.use('pane', 0x59626b)
      f.quad(
        [l, low, wide + 0.005],
        [r, low, wide + 0.005],
        [r, high, wide + 0.005],
        [l, high, wide + 0.005],
      )
      f.use('wood', 0x6f6a61)
      rim(f, rect(l - 0.05, low - 0.05, r + 0.05, high + 0.05), rect(l, low, r, high), wide + 0.03, 0.03)
      for (let i = 1; i < 5; i++) f.box(l + (0.7 * i) / 5, low, wide + 0.012, 0.022, high - low, 0.02)
      for (let i = 1; i < 3; i++) f.box(0, low + (0.48 * i) / 3 - 0.011, wide + 0.012, 0.7, 0.022, 0.02)
      // Boards slope out from the shaft to the eaves.
      f.use('wood', 0xb3ada0)
      f.quad([-wide, neck, wide], [wide, neck, wide], [out, eave - 0.07, out], [-out, eave - 0.07, out])
      f.quad([-out, eave - 0.07, out], [out, eave - 0.07, out], [out, eave, out], [-out, eave, out])
      // One of four gables, and its half of the two roofs that cross behind it.
      f.use('plaster', pale)
      f.tri([-out + 0.04, eave, out - 0.03], [out - 0.04, eave, out - 0.03], [0, top - 0.05, out - 0.03])
      f.use('tile', tiles[1])
      f.tri([0, top, out + 0.03], [out, eave, out + 0.03], [0, top, 0])
      f.tri([out, eave, out + 0.03], [out, eave, out], [0, top, 0])
      f.tri([0, top, 0], [-out, eave, out + 0.03], [0, top, out + 0.03])
      f.tri([0, top, 0], [-out, eave, out], [-out, eave, out + 0.03])
      f.use('wood', 0x8d877c)
      for (const s of [-1, 1])
        f.bar([s * (out - 0.03), eave + 0.03, out + 0.01], [0, top - 0.03, out + 0.01], 0.07, 0.05)
    })
  // A tiled slope climbs to the sill of the west window, with a thick roll on its south
  // edge (A47106S). Where it dies into the great roof is hidden there and inferred.
  const [tip, north, toe]: XYZ[] = [
    [0.36, crest + 1.8, z - wide - 0.1],
    [2.25, crest - 0.25, z - 0.5],
    [-1.5, crest - 1.65, z - 1.1],
  ]
  const mix = (a: XYZ, b: XYZ, t: number) => a.map((v, i) => v + (b[i] - v) * t) as unknown as XYZ
  const rows = 28
  for (let i = 0; i < rows; i++) {
    const [a, b] = [i / rows, (i + 1) / rows]
    const [p, q, r, t] = [mix(tip, toe, a), mix(tip, toe, b), mix(tip, north, b), mix(tip, north, a)]
    f.use('tile', tiles[(i * 5) % tiles.length])
    // Each row stands off a little at its foot.
    const lift = ([x, y, w]: XYZ): XYZ => [x, y, w - 0.025]
    f.quad(lift(r), lift(q), p, t)
    f.quad(r, q, lift(q), lift(r))
  }
  f.use('plaster', pale)
  f.tri(tip, toe, [tip[0], crest - 1.6, z])
  f.use('tile', tiles[1])
  const [behind, end]: XYZ[] = [
    [tip[0], tip[1], z],
    [north[0], crest, z],
  ]
  f.quad(tip, north, end, behind)
  // Its foot goes down into the tiles of the roof.
  const under = ([x, y, w]: XYZ): XYZ => [x, y - 1.05, w]
  f.quad(under(north), under(toe), toe, north)
  ridge(f, toe, tip, 0.1)
  // A small drum under the ball on top.
  f.use('plaster', 0xbab6ab)
  f.lathe(
    0,
    z,
    [
      [top - 0.3, 0.29],
      [top + 0.36, 0.29],
      [top + 0.4, 0.36],
      [top + 0.5, 0.36],
      [top + 0.56, 0.12],
    ],
    24,
  )
  ball(0, top + 0.58, z, 0.17)
  for (const s of [-1, 1]) {
    f.use('roughcast', pale)
    f.box(s * 3.8, crest - 2, z + 0.75, 0.5, 2.3, 0.5, 0.02)
    f.box(s * 3.8, crest + 0.3, z + 0.75, 0.32, 0.45, 0.32, 0.02)
  }
}
export function alsace(f = new Form(119)) {
  const thick = 0.4
  // Ground floor of the front, in pieces that share one plane.
  f.use('roughcast', ochre)
  const top = cornice.foot
  const xw = -7.05
  wall(f, rect(outer.south, 0, -4.6, top), 0, thick, [arch(xw, 1.62, 0.73, 1.97, 3.24)])
  const hoop = { x: 3.33, y: 2.1, rx: 0.5, ry: 0.78 }
  const gate = { half: 1.8, spring: 2.03, crown: 3.74 }
  const eye = (s: number) => ellipse(s * hoop.x, hoop.y, hoop.rx, hoop.ry)
  wall(f, rect(-4.6, 0, -gate.half, 5.02), 0, thick, [eye(-1)])
  wall(f, rect(gate.half, 0, 4.71, 5.02), 0, thick, [eye(1)])
  const span = arch(0, gate.half, gate.spring, gate.spring, gate.crown).slice(2)
  f.use('roughcast', ochre)
  wall(f, [[gate.half, 5.02], [-gate.half, 5.02], ...[...span].reverse()], 0, thick)
  // Round cove of the gateway, down to the iron.
  f.use('plaster', pale, 0.97)
  const ring = (t: number) => {
    const a = (t * Math.PI) / 2,
      d = 0.31 * Math.sin(a)
    return {
      line: arch(0, gate.half - d, 0, gate.spring, gate.crown - d),
      z: -0.26 * (1 - Math.cos(a)) - 0.004,
    }
  }
  for (let i = 0; i < 6; i++) {
    const [a, b] = [ring(i / 6), ring((i + 1) / 6)]
    reveal(f, a.line, b.line, a.z, b.z, true)
  }
  const last = ring(1)
  reveal(f, last.line, last.line, last.z, -thick - 0.02, true)
  ironArch(f, -0.29)
  // Guard stones at the foot, and the thin post of a chain.
  f.use('stone', 0xd3cdbd)
  for (const s of [-1, 1])
    f.lathe(
      s * 1.87,
      0.13,
      [
        [0, 0.17],
        [0.26, 0.16],
        [0.34, 0.12],
        [0.38, 0],
      ],
      14,
    )
  f.box(-0.02, 0, 0.42, 3.1, 0.035, 1.35, 0.01)
  f.use('metal', black)
  f.box(-0.98, 0, 0.55, 0.035, 0.98, 0.035)
  for (const s of [-1, 1]) {
    f.use('roughcast', ochre)
    reveal(f, eye(s), ellipse(s * hoop.x, hoop.y, 0.43, 0.7), 0, -0.3)
    f.use('plaster', pale)
    reveal(
      f,
      ellipse(s * hoop.x, hoop.y, 0.43, 0.7),
      ellipse(s * hoop.x, hoop.y, 0.43, 0.7),
      -0.3,
      -thick,
    )
    basket(f, s * hoop.x, hoop.y, -0.14)
  }
  greatWindow(f, xw, thick)
  for (const x of [-4.3, -2.76, 2.12, 3.84]) corbel(f, x)

  // Pent roof over the gateway, on a boarded soffit.
  const low = { y: 3.93, z: 0.62 },
    high = { y: 5.12, z: -0.08 }
  const l = Math.hypot(high.y - low.y, high.z - low.z),
    [ry, rz] = [(high.y - low.y) / l, (high.z - low.z) / l]
  for (let i = 0; i * gauge < l - 0.06; i++) {
    const t = (i * gauge) / l
    course(f, -4.56 + 0.34 * t, 4.36, i * gauge, i % 2 === 1, true, (u, s, h) => [
      u,
      low.y + ry * s - rz * h,
      low.z + rz * s + ry * h,
    ])
  }
  ridge(f, [-4.24, high.y + 0.01, high.z - 0.02], [4.36, high.y + 0.01, high.z - 0.02], 0.1)
  f.use('wood', white)
  f.box(-0.1, 3.82, 0.58, 8.92, 0.11, 0.05)
  f.use('plaster', pale)
  f.box(-0.1, 3.8, 0.28, 8.92, 0.05, 0.58)
  f.use('roughcast', ochre)
  f.box(0, 5.02, -0.25, 9.2, 0.1, 0.3)

  // Upper storeys, cornice and roofs of the two wings.
  for (const [x, round, panes] of [
    [wing.south, true, true],
    [wing.north, true, false],
  ] as const)
    f.at(x, 0, 0, 0, () => {
      gable(f, main.z, round, panes)
      f.use('plaster', pale)
      const h = wing.half
      for (const [a, b, o] of [
        [cornice.foot, cornice.band, 0.16],
        [cornice.band, cornice.top, 0.3],
      ])
        f.box(0, a, (o + outer.back) / 2, 2 * h + 2 * (o - wing.jetty), b - a, o - outer.back, 0.012)
    })
  f.use('roughcast', ochre)
  // Side walls of the wings, facing the court and the avenue.
  for (const s of [-1, 1]) {
    const axis = s < 0 ? wing.south : wing.north
    f.at(axis + s * wing.half, 0, 0, -90 * s, () => {
      const L = (z: number) => -s * z
      const pane = [L(-1.55), L(-3.75)].sort((a, b) => a - b)
      const ends = [L(wing.jetty), L(outer.back)].sort((a, b) => a - b)
      f.use('roughcast', ochre)
      wall(f, rect(ends[0], cornice.top, ends[1], 8.12), 0, 0.3, [rect(pane[0], 5, pane[1], 7.4)])
      lights(f, [pane[0], 5, pane[1], 7.4], -0.15, { transom: 6.4 })
    })
    f.at(axis - s * wing.half, 0, 0, 90 * s, () => {
      const L = (z: number) => s * z
      const ends = [L(wing.jetty), L(main.front)].sort((a, b) => a - b)
      const panel = [L(-2.1), L(-5)].sort((a, b) => a - b)
      f.use('roughcast', ochre)
      // Below, this wall closes the court behind the stairs.
      const front = s > 0 ? [ends[0], ends[1] - 0.24 - thick] : [ends[0] + 0.24 + thick, ends[1]]
      wall(f, rect(front[0], 0, front[1], 4), 0, 0.35)
      wall(f, rect(ends[0], 4, ends[1], 8.12), 0, 0.3)
      // A blind panel under its own small cornice.
      f.use('plaster', pale)
      f.box((panel[0] + panel[1]) / 2, 7.36, 0.05, panel[1] - panel[0], 0.13, 0.12, 0.012)
      f.use('wood', 0x8d7f5c)
      f.box(panel[s > 0 ? 1 : 0], 5, 0.003, 0.02, 2.36, 0.008)
    })
  }

  // Boarded ceilings close the lofts, dark floors the rooms upstairs.
  f.use('wood', 0x5b5243)
  for (const y of [cornice.top - 0.06, 7.86]) {
    for (const x of [wing.south, wing.north]) f.box(x, y, -7.4, 2 * wing.half - 0.1, 0.05, 15)
    f.box(0, y, (outer.back + main.front) / 2, 8.6, 0.05, main.front - outer.back - 0.4)
  }

  // Porch at the north corner: a post, two beams with cut brackets, boards above.
  const px = 9.21,
    porch = -4.75
  f.use('roughcast', ochre)
  f.box(px, 0, -0.31, 0.62, 3.2, 0.62, 0.02)
  f.box((4.71 + 9.52) / 2, 3.17, -0.2, 4.81, 0.54, 0.4)
  f.box(9.32, 3.17, (porch - 0.4) / 2, 0.4, 0.54, -porch - 0.4)
  f.use('plaster', pale)
  const cut: P[] = [
    [0, 3.18],
    [0.62, 3.18],
    [0.6, 3.08],
    [0.36, 2.94],
    [0.27, 2.72],
    [0.02, 2.62],
    [0, 2.62],
  ]
  f.at(px - 0.31, 0, -0.2, 0, () =>
    wall(
      f,
      cut.map(([a, b]): P => [-a, b]),
      0.15,
      0.3,
    ),
  )
  f.at(4.71, 0, -0.2, 0, () => wall(f, cut, 0.15, 0.3))
  f.at(9.32, 0, -0.62, 90, () =>
    wall(
      f,
      cut.map(([a, b]): P => [-a, b]),
      0.15,
      0.3,
    ),
  )
  f.at(9.32, 0, porch, 90, () => wall(f, cut, 0.15, 0.3))
  f.use('roughcast', ochre)
  f.box(4.7, 0, (porch - 0.4) / 2, 0.03, 3.5, -porch - 0.4)
  f.use('wood', boards)
  for (let x = 4.75; x < 9.1; x += 0.2) f.box(x + 0.095, 3.52, porch / 2 - 0.2, 0.19, 0.03, -porch - 0.4)
  f.use('plaster', 0xe9e5d8)
  f.box(4.72, 0.62, porch / 2 - 0.1, 0.03, 2.4, 3.6)
  f.use('stone', 0xc9c1ad)
  f.box(7.1, 0, porch / 2, 4.85, 0.03, -porch)
  // Its end shows on the north side, in daylight.
  f.use('roughcast', ochre)
  f.box(9.495, 0, porch - 0.2, 0.05, cornice.foot, 0.4)
  f.at(7.3, 0, porch, 0, () => {
    f.use('roughcast', ochre)
    wall(f, rect(-2.6, 0, 2.17, 3.75), 0, thick, [arch(0, 1.62, 0.73, 1.97, 3.24)])
    greatWindow(f, 0, thick)
  })

  sides(f)
  rooms(f)
  for (const s of [-1, 1]) stair(f, s)

  // The great roof across the back, and the gable of its west side.
  f.at(0, 0, main.z, 90, () =>
    roof(f, broad, -0.02, { round: false, hip: 13.71, face: 6.95, verge: 7.4 }),
  )
  f.at(0, 0, main.z, -90, () =>
    roof(f, broad, -0.02, { round: false, hip: 13.71, face: 6.95, verge: 7.4 }),
  )
  f.at(0, 0, outer.back + 0.1, 180, () => gable(f, outer.back - main.z, false, false))
  turret(f)

  // Rainwater pipe at the south corner. It bends out round the cornice.
  f.use('zinc', 0xa9a893)
  f.tube(
    [
      [-10.12, 8.0, -0.95],
      [-9.93, 7.8, -0.95],
      [-9.9, 7.6, -0.95],
      [-9.9, 4.25, -0.95],
      [-9.97, 4.08, -0.95],
      [-9.97, 3.7, -0.95],
      [-9.7, 3.42, -0.95],
      [-9.66, 3.2, -0.95],
      [-9.66, 0.08, -0.95],
    ],
    0.05,
    10,
  )
  for (const y of [0.5, 1.7, 2.9])
    f.lathe(
      -9.66,
      -0.95,
      [
        [y, 0.05],
        [y, 0.062],
        [y + 0.06, 0.062],
        [y + 0.06, 0.05],
      ],
      12,
    )
  // Rounded evergreens at either side of the ovals and the gate, on dug soil.
  f.use('roughcast', 0x43362a)
  for (const [l, r, d] of [
    [-9.4, -1.7, 1.25],
    [1.75, 4.65, 1.3],
    [4.9, 6.3, 1.05],
  ])
    f.box((l + r) / 2, 0, d / 2, r - l, 0.035, d)
  lamp(f, 0.08, 5.38)
  chair(f, -5.35, 2.05, 205)
  chair(f, 6.35, 2.3, 170)
  return f
}

// South, north and west walls of the ground floor, with the long windows of the plan.
function sides(f: Form) {
  const { south, north, back } = outer
  const run = (length: number, windows: [number, number, number][], foot = 0.36, head = 3.12) => {
    // Along x from 0, facing +z.
    f.use('roughcast', ochre)
    let from = 0
    for (const [a, b, n] of windows) {
      wall(f, rect(from, 0, a, cornice.foot), 0, 0.4)
      f.use('roughcast', ochre)
      wall(f, rect(a, 0, b, foot - 0.1), 0, 0.4)
      wall(f, rect(a, head, b, cornice.foot), 0, 0.4)
      lights(f, [a, foot, b, head], -0.2, { cols: n, transom: 2.4, dim: 0 })
      // Drawn blinds keep the rooms as dark as the plates show them.
      f.use('plaster', 0x77705f)
      f.box((a + b) / 2, foot - 0.05, -0.37, b - a + 0.1, head - foot + 0.1, 0.012)
      f.use('plaster', white)
      f.box((a + b) / 2, foot - 0.1, -0.12, b - a + 0.1, 0.1, 0.44, 0.012)
      f.use('roughcast', ochre)
      from = b
    }
    wall(f, rect(from, 0, length, cornice.foot), 0, 0.4)
    // A low plinth keeps the splashes off the wall.
    f.use('plaster', pale, 0.93)
    f.box(length / 2, 0, 0.015, length, 0.2, 0.06, 0.012)
  }
  f.at(south, 0, back, 90, () =>
    run(-back - 0.4, [
      [1.1, 5.9, 4],
      [7.6, 13.86, 5],
    ]),
  )
  // It starts behind the end of the porch wall.
  f.at(north, 0, porchBack - 0.4, -90, () =>
    run(porchBack - back - 0.4, [
      [0.8, 2.7, 2],
      [4.5, 9, 4],
    ]),
  )
  f.at(north, 0, back, 180, () =>
    run(north - south, [
      [0.8, 3.7, 3],
      [7.5, 11.9, 4],
      [15.4, 18.3, 3],
    ]),
  )
  // Upper storey over the rooms at the back.
  f.use('roughcast', ochre)
  f.at(4.2, 0, back - 0.0, 180, () => {
    wall(f, rect(-0.2, cornice.top, 1.42, 8.12), 0.02, 0.3)
    wall(f, rect(6.98, cornice.top, 8.6, 8.12), 0.02, 0.3)
  })
  for (const s of [-1, 1]) {
    f.use('roughcast', ochre)
    f.at(s < 0 ? wing.south : wing.north, 0, back + 0.02, 180, () => {
      wall(f, rect(-wing.half, cornice.top, wing.half, 8.12), 0, 0.3, [rect(-1.3, 5, 1.3, 7.4)])
      lights(f, [-1.3, 5, 1.3, 7.4], -0.14, { transom: 6.4 })
    })
    // Gable ends of the great roof.
    f.at(s * 6.95, 0, main.z, -90 * s, () => {
      f.use('roughcast', ochre)
      const line: P[] = []
      for (const y of [8.1, 8.4, 9, 10, 11, 12, 13, 13.66]) line.push([half(broad, y) - 0.05, y])
      wall(f, [...line, ...line.map(([x, y]): P => [-x, y]).reverse()], 0, 0.3, [
        rect(-0.8, 9.6, 0.8, 10.7),
      ])
      lights(f, [-0.8, 9.6, 0.8, 10.7], -0.12, { bars: [1, 2], dim: 0.6 })
    })
  }
  f.use('plaster', pale)
  f.box(0, cornice.band, back - 0.02, 8.6, cornice.top - cornice.band, 0.5, 0.012)
}
const porchBack = -4.75

// Court side of the back range, the passage and the three rooms on the ground.
function rooms(f: Form) {
  const { back } = outer
  // Court: gravelled cement, and the wall behind it with the wide way in.
  f.use('stone', 0xcfc7b3)
  f.box(0.08, 0, main.front / 2 - 0.2, 8.55, 0.03, -main.front - 0.3)
  f.at(0, 0, main.front, 0, () => {
    f.use('roughcast', ochre)
    const [l, r] = [-court.door, court.door]
    wall(f, rect(-4.2, 0, l, 4), 0, 0.35)
    wall(f, rect(r, 0, 4.36, 4), 0, 0.35)
    wall(f, rect(l, 2.75, r, 4), 0, 0.35)
    f.use('plaster', pale)
    f.box(0.08, cornice.band, 0.04, 8.55, 0.22, 0.12, 0.012)
    f.use('roughcast', ochre)
    // Doors at the head of the stairs, and a window between them.
    const doors = [rect(-4.0, 4.0, -3.2, 6.1), rect(-1.5, 4.9, 1.5, 7.2), rect(3.3, 4.0, 4.1, 6.1)]
    wall(f, rect(-4.2, 4, -2.4, 8.12), 0, 0.3, [doors[0]])
    wall(f, rect(-2.4, 4, 2.4, 8.12), 0, 0.3, [doors[1]])
    wall(f, rect(2.4, 4, 4.36, 8.12), 0, 0.3, [doors[2]])
    lights(f, [-1.5, 4.9, 1.5, 7.2], -0.15, { transom: 6.3 })
    for (const x of [-3.6, 3.7]) lights(f, [x - 0.4, 4, x + 0.4, 6.1], -0.15, { cols: 1, bars: [1, 3] })
  })
  // The light in here is traced ("House of Alsace" in src/baked/bounceGrid.json), so all paint has
  // its plain tone.
  const ceiling = 3.55
  // Floors and ceilings.
  f.use('wood', 0x86704e)
  for (const [x, w, z, d] of [
    [0, 18.3, -10.6, 8.5],
    [-6.9, 4.72, -3.3, 6.05],
  ]) {
    const n = Math.round(w / 0.16)
    for (let i = 0; i < n; i++) {
      f.paint(0x86704e, f.vary(0.1))
      f.box(x - w / 2 + ((i + 0.5) * w) / n, 0, z, w / n - 0.003, 0.035, d)
    }
    f.use('plaster', 0xe0dbcd)
    f.box(x, ceiling, z, w, 0.06, d)
    f.use('wood', 0x86704e)
  }
  const cream = 0xd8d1bf
  // The south room: its north wall is panelled, as seen through the great window. The
  // panels are pale even through the glass (A45706S), so they keep their true tone.
  f.use('plaster', cream)
  f.box(-9.15, 0, -7.4, 0.03, ceiling, 0.01)
  f.at(-4.6, 0, -0.42, 90, () => panelling(f, -main.front - 0.1))
  // Two tall cupboards stand before the light at the back (A45706S).
  for (const [x, z] of [
    [-8.55, -5.2],
    [-7.1, -6.4],
  ]) {
    f.use('wood', 0x3a2b1d)
    f.box(x, 0, z, 1.15, 2.15, 0.5, 0.012)
    f.box(x, 2.15, z, 1.25, 0.09, 0.58, 0.015)
    for (const s of [-1, 1]) {
      f.box(x + s * 0.28, 0.14, z + 0.255, 0.5, 0.75, 0.02, 0.008)
      f.box(x + s * 0.28, 1.0, z + 0.255, 0.5, 1.05, 0.02, 0.008)
    }
    f.use('metal', 0xbfa865)
    for (const s of [-1, 1]) f.ball(x + s * 0.07, 1.06, z + 0.28, 0.018, 0, [0xbfa865])
  }
  // Dividing walls beside the passage, with the wide openings of the plan.
  f.use('plaster', cream)
  f.box(-4.9, 0, -13.2, 0.18, ceiling, 3.9)
  f.box(4.95, 0, -13.2, 0.18, ceiling, 3.9)
  for (const x of [-2.4, 2.4]) {
    f.box(x, 0, -8.2, 0.5, ceiling, 0.5, 0.015)
    f.use('wood', 0x6b563a)
    f.box(x, 0, -8.2, 0.54, 0.16, 0.54, 0.008)
    f.use('plaster', cream)
  }
  f.box(0, 3.05, -8.2, 9.6, 0.5, 0.42, 0.01)
  // Plain benches under the windows. The show itself was not photographed.
  f.use('wood', 0x7a6440)
  for (const [x, z, w, d] of [
    [0, back + 1, 4, 0.45],
    [-8.75, -11.5, 0.45, 4],
    [8.65, -11.6, 0.45, 4],
  ]) {
    f.box(x, 0.4, z, w, 0.05, d, 0.008)
    for (const s of [-1, 1])
      f.box(
        x + (w > d ? s * (w / 2 - 0.2) : 0),
        0,
        z + (w > d ? 0 : s * (d / 2 - 0.2)),
        w > d ? 0.05 : 0.38,
        0.4,
        w > d ? 0.38 : 0.05,
      )
  }
}
// Cream panels between dark strips. The arched panel with its garland and the picture
// in it can be made out in A48012, but not its subject: only its tones are given.
function panelling(f: Form, length: number) {
  const n = 3,
    w = length / n
  f.use('plaster', 0xe4ded0)
  f.box(-length / 2, 0, -0.03, length, 3.6, 0.06)
  for (let i = 0; i < n; i++) {
    const x = -w * (i + 0.5)
    f.use('wood', 0x6b5e4a)
    f.box(x + w / 2 - 0.04, 0, 0.02, 0.09, 3.55, 0.05)
    f.use('plaster', 0xebe6da)
    f.box(x, 0.82, 0.015, w - 0.2, 0.06, 0.05, 0.01)
    f.box(x, 2.92, 0.015, w - 0.2, 0.06, 0.05, 0.01)
    f.box(x, 3.3, 0.015, w - 0.2, 0.05, 0.05, 0.01)
    const [frame, inside] = [arch(x, 0.62, 1.02, 2.25, 2.78), arch(x, 0.55, 1.09, 2.25, 2.71)]
    rim(f, frame, inside, 0.035, 0.03)
    const [border, picture] = [arch(x, 0.45, 1.19, 2.22, 2.58), arch(x, 0.42, 1.22, 2.22, 2.55)]
    f.use('wood', 0xa08f62)
    rim(f, border, picture, 0.04, 0.03)
    f.use('plaster', 0x98937e)
    f.slab(
      picture.map((p) => [...p]),
      0.012,
      0,
    )
    f.use('leaf', 0x86835f)
    for (const s of [-1, 1])
      for (let k = 0; k < 40; k++) {
        const t = k / 39
        f.leaf(
          [x + s * (0.74 - 0.02 * Math.sin(t * 20)), 1.1 + 1.75 * t, 0.012],
          new Vector3(0, 0.2, 1),
          0.05,
          [0x86835f, 0xa39768, 0xa37b60],
        )
      }
    f.use('plaster', 0xcfc8b6)
    const oval = ellipse(x, 0.42, 0.13, 0.2, 24)
    rim(f, oval, ellipse(x, 0.42, 0.11, 0.18, 24), 0.03, 0.02)
  }
}

// July colours of the beds, read from A45704S and A45706S.
const beds = {
  pink: [0xecb4b6, 0xf3d6d1, 0xe3a0a4, 0xefc6c4, 0xf5e6de],
  scarlet: [0xc0402c, 0xd05a38, 0xb8372a, 0xc94a34],
  yellow: [0xe3b52e, 0xeac648, 0xd9a626],
}
// Red and white pelargoniums, tall and loose, with ivy-leaved ones that trail
// over the board. A45706S and A48013.
const at = (x: number, z: number, turn: number, draw: () => void) => group(x, 0, z, turn, draw)
function windowBox(x: number, y: number, z: number, long: number, seed: number) {
  const r = dice(seed, x)
  const tall: Seedling[] = [],
    trail: Seedling[] = []
  const n = Math.max(3, Math.round(long / 0.21))
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.15 + 0.7 * r()) / n - 0.5) * long
    // Some plants have done better than others.
    const vigour = 0.5 + 0.5 * Math.sin(2.3 * u + seed)
    tall.push({
      x: x + u,
      y: y - 0.03,
      z: z + 0.09 * (r() - 0.5),
      size: 0.72 + 0.16 * r(),
      height: 0.62 + 0.34 * vigour + 0.2 * r(),
      turn: 6.3 * r(),
      tilt: new Vector3(0.5 * (r() - 0.5), 1, 0.1 + 0.3 * r()).normalize(),
      colour: [0xb9402c, 0xc4513a, 0xeee6dc, 0xad3527, 0xb9402c][Math.floor(5 * r())],
    })
    for (let k = 0; k < 2; k++)
      if (r() < 0.45 + 0.4 * vigour)
        trail.push({
          x: x + ((i + r()) / n - 0.5) * long,
          y: y + 0.01 - 0.1 * r() * vigour,
          z: z + 0.1 + 0.05 * r(),
          size: 0.62 + 0.3 * r(),
          height: 0.75 + 0.45 * vigour,
          turn: 6.3 * r(),
          tilt: new Vector3(0.9 * (r() - 0.5), 0.7 - 1.1 * vigour * r(), 1).normalize(),
          colour: [0xe9dfe0, 0xc9604a, 0xe6c3c4][Math.floor(3 * r())],
        })
  }
  // One long shoot hangs out past the end, as at the left of A48013.
  trail.push({
    x: x + 0.52 * long,
    y: y - 0.02,
    z: z + 0.05,
    size: 0.7,
    height: 1.1,
    turn: seed,
    tilt: new Vector3(1, 0.2, 0.35).normalize(),
    colour: 0xe9dfe0,
  })
  grow('pelargonium', tall)
  grow('ivyGeranium', trail)
}
// Everything that grows on and round the house. The flowers are those of July
// (A45704S, A45706S); the creeper, the height of the beds and the long grass are
// those of September (A48012, A48013), when the planting was at its fullest.
export function alsaceGarden() {
  for (const x of [wing.south, wing.north]) {
    windowBox(x, 4.76, 0.4, 3.15, 3 + x)
    windowBox(x, 9.2, 0.38, 1.9, 5 + x)
  }
  for (const s of [-1, 1])
    for (const [x, y] of [
      [2.12, 2.03],
      [2.83, 2.77],
    ])
      windowBox(s * x, y, alsaceStairs.far - 0.13, 0.62, 7 + s + x)
  // Virginia creeper. Strands run up to the brackets, thickest beside the gate.
  for (const [i, [x, w, h]] of (
    [
      [-9.3, 0.34, 2.1],
      [-5.05, 0.44, 3.84],
      [-4.3, 0.26, 3.0],
      [-2.75, 0.3, 3.84],
      [-2.25, 0.36, 3.84],
      [2.1, 0.3, 3.84],
      [2.62, 0.24, 3.84],
      [3.62, 0.2, 2.1],
      [4.08, 0.42, 3.9],
      [4.52, 0.22, 3.84],
    ] as const
  ).entries())
    woodbineWall(x, 0.05, 0.005, w, h, 11 + 7 * i)
  // It has spread over the foot of the wall under the ovals.
  for (const [x, w] of [
    [-3.5, 1.1],
    [3.3, 1.2],
  ])
    woodbineWall(x, 0.1, 0.01, w, 1.05, 90 + x, { full: 0.6 })
  // On the side of the porch.
  at(4.72, 0, 90, () => {
    woodbineWall(0.12, 0.05, 0, 0.16, 1.6, 31)
    woodbineWall(0.75, 0.05, 0, 0.3, 2.6, 32)
  })
  // The pillar: one side covered up to the bracket but for a gap at knee height,
  // the next with a few shoots.
  at(9.27, -0.27, 0, () => {
    woodbineWall(-0.09, 0.05, 0.275, 0.36, 2.75, 41, { bare: [0.3, 0.46] })
    at(0, 0, 90, () => woodbineWall(0.02, 1.35, 0.255, 0.26, 0.85, 42))
    at(0, 0, -90, () => woodbineWall(0.08, 0.05, 0.255, 0.26, 2.2, 43, { bare: [0.3, 0.5] }))
  })
  // Clipped blocks by the wall, and loose shrubs of the same kind before them.
  for (const [i, [x, z, w, d, h]] of (
    [
      [-9.05, 0.42, 0.9, 0.6, 1.25],
      [-4.75, 0.45, 0.84, 0.66, 1.18],
      [-2.12, 0.45, 0.88, 0.66, 1.16],
      [2.25, 0.45, 0.8, 0.64, 1.14],
      [4.75, 0.48, 1.3, 0.7, 1.2],
    ] as const
  ).entries())
    clippedBlock(x, z, w, d, h, 51 + i)
  for (const [x, z, w, d, tall] of [
    [-9.0, 1.0, 1.3, 0.7, 2.2],
    [-4.4, 1.02, 1.3, 0.7, 2.0],
    [-2.25, 1.0, 0.85, 0.6, 1.9],
    [2.45, 1.0, 0.95, 0.6, 2.0],
    [5.4, 1.0, 1.5, 0.72, 2.25],
  ])
    // Two or three domes that run into each other.
    for (const [u, v, k, h] of [
      [-0.24, 0.02, 0.66, 1],
      [0.26, 0.08, 0.6, 0.86],
      [0.02, -0.12, 0.7, 1.12],
    ])
      heap('bigleaf', x + u * w, z + v * d, k * w, 0.95 * d, {
        tall: h * tall * 1.12,
        size: 1.25,
        step: 0.16,
        dome: 0.62,
        power: 2.2,
        lean: 1.1,
        wave: 0.1,
      })
  // Pink pelargoniums under the great window, up to its sill.
  const loose = { power: 7, lean: 0.35, step: 0.185 }
  heap('carpet', -6.7, 0.78, 3.7, 0.5, {
    ...loose,
    y: 0.22,
    tall: 1.35,
    size: 1.2,
    colours: beds.pink,
    dome: 0.12,
  })
  // Scarlet ones with pale leaves beside the gate and beyond it.
  // Behind them a bank of large hanging leaves reaches the sill (A48012).
  heap('bankleaf', -6.7, 0.42, 3.9, 0.6, {
    tall: 1.75,
    size: 1.5,
    step: 0.21,
    dome: 0.2,
    power: 6,
    lean: 0.6,
    wave: 0.14,
  })
  heap('foliage', -6.75, 0.55, 3.6, 0.7, { ...loose, y: 0.02, tall: 1.2, size: 1.2, shade: 0.45 })
  // Leaves close the gap below the flowers, which stand on taller plants.
  for (const [x, w] of [
    [-3.35, 0.95],
    [3.75, 1.25],
  ])
    heap('pallid', x, 0.74, w, 0.42, { ...loose, y: 0.02, tall: 0.95, size: 1.05, shade: 0.35 })
  heap('cream', -3.35, 0.72, 0.95, 0.6, {
    ...loose,
    y: 0.2,
    tall: 1.35,
    size: 1.15,
    colours: beds.scarlet,
    dome: 0.15,
  })
  heap('cream', 3.75, 0.72, 1.25, 0.6, {
    ...loose,
    y: 0.2,
    tall: 1.35,
    size: 1.15,
    colours: [...beds.scarlet, 0xe3b52e],
    dome: 0.15,
  })
  // Before them a low yellow daisy with fine grey leaves, and silver by the gate.
  // Neither kind can be told from the plates.
  heap('greyleaf', -6.75, 1.1, 3.95, 0.5, { tall: 1.45, size: 1.1, step: 0.125, dome: 0.3, lean: 0.8 })
  heap('daisy', -6.75, 1.12, 3.8, 0.3, {
    tall: 0.95,
    size: 0.8,
    step: 0.34,
    colours: beds.yellow,
    dome: 0.1,
    lean: 0.7,
  })
  heap('silver', -3.3, 1.12, 1.2, 0.26, { tall: 1, step: 0.13, dome: 0.3, lean: 0.8 })
  heap('silver', 3.8, 1.1, 1.5, 0.26, { tall: 1, step: 0.13, dome: 0.3, lean: 0.8 })
  // Broad leaves and a few red heads round the foot of the pillar.
  for (const [x, z, w, d] of [
    [9.0, 0.24, 0.95, 0.36],
    [9.62, -0.1, 0.3, 0.7],
  ])
    heap('carpet', x, z, w, d, {
      ...loose,
      step: 0.17,
      tall: 1.3,
      size: 1.2,
      colours: beds.scarlet,
      dome: 0.35,
      lean: 0.8,
    })
  heap('bigleaf', 9.1, 0.2, 0.75, 0.4, {
    tall: 2.1,
    size: 1.2,
    step: 0.15,
    dome: 0.55,
    power: 2.4,
    lean: 0.9,
  })
  // Strips of turf that end in a curve beside the path.
  const strips: [string, [number, number][], [number, number][]][] = [
    [
      'alsace-south',
      [
        [-9.5, 1.1],
        [-5, 1.14],
        [-3.2, 1.2],
        [-2.0, 0.95],
      ],
      [
        [-1.75, 1.1],
        [-1.9, 1.55],
        [-2.6, 1.95],
        [-4, 1.95],
        [-6, 1.75],
        [-9.5, 1.7],
      ],
    ],
    [
      'alsace-north',
      [
        [1.95, 0.75],
        [3, 1.05],
        [4.3, 1.1],
        [6.2, 1.0],
        [6.7, 0.45],
      ],
      [
        [6.95, 0.75],
        [6.5, 1.55],
        [4.4, 2.05],
        [2.7, 1.8],
        [1.9, 1.15],
      ],
    ],
    [
      'alsace-pillar',
      [
        [9.95, 0.1],
        [8.5, 0.1],
      ],
      [
        [8.25, 0.35],
        [8.55, 0.85],
        [9.4, 1.0],
        [10.0, 0.6],
      ],
    ],
  ]
  for (const [key, inner, outer] of strips) {
    grassPlot(key, [...inner, ...outer], () => 0.055)
    shaggyRim(outer, 0.05)
  }
}
