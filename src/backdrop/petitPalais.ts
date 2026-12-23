import { Finish, type Mass } from './mass.ts'
import { vase } from './orders.ts'
import { level, pavilion, site, slopes } from '../petit/plan.ts'
import { dome, drum } from '../petit/sides.ts'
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
// src/petit, and so are the sides and the back. This file adds the roofs and
// the garden.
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
export function flat(m: Mass, rings: Ring[], y: number, color: number, finish: Finish, down = false) {
  const ids = rings.flatMap((r) =>
    Array.from(r.x, (x, i) => m.vertex(x, y, r.z[i], 0, down ? -1 : 1, 0, r.z[i], x, color, finish)),
  )
  const at = rings.flatMap((r) => Array.from(r.x, (x, i) => [x, r.z[i]]))
  for (const [a, b, c] of fill(rings)) {
    const turn =
      (at[b][0] - at[a][0]) * (at[c][1] - at[a][1]) - (at[b][1] - at[a][1]) * (at[c][0] - at[a][0])
    if (turn > 0 !== down) m.triangle(ids[a], ids[c], ids[b])
    else m.triangle(ids[a], ids[b], ids[c])
  }
}
// A ridged roof along a line of corners, mitred at each turn, on a low curb.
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
      const curb = (p: [number, number, number], q: [number, number, number]) =>
        m.quad([p[0], cornice + 0.1, p[2]], [q[0], cornice + 0.1, q[2]], q, p, lead, Finish.lead)
      curb(low(a), low(b))
      if (i === 1 && s > 0) {
        const other: [number, number, number] = [line[0][0] - side[0][0], y, line[0][1] - side[0][1]]
        m.quad(other, low(0), top(0), top(0), color, finish)
        curb(other, low(0))
      }
      if (i === n - 1 && s > 0) {
        const other: [number, number, number] = [line[i][0] - side[i][0], y, line[i][1] - side[i][1]]
        m.quad(low(i), other, top(i), top(i), color, finish)
        curb(low(i), other)
      }
    }
}
// Four curved slopes of slate. Their lead work is in petit/crowns.ts.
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
      m.face(
        corner(p, i - 1, -1, up),
        corner(p, i - 1, 1, up),
        corner(q, i, 1, up + step),
        corner(q, i, -1, up + step),
      )
    }
    up += step
  }
  // The platform under the cresting.
  const [a, b, y] = slopes[rows - 1]
  m.quad([x - a, y, z + b], [x + a, y, z + b], [x + a, y, z - b], [x - a, y, z - b], lead, Finish.lead)
}

export function petitPalais(m: Mass) {
  // `inset` works on outlines that run the way of the surveyed houses.
  // The other way round, every wall would turn its back to the street.
  const area = outline.reduce((sum, [x, z], i) => {
    const [a, b] = outline[(i + 1) % outline.length]
    return sum + x * b - a * z
  }, 0)
  const O = ring(area > 0 ? outline : reversed(outline))
  // Garden front: a half ring of paired columns before a taller wall.
  const front = arc(reach - 6),
    back = arc(reach)
  const chord = (from: [number, number][]) => ring(from)
  // The roof steps back only to the parapet of the front.
  const edge = inset(O, (i) => (fronted(O.x[i], O.x[(i + 1) % O.x.length]) ? 1 : 0.3))
  const deck = [edge, chord(back)]
  flat(m, deck, cornice + 0.1, lead, Finish.lead)
  // Ceiling and back wall of the front wing, so no light comes through behind
  // the windows and the gate of src/petit.
  flat(m, deck, cornice + 0.1, stone, Finish.stone, true)
  const inner = [
    [66.9, -328.2],
    [65.6, -324],
    [65.6, -212],
    [66.4, -207.6],
  ]
  for (let i = 1; i < inner.length; i++) {
    const [[x0, z0], [x1, z1]] = [inner[i - 1], inner[i]]
    m.quad([x0, 0, z0], [x1, 0, z1], [x1, cornice + 0.1, z1], [x0, cornice + 0.1, z0], stone)
  }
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
    // Coping and back of the parapet, seen over the roofs from the air.
    const thick = (v: number[]) => [
      centre[0] + ((v[0] - centre[0]) * (reach + 0.4)) / reach,
      centre[1] + ((v[1] - centre[1]) * (reach + 0.4)) / reach,
    ]
    const [R, S] = [thick(P), thick(Q)]
    const top = cornice + 1.1
    m.quad([P[0], top, P[1]], [Q[0], top, Q[1]], [S[0], top, S[1]], [R[0], top, R[1]], pale)
    face(S, R, cornice + 0.1, top, stone)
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
  // Slates of the round corners. Their lead work is in petit/sides.ts.
  for (const q of [-1, 1])
    m.turned(
      drum.x,
      site.z + q * drum.z,
      dome.map(([y, r]) => [r, y]),
      48,
      slate,
      Finish.slate,
    )
  // Chimney stacks behind the balustrade of the back, two by the garden door
  // and one by each round corner (A-144_0025).
  for (const z of [-6.7, 6.7, -28, 28]) stack(m, 123.6, site.z + z)
}
function stack(m: Mass, x: number, z: number) {
  const box = (w: number, d: number, y0: number, y1: number, color: number) => {
    const at = (i: number, y: number): [number, number, number] => [
      x + (i === 1 || i === 2 ? w : -w),
      y,
      z + (i > 1 ? -d : d),
    ]
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      m.quad(at(i, y0), at(j, y0), at(j, y1), at(i, y1), color)
    }
    m.quad(at(0, y1), at(1, y1), at(2, y1), at(3, y1), color)
  }
  box(0.62, 1.15, cornice, 21.3, stone)
  box(0.9, 1.45, 21.3, 21.6, pale)
  box(0.62, 1.15, 21.6, 22, pale)
}
