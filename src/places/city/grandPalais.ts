import { Finish, Mass } from './mass.ts'
import {
  arc as bow,
  lift,
  middle,
  outline,
  pale,
  type Point,
  stone,
  walls,
  zinc,
} from './palaisWalls.ts'
import { porch } from './palaisPorch.ts'
import { flat, ring } from './petitPalais.ts'
import { chariot, place } from './sculpture.ts'

// Soot had greyed the stone by 1925 (A46137S).
// The ribs were painted pale, far paler than the glass (A47920).
const rib = 0xa3a39b,
  painted = 0xbab7ab,
  // The strip between the two ribs of a pair, nearer to the glass than to the paint.
  plate = 0x72726b,
  bronze = 0x59645d,
  glazing = 0x8f938f

// Retain the measured roof section from A73765X, A45530 and the IGN survey.
const section: [number, number][] = [
  [22, lift(23.4)],
  [20.9, 26.3],
  [20, 27.9],
  [18.7, 29.6],
  [17, 31.2],
  [15, 32.8],
  [12.5, 34.6],
  [9.3, 36.1],
  [6, 37],
]
// `end` cuts the vault square, where a gable closes it. `fan` says where pairs of
// ribs come down the rounded end between those of its corners: how far from the
// middle at the ridge and at the foot. A73765X and D-117_0024 show two by the
// river and three on the avenue d'Antin.
function vault(m: Mass, half: number, fan: [number, number][], end = -Infinity) {
  const arc = 8 // points round each corner
  const rows = section.map(([radius, y]) => {
    const extent = Math.min(radius * 0.43, radius - 6)
    const row: [number, number, number][] = []
    for (let corner = 0; corner < 4; corner++)
      for (let j = 0; j < arc; j++) {
        const angle = ((corner + j / (arc - 1)) * Math.PI) / 2
        row.push([
          (corner === 0 || corner === 3 ? 1 : -1) * (radius - extent) + extent * Math.cos(angle),
          y,
          Math.max(end, (corner < 2 ? 1 : -1) * (half + radius - extent) + extent * Math.sin(angle)),
        ])
      }
    return row
  })
  const count = rows[0].length
  const smooth = (i: number, k: number) => {
    const p = rows[i][k]
    const a = rows[Math.max(0, i - 1)][k],
      b = rows[Math.min(rows.length - 1, i + 1)][k]
    const corner = Math.floor(k / arc),
      angle = ((corner + (k % arc) / (arc - 1)) * Math.PI) / 2
    const drop = Math.hypot(a[0] - b[0], a[2] - b[2]) / Math.max(0.01, b[1] - a[1])
    return [p, [Math.cos(angle), drop, Math.sin(angle)]] as const
  }
  // Ribs go up in pairs about a metre apart.
  const between = (row: [number, number, number][], k: number, j: number) => {
    const a = row[k],
      b = row[k + 1],
      t = 0.5 + (j - 0.5) * Math.min(0.8, 1.1 / Math.hypot(b[0] - a[0], b[2] - a[2]))
    return [a[0] + (b[0] - a[0]) * t, a[1], a[2] + (b[2] - a[2]) * t] as [number, number, number]
  }
  let run = 0
  for (let i = 1; i < rows.length; i++) {
    const rise = Math.hypot(section[i][0] - section[i - 1][0], section[i][1] - section[i - 1][1])
    const finish = Finish.glassRoof,
      color = rib
    let along = 0
    for (let k = 0; k < count; k++) {
      const next = (k + 1) % count
      const length = Math.hypot(rows[0][next][0] - rows[0][k][0], rows[0][next][2] - rows[0][k][2])
      const vert = (row: number, col: number, u: number, t: number) => {
        const [p, n] = smooth(row, col)
        // On the straight sides the bars run up without a break, whatever the row's own length.
        const at = k % arc < arc - 1 ? u : Math.floor(k / arc) % 2 ? p[2] : p[0]
        return m.vertex(...p, ...(n as [number, number, number]), at, t, color, finish)
      }
      const a = vert(i - 1, k, along, run),
        b = vert(i - 1, next, along + length, run),
        c = vert(i, next, along + length, run + rise),
        d = vert(i, k, along, run + rise)
      m.face(a, d, c, b)
      along += length
      if (k % arc === 3)
        for (const j of [0, 1]) m.beam(between(rows[i - 1], k, j), between(rows[i], k, j), 0.22, painted)
    }
    run += rise
  }
  // Pairs of ribs every 8 m, ten bays each way in the nave (D-117_0024). The last
  // one stands beyond the corner of the ridge, and starts where the rib of the
  // corner crosses it.
  const corner = ([r]: [number, number]) => half + r - 0.293 * Math.min(r * 0.43, r - 6)
  for (let z = half + 11.7; z > Math.max(end, -half - 12); z -= 8) {
    const line: [number, number][] = []
    section.forEach((p, i) => {
      const past = corner(p) > Math.abs(z)
      if (past) line.push(p)
      else if (i && corner(section[i - 1]) > Math.abs(z)) {
        const q = section[i - 1],
          t = (corner(q) - Math.abs(z)) / (corner(q) - corner(p))
        line.push([q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t])
      }
    })
    for (const side of [-1, 1])
      for (let i = 1; i < line.length; i++) {
        const [[r, y], [q, h]] = [line[i - 1], line[i]]
        for (const pair of [-0.55, 0.55])
          m.beam([side * r, y, z + pair], [side * q, h, z + pair], 0.22, painted)
        // A plate closes the gap between the two, a little lower.
        const at = (x: number, high: number, off: number): [number, number, number] => [
          side * (x + 0.05),
          high + 0.05,
          z - side * off,
        ]
        m.quad(at(r, y, -0.45), at(r, y, 0.45), at(q, h, 0.45), at(q, h, -0.45), plate)
      }
  }
  for (const way of end > -Infinity ? [1] : [1, -1])
    for (const [ridge, foot] of fan)
      for (let i = 1; i < section.length; i++) {
        const at = (row: number, off: number, up = 0): [number, number, number] => {
          const [radius, y] = section[row]
          const x = ridge + ((foot - ridge) * (radius - 6)) / (section[0][0] - 6)
          return [x + way * off, y + up, way * (half + radius + up)]
        }
        for (const pair of [-0.55, 0.55]) m.beam(at(i - 1, pair), at(i, pair), 0.22, painted)
        m.quad(
          at(i - 1, -0.45, 0.05),
          at(i - 1, 0.45, 0.05),
          at(i, 0.45, 0.05),
          at(i, -0.45, 0.05),
          plate,
        )
      }
  // Raised ventilating roof along the ridge.
  m.box(0, 36.9, 0, 12.6, 1.3, 2 * half + 12.6, 0x3f3d38, Finish.lead, Finish.lead)
  m.at(0, 0, 0, 90, () => m.roof(0, 38.2, 0, 2 * half + 12.6, 0.9, 12.6, 0, rib, Finish.glassRoof))
  for (const side of [-1, 1])
    for (let z = -half; z <= half; z += 4) m.beam([side * 6.3, 38.2, z], [side * 6.3, 39, z], 0.16, rib)
}

