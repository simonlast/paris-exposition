import { Matrix4, Shape, Vector3, type Vector3Tuple } from 'three'
import { capital } from './bourbon.ts'
import { balusters, boss, husks, scroll, shield, stamp } from './carved.ts'
import drawn from './gabrielRelief.json' with { type: 'json' }
import { carving, type Patch } from './invalidesFront.ts'
import { Finish, Mass } from './mass.ts'

// Gabriel's two palaces on the north side of the Place de la Concorde: the Navy to
// the east of the rue Royale, the Hôtel de Crillon to the west, one the twin of the
// other. They stand as they did in 1925. Places and the steps of the plan are IGN's,
// heights and openings come from street photographs of the City of Paris (Panoramax,
// May 2025, Licence Ouverte) laid flat on that plan, good to about 15 cm.
// x to the right as one looks at a front, z towards the square, metres.
const stone = 0x9d9483,
  pale = 0xa9a08f,
  shade = 0x7c7466,
  joint = 0x5f584d,
  glass = 0x262b2e,
  wood = 0xa8a498,
  lead = 0x7f868b

const ledge = 7.95,
  foot = 9,
  head = 19,
  cornice = 21.9,
  tip = 25.6
// Half the arcade, then the pavilion: a bay with a niche on either side of four
// columns, and a narrow step at the corner.
const arcade = 24.25,
  mid = 34.93,
  broad = 7.17,
  corner = 45.3,
  end = 47.1
const pitch = (2 * arcade) / 11.63
const bays = Array.from({ length: 11 }, (_, i) => (i - 5) * pitch)
const hollow = -4.4

const arch = (half: number, low: number, spring: number) => {
  const s = new Shape()
  s.moveTo(-half, low)
  s.lineTo(half, low)
  s.lineTo(half, spring)
  s.absarc(0, spring, half, 0, Math.PI, false)
  s.closePath()
  return s
}
const row = (n: number, gap: number) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * gap)

// A fluted shaft with its base and leaves, one metre in radius at the foot.
const tall = (head - foot) / 0.52
function shaft(m: Mass) {
  const flutes = 20,
    low = 1.05,
    high = tall - 2.55 * 0.87
  m.box(0, 0, 0, 2.7, 0.34, 2.7, stone)
  m.turned(
    0,
    0,
    [
      [1.32, 0.34],
      [1.38, 0.5],
      [1.28, 0.64],
      [1.13, 0.7],
      [1.21, 0.86],
      [1.12, 0.98],
      [1.02, 1.05],
    ],
    20,
    pale,
  )
  const levels = [0, 0.34, 0.62, 0.82, 1].map((t) => {
    const r = 1 - 0.13 * t ** 1.8,
      y = low + (high - low) * t
    return Array.from({ length: flutes * 2 }, (_, i) => {
      const a = (i * Math.PI) / flutes,
        k = i % 2 ? 0.9 : 1
      return m.vertex(
        r * k * Math.sin(a),
        y,
        r * k * Math.cos(a),
        Math.sin(a),
        0,
        Math.cos(a),
        0,
        y,
        i % 2 ? shade : pale,
        Finish.stone,
      )
    })
  })
  for (let j = 1; j < levels.length; j++)
    for (let i = 0; i < flutes * 2; i++) {
      const k = (i + 1) % (flutes * 2)
      m.face(levels[j - 1][i], levels[j - 1][k], levels[j][k], levels[j][i])
    }
  m.at(0, high, 0, 0, () => stamp(m, 'bourbon capital', capital), 0.87)
}
const column = (m: Mass, x: number, z: number) =>
  m.at(x, foot, z, 0, () => stamp(m, 'gabriel shaft', shaft), 0.52)

