import { Finish, type Mass } from './mass.ts'
import { vase } from './orders.ts'
import { level, pavilion, site } from '../petit/plan.ts'
import { fill, inset, type Ring } from './paris.ts'

const stone = 0x968f83,
  pale = 0xa09a8d,
  slate = 0x4b4e52,
  lead = 0x686963,
  glazing = 0x8f938f

// Outline and garden court from IGN BD TOPO. Roofs and court from
// photograph A-144_0025 (IGN, 24 May 1925). Heights above the cornice are
// taken from the architect's album and the laser survey, see
// research/petit-palais.md.
const outline: [number, number][] = [
  [55.2, -202.7],
  [61, -203.6],
  [66.4, -205.8],
  [66.4, -207.6],
  [117.8, -227.6],
  [123.5, -226.9],
  [127.6, -229.7],
  [129.1, -233.9],
  [126.4, -240.1],
  [126.6, -295.4],
  [129.8, -301.8],
  [128.5, -306],
  [125.8, -308.4],
  [122.1, -309.2],
  [118.1, -307.8],
  [66.9, -328.2],
  [67, -330],
  [61.6, -332.2],
  [55.9, -333.1],
  [49.6, -332.2],
  [44.5, -330.1],
  [43.7, -328.3],
  [43.7, -317.5],
  [46.4, -315.6],
  [46, -220.4],
  [43.2, -218.7],
  [43.2, -207.8],
  [44, -205.9],
  [49.4, -203.6],
]
// The avenue front with its pavilions and porch is built stone by stone in
// src/petit. This file adds the roofs, the other sides and the garden.
const cornice = level.cornice
const fronted = (x0: number, x1: number) => x0 < 67.1 && x1 < 67.1
// The half circle of the garden, open towards the entrance wing.
const centre = [65, -268] as const
const reach = 33
const arc = (radius: number, steps = 26): [number, number][] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((i / steps - 0.5) * Math.PI * 176) / 180
    return [centre[0] + radius * Math.cos(a), centre[1] + 0.86 * radius * Math.sin(a)]
  })
export const ring = (points: [number, number][]): Ring => ({
  x: Float32Array.from(points, (p) => p[0]),
  z: Float32Array.from(points, (p) => p[1]),
  side: new Uint16Array(points.length),
})
const reversed = (points: [number, number][]) => [...points].reverse()