// Zinc roofs climb from the parapet to a high kerb, drop into a gutter and
// climb again to the foot of the glass. Each ring runs round the building at
// one height, and is the same on all four quarters but for the wider gallery
// along the avenue.
type Row = { east: number; west: number; end: number; y: number; round: number }
const rows: Row[] = [
  { east: 46.6, west: 41, end: 1.4, y: 17.5, round: 9 },
  { east: 43, west: 40.4, end: 1.8, y: 17, round: 9 },
  { east: 41, west: 39.6, end: 2, y: 18.5, round: 8 },
  { east: 39.2, west: 39.2, end: 2.2, y: 19.4, round: 8 },
  { east: 30, west: 30.2, end: 11.2, y: 22.7, round: 5 },
  { east: 29.4, west: 29.6, end: 11.8, y: 22.8, round: 5 },
  { east: 28, west: 28, end: 14.6, y: 21.2, round: 4 },
  { east: 26.8, west: 26.8, end: 15.8, y: 20.8, round: 4 },
  { east: 24.6, west: 24.6, end: 17.6, y: 22.7, round: 4 },
  { east: 21.9, west: 21.9, end: 20.6, y: 23.6, round: 6 },
]
const cx = -92.5
function aprons(m: Mass) {
  const ring = ({ east, west, end, y, round }: Row) => {
    const south: Point[] = []
    // From the middle of the avenue side round the river end to the garden.
    south.push([cx + east, middle])
    for (const side of [1, -1]) {
      const half = side > 0 ? east : west,
        low = bow(half, end)
      const turn: Point[] = [[cx + side * half, low - round]]
      for (let i = 1; i < 4; i++) {
        const t = i / 4,
          x = half - round * t * t,
          z = low - round * (1 - t) * (1 - t)
        turn.push([cx + side * x, z + (bow(x, end) - low) * t])
      }
      for (let i = 0; i <= 5; i++) {
        const x = (half - round) * (1 - i / 6)
        turn.push([cx + side * x, bow(x, end)])
      }
      if (side > 0) south.push(...turn, [cx, bow(0, end)])
      else south.push(...turn.reverse())
    }
    south.push([cx - west, middle + 50])
    return south.map(([x, z]): [number, number, number] => [x, lift(y), z])
  }
  const rings = rows.map(ring)
  const flip = ([x, y, z]: [number, number, number]): [number, number, number] => [x, y, 2 * middle - z]
  for (let i = 1; i < rings.length; i++) {
    const step = rows[i].y < rows[i - 1].y,
      color = step ? 0x4f504c : i === 4 || i === 8 || i === 9 ? zinc : 0x5c5d59
    // The long slope and the strip below the vault are partly glazed.
    let along = 0
    for (let k = 1; k < rings[i].length; k++) {
      const [a, b, c, d] = [rings[i - 1][k - 1], rings[i - 1][k], rings[i][k], rings[i][k - 1]]
      const long = k === 1 && i === 4
      const paint = long ? glazing : color,
        finish = long ? Finish.glassRoof : Finish.lead
      m.quad(b, a, d, c, paint, finish, along)
      m.quad(flip(a), flip(b), flip(c), flip(d), paint, finish, along)
      along += Math.hypot(b[0] - a[0], b[2] - a[2])
    }
  }
  // Hatches stand in a row along the foot of the slope (A-144_0025).
  for (const s of [-1, 1])
    for (let z = 42; z < 92; z += 8.1)
      m.box(cx + 41.4, lift(17.4), middle + s * z, 1.5, 1.2, 1.1, 0x55564f, Finish.lead, Finish.lead)
}