// Panes in a white frame. z is the wall they are set in.
function sash(m: Mass, x: number, y: number, z: number, wide: number, high: number, rows: number) {
  m.box(x, y, z + 0.02, wide, high, 0.04, glass, Finish.window)
  for (const s of [-1, 0, 1])
    m.box(x + s * (wide / 2 - 0.05), y, z + 0.06, s ? 0.1 : 0.14, high, 0.07, wood)
  for (let k = 0; k <= rows; k++)
    m.box(x, y + (k * (high - 0.07)) / rows, z + 0.055, wide, 0.07, 0.05, wood)
}
// A tall window under a flat hood, and a lower one with a hanging cloth on its sill.
function windows(m: Mass) {
  sash(m, 0, 9.05, 0, 1.62, 3.6, 4)
  for (const s of [-1, 1]) m.box(s * 0.98, 9, 0.08, 0.32, 3.95, 0.16, pale)
  m.box(0, 12.65, 0.08, 2.28, 0.3, 0.16, pale)
  m.box(0, 13.1, 0.06, 2.3, 0.34, 0.12, stone)
  m.box(0, 13.44, 0.2, 2.9, 0.24, 0.4, pale)
  for (const s of [-1, 1]) m.box(s * 1.24, 12.75, 0.12, 0.2, 0.7, 0.24, shade)
  sash(m, 0, 15.5, 0, 1.52, 2.5, 3)
  for (const s of [-1, 1]) m.box(s * 0.92, 15.45, 0.08, 0.3, 2.85, 0.16, pale)
  m.box(0, 18, 0.08, 2.14, 0.32, 0.16, pale)
  m.box(0, 15.24, 0.16, 2.4, 0.22, 0.32, pale)
  for (const s of [-1, 1]) boss(m, s * 1, 14.95, 0.1, 0.22, 0.6, 0.24, pale)
  for (let k = -3; k <= 3; k++)
    boss(m, k * 0.25, 14.86 - 0.12 * (1 - (k / 3) ** 2) * 2, 0.06, 0.32, 0.34, 0.2, stone)
}
// Masonry in deep courses. The gaps are given as [from, to] along x.
function courses(
  m: Mass,
  a: number,
  b: number,
  z: number,
  low: number,
  high: number,
  gaps: [number, number][] = [],
) {
  const cuts = [a, ...gaps.flat(), b]
  for (let y = low; y < high; y += 0.52)
    for (let i = 0; i < cuts.length; i += 2) {
      const [p, q] = [cuts[i], cuts[i + 1]]
      if (q - p > 0.1) m.box((p + q) / 2, y, z + 0.005, q - p, 0.055, 0.03, joint)
    }
}
// Architrave, frieze and cornice with its brackets. z is the face over the columns.
function beam(m: Mass, a: number, b: number, z: number, back: number) {
  const band = (y: number, h: number, out: number, color: number) =>
    m.box((a + b) / 2, y, (z + out + back) / 2, b - a, h, z + out - back, color)
  band(head, 0.38, 0, stone)
  band(head + 0.38, 0.4, 0.05, stone)
  band(head + 0.78, 0.14, 0.16, pale)
  band(head + 0.92, 1, 0.02, stone)
  band(head + 1.92, 0.16, 0.14, pale)
  band(head + 2.08, 0.24, 0.22, shade)
  const n = Math.round((b - a) / 0.62)
  for (let i = 0; i < n; i++)
    m.box(a + ((i + 0.5) * (b - a)) / n, head + 2.12, z + 0.5, 0.26, 0.2, 0.56, pale)
  band(head + 2.32, 0.28, 0.86, pale)
  band(head + 2.6, 0.3, 1.02, pale)
}
const shelf = (m: Mass, a: number, b: number, z: number, back: number) => {
  m.box((a + b) / 2, 7.2, (z + 0.12 + back) / 2, b - a, 0.35, z + 0.12 - back, stone)
  m.box((a + b) / 2, 7.55, (z + 0.42 + back) / 2, b - a, 0.4, z + 0.42 - back, pale)
}