// A wall between two outlines that share their corners.
export function wall(
  m: Mass,
  a: Ring,
  y0: number,
  b: Ring,
  y1: number,
  color: number,
  finish: Finish | ((x: number, z: number) => Finish) = Finish.stone,
  skip?: (x0: number, x1: number) => boolean,
) {
  const n = a.x.length
  let u = 0
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    if (skip?.(a.x[i], a.x[j])) continue
    m.quad(
      [a.x[j], y0, a.z[j]],
      [a.x[i], y0, a.z[i]],
      [b.x[i], y1, b.z[i]],
      [b.x[j], y1, b.z[j]],
      color,
      typeof finish === 'number' ? finish : finish((a.x[i] + a.x[j]) / 2, (a.z[i] + a.z[j]) / 2),
      u,
      y0,
    )
    u += Math.hypot(a.x[j] - a.x[i], a.z[j] - a.z[i])
  }
}
export function flat(m: Mass, rings: Ring[], y: number, color: number, finish: Finish) {
  const ids = rings.flatMap((r) =>
    Array.from(r.x, (x, i) => m.vertex(x, y, r.z[i], 0, 1, 0, r.z[i], x, color, finish)),
  )
  const at = rings.flatMap((r) => Array.from(r.x, (x, i) => [x, r.z[i]]))
  for (const [a, b, c] of fill(rings)) {
    const turn =
      (at[b][0] - at[a][0]) * (at[c][1] - at[a][1]) - (at[b][1] - at[a][1]) * (at[c][0] - at[a][0])
    if (turn > 0) m.triangle(ids[a], ids[c], ids[b])
    else m.triangle(ids[a], ids[b], ids[c])
  }
}
// A ridged roof along a line of corners, mitred at each turn.
function ridge(
  m: Mass,
  line: [number, number][],
  half: number,
  y: number,
  rise: number,
  finish: Finish,
  color: number,
) {
  const n = line.length
  const side = line.map(([x, z], i) => {
    const [ax, az] = line[Math.max(0, i - 1)],
      [bx, bz] = line[Math.min(n - 1, i + 1)]
    const unit = (p: number, q: number) => {
      const l = Math.hypot(p, q) || 1
      return [p / l, q / l]
    }
    const [px, pz] = unit(i ? x - ax : bx - x, i ? z - az : bz - z),
      [qx, qz] = unit(i < n - 1 ? bx - x : x - ax, i < n - 1 ? bz - z : z - az)
    const [tx, tz] = unit(px + qx, pz + qz)
    const long = half / Math.max(0.5, tx * px + tz * pz)
    return [-tz * long, tx * long] as const
  })
  for (let i = 1; i < n; i++)
    for (const s of [-1, 1]) {
      const low = (k: number): [number, number, number] => [
        line[k][0] + s * side[k][0],
        y,
        line[k][1] + s * side[k][1],
      ]
      // Hip the free ends.
      const top = (k: number): [number, number, number] => {
        const o = k === 0 ? 1 : k === n - 1 ? n - 2 : k
        const l = Math.hypot(line[o][0] - line[k][0], line[o][1] - line[k][1]) || 1
        const pull = o === k ? 0 : half * 0.55
        return [
          line[k][0] + ((line[o][0] - line[k][0]) / l) * pull,
          y + rise,
          line[k][1] + ((line[o][1] - line[k][1]) / l) * pull,
        ]
      }
      const [a, b] = s > 0 ? [i - 1, i] : [i, i - 1]
      m.quad(low(a), low(b), top(b), top(a), color, finish)
      if (i === 1 && s > 0) {
        const other: [number, number, number] = [line[0][0] - side[0][0], y, line[0][1] - side[0][1]]
        m.quad(other, low(0), top(0), top(0), color, finish)
      }
      if (i === n - 1 && s > 0) {
        const other: [number, number, number] = [line[i][0] - side[i][0], y, line[i][1] - side[i][1]]
        m.quad(low(i), other, top(i), top(i), color, finish)
      }
    }
}
// Four curved slopes of slate meeting at ribs, under a lead platform.
// Rows are [half across, half along the front, height].
const slopes: [number, number, number][] = [
  [10, 7.0, 18.2],
  [9.95, 7.0, 20.6],
  [9.6, 6.92, 22.4],
  [9.05, 6.6, 24.1],
  [8.1, 5.85, 25.6],
  [7, 4.8, 26.8],
  [6, 3.8, 27.5],
  [5.5, 3.25, 27.75],
]
function longDome(m: Mass, x: number, z: number) {
  const rows = slopes.length
  const slope = (across: boolean, i: number) => {
    const k = across ? 0 : 1
    const [a, b] = [slopes[Math.max(0, i - 1)], slopes[Math.min(rows - 1, i + 1)]]
    const [run, rise] = [a[k] - b[k], b[2] - a[2]]
    const l = Math.hypot(run, rise)
    return [rise / l, run / l]
  }
  let up = 0
  for (let i = 1; i < rows; i++) {
    const [p, q] = [slopes[i - 1], slopes[i]]
    const step = Math.hypot(p[1] - q[1], q[2] - p[2])
    for (let e = 0; e < 4; e++) {
      const across = e % 2 === 0
      const s = e < 2 ? 1 : -1
      const corner = (row: [number, number, number], j: number, side: number, v: number) => {
        const [out, h] = slope(across, j)
        // Faces across look along x, the others along z.
        const px = across ? s * row[0] : s * side * row[0]
        const pz = across ? -s * side * row[1] : s * row[1]
        return m.vertex(
          x + px,
          row[2],
          z + pz,
          across ? s * out : 0,
          h,
          across ? 0 : s * out,
          side * (across ? row[1] : row[0]),
          v,
          slate,
          Finish.slate,
        )
      }
      m.face(corner(p, i - 1, -1, up), corner(p, i - 1, 1, up), corner(q, i, 1, up + step), corner(q, i, -1, up + step))
    }
    // Lead ribs hung with garlands down the four hips.
    for (const s of [-1, 1])
      for (const t of [-1, 1])
        for (let k = 0; k < 7; k++) {
          const w = k / 7
          const [a, b, c] = [0, 1, 2].map((n) => p[n] + (q[n] - p[n]) * w)
          m.box(x + s * (a - 0.1), c - 0.12, z + t * (b - 0.1), 0.62, 0.3, 0.62, lead, Finish.lead)
          m.box(x + s * (a - 0.4), c, z + t * (b + 0.02), 0.24, 0.3, 0.24, lead, Finish.lead)
          m.box(x + s * (a + 0.02), c, z + t * (b - 0.4), 0.24, 0.3, 0.24, lead, Finish.lead)
        }
    up += step
  }
  const [a, b, y] = slopes[rows - 1]
  m.box(x, y - 0.05, z, 2 * a + 0.5, 0.3, 2 * b + 0.5, lead, Finish.lead)
  m.box(x, y + 0.25, z, 2 * a - 0.3, 0.75, 2 * b - 0.4, lead, Finish.lead)
  m.box(x, y + 1, z, 2 * a + 0.4, 0.16, 2 * b + 0.2, lead, Finish.lead)
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      // Rolled ends of the cresting.
      for (let k = 0; k < 9; k++) {
        const w = (k / 8) * 1.7 * Math.PI
        const r = 0.5 * (1 - 0.055 * k)
        m.box(x + s * (a + 0.05), y + 1.05 + r * Math.sin(w), z + t * (b - 0.1 + r * Math.cos(w)), 0.5, 0.17, 0.17, lead, Finish.lead)
      }
    }
  for (const s of [-1, 1]) {
    const c = x + s * (a - 1)
    m.box(c, y + 1.1, z, 1.1, 0.7, 1.1, lead, Finish.lead)
    for (const t of [0, 1, 2, 3])
      m.at(c, y + 1.4, z, t * 90, () => {
        for (let k = 0; k < 8; k++) {
          const w = (k / 7) * 1.6 * Math.PI
          m.box(0, 0.42 * Math.sin(w) * (1 - k * 0.06), 0.95 + 0.4 * Math.cos(w) * (1 - k * 0.06), 0.2, 0.14, 0.16, lead, Finish.lead)
        }
      })
    m.turned(
      c,
      z,
      (
        [
          [0.55, 1.8],
          [0.3, 2.05],
          [0.24, 2.4],
          [0.62, 2.75],
          [0.66, 2.95],
          [0.3, 3.15],
          [0.22, 3.4],
          [0.42, 3.65],
          [0.5, 4.0],
          [0.2, 4.35],
          [0.28, 4.6],
          [0.1, 4.8],
          [0.17, 5.05],
          [0.05, 5.25],
          [0.02, 6.1],
        ] as [number, number][]
      ).map(([r, h]) => [r, y + h - 0.4]),
      12,
      lead,
      Finish.lead,
    )
  }
  // An oval light in a wreath on each slope.
  for (const [turn, out, h] of [
    [90, 8.6, 24.9],
    [-90, 8.6, 24.9],
    [0, 6.25, 24.9],
    [180, 6.25, 24.9],
  ])
    m.at(x, 0, z, turn, () => {
      for (let k = 0; k < 18; k++) {
        const w = (k / 18) * 2 * Math.PI
        m.box(0.62 * Math.cos(w), h + 0.82 * Math.sin(w), out + 0.1, 0.27, 0.27, 0.6, lead, Finish.lead)
      }
      m.box(0, h - 0.65, out - 0.05, 0.95, 1.4, 0.3, 0x15181a, Finish.window)
      m.box(0, h + 0.85, out + 0.15, 0.5, 0.45, 0.6, lead, Finish.lead)
      m.box(0, h - 1.5, out + 0.35, 0.3, 0.6, 0.35, lead, Finish.lead)
    })
}