// The Palais d'Antin and the wings that tie it to the nave.
function west(m: Mass) {
  for (const [z, s] of [
    [-218.7, 1],
    [-321.4, -1],
  ]) {
    // Rooflights in a row above the cornice, then a pitched glass roof.
    for (let x = -183; x < -138; x += 6.2)
      m.box(x + 2.6, 17.4, z - s * 4.6, 5, 0.9, 5.4, 0x8b9294, Finish.lead, Finish.glassRoof)
    m.box(-161, 17.2, z - s * 14.8, 51, 1.8, 13.4, zinc, Finish.lead)
    m.roof(-161, 19, z - s * 14.8, 51.6, 3.4, 14, 2, glazing, Finish.glassRoof)
  }
  // Great hall between the rotunda and the nave.
  m.box(-178.3, 17.2, -268.8, 20, 8.8, 60, 0xa5a297, Finish.stone)
  m.at(-178.3, 0, -268.8, 90, () => {
    m.roof(0, 25.9, 0, 62, 5, 21.6, 8.5, zinc, Finish.lead)
    m.roof(0, 27.4, 0, 52, 3.8, 14.4, 5.4, glazing, Finish.glassRoof)
  })
  // The painting galleries, one on each side of the rotunda.
  for (const [x, z, long, bearing] of [
    [-212.6, -229, 40, 85],
    [-219.4, -307, 42, 85],
  ])
    m.at(x, 0, z, bearing, () => {
      m.roof(0, 17.4, 0, long + 6, 6.6, 38, 4, zinc, Finish.lead)
      for (const s of [-1, 1])
        m.quad(
          [-s * (long / 2 - 3), 19.4, s * 12.8],
          [s * (long / 2 - 3), 19.4, s * 12.8],
          [s * (long / 2 - 4), 22.9, s * 3.8],
          [-s * (long / 2 - 4), 22.9, s * 3.8],
          glazing,
          Finish.glassRoof,
        )
      m.box(0, 23.2, 0, long, 1.5, 6, zinc, Finish.lead, Finish.glassRoof)
    })
  // The rotunda carries a low lead dome with a glass crown.
  m.turned(
    -215,
    -267.5,
    [
      [19.6, 17.2],
      [19.6, 19.4],
      [18.6, 20.2],
      [15.6, 21.6],
      [15.4, 24.2],
      [15.7, 24.6],
      [15.2, 25.6],
      [14.4, 28.6],
      [12.9, 31.2],
      [11.2, 32.9],
      [11.3, 33.6],
    ],
    40,
    0x6a6b65,
    Finish.lead,
  )
  m.turned(
    -215,
    -267.5,
    [
      [11, 33.4],
      [6, 35.1],
      [0.9, 36],
    ],
    32,
    rib,
    Finish.glassRoof,
  )
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * 2 * Math.PI
    m.at(-215 + 15.2 * Math.sin(t), 0, -267.5 + 15.2 * Math.cos(t), (-t * 180) / Math.PI, () =>
      m.box(0, 21.4, 0, 1.5, 4.6, 1, 0x8a9090, Finish.lead),
    )
  }
  m.turned(
    -215,
    -267.5,
    [
      [0.9, 35.8],
      [1.1, 36.6],
      [0.4, 37.4],
      [0.1, 39],
    ],
    10,
    zinc,
    Finish.lead,
  )
  // Eight-sided domes over the entrances at both ends.
  for (const [x, z] of [
    [-208.9, -206],
    [-221.6, -329.5],
  ]) {
    m.turned(
      x,
      z,
      [
        [9.4, 17.2],
        [9.2, 19.6],
        [8.6, 20],
        [7.9, 23],
        [6.4, 25.6],
        [4.7, 26.8],
        [4.8, 27.4],
      ],
      8,
      0x55575a,
      Finish.slate,
    )
    m.turned(
      x,
      z,
      [
        [4.6, 27.2],
        [1.2, 28.8],
        [0.5, 30],
        [0.1, 31.4],
      ],
      8,
      glazing,
      Finish.glassRoof,
    )
  }
}