function gallery(m: Mass) {
  const face = -0.5,
    thick = 1.15,
    half = 1.38,
    spring = 5.1
  const wall = new Shape()
  wall.moveTo(-arcade, 0)
  wall.lineTo(arcade, 0)
  wall.lineTo(arcade, 7.25)
  wall.lineTo(-arcade, 7.25)
  wall.closePath()
  for (const x of bays) {
    const s = new Shape()
    s.moveTo(x - half, 0.01)
    s.lineTo(x + half, 0.01)
    s.lineTo(x + half, spring)
    s.absarc(x, spring, half, 0, Math.PI, false)
    s.closePath()
    wall.holes.push(s)
  }
  m.slab(wall, face - thick / 2, thick, stone, Finish.stone, 12)
  courses(
    m,
    -arcade,
    arcade,
    face,
    0.5,
    spring,
    bays.map((x) => [x - half, x + half]),
  )
  courses(
    m,
    -arcade,
    arcade,
    face,
    6.75,
    7.2,
    bays.map((x) => [x - 0.5, x + 0.5]),
  )
  for (const x of bays) {
    for (let k = 0; k <= 8; k++) {
      const a = (k * Math.PI) / 8,
        [c, s] = [Math.cos(a), Math.sin(a)]
      m.beam(
        [x + c * half, spring + s * half, face + 0.005],
        [x + c * (half + 0.62), spring + s * (half + 0.62), face + 0.005],
        0.05,
        joint,
        Finish.stone,
      )
    }
    m.box(x, 6.4, face + 0.08, 0.5, 0.85, 0.2, pale)
    for (const s of [-1, 1]) m.box(x + s * (half + 0.33), spring - 0.22, face, 0.72, 0.22, 0.16, pale)
    // Tall windows of the covered walk.
    m.slab(arch(0.95, 0.1, 3.9), hollow + 0.06, 0.05, glass, Finish.window, 10)
    for (const s of [-1, 0, 1]) m.box(x + s * 0.9, 0.1, hollow + 0.12, 0.1, 3.8, 0.08, wood)
  }
  // The walk behind the arches, and the open gallery over it.
  m.box(0, 0, hollow - 0.5, 2 * arcade, head, 1, stone)
  m.box(0, 7.2, (face + hollow) / 2 - 0.3, 2 * arcade, 0.75, face - hollow - 0.6, shade)
  m.box(0, 0.02, (face + hollow) / 2, 2 * arcade, 0.08, face - hollow, shade)
  shelf(m, -arcade, arcade, face, -1.7)
  m.box(0, head - 0.02, (face + hollow) / 2, 2 * arcade, 0.3, face - hollow, shade)
  for (const x of bays) m.at(x, 0, hollow, 0, () => stamp(m, 'gabriel window', windows))
  const axis = face - 0.55
  for (const x of row(12, pitch)) {
    m.box(x, ledge, axis, 1.45, foot - ledge, 1.42, stone)
    m.box(x, foot - 0.14, axis, 1.55, 0.14, 1.52, pale)
    column(m, x, axis)
    // The flat pillar that answers it on the wall.
    m.box(x, ledge, hollow + 0.08, 0.95, head - ledge - 1.1, 0.16, pale)
    m.box(x, head - 1.1, hollow + 0.14, 1.15, 1.08, 0.3, shade)
  }
  for (const x of bays) {
    balusters(m, x, ledge + 0.1, axis + 0.2, pitch - 1.5, 0.72)
    m.box(x, ledge, axis + 0.2, pitch - 1.4, 0.12, 0.34, pale)
    m.box(x, foot - 0.22, axis + 0.2, pitch - 1.4, 0.18, 0.36, pale)
  }
  beam(m, -arcade, arcade, face, face - 1.6)
  // Parapet: balusters between plain blocks over the columns.
  const top = cornice
  m.box(0, top, face - 0.2, 2 * arcade, 0.24, 0.5, stone)
  for (const x of row(12, pitch)) m.box(x, top + 0.24, face - 0.2, 1.36, 0.7, 0.5, stone)
  for (const x of bays) balusters(m, x, top + 0.24, face - 0.2, pitch - 1.4, 0.62)
  m.box(0, top + 0.86, face - 0.2, 2 * arcade, 0.24, 0.56, pale)
}