export function petitPalais(m: Mass) {
  // `inset` works on outlines that run the way of the surveyed houses.
  // The other way round, every wall would turn its back to the street.
  const area = outline.reduce((sum, [x, z], i) => {
    const [a, b] = outline[(i + 1) % outline.length]
    return sum + x * b - a * z
  }, 0)
  const O = ring(area > 0 ? outline : reversed(outline))
  const off = (by: number) => inset(O, () => by)
  const side = (a: Ring, y0: number, b: Ring, y1: number, color: number, finish = Finish.stone) =>
    wall(m, a, y0, b, y1, color, finish, fronted)
  side(off(-0.35), 0, off(-0.3), 1.6, stone)
  side(O, 1.6, O, cornice - 1.4, stone, Finish.facade)
  side(O, cornice - 1.4, off(-0.12), cornice - 1.4, pale)
  side(off(-0.12), cornice - 1.4, off(-0.12), cornice - 0.5, pale)
  side(off(-0.12), cornice - 0.5, off(-0.85), cornice - 0.2, pale)
  side(off(-0.85), cornice - 0.2, off(-0.85), cornice, pale)
  side(off(-0.85), cornice, off(-0.05), cornice + 0.05, lead, Finish.lead)
  // Balustrade, solid at this distance, with a coping.
  side(off(0), cornice, off(0), level.coping, stone)
  side(off(0), level.coping, off(0.4), level.coping, pale)
  side(off(0.4), level.coping, off(0.4), cornice, stone)

  // Garden front: a half ring of paired columns before a taller wall.
  const front = arc(reach - 6),
    back = arc(reach)
  const chord = (from: [number, number][]) => ring(from)
  const deck = [off(1.6), chord(back)]
  flat(m, deck, cornice + 0.1, lead, Finish.lead)
  for (let i = 1; i < front.length; i++) {
    const p = front[i - 1],
      q = front[i],
      P = back[i - 1],
      Q = back[i]
    const face = (
      a: number[],
      b: number[],
      y0: number,
      y1: number,
      color: number,
      finish = Finish.stone,
    ) =>
      m.quad(
        [a[0], y0, a[1]],
        [b[0], y0, b[1]],
        [b[0], y1, b[1]],
        [a[0], y1, a[1]],
        color,
        finish,
        i * 3.3,
        y0,
      )
    // Facing the centre of the court.
    face(P, Q, 0, 9.6, 0x8b7f6c)
    face(P, Q, 9.6, cornice + 1.1, stone)
    face(p, q, 7.4, 9.2, pale)
    face(p, q, 0, 0.7, pale)
    m.quad([p[0], 0.7, p[1]], [q[0], 0.7, q[1]], [Q[0], 0.7, Q[1]], [P[0], 0.7, P[1]], pale)
    m.quad(
      [p[0], 9.2, p[1]],
      [q[0], 9.2, q[1]],
      [Q[0], 10.8, Q[1]],
      [P[0], 10.8, P[1]],
      lead,
      Finish.lead,
    )
    for (const t of [0.22, 0.44])
      m.column(p[0] + (q[0] - p[0]) * t, 0.7, p[1] + (q[1] - p[1]) * t, 0.3, 6.7, pale, 7)
    // Urns and coping on the wall above.
    if (i % 2)
      m.turned(
        Q[0],
        Q[1],
        [
          [0.3, cornice + 1.1],
          [0.45, cornice + 1.7],
          [0.1, cornice + 2.2],
        ],
        6,
        pale,
      )
  }
  // The entrance wing closes the court.
  const [a, b] = [back[0], back.at(-1)!]
  m.quad(
    [a[0], 0, a[1]],
    [b[0], 0, b[1]],
    [b[0], cornice + 1.1, b[1]],
    [a[0], cornice + 1.1, a[1]],
    stone,
    Finish.facade,
  )
  m.quad(
    [b[0], 0, b[1]],
    [a[0], 0, a[1]],
    [a[0], cornice + 1.1, a[1]],
    [b[0], cornice + 1.1, b[1]],
    stone,
    Finish.facade,
  )

  // Slate ridges along the avenue. Glazed galleries round the other sides.
  for (const q of [-1, 1])
    ridge(
      m,
      [
        [site.x - 0.2, site.z + q * 10],
        [site.x - 0.2, site.z + q * 48.5],
      ],
      7.2,
      level.parapet + 0.1,
      3.1,
      Finish.slate,
      slate,
    )
  ridge(
    m,
    [
      [68, -217.5],
      [111.5, -235],
      [116, -252],
      [116, -285],
      [111.5, -300.5],
      [68, -318],
    ],
    6.2,
    cornice + 0.3,
    4.4,
    Finish.glassRoof,
    glazing,
  )
  // Long domes with a flat crown over the corner pavilions, cresting rolled at
  // the ends and two spiked finials (album images 34, 36 and 39).
  for (const q of [-1, 1]) longDome(m, site.x, site.z + q * pavilion.axis)
  for (const z of [-233.5, -302.6]) {
    m.turned(
      122.6,
      z,
      [
        [6.7, cornice],
        [6.7, cornice + 1.2],
      ],
      20,
      pale,
    )
    m.turned(
      122.6,
      z,
      [
        [6.2, cornice + 0.8],
        [6, 18.8],
        [5.2, 20.7],
        [3.7, 22.3],
        [1.7, 23.3],
      ],
      24,
      slate,
      Finish.slate,
    )
    m.turned(
      122.6,
      z,
      [
        [1.8, 23.2],
        [1.8, 24],
        [1.2, 24.4],
        [1.1, 25.6],
        [0.5, 26.4],
        [0.08, 28],
      ],
      10,
      lead,
      Finish.lead,
    )
  }
}