// The small carving of the front is a shape of its own, shown from close by.
export function grandPalaisCarving(m: Mass) {
  const rest = new Mass()
  rest.fine = m
  rest.garden = new Mass()
  walls(rest)
  porch(rest)
}
export function antinCarving(m: Mass) {
  const rest = new Mass()
  rest.fine = new Mass()
  rest.garden = m
  walls(rest)
}
export function grandPalais(m: Mass) {
  m.fine = new Mass()
  flat(m, [ring(outline)], lift(17), zinc, Finish.lead)
  walls(m)
  aprons(m)
  m.at(0, 1.4, 0, 0, () => west(m))
  porch(m)
  m.at(cx, 0, middle, 0, () => glass(m))
  // Récipon's bronze horses leap from the two corners of the main front.
  for (const s of [1, -1])
    m.at(-52.6, 22.4, middle + s * (middle * -1 - 164.6), s > 0 ? -45 : -135, () =>
      place(m, chariot(), bronze, Finish.iron),
    )
}

function glass(m: Mass) {
  vault(m, 76.2, [
    [-5.4, -8.2],
    [5.4, 8.2],
  ])
  // The short vault ends in the arched gable over the entrance.
  m.at(-5.25, 0, 0, 90, () =>
    vault(
      m,
      39.25,
      [
        [-5.4, -10.5],
        [0, 0],
        [5.4, 10.5],
      ],
      -44.9,
    ),
  )
  // The dome springs from the crossing to a broad gutter, 35 m across, and a
  // flatter cap closes it. Heights from LiDAR, ribs from A47920.
  const lower: [number, number][] = [
    [24.4, 35.2],
    [22.2, 37.1],
    [20.3, 38.5],
    [18.7, 39.8],
    [17.8, 40.8],
  ]
  const upper: [number, number][] = [
    [17.3, 41.85],
    [15, 42.85],
    [12, 44],
    [9, 45],
    [7.2, 45.5],
  ]
  m.turned(0, 0, lower, 64, rib, Finish.glassRoof)
  m.turned(0, 0, upper, 64, rib, Finish.glassRoof)
  m.turned(
    0,
    0,
    [
      [17.7, 40.7],
      [18.1, 40.9],
      [18.15, 41.6],
      [17.9, 41.9],
      [17.2, 41.95],
    ],
    64,
    0x8b8d85,
    Finish.lead,
  )
  for (let k = 0; k < 16; k++)
    m.at(0, 0, 0, k * 22.5 + 11.25, () => {
      const ribs = (rows: [number, number][], gap: number, thick: number) => {
        for (let i = 1; i < rows.length; i++) {
          const a = rows[i - 1],
            b = rows[i]
          m.beam([gap, a[1] + 0.1, a[0]], [gap, b[1] + 0.1, b[0]], thick, painted)
          if (gap > 0) {
            const at = (x: number, [out, y]: [number, number]): [number, number, number] => [
              x,
              y + 0.12,
              out + 0.1,
            ]
            m.quad(at(-0.42, a), at(0.42, a), at(0.42, b), at(-0.42, b), plate)
          }
        }
      }
      ribs(lower, -0.55, 0.22)
      ribs(lower, 0.55, 0.22)
      ribs(upper, 0, 0.2)
    })
  lantern(m)
}