// Arms on a block: a helmet with its plume over a breastplate, shields and flags to
// both sides (Panoramax). Only their masses, for they are seen from 150 m and more.
function trophy(m: Mass) {
  m.box(0, 0, 0, 3.5, 0.75, 1.7, stone)
  m.box(0, 0.75, 0, 3.7, 0.14, 1.9, pale)
  for (let k = -4; k <= 4; k++)
    boss(m, k * 0.34, 0.5 - 0.3 * (1 - (k / 4) ** 2), 0.82, 0.42, 0.36, 0.26, pale)
  m.turned(
    0,
    0,
    [
      [0.62, 0.9],
      [0.5, 1.25],
      [0.66, 1.75],
      [0.6, 2.1],
      [0.24, 2.28],
      [0.2, 2.42],
      [0.31, 2.6],
      [0.32, 2.85],
      [0.2, 3.06],
      [0, 3.12],
    ],
    14,
    pale,
  )
  for (let k = 0; k < 6; k++) boss(m, 0, 3.12 - 0.02 * k * k, 0.24 - 0.13 * k, 0.24, 0.34, 0.24, stone)
  for (const s of [-1, 1]) {
    m.at(s * 0.95, 1.5, 0.35, s * 24, () => shield(m, 0, 0, 0, 1.05, 1.3))
    m.at(s * 0.9, 1.5, -0.4, 180 - s * 24, () => shield(m, 0, 0, 0, 1.05, 1.3))
    for (const [lean, z] of [
      [0.5, -0.1],
      [0.85, 0.05],
      [1.15, -0.2],
    ]) {
      const far: Vector3Tuple = [s * 1.95 * Math.sin(lean), 0.95 + 1.75 * Math.cos(lean), z]
      m.beam([s * 0.2, 1, z], far, 0.09, stone, Finish.stone)
      for (let k = 0; k < 3; k++)
        boss(
          m,
          far[0] - s * 0.14 * k,
          far[1] - 0.22 - 0.24 * k,
          z,
          0.46,
          0.44,
          0.3,
          k % 2 ? stone : pale,
          s * lean,
        )
    }
  }
}
// The oval with a face in a wreath over a hanging cloth, and the empty niche.
function niche(m: Mass) {
  m.box(0, 9.6, 0.02, 1.9, 4.3, 0.05, shade)
  m.slab(arch(0.72, 9.75, 12.6), 0.03, 0.06, joint, Finish.stone, 10)
  for (let k = 0; k < 7; k++)
    boss(m, (k - 3) * 0.19, 13 + 0.12 * Math.cos((k - 3) * 0.6), 0.05, 0.2, 0.5, 0.12, pale)
  shield(m, 0, 16.95, 0.04, 1.35, 1.9, true)
  for (let k = 0; k < 18; k++) {
    const a = (k * Math.PI) / 9
    boss(m, 0.86 * Math.cos(a), 16.95 + 1.16 * Math.sin(a), 0.04, 0.3, 0.34, 0.2, pale, a)
  }
  m.box(0, 15.45, 0.16, 2.3, 0.2, 0.34, pale)
  for (let k = -3; k <= 3; k++)
    boss(m, k * 0.25, 15.1 - 0.24 * (1 - (k / 3) ** 2), 0.06, 0.34, 0.36, 0.22, stone)
  for (const s of [-1, 1]) boss(m, s * 0.98, 15.15, 0.1, 0.22, 0.6, 0.24, pale)
}
const slope = (tip - cornice - 0.1) / 8.3
function pediment(m: Mass, face: number, relief?: Patch) {
  const field = new Shape()
  field.moveTo(-7.4, cornice - 0.1)
  field.lineTo(7.4, cornice - 0.1)
  field.lineTo(0, cornice + slope * 7.4)
  field.closePath()
  m.slab(field, face - 0.9, 1.8, stone)
  if (relief) carving(m, relief, (u, v, h) => [relief.x + u, relief.y - v, face + 0.01 + h], pale)
  for (const s of [-1, 1]) {
    const bar = (from: number, to: number, z: number, out: number, color: number) => {
      const cut = new Shape()
      const at = (x: number, d: number): [number, number] => [s * x, tip - slope * x - d]
      cut.moveTo(...at(0, from))
      cut.lineTo(...at(8.3 - from / slope, from))
      cut.lineTo(...at(8.3 - to / slope, to))
      cut.lineTo(...at(0, to))
      cut.closePath()
      m.slab(cut, z + out / 2, out, color)
    }
    bar(0, 0.3, face, 1.02, pale)
    bar(0.3, 0.58, face, 0.86, pale)
    bar(0.58, 0.95, face, 0.22, shade)
    for (let i = 0; i < 12; i++) {
      const x = 0.35 + i * 0.58
      m.box(s * x, tip - slope * x - 0.82, face + 0.5, 0.26, 0.2, 0.56, pale)
    }
    // The roof behind the slope.
    m.quad(
      ...((s > 0
        ? [
            [0, tip, face + 0.1],
            [8.3, cornice + 0.1, face + 0.1],
            [8.3, cornice + 0.1, -9],
            [0, tip, -9],
          ]
        : [
            [-8.3, cornice + 0.1, face + 0.1],
            [0, tip, face + 0.1],
            [0, tip, -9],
            [-8.3, cornice + 0.1, -9],
          ]) as [Vector3Tuple, Vector3Tuple, Vector3Tuple, Vector3Tuple]),
      lead,
      Finish.lead,
    )
  }
}
// One end pavilion about its middle. `side` is 1 when the corner lies to the right.
function pavilion(m: Mass, side: number, relief?: Patch) {
  const proud = 0.95,
    deep = 6,
    near = arcade - mid,
    far = end - mid
  const run = (a: number, b: number): [number, number] => (side > 0 ? [a, b] : [-b, -a])
  // The body, with its corner a step back.
  const [a, b] = run(near, corner - mid),
    [c, d] = run(corner - mid, far)
  m.box((a + b) / 2, 0, -deep, b - a, cornice - 0.6, 2 * deep, stone)
  m.box((c + d) / 2, 0, -deep - 0.55, d - c, cornice - 0.6, 2 * deep, stone)
  m.box(0, 0, proud / 2, 2 * broad, ledge, proud, stone)
  courses(m, a, b, 0, 0.5, 7.2, [[-broad, broad]])
  courses(m, c, d, -0.55, 0.5, 7.2)
  const doors: [number, number][] = [
    [-5.25, -3.35],
    [-2.6, 2.6],
    [3.35, 5.25],
  ]
  courses(m, -broad, broad, proud, 0.5, 4.6, doors)
  courses(m, -broad, broad, proud, 4.7, 7.2, doors)
  shelf(m, a, b, 0, -1)
  shelf(m, c, d, -0.55, -1.6)
  shelf(m, -broad - 0.1, broad + 0.1, proud, -0.6)
  // Three doors, a small window over each at the sides, and a balcony on two scrolls.
  m.box(0, 0.02, proud + 0.01, 2.9, 6.2, 0.05, glass)
  m.box(0, 6.22, proud + 0.05, 4.9, 1, 0.12, stone)
  for (const s of [-1, 1]) {
    m.box(s * 1.65, 0, proud + 0.06, 0.4, 6.3, 0.16, pale)
    m.box(s * 4.3, 0.02, proud + 0.01, 1.85, 4.5, 0.05, glass)
    m.box(s * 4.3, 5.75, proud + 0.01, 1.5, 1.15, 0.05, glass)
    m.box(s * 4.3, 4.55, proud + 0.05, 2.2, 0.75, 0.14, pale)
    m.at(s * 2.3, 6.75, proud + 0.4, s * 90, () => scroll(m, 0.5, 0.75))
    husks(m, s * 2.3, 6.4, proud + 0.14, 1.1, 0.6)
  }
  m.box(0, 7.55, proud + 0.6, 6.2, 0.4, 1.3, pale)
  for (const x of [-4.3, 0, 4.3]) {
    m.at(x, 0, 0, 0, () => stamp(m, 'gabriel window', windows))
    balusters(m, x, ledge + 0.1, x ? proud - 0.1 : proud + 1, 2.7, 0.72)
    m.box(x, foot - 0.22, x ? proud - 0.1 : proud + 1, x ? 2.8 : 6, 0.18, 0.36, pale)
  }
  const axis = proud - 0.5
  for (const x of row(4, 4.3)) {
    m.box(x, ledge, axis, 1.45, foot - ledge, 1.45, stone)
    column(m, x, axis)
  }
  const [inner, outer] = run(-8.92, 8.77)
  for (const x of [inner, outer]) m.at(x, 0, 0, 0, () => stamp(m, 'gabriel niche', niche))
  // A window with a flat arch below each niche.
  for (const x of [inner, outer]) {
    m.box(x, 2.5, 0.01, 1.3, 2.75, 0.05, glass, Finish.window)
    m.box(x, 2.26, 0.12, 1.8, 0.24, 0.3, pale)
    m.box(x, 5.25, 0.04, 1.7, 0.7, 0.1, pale)
  }
  column(m, side * (far - 0.75), -1)
  beam(m, a, -broad, 0, -3)
  beam(m, broad, b, 0, -3)
  beam(m, c, d, -0.1, -3)
  beam(m, -broad, broad, proud, -3)
  pediment(m, proud, relief)
  // A closed parapet behind, and the arms over the two outer bays.
  m.box((a + d) / 2 || 0, cornice, -0.8, Math.abs(d - a) - 0.8, 1.15, 0.6, stone)
  for (const x of [inner, outer]) m.at(x, cornice, -0.2, 0, () => stamp(m, 'gabriel arms', trophy))
}

