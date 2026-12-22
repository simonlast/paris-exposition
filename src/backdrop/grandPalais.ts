import { Shape } from 'three'
import { Finish, Mass } from './mass.ts'
import { ionic, vase } from './orders.ts'
import { flat, ring } from './petitPalais.ts'
import { chariot, place } from './sculpture.ts'

// Soot had greyed the stone by 1925 (A46137S).
const stone = 0xb9ac93,
  pale = 0xc7baa1,
  rib = 0xa3a39b,
  bronze = 0x65716a,
  zinc = 0x63645f,
  glazing = 0x8f938f

// Retain the measured roof section from A73765X, A45530 and the IGN survey.
const section: [number, number][] = [
  [29.4, 17],
  [28.5, 22.6],
  [22, 23.7],
  [20.9, 25],
  [20, 26.7],
  [18.7, 28.7],
  [17, 30.5],
  [15, 32.3],
  [12.5, 34.25],
  [9.3, 35.9],
  [6, 37],
]
function vault(m: Mass, half: number) {
  const arc = 8
  const rows = section.map(([radius, y]) => {
    const extent = Math.min(radius * 0.43, radius - 6)
    const row: [number, number, number][] = []
    for (let corner = 0; corner < 4; corner++)
      for (let j = 0; j < arc; j++) {
        const angle = ((corner + j / (arc - 1)) * Math.PI) / 2
        row.push([
          (corner === 0 || corner === 3 ? 1 : -1) * (radius - extent) + extent * Math.cos(angle),
          y,
          (corner < 2 ? 1 : -1) * (half + radius - extent) + extent * Math.sin(angle),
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
    // The lowest two courses are a stone and zinc attic, the rest is glass.
    const finish = i < 3 ? Finish.lead : Finish.glassRoof
    const color = i < 3 ? zinc : rib
    let along = 0
    for (let k = 0; k < count; k++) {
      const next = (k + 1) % count
      const length = Math.hypot(rows[0][next][0] - rows[0][k][0], rows[0][next][2] - rows[0][k][2])
      const vert = (row: number, col: number, u: number, t: number) => {
        const [p, n] = smooth(row, col)
        return m.vertex(...p, ...(n as [number, number, number]), u, t, color, finish)
      }
      const a = vert(i - 1, k, along, run),
        b = vert(i - 1, next, along + length, run),
        c = vert(i, next, along + length, run + rise),
        d = vert(i, k, along, run + rise)
      m.face(a, d, c, b)
      along += length
      if (i > 2 && k % arc === 3)
        for (const j of [0, 1]) m.beam(between(rows[i - 1], k, j), between(rows[i], k, j), 0.3, rib)
    }
    run += rise
  }
  for (const side of [-1, 1])
    for (let z = 10 - half; z < half - 5; z += 8)
      for (const pair of [-0.55, 0.55])
        for (let i = 3; i < section.length; i++)
          m.beam(
            [side * section[i - 1][0], section[i - 1][1], z + pair],
            [side * section[i][0], section[i][1], z + pair],
            0.3,
            rib,
          )
  // Raised ventilating roof along the ridge.
  m.box(0, 36.9, 0, 12.6, 1.3, 2 * half + 12.6, 0x75827f, Finish.glassRoof, Finish.lead)
  m.at(0, 0, 0, 90, () => m.roof(0, 38.2, 0, 2 * half + 12.6, 0.9, 12.6, 0, 0x7e8a8a, Finish.lead))
  for (const side of [-1, 1])
    for (let z = -half; z <= half; z += 4) m.beam([side * 6.3, 38.2, z], [side * 6.3, 39, z], 0.16, rib)
}

// A course of stone along one side of the outline, cut on the mitre at both
// corners so that no two of them share a place. How far a course that stands a
// metre out runs past each corner is `turn`.
interface Side {
  length: number
  turn: [number, number]
  // The next side is a short one, without a parapet of its own.
  last: boolean
}
function course(
  m: Mass,
  side: Side,
  y: number,
  high: number,
  back: number,
  front: number,
  color: number,
) {
  const from = (z: number) => -side.length / 2 - side.turn[0] * z,
    to = (z: number) => side.length / 2 + side.turn[1] * z
  const [a, b, c, d] = [from(front), to(front), to(back), from(back)],
    top = y + high
  m.quad([a, y, front], [b, y, front], [b, top, front], [a, top, front], color, Finish.stone, 0, y)
  m.quad([a, top, front], [b, top, front], [c, top, back], [d, top, back], color)
  if (y > 3) m.quad([d, y, back], [c, y, back], [b, y, front], [a, y, front], color)
  if (y > 17)
    m.quad([c, y, back], [d, y, back], [d, top, back], [c, top, back], color, Finish.stone, 0, y)
  // Seen where the next side has other courses.
  m.quad([b, y, front], [c, y, back], [c, top, back], [b, top, front], color, Finish.stone, 0, y)
  m.quad([d, y, back], [a, y, front], [a, top, front], [d, top, back], color, Finish.stone, 0, y)
}

function facade(m: Mass, side: Side, porch: boolean) {
  const { length } = side
  // Local +z is outward and x runs along the front.
  course(m, side, 0, 3.1, -6.4, 0.8, stone)
  m.box(0, 3.1, -4.6, length, 12.2, 1.2, 0x8d806b, Finish.stone)
  // A46137S through its fitted camera: columns 3.7 m apart, an entablature
  // from 13.8 to 17.1 m, the parapet to 19.7 m and a vase over every column.
  const bays = Math.round(length / 3.7),
    bay = length / bays
  for (let i = 0; i < bays; i++) {
    const x = (i + 0.5) * bay - length / 2
    if (porch && Math.abs(x) < 20) continue
    m.box(x, 4.2, -3.95, 2, 7.6, 0.16, 0x2a2f33, Finish.window)
    // The mosaic frieze runs in the shade behind the columns.
    m.box(x, 12, -3.95, bay - 0.4, 1.6, 0.14, i % 2 ? 0x8a7050 : 0x6f7672)
    ionic(m, x + bay / 2, 3.1, -0.2, 0.5, 10.7)
  }
  course(m, side, 13.8, 0.95, -4.8, 0.2, pale)
  course(m, side, 14.75, 1.05, -4.7, 0.1, stone)
  course(m, side, 15.8, 0.35, -5, 0.6, pale)
  for (let i = 0; i < bays * 3; i++)
    m.box(((i + 0.5) * bay) / 3 - length / 2, 16, 0.85, 0.42, 0.42, 1, stone)
  // The cornice ends under the parapet, where the flat roof begins.
  course(m, side, 16.4, 0.7, 0, 1.5, pale)
  // Balusters alternate with solid panels.
  course(m, side, 17.1, 0.55, -0.1, 0.7, stone)
  course(m, side, 19.4, 0.3, -0.13, 0.73, pale)
  for (let i = 0; i <= bays; i++) {
    const x = i * bay - length / 2
    if (porch && Math.abs(x) < 20) continue
    // Two long sides share the pier on their corner.
    if (i < bays || side.last) m.box(x, 17.1, 0.3, 1.15, 2.85, 1.15, pale)
    // The chariots have the corners to themselves.
    if (length > 60 && Math.abs(x) < length / 2 - 10) vase(m, x, 19.95, 0.3)
    if (i === bays) continue
    if (i % 2) {
      m.box(x + bay / 2, 17.6, 0.3, bay - 1, 1.8, 0.6, stone)
      m.box(x + bay / 2, 17.9, 0.62, bay - 1.7, 1.2, 0.08, pale)
      m.box(x + bay / 2, 18.1, 0.7, 0.4, 1, 0.2, stone)
    } else for (let j = 1; j < 7; j++) m.box(x + (j * bay) / 7, 17.6, 0.3, 0.24, 1.8, 0.24, stone)
  }
  if (!porch) return
  // Three arches between coupled columns, raised above the long wings.
  const wall = new Shape()
  wall.moveTo(-21, 0)
  wall.lineTo(21, 0)
  wall.lineTo(21, 20.4)
  wall.lineTo(-21, 20.4)
  for (const x of [-11.6, 0, 11.6]) {
    const hole = new Shape()
    hole.moveTo(x - 3.5, 1.8)
    hole.lineTo(x - 3.5, 11)
    hole.absarc(x, 11, 3.5, Math.PI, 0, true)
    hole.lineTo(x + 3.5, 1.8)
    wall.holes.push(hole)
    m.box(x, 1.8, -0.86, 7, 13, 0.2, 0x2a2f33, Finish.window)
  }
  m.slab(wall, 1.6, 4.2, 0xa8997e)
  m.box(0, 0, -4, 42, 20.4, 6, 0x8d806b)
  for (const x of [-18.6, -17, -6.6, -5, 5, 6.6, 17, 18.6]) {
    m.box(x, 0, 4.5, 1.9, 2.6, 2, stone)
    m.column(x, 2.6, 4.5, 0.66, 14.6, pale, 12)
  }
  for (const x of [-17.8, -5.8, 5.8, 17.8]) {
    m.box(x, 17.2, 4.1, 4.2, 1.5, 3, pale)
    m.figure(x, 20.6, 3.4, 4, stone)
    m.figure(x, 1.6, 6.8, 3.6, stone)
  }
  m.box(0, 18.7, 1.8, 43, 0.6, 6.8, pale)
  m.box(0, 20.4, 0.6, 42, 0.5, 5.6, stone)
  for (let i = 0; i < 8; i++)
    m.box(0, 0.22 * i, 9.5 - i * 0.62, 38 - i * 0.5, 0.22, 1.4 + 0.1 * i, 0xcfc0a4)
}

// Récipon's bronze chariots break out over the two corners of the main front.
function quadriga(m: Mass, x: number, y: number, z: number, bearing: number) {
  m.at(x, y, z, bearing, () => {
    m.at(0, 0, -0.6, 0, () => place(m, chariot(), bronze, Finish.iron), 1.1)
  })
}

// Outline from IGN BD TOPO, walked with the building on the right hand.
// Roofs behind the nave from A-144_0025 through its fitted camera.
type Point = [x: number, z: number]
const cornice = 17.15
const outline: Point[] = [
  [-43.6, -170],
  [-43.6, -371],
  [-54, -383],
  [-73.5, -386.2],
  [-92, -388.6],
  [-110.5, -386.2],
  [-130, -381.5],
  [-135.2, -371],
  [-135.2, -321.4],
  [-199, -321.4],
  [-200.5, -340],
  [-234.3, -340.6],
  [-244.6, -333],
  [-240.2, -280.6],
  [-243.6, -276.9],
  [-241, -253],
  [-236.8, -250],
  [-232.1, -204.5],
  [-229.5, -195.6],
  [-195, -195.4],
  [-186, -200.5],
  [-187.5, -218.7],
  [-135.2, -218.7],
  [-135.2, -168],
  [-130, -157.2],
  [-111, -153.4],
  [-92, -150.6],
  [-73, -154],
  [-54, -157],
]

// Zinc slopes rise from the parapet to the foot of the glass nave and close
// round both of its ends.
function aisles(m: Mass) {
  const steps = 9
  const foot = (t: number): Point => {
    const c = Math.cos(t),
      s = Math.sin(t),
      r = 1 / Math.pow(Math.abs(c) ** 5 + Math.abs(s) ** 5, 0.2)
    return [29.3 * r * c, 29.3 * r * s]
  }
  for (const end of [-1, 1]) {
    const inner = Array.from({ length: steps + 1 }, (_, i): Point => {
      const [x, z] = foot((i / steps) * Math.PI)
      return [-92.5 + x, -270.2 + end * (76.2 + z)]
    })
    const outer = inner.map(([x], i): Point => {
      const t = (x + 90) / 42
      return [
        -89.4 + 44 * Math.cos((i / steps) * Math.PI),
        -270 + end * (104 + 14 * Math.max(0, 1 - t * t)),
      ]
    })
    for (let i = 1; i <= steps; i++) {
      const low = (k: number): [number, number, number] => [outer[k][0], cornice + 0.5, outer[k][1]]
      const high = (k: number): [number, number, number] => [inner[k][0], 22.4, inner[k][1]]
      const [a, b] = end > 0 ? [i - 1, i] : [i, i - 1]
      m.quad(low(b), low(a), high(a), high(b), i % 2 ? zinc : 0x5c5d59, Finish.lead, i * 9)
    }
  }
  for (const side of [-1, 1]) {
    const wall = side > 0 ? -45.4 : -133.4,
      foot = -92.5 + side * 29.3
    const from = side > 0 ? -166 : -374,
      to = side > 0 ? -374 : -166
    // The sheets round each end start along a line from (wall, 104) to
    // (foot, 76.2) and rise evenly. Stop the long slopes on that line, or the
    // two lie in one plane and flicker.
    const share = 0.42,
      mid = wall + (foot - wall) * share,
      sign = Math.sign(to - from)
    const stop = (t: number, end: number) => -270 + end * sign * (104 - 27.8 * t)
    const edge = 17.65 + 4.75 * share
    // A flat lead gutter walk, a step, then the long slope with its rooflights.
    m.quad(
      [wall, 17.6, stop(0, -1)],
      [wall, 17.6, stop(0, 1)],
      [mid, 18.4, stop(share, 1)],
      [mid, 18.4, stop(share, -1)],
      zinc,
      Finish.lead,
    )
    m.quad(
      [mid, 18.4, stop(share, -1)],
      [mid, 18.4, stop(share, 1)],
      [mid, edge, stop(share, 1)],
      [mid, edge, stop(share, -1)],
      0x4c4d4a,
      Finish.lead,
    )
    m.quad(
      [mid, edge, stop(share, -1)],
      [mid, edge, stop(share, 1)],
      [foot, 22.4, stop(1, 1)],
      [foot, 22.4, stop(1, -1)],
      glazing,
      Finish.glassRoof,
    )
    // The ends of the gutter walk, seen from both sides.
    for (const end of [-1, 1])
      for (const [a, b] of [
        [0, share],
        [share, 0],
      ]) {
        const at = (t: number, high: boolean): [number, number, number] => [
          wall + (foot - wall) * t,
          high ? 17.65 + 4.75 * t : 17.6 + (0.8 * t) / share,
          stop(t, end),
        ]
        m.quad(at(a, false), at(b, false), at(b, true), at(a, true), 0x5c5d59, Finish.lead)
      }
  }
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
  m.box(-178.3, 17.2, -268.8, 20, 8.8, 60, 0x8b8472, Finish.stone)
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
    for (const s of [-1, 1]) {
      m.box(x + s * 10.6, 17.2, z, 4, 2.6, 4, pale)
      m.figure(x + s * 10.6, 19.8, z, 4, stone)
    }
  }
}

export function grandPalais(m: Mass) {
  flat(m, [ring(outline)], cornice, zinc, Finish.lead)
  const run = outline.map(([x, z], i) => {
    const [u, v] = outline[(i + 1) % outline.length]
    const length = Math.hypot(u - x, v - z)
    return { x: (x + u) / 2, z: (z + v) / 2, length, along: [(u - x) / length, (v - z) / length] }
  })
  // The outline turns with the building inside, so its left hand is the street.
  const turn = ([a, b]: number[], [c, d]: number[]) => (a * -d + b * c) / (1 + a * c + b * d)
  run.forEach(({ x, z, length, along }, i) => {
    const before = run.at(i - 1)!,
      after = run[(i + 1) % run.length]
    const side: Side = {
      length,
      turn: [turn(before.along, along), turn(along, after.along)],
      last: after.length <= 15,
    }
    m.at(x, 0, z, (Math.atan2(along[1], along[0]) * 180) / Math.PI, () => {
      if (length > 15) return facade(m, side, i === 0)
      const half = length / 2
      m.quad([-half, 0, 0], [half, 0, 0], [half, cornice, 0], [-half, cornice, 0], stone)
      course(m, side, 15.1, 1.5, 0, 0.8, pale)
      course(m, side, 17.1, 1.15, -0.25, 0.45, pale)
    })
  })
  aisles(m)
  west(m)
  m.at(-99, 0, -271, 0, () => vaultPair(m))
  // The southern chariot was sighted in A46137S, the northern one mirrors it.
  // Stone piers at the four corners of the nave carry the bronze chariots on
  // the avenue and seated groups on the garden side. In pc-esplanade-gate the
  // pier is flush with the front, 9 m wide, and ends 20.4 m up.
  for (const [x, z, bearing, bronzes] of [
    [-48.1, -174.6, -45, true],
    [-48.1, -366.4, -135, true],
    [-131.4, -163, 45, false],
    [-131.4, -377.4, 135, false],
  ] as const) {
    const wide = bronzes ? 8.4 : 9.4
    m.box(x, 0, z, wide, 19.4, wide, pale)
    m.box(x, 19.4, z, wide + 0.8, 0.8, wide + 0.8, stone)
    if (bronzes) quadriga(m, x, 20.2, z, bearing)
    else {
      m.box(x, 20.2, z, 3.4, 2.2, 3.4, pale)
      m.figure(x, 22.4, z, 5, stone)
    }
  }
}
function vaultPair(m: Mass) {
  m.at(6.5, 0, 0.75, 0, () => vault(m, 76.25))
  m.at(-9.2, 0, 1, 90, () => vault(m, 30.4))
  // The low dome over the crossing, its lantern and the flagstaff.
  const shell = Array.from({ length: 12 }, (_, i): [number, number] => {
    const t = (i / 11) * 1.45
    return [24.5 * Math.cos(t), 33 + 13 * Math.sin(t)]
  })
  m.turned(
    6.5,
    1,
    [
      [24.5, 24],
      [24.6, 33],
    ],
    48,
    0x8d979b,
    Finish.lead,
  )
  m.turned(6.5, 1, shell, 48, rib, Finish.glassRoof)
  m.at(6.5, 0, 1, 0, () => {
    for (let k = 0; k < 16; k++)
      m.at(0, 0, 0, k * 22.5, () => {
        for (const pair of [-1, 1])
          for (let i = 1; i < shell.length; i++) {
            const a = shell[i - 1],
              b = shell[i]
            m.beam(
              [pair * Math.min(0.55, a[0] * 0.05), a[1] + 0.08, a[0] + 0.06],
              [pair * Math.min(0.55, b[0] * 0.05), b[1] + 0.08, b[0] + 0.06],
              0.3,
              rib,
            )
          }
      })
    m.turned(
      0,
      0,
      [
        // Outline traced from A73765X: a flared drum, a bulb, a waist and a ball.
        [4.6, 45],
        [4.7, 45.7],
        [3.7, 46.2],
        [3.3, 49.6],
        [3.7, 50.1],
        [3.1, 50.7],
        [3, 52],
        [2.1, 53.3],
        [1.2, 54],
        [1.35, 54.6],
        [0.9, 55.3],
        [0.7, 57.2],
        [1.2, 57.6],
        [0.5, 58.1],
        [0.95, 58.7],
        [1.05, 59.3],
        [0.6, 60],
        [0.14, 60.3],
        [0.1, 66],
      ],
      16,
      0x718078,
      Finish.lead,
    )
  })
}