// Shape from A47920 and D-117_0024, set on the heights the LiDAR gives. From the
// roof up: a wide rim, a flared skirt of glass between ribs, a ring, a plain drum
// under a low cap, an open cage of four consoles, a cup, a ball and a pole. The
// piers and consoles stand on the diagonals: A47920 looks straight at one, and
// A73765X sees the sky between two.
function lantern(m: Mass) {
  const lead = 0x98978b
  const turned = (profile: [number, number][], color = lead, finish = Finish.lead) =>
    m.turned(0, 0, profile, 40, color, finish)
  // A strip of metal bent along a line of [distance from the middle, height].
  const strip = (line: [number, number][], wide: number, thick: number) => {
    const edge = line.map(([r, y], i) => {
      const a = line[Math.max(0, i - 1)],
        b = line[Math.min(line.length - 1, i + 1)]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      return [
        [r, y],
        [r + ((b[1] - a[1]) / long) * thick, y - ((b[0] - a[0]) / long) * thick],
      ]
    })
    const at = (x: number, [r, y]: number[]): [number, number, number] => [x, y, r]
    const w = wide / 2
    for (let i = 1; i < edge.length; i++) {
      const [a, b] = [edge[i - 1], edge[i]]
      m.quad(at(-w, a[1]), at(w, a[1]), at(w, b[1]), at(-w, b[1]), lead, Finish.lead)
      m.quad(at(w, a[0]), at(-w, a[0]), at(-w, b[0]), at(w, b[0]), lead, Finish.lead)
      m.quad(at(w, a[1]), at(w, a[0]), at(w, b[0]), at(w, b[1]), lead, Finish.lead)
      m.quad(at(-w, a[0]), at(-w, a[1]), at(-w, b[1]), at(-w, b[0]), lead, Finish.lead)
    }
  }
  turned([
    [7.6, 45.3],
    [6.4, 45.75],
    [6.4, 46.05],
    [6.15, 46.25],
    [5.95, 46.3],
    [5.85, 46.65],
    [5.55, 46.75],
  ])
  const foot: [number, number][] = [
    [5.6, 46.7],
    [4.55, 47.2],
  ]
  const skirt: [number, number][] = [
    [4.3, 47.4],
    [3.8, 47.9],
    [3.35, 48.5],
    [3, 49.2],
    [2.75, 49.95],
    [2.6, 50.7],
    [2.55, 51],
  ]
  turned(foot, rib, Finish.glassRoof)
  turned([
    [4.6, 47.1],
    [4.6, 47.35],
    [4.25, 47.5],
  ])
  turned(skirt, 0x55595a, Finish.glassRoof)
  for (let k = 0; k < 16; k++)
    m.at(0, 0, 0, k * 22.5, () => {
      const pier = k % 4 === 2
      strip(skirt, pier ? 0.95 : 0.26, pier ? 0.2 : 0.13)
      strip(foot, pier ? 1.3 : 0.2, 0.1)
      if (!pier) return
      // A block at the foot of the pier and a scroll on the rim before it.
      m.box(0, 47.05, 4.45, 1.25, 1.1, 0.7, lead, Finish.lead)
      m.box(0, 48.15, 4.3, 1.4, 0.14, 0.8, lead, Finish.lead)
      m.box(0, 46.2, 5.95, 1.1, 0.75, 0.5, lead, Finish.lead)
      // Studs down the pier.
      for (const [r, y] of skirt.slice(1, 6)) m.box(0, y, r + 0.2, 0.2, 0.2, 0.12, lead, Finish.lead)
      // The shell on the ring.
      m.box(0, 51.25, 2.72, 0.85, 1.1, 0.4, lead, Finish.lead)
      m.box(0, 52.35, 2.7, 1.05, 0.14, 0.5, lead, Finish.lead)
      strip(
        [
          [2.36, 52.4],
          [2.38, 53],
          [2.24, 53.65],
          [2, 54.15],
          [1.6, 54.6],
          [1.16, 55.05],
          [0.92, 55.6],
          [0.84, 56.2],
          [0.88, 56.8],
          [1.02, 57.35],
        ],
        0.42,
        0.24,
      )
      // The post behind it, which with the console leaves the cage open.
      m.box(0, 54.6, 0.68, 0.34, 2.8, 0.26, lead, Finish.lead)
      m.box(0, 56.75, 0.98, 0.56, 0.4, 0.4, lead, Finish.lead)
    })
  // The ring, the drum and its cap.
  turned([
    [2.5, 50.85],
    [2.72, 50.95],
    [2.72, 51.15],
    [2.86, 51.3],
    [2.86, 51.5],
    [2.6, 51.65],
    [2.42, 51.9],
    [2.34, 52.1],
    [2.3, 53.5],
    [2.38, 53.62],
    [2.38, 53.78],
    [2.12, 53.86],
    [1.95, 54.2],
    [1.6, 54.55],
    [1.2, 54.75],
    [0, 54.85],
  ])
  // The cup over the cage, closed below, then the neck, the ball and the pole.
  turned([
    [0, 57.3],
    [1.12, 57.32],
    [1.25, 57.45],
    [1.25, 57.7],
    [1.1, 57.82],
    [1.04, 58.15],
    [0.86, 58.36],
    [0.5, 58.46],
    [0.4, 58.65],
    [0.42, 58.85],
    [0.58, 58.95],
    [0.58, 59.08],
    [0.4, 59.15],
    [0.7, 59.38],
    [0.92, 59.75],
    [1, 60.2],
    [0.96, 60.6],
    [0.8, 60.98],
    [0.52, 61.28],
    [0.3, 61.42],
    [0.22, 61.7],
    [0.36, 61.86],
    [0.36, 61.96],
    [0.12, 62.05],
    [0.07, 62.4],
    [0.04, 68],
  ])
}