// The wings behind, after IGN's outline, and their courts.
type Ring = [number, number][]
const navy: Ring[] = [
  [
    [47.1, -11.9],
    [47.1, -14.4],
    [44.7, -14.9],
    [44.6, -62.5],
    [14.9, -62.5],
    [14.7, -54.6],
    [0, -54.7],
    [-0.1, -63.6],
    [-44.2, -63.8],
    [-44.7, -23.4],
    [-47.1, -22.8],
    [-47.1, -11.9],
  ],
  [
    [19.9, -18.8],
    [19.9, -40.1],
    [35.5, -40.1],
    [35.3, -18.8],
  ],
  [
    [10.3, -18.7],
    [-31.8, -18.7],
    [-31.7, -40],
    [10.3, -40.1],
  ],
  [
    [-18.1, -49.5],
    [-18.2, -51.2],
    [-29.6, -51],
    [-35.6, -51.1],
    [-35.6, -56.4],
    [-14.3, -56.4],
    [-14.3, -51.2],
  ],
]
const crillon: Ring[] = [
  [
    [47.1, -11.9],
    [47.1, -22.8],
    [44.7, -23.4],
    [44.3, -36.3],
    [45.7, -36.6],
    [45.7, -48.4],
    [44.3, -48.5],
    [44.3, -67.6],
    [-8.9, -68.0],
    [-9.0, -65.7],
    [-14.7, -65.6],
    [-14.8, -89.6],
    [-46.5, -88.4],
    [-44.1, -28.2],
    [-44.6, -15.0],
    [-47.1, -14.4],
    [-47.1, -11.9],
  ],
  [
    [29.8, -62.2],
    [30.0, -53.8],
    [26.1, -53.7],
    [26.0, -62.0],
  ],
  [
    [17.3, -55.7],
    [15.5, -55.8],
    [15.6, -61.9],
    [19.4, -61.3],
    [19.5, -53.7],
    [17.4, -53.7],
  ],
  [
    [-2.0, -20.6],
    [-2.1, -19.4],
    [-7.0, -19.4],
    [-7.0, -27.1],
    [-1.3, -27.1],
    [-1.1, -30.7],
    [6.9, -31.3],
    [6.8, -20.7],
  ],
  [
    [-31.2, -69.5],
    [-31.5, -77.9],
    [-33.1, -78.0],
    [-33.1, -82.6],
    [-21.3, -83.2],
    [-22.1, -80.9],
    [-22.4, -64.4],
    [-21.7, -62.0],
    [-32.5, -61.5],
    [-32.8, -69.4],
  ],
  [
    [-30.9, -44.0],
    [-21.6, -44.2],
    [-21.5, -28.5],
    [-30.9, -28.6],
  ],
]
const area = (r: Ring) =>
  r.reduce((t, [x, z], i) => t + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * z, 0)
