import { Shape, Path } from 'three'
import { Finish, type Mass } from './mass.ts'
import { ionic, vase } from './orders.ts'
import { fill, inset, type Ring } from './paris.ts'

const stone = 0x968f83,
  pale = 0xa09a8d,
  slate = 0x4b4e52,
  lead = 0x686963,
  glazing = 0x8f938f

// Outline and garden court from IGN BD TOPO. Roofs and court from
// photograph A-144_0025 (IGN, 24 May 1925). Heights above the cornice are
// read against the surveyed 21.3 m of the wings.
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
const cornice = 16.2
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
) {
  const n = a.x.length
  let u = 0
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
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
// A curved roof on a rounded square plan.
function cap(
  m: Mass,
  x: number,
  z: number,
  wide: number,
  deep: number,
  rows: [number, number][],
  power: number,
) {
  const n = 64
  const at = (row: number, k: number) => {
    const a = (k / n) * 2 * Math.PI
    const c = Math.cos(a),
      s = Math.sin(a)
    const r =
      rows[row][0] / Math.pow(Math.pow(Math.abs(c), power) + Math.pow(Math.abs(s), power), 1 / power)
    return [x + (r * c * wide) / 2, rows[row][1], z + (r * s * deep) / 2] as const
  }
  let run = 0
  for (let i = 1; i < rows.length; i++) {
    const metal = i === 1 || i >= rows.length - 2
    const rise = Math.hypot(((rows[i][0] - rows[i - 1][0]) * wide) / 2, rows[i][1] - rows[i - 1][1])
    const corner = (row: number, k: number) => {
      const p = at(row, k),
        a = at(row, k - 1),
        b = at(row, k + 1)
      // Slope across the courses, taken over both neighbours on the slates.
      const low = metal ? i - 1 : Math.max(1, row - 1),
        high = metal ? i : Math.min(rows.length - 3, row + 1)
      const inward = ((rows[low][0] - rows[high][0]) * (wide + deep)) / 4,
        up = rows[high][1] - rows[low][1]
      const tx = b[0] - a[0],
        tz = b[2] - a[2],
        l = Math.hypot(tx, tz) || 1
      const q = Math.hypot(up, inward) || 1
      return m.vertex(
        p[0],
        p[1],
        p[2],
        ((tz / l) * up) / q,
        inward / q,
        ((-tx / l) * up) / q,
        (k / n) * 2 * (wide + deep),
        run + (row === i ? rise : 0),
        metal ? lead : slate,
        metal ? Finish.lead : Finish.slate,
      )
    }
    for (let k = 0; k < n; k++)
      m.face(corner(i - 1, k + 1), corner(i - 1, k), corner(i, k), corner(i, k + 1))
    run += rise
  }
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
  wall(m, off(-0.35), 0, off(-0.3), 1.6, stone)
  // The colonnade draws its own tall windows, so the wall behind it is plain.
  wall(m, O, 1.6, O, cornice - 1.4, stone, (x, z) =>
    x < 48 && z > -315 && z < -221 ? Finish.stone : Finish.facade,
  )
  wall(m, O, cornice - 1.4, off(-0.12), cornice - 1.4, pale)
  wall(m, off(-0.12), cornice - 1.4, off(-0.12), cornice - 0.5, pale)
  wall(m, off(-0.12), cornice - 0.5, off(-0.85), cornice - 0.2, pale)
  wall(m, off(-0.85), cornice - 0.2, off(-0.85), cornice, pale)
  wall(m, off(-0.85), cornice, off(-0.05), cornice + 0.05, lead, Finish.lead)
  // Balustrade, solid at this distance, with a coping.
  wall(m, off(0), cornice, off(0), cornice + 1.15, stone)
  wall(m, off(0), cornice + 1.15, off(0.4), cornice + 1.15, pale)
  wall(m, off(0.4), cornice + 1.15, off(0.4), cornice, stone)

  // Garden front: a half ring of paired columns before a taller wall.
  const front = arc(reach - 6),
    back = arc(reach)
  const chord = (from: [number, number][]) => ring(from)
  const deck = [off(0.3), chord(back)]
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
  for (const [from, to] of [
    [-222, -257],
    [-315, -280],
  ])
    ridge(
      m,
      [
        [55, from],
        [55, to],
      ],
      6.6,
      cornice + 0.3,
      5.2,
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
  // Corner pavilions: long domes with a flat crown on the avenue, and round
  // domes under small lanterns behind. CNAM-II-10 and A73765X show the crown's
  // cornice, its cresting between two spiked finials, and stone dormers.
  for (const z of [-211.4, -324.4]) {
    cap(
      m,
      55,
      z,
      21,
      15,
      [
        [1.02, cornice + 0.6],
        [1, cornice + 1.4],
        [0.985, 18.6],
        [0.95, 19.9],
        [0.89, 21.2],
        [0.8, 22.4],
        [0.69, 23.4],
        [0.58, 24.1],
        [0.62, 24.3],
        [0.62, 24.8],
      ],
      4,
    )
    m.box(55, 24.55, z, 12.2, 0.3, 8.6, lead, Finish.lead)
    for (const s of [-1, 1]) {
      m.box(55, 25.55, z + s * 4, 11.4, 0.12, 0.14, lead, Finish.lead)
      m.box(55 + s * 5.7, 25.55, z, 0.14, 0.12, 8, lead, Finish.lead)
      for (let i = 0; i < 19; i++)
        m.box(49.6 + i * 0.6, 24.8, z + s * 4, 0.16, i % 3 ? 0.8 : 1.15, 0.12, lead, Finish.lead)
      for (let i = 1; i < 13; i++)
        m.box(55 + s * 5.7, 24.8, z - 4 + i * 0.61, 0.12, i % 3 ? 0.8 : 1.15, 0.16, lead, Finish.lead)
      m.turned(
        55 + s * 5,
        z,
        [
          [0.75, 24.8],
          [0.6, 25.5],
          [0.36, 25.8],
          [0.62, 26.3],
          [0.66, 26.7],
          [0.28, 27.2],
          [0.42, 27.5],
          [0.16, 27.8],
          [0.24, 28.2],
          [0.08, 28.6],
          [0.03, 30],
        ],
        10,
        lead,
        Finish.lead,
      )
    }
    // A dormer in the middle of each side: an oval light in a carved frame.
    for (const [turn, reachOut] of [
      [0, 7.5],
      [180, 7.5],
      [90, 10.5],
      [-90, 10.5],
    ] as const)
      m.at(55, 0, z, turn, () => {
        const face = new Shape()
        face.moveTo(-1.9, 17.2)
        face.lineTo(1.9, 17.2)
        face.lineTo(1.6, 20.6)
        face.absarc(0, 20.6, 1.6, 0, Math.PI, false)
        const eye = new Path()
        eye.absellipse(0, 20, 0.75, 1.05, 0, 2 * Math.PI, true, 0)
        face.holes.push(eye)
        m.slab(face, reachOut - 0.9, 2.4, pale, Finish.stone, 14)
        m.box(0, 18.9, reachOut - 0.6, 1.6, 2.2, 0.2, 0x20262a, Finish.window)
        m.box(0, 17.2, reachOut + 0.1, 4.6, 0.7, 0.9, stone)
        for (const s of [-1, 1]) {
          m.turned(
            s * 2.1,
            reachOut,
            [
              [0.55, 17.9],
              [0.62, 18.6],
              [0.4, 19.4],
              [0.25, 20.2],
              [0.05, 20.8],
            ],
            8,
            stone,
          )
        }
        m.turned(
          0,
          reachOut + 0.1,
          [
            [0.7, 21.9],
            [0.55, 22.5],
            [0.2, 22.9],
            [0.05, 23.3],
          ],
          8,
          stone,
        )
      })
    for (let i = 0; i < 8; i++) {
      const t = (i / 8) * 2 * Math.PI + 0.39
      vase(m, 55 + 10.6 * Math.cos(t), cornice + 1.1, z + 7.2 * Math.sin(t), 0.62)
    }
  }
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

  // The avenue front. Columns stand before tall windows between the pavilions.
  for (const [from, to] of [
    [-222.5, -256],
    [-314, -280],
  ]) {
    const bays = 7,
      size = (to - from) / bays
    m.box(45, 0, (from + to) / 2, 2.4, 4.4, Math.abs(to - from), stone)
    m.box(45.1, 4.4, (from + to) / 2, 0.3, 0.4, Math.abs(to - from), pale)
    m.box(45, cornice - 3, (from + to) / 2, 2.2, 1.9, Math.abs(to - from), pale)
    for (let i = 0; i <= bays; i++) {
      const z = from + size * i
      ionic(m, 44.7, 4.6, z, 0.56, cornice - 7.6)
      vase(m, 44.5, cornice + 1.1, z, 0.6)
      if (i === bays) continue
      m.box(45.85, 5.4, z + size / 2, 0.2, 7, 2.5, 0x20262a, Finish.window)
      m.box(43.75, 1.3, z + size / 2, 0.12, 2, 1.7, 0x20262a, Finish.window)
    }
  }
  // The porch: a broad arch under a curved gable, up a flight of steps.
  m.at(44.4, 0, -268, 90, () => {
    const gate = new Shape()
    gate.moveTo(-10.4, 0)
    gate.lineTo(10.4, 0)
    gate.lineTo(10.4, 16)
    gate.absarc(0, 11.6, 9.2, 0.5, Math.PI - 0.5, false)
    gate.lineTo(-10.4, 16)
    const mouth = new Path()
    mouth.moveTo(-5.1, 2.2)
    mouth.absarc(0, 10.3, 5.1, Math.PI, 0, true)
    mouth.lineTo(5.1, 2.2)
    gate.holes.push(mouth)
    m.slab(gate, 1.2, 5.4, stone, Finish.stone, 16)
    const rim = (inner: number, outer: number, z: number) => {
      const s = new Shape()
      s.absarc(0, 10.3, outer, 0, Math.PI, false)
      s.absarc(0, 10.3, inner, Math.PI, 0, true)
      m.slab(s, z, 0.5, pale, Finish.stone, 16)
    }
    rim(5.1, 5.9, 4.1)
    rim(6.8, 7.3, 4)
    m.box(0, 2.2, -1.2, 10.4, 13, 0.3, 0x5b5142)
    m.box(0, 2.2, -0.9, 4.6, 7.4, 0.3, 0x7a6330, Finish.gilt)
    for (let i = 0; i < 12; i++) m.box(0, 0, 8.6 - i * 0.42, 13.5 - i * 0.12, 0.19 * (i + 1), 0.9, pale)
    for (const s of [-1, 1]) {
      // In pc-esplanade-gate, taken from these steps, the block ends 6.5 m out
      // and its seated group is under 2 m high. The figure only holds the place.
      m.box(s * 8, 0, 4.55, 3.4, 3.3, 3.9, stone)
      m.figure(s * 8, 3.3, 5.1, 1.9, pale)
      m.column(s * 6.6, 3.4, 4.3, 0.55, 8.4, pale, 10)
      m.column(s * 9.3, 3.4, 4.3, 0.55, 8.4, pale, 10)
    }
  })
}