function wings(m: Mass, rings: Ring[]) {
  const roof = new Shape()
  rings.forEach((points, n) => {
    // Walls face out of the building: round the outline one way, round a court the other.
    const ring = area(points) > 0 === (n === 0) ? [...points].reverse() : points
    ring.forEach(([x, z], i) => {
      const [u, w] = ring[(i + 1) % ring.length]
      if (n === 0 && z > -12 && w > -12) return
      const long = Math.hypot(u - x, w - z),
        turn = (Math.atan2(w - z, u - x) * 180) / Math.PI
      m.at((x + u) / 2, 0, (z + w) / 2, turn, () => {
        m.quad(
          [-long / 2, 0, 0],
          [long / 2, 0, 0],
          [long / 2, cornice - 0.6, 0],
          [-long / 2, cornice - 0.6, 0],
          stone,
          long > 5 ? Finish.facade : Finish.stone,
        )
        if (n) return
        m.box(0, ledge - 0.4, 0.1, long, 0.4, 0.4, pale)
        m.box(0, cornice - 0.8, 0.2, long + 0.3, 0.5, 0.7, shade)
        // It runs past an outer corner and stops short of an inner one.
        const [p, q] = ring[(i + 2) % ring.length]
        const past = (u - x) * (q - w) - (w - z) * (p - u) < 0 ? 0.84 : -0.84
        m.box(past / 2, cornice - 0.3, 0.42, long + past, 0.3, 0.84, pale)
      })
    })
    if (n === 0) {
      points.forEach(([x, z], i) => (i ? roof.lineTo(x, z) : roof.moveTo(x, z)))
      roof.closePath()
    } else {
      const hole = new Shape()
      points.forEach(([x, z], i) => (i ? hole.lineTo(x, z) : hole.moveTo(x, z)))
      hole.closePath()
      roof.holes.push(hole)
    }
  })
  m.level(roof, cornice - 0.5, 0.4, lead)
}

const palaces = [
  { at: [660.1, -384.35], rings: navy, left: drawn.marineWest, right: drawn.marineEast },
  // The carving of the western pediment is too small in every photograph found.
  { at: [551.4, -427.45], rings: crillon, left: undefined, right: drawn.crillonEast },
]
const bearing = 21.65,
  p = new Vector3()
// Traced shade does not reach this far. The walk behind the arches and the gallery over
// it are deep and dark, and the columns stand out before them (Panoramax).
function shaded(x: number, z: number) {
  const inside = new Matrix4()
    .makeRotationY((-bearing * Math.PI) / 180)
    .setPosition(x, 0, z)
    .invert()
  return (px: number, py: number, pz: number) => {
    p.set(px, py, pz).applyMatrix4(inside)
    if (Math.abs(p.x) > arcade + 0.1 || p.y > head + 0.1 || p.z < hollow - 0.05) return 1
    const back = Math.min(1, Math.max(0, (0.1 - p.z) / 3.2))
    return 1 - (p.y < 7.5 ? 0.72 : 0.6) * back
  }
}

export function gabriel(m: Mass) {
  for (const { at, rings, left, right } of palaces) {
    m.open = shaded(at[0], at[1])
    m.at(at[0], 0, at[1], bearing, () => {
      gallery(m)
      m.at(-mid, 0, 0, 0, () => pavilion(m, -1, left as Patch | undefined))
      m.at(mid, 0, 0, 0, () => pavilion(m, 1, right as Patch))
      // The body over the gallery.
      m.box(
        0,
        head,
        (hollow - 12) / 2,
        2 * arcade,
        cornice - head - 0.4,
        12 + hollow,
        lead,
        Finish.stone,
        Finish.lead,
      )
      wings(m, rings)
    })
  }
  m.open = undefined
}
