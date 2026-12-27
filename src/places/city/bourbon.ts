import { Shape } from 'three'
import drawn from './bourbonRelief.json' with { type: 'json' }
import { boss, stamp } from './carved.ts'
import { carving, type Patch } from './invalidesFront.ts'
import { type Limb, type Skin, skin } from './limbs.ts'
import { Finish, Mass } from './mass.ts'
import { person, place } from './sculpture.ts'

// The river front of the Palais Bourbon, by Poyet, 1810. It stands today as it
// did in 1925. Two street photographs of the City of Paris (Panoramax, November
// 2024, Licence Ouverte) were solved together with IGN's outline, to about 3
// pixels: twelve smooth columns 3.65 m apart, floor of the porch 4.4 m above the
// street, cornice at 20.85 m, tip of the pediment at 27.55 m.
// x to the right as one looks at it from the bridge, z towards the river,
// metres from the line of the columns.
const stone = 0xa9a18f,
  wall = 0x9d927b,
  pale = 0xb4ad9d,
  shade = 0x7f7667,
  lead = 0x8b9094,
  door = 0x3c4a4a,
  iron = 0x23292a,
  gilt = 0x9a7a35

const pitch = 3.65,
  floor = 4.4,
  head = 17.55,
  cornice = 20.85,
  tip = 27.55
const wing = -15,
  half = 38.4,
  porch = -4.6
const spots = Array.from({ length: 12 }, (_, i) => (i - 5.5) * pitch)

// The hall of the deputies behind the front, and the low pavilion on either side,
// which the surveyed city would draw as houses.
export const bourbonStands = (x: number, z: number) =>
  [
    [388.6, 154.3],
    [354.9, 116],
    [425.4, 146.8],
  ].some(([a, b]) => Math.hypot(x - a, z - b) < 3)

// A Corinthian capital for a shaft of radius one: two rows of eight leaves, the
// scrolls at the corners and a hollowed slab.
const rise = 2.55
export function capital(m: Mass) {
  m.turned(
    0,
    0,
    [
      [0.88, 0],
      [1, 0.05],
      [1, 0.14],
      [0.9, 0.2],
      [0.94, 1.5],
      [1.2, 2.2],
    ],
    16,
    shade,
  )
  for (const [row, y, high, out, r] of [
    [0, 0.62, 0.95, 0.3, 0.9],
    [0.5, 1.2, 1.1, 0.36, 0.93],
  ])
    for (let i = 0; i < 8; i++)
      m.at(0, 0, 0, (i + row) * 45, () => {
        boss(m, 0, y, r, 0.62, high, out * 0.55, pale)
        boss(m, 0, y + high * 0.42, r + 0.12, 0.5, 0.26, out, pale)
      })
  for (let i = 0; i < 4; i++)
    m.at(0, 0, 0, 45 + i * 90, () => {
      for (const s of [-1, 1]) boss(m, s * 0.16, 2.0, 1.28, 0.36, 0.46, 0.26, pale)
      m.box(0, 1.55, 1.1, 0.22, 0.6, 0.36, pale)
    })
  for (let i = 0; i < 4; i++)
    m.at(0, 0, 0, i * 90, () => {
      const edge = new Shape()
      const reach = 1.42,
        cut = 0.16
      edge.moveTo(0, 0)
      edge.lineTo(-reach, reach - cut)
      edge.lineTo(-reach + cut, reach)
      for (let k = 1; k < 8; k++) {
        const x = (k / 4 - 1) * (reach - cut)
        edge.lineTo(x, reach - 0.26 * (1 - (x / (reach - cut)) ** 2))
      }
      edge.lineTo(reach - cut, reach)
      edge.lineTo(reach, reach - cut)
      edge.closePath()
      m.level(edge, 2.24, 0.31, pale)
      boss(m, 0, 2.36, 1.1, 0.4, 0.4, 0.22, pale)
    })
}
function column(m: Mass, x: number, z: number) {
  const r = 0.8,
    h = head - floor
  m.box(x, floor, z, r * 2.6, 0.24, r * 2.6, stone)
  m.turned(
    x,
    z,
    [
      [r * 1.3, floor + 0.24],
      [r * 1.36, floor + 0.36],
      [r * 1.28, floor + 0.48],
      [r * 1.12, floor + 0.54],
      [r * 1.12, floor + 0.62],
      [r * 1.2, floor + 0.7],
      [r * 1.14, floor + 0.78],
      [r * 1.02, floor + 0.84],
      [r, floor + 0.95],
      [r * 0.995, floor + h * 0.35],
      [r * 0.95, floor + h * 0.62],
      [r * 0.87, head - rise * r * 0.87],
    ],
    24,
    pale,
  )
  m.at(x, head - rise * r * 0.87, z, 0, () => stamp(m, 'bourbon capital', capital), r * 0.87)
}
// The flat pillar that answers a column on the wall. Faces +z.
function pillar(m: Mass, x: number, z: number, foot: number) {
  const top = head - 1.75
  m.box(x, foot, z, 1.5, top - foot, 0.3, stone)
  m.box(x, foot, z, 1.76, 0.8, 0.44, stone)
  m.box(x, top, z, 1.4, 1.75, 0.34, shade)
  for (const [y, h, d] of [
    [0.45, 0.8, 0.12],
    [0.95, 0.9, 0.16],
  ])
    for (const k of [-0.5, 0, 0.5]) boss(m, x + k, top + y, z + 0.16, 0.46, h, d, pale)
  for (const s of [-1, 1]) boss(m, x + s * 0.72, top + 1.35, z + 0.16, 0.42, 0.5, 0.24, pale)
  m.box(x, top + 1.5, z, 1.86, 0.25, 0.6, pale)
}

// Architrave, frieze and cornice with its brackets along one straight run that
// faces +z. `z` is the face of the architrave.
function entablature(m: Mass, a: number, b: number, z: number, deep: number) {
  const mid = (a + b) / 2,
    w = b - a
  const band = (y: number, h: number, out: number, color: number) =>
    m.box(mid, y, z + out - (deep + out) / 2, w, h, deep + out, color)
  band(head, 0.5, 0, stone)
  band(head + 0.5, 0.55, 0.06, stone)
  band(head + 1.05, 0.16, 0.18, pale)
  band(head + 1.21, 1.02, 0.04, stone)
  band(head + 2.23, 0.2, 0.22, pale)
  band(head + 2.43, 0.3, 0.3, shade)
  const n = Math.round(w / 0.91)
  for (let i = 0; i < n; i++)
    m.box(a + ((i + 0.5) * w) / n, head + 2.45, z + 0.62, 0.36, 0.27, 0.66, pale)
}
// The projecting slab above the brackets, all round.
const crown = (m: Mass, a: number, b: number, z: number, back: number) => {
  m.box((a + b) / 2, head + 2.73, (z + 1.08 + back) / 2, b - a, 0.33, z + 1.08 - back, pale)
  m.box((a + b) / 2, head + 3.06, (z + 1.2 + back) / 2, b - a + 0.24, 0.24, z + 1.2 - back, pale)
}

function pediment(m: Mass) {
  const reach = 22.5,
    slope = (tip - cornice) / reach
  // The field behind the figures.
  const field = new Shape()
  field.moveTo(-21, cornice - 0.1)
  field.lineTo(21, cornice - 0.1)
  field.lineTo(0, tip - 0.7)
  m.slab(field, -1.2, 1.2, wall)
  const { x, y } = drawn.pediment as Patch
  carving(
    m,
    { ...(drawn.pediment as Patch), top: 0.34 },
    (u, v, h) => [x + u, y - v + 0.2, 0.02 + h],
    pale,
  )
  for (const s of [-1, 1]) {
    const bar = (low: number, high: number, z: number, out: number, color: number) => {
      const cut = new Shape()
      const at = (t: number, d: number): [number, number] => [
        s * reach * (1 - t),
        cornice + slope * reach * t - d,
      ]
      const low0 = at(0, 0)
      // The lower edge runs out on the level cornice.
      const t = low / (slope * reach)
      cut.moveTo(...at(high / (slope * reach), high))
      cut.lineTo(...at(1, high))
      cut.lineTo(...at(1, low))
      cut.lineTo(...at(t, low))
      if (!high) cut.lineTo(...low0)
      m.slab(cut, z, out, color)
    }
    bar(0.42, 0, -1.2, 2.95, pale)
    bar(0.86, 0.42, -1.2, 2.78, pale)
    bar(1.16, 0.86, -1.2, 1.6, shade)
    const n = 23
    for (let i = 2; i < n; i++) {
      const t = (i + 0.5) / n
      m.box(s * reach * (1 - t), cornice + slope * reach * t - 1.13, 0.86, 0.36, 0.3, 0.66, pale)
    }
  }
  for (const s of [-1, 1]) m.at(0, 0, 0, 0, () => gable(m, s))
}
// Lead slopes from the pediment back over the porch and the block behind it.
function gable(m: Mass, s: number) {
  const a: [number, number, number] = [s * 22.4, cornice - 0.05, -1.1],
    b: [number, number, number] = [0, tip - 0.12, -1.1]
  const c: [number, number, number] = [0, tip - 0.12, wing - 8],
    d: [number, number, number] = [s * 22.4, cornice - 0.05, wing - 8]
  if (s > 0) m.quad(a, d, c, b, lead, Finish.lead)
  else m.quad(b, c, d, a, lead, Finish.lead)
  if (s > 0) m.quad(d, [-22.4, cornice - 0.05, wing - 8], c, c, wall)
}

function doors(m: Mass) {
  const z = porch
  // The wall of the porch is drawn in strips round its five doors.
  const holes = [-16.1, -8.4, 0, 8.4, 16.1],
    w = 2.1,
    top = 8.35
  let from = -21.6
  for (const x of [...holes, 0]) {
    const to = x === 0 && from > 10 ? 21.6 : x - w / 2
    m.box((from + to) / 2, floor, z - 0.5, to - from, top - floor, 1, wall)
    from = x + w / 2
  }
  m.box(0, top, z - 0.5, 43.2, head - top, 1, wall)
  for (const x of holes) {
    m.box(x, floor, z - 0.75, w, top - floor, 0.2, door)
    m.box(x, floor, z - 0.63, 0.07, top - floor, 0.06, iron)
    for (const s of [-1, 1])
      for (let k = 0; k < 4; k++)
        m.box(x + s * 0.5, floor + 0.35 + k * 0.92, z - 0.64, 0.62, 0.7, 0.06, iron)
    for (const s of [-1, 1])
      m.box(x + s * (w / 2 + 0.2), floor, z + 0.05, 0.4, top - floor + 0.4, 0.14, stone)
    m.box(x, top, z + 0.05, w, 0.4, 0.14, stone)
    m.box(x, top + 0.75, z + 0.16, w + 1.5, 0.22, 0.46, pale)
  }
  // Moulding at sill height and the band of Greek key under the ceiling.
  let last = -20.2
  for (const x of [...holes, 99]) {
    const to = Math.min(20.2, x - w / 2 - 0.5)
    m.box((last + to) / 2, floor + 1.95, z + 0.04, to - last, 0.14, 0.12, stone)
    last = x + w / 2 + 0.5
  }
  for (const s of [-1, 1]) pillar(m, s * spots[11], z + 0.12, floor)
  // Ceiling of the porch.
  m.box(0, head + 0.3, (porch + 0) / 2 - 0.4, 42, 0.3, -porch, shade)
}

// The panels beside the portico: Rude's Prometheus to the right, Pradier's
// Public Instruction to the left.
function panel(m: Mass, side: 'left' | 'right') {
  const { x, y, step, wide, data } = drawn[side] as Patch
  const w = (wide - 2) * step,
    h = (atob(data).length / wide - 2) * step
  const mid = (side === 'right' ? 1 : -1) * 29
  const z = wing
  // Sunk by a hand's breadth into the wall.
  m.box(mid, 13.0, z - 0.21, 8.4, h + 0.2, 0.1, shade)
  carving(
    m,
    { ...(drawn[side] as Patch), top: 0.1 },
    (u, v, k) => [mid - w / 2 + u - step, y - v, z - 0.155 + k],
    stone,
  )
  return { x, low: 13.0, high: 13.0 + h + 0.2, mid }
}
function wings(m: Mass) {
  const z = wing
  for (const side of ['left', 'right'] as const) {
    const s = side === 'right' ? 1 : -1
    const { low, high, mid } = panel(m, side)
    const [a, b] = [21.6, half - 0.9]
    const inner = Math.abs(mid) - 4.2,
      outer = Math.abs(mid) + 4.2
    const block = (p: number, q: number, y0: number, y1: number) =>
      m.box((s * (p + q)) / 2, y0, z - 0.5, q - p, y1 - y0, 1, wall)
    block(a, b, 0, low)
    block(a, b, high, head)
    block(a, inner, low, high)
    block(outer, b, low, high)
    pillar(m, s * (b - 0.75), z + 0.12, 4.4)
    m.box((s * (a + b)) / 2, 0, z + 0.1, b - a, 4.4, 0.24, stone)
  }
  // Side walls of the porch block, and of the whole front.
  for (const s of [-1, 1]) {
    m.box(s * 21.1, 0, (porch + wing) / 2 - 0.5, 1, head, porch - wing, wall)
    m.box(s * (half - 1.4), 0, wing - 6, 1, head, 10, wall)
    m.box(s * (half - 0.9), head, wing - 5.8, 0.3, 3, 11.4, stone)
  }
  for (const s of [-1, 1]) {
    const [a, b] = s > 0 ? [21.6, half - 0.6] : [-half + 0.6, -21.6]
    entablature(m, a, b, z + 0.35, 1.2)
    crown(m, s > 0 ? a : a - 0.6, s > 0 ? b + 0.6 : b, z + 0.35, wing - 11)
    // The blank parapet over the cornice.
    m.box((a + b) / 2, cornice, z - 0.6, b - a, 1.2, 0.8, stone)
    m.box(s * (half - 1), cornice, z - 6, 0.8, 1.2, 10, stone)
  }
}

function stairs(m: Mass) {
  const steps = 30,
    run = 0.31,
    front = 1.35,
    w = 38.4
  for (let i = 0; i < steps; i++) {
    const y = floor - (i * floor) / steps,
      z = front + i * run
    m.quad(
      [-w / 2, y - floor / steps, z],
      [w / 2, y - floor / steps, z],
      [w / 2, y, z],
      [-w / 2, y, z],
      stone,
    )
    if (i) m.quad([-w / 2, y, z], [w / 2, y, z], [w / 2, y, z - run], [-w / 2, y, z - run], pale)
  }
  m.box(0, floor - 0.3, (front + porch) / 2, 42.4, 0.3, front - porch, stone)
  for (const s of [-1, 1]) {
    // Cheek of the flight, with a block for the statue at its river end.
    m.box(s * 20.2, 0, 5.6, 2, floor - 0.2, 8.7, stone)
    m.box(s * 20.2, floor - 0.2, 5.6, 2.2, 0.2, 8.7, pale)
    m.box(s * 21, 0, (front + porch) / 2, 0.5, floor - 0.3, front - porch, stone)
    m.box(s * 21.2, 0, 10.2, 3.4, floor - 0.1, 2.6, stone)
    m.box(s * 21.2, floor - 0.1, 10.2, 3.7, 0.24, 2.9, pale)
    m.box(s * 21.2, floor + 0.14, 10.2, 1.9, 0.3, 1.7, stone)
    m.at(s * 21.2, floor + 0.44, 10.2, 0, () => place(m, standing(s < 0), pale, Finish.stone), 4.1)
  }
}

const kept = new Map<string, Skin>()
const once = (key: string, make: () => Skin) => {
  let s = kept.get(key)
  if (!s) kept.set(key, (s = make()))
  return s
}
// Minerva by Roland, with her helmet, and Themis by Houdon: long robes to the
// ground, one arm bent before the body. One metre high.
const standing = (helmet: boolean) =>
  once('standing' + helmet, () =>
    skin(
      [
        ...person(false),
        [[-0.05, 0.5, 0], [-0.07, 0.03, 0.03], 0.11, 0.12],
        [[0.06, 0.5, 0], [0.08, 0.03, 0.03], 0.11, 0.12],
        [[0.13, 0.6, 0.02], [0.15, 0.12, 0], 0.05, 0.06],
        ...((helmet
          ? [
              [[0, 0.985, -0.03], [0, 1.02, 0.03], 0.045, 0.03],
              [[0, 0.99, -0.06], [0, 0.9, -0.09], 0.03, 0.02],
            ]
          : []) as Limb[]),
      ],
      0.035,
      0.03,
    ),
  )
// Sully, L'Hospital, d'Aguesseau and Colbert sit in heavy robes. One metre high.
const seated = (turned: boolean) =>
  once('seated' + turned, () => {
    const s = turned ? -1 : 1
    const limbs: Limb[] = [
      [[0, 0.9, 0.04], [0, 0.94, 0.05], 0.066, 0.062],
      [[0, 0.86, 0.09], [0, 0.8, 0.1], 0.04, 0.03],
      [[-0.13, 0.74, 0], [0.13, 0.74, 0], 0.085, 0.085],
      [[0, 0.7, 0.01], [0, 0.46, 0], 0.15, 0.17],
      [[-0.09, 0.45, 0.04], [-0.13, 0.43, 0.3], 0.12, 0.095],
      [[0.09, 0.45, 0.04], [0.13, 0.43, 0.3], 0.12, 0.095],
      [[-0.13, 0.42, 0.31], [-0.12, 0.05, 0.3], 0.09, 0.08],
      [[0.13, 0.42, 0.31], [0.14, 0.05, 0.38], 0.09, 0.08],
      [[0, 0.36, 0.28], [0, 0.08, 0.27], 0.1, 0.13],
      [[-0.2, 0.44, -0.02], [-0.21, 0.06, -0.02], 0.09, 0.11],
      [[0.2, 0.44, -0.02], [0.21, 0.06, -0.02], 0.09, 0.11],
      [[s * 0.17, 0.74, 0], [s * 0.24, 0.56, 0.06], 0.065, 0.055],
      [[s * 0.24, 0.56, 0.06], [s * 0.15, 0.52, 0.26], 0.05, 0.035],
      [[-s * 0.17, 0.74, 0], [-s * 0.25, 0.56, 0.04], 0.065, 0.055],
      [[-s * 0.25, 0.56, 0.04], [-s * 0.1, 0.62, 0.2], 0.05, 0.035],
    ]
    return skin(limbs, 0.045, 0.035)
  })

// The railing on the street, with the four great ministers on their blocks.
function railing(m: Mass) {
  const z = 19.4,
    seats = [-32.4, -20.6, 20.6, 32.4]
  for (const x of seats) {
    m.box(x, 0, z, 3.4, 0.5, 3.6, stone)
    m.box(x, 0.5, z, 3, 1.3, 3.2, stone)
    m.box(x, 1.8, z, 3.3, 0.24, 3.5, pale)
    m.box(x, 2.04, z - 0.75, 1.75, 1.15, 1.2, stone)
    m.at(x, 2.04, z - 0.35, 0, () => place(m, seated(x < 0), pale, Finish.stone), 3)
  }
  for (const [a, b] of [
    [-30.6, -22.4],
    [-18.8, 18.8],
    [22.4, 30.6],
  ]) {
    m.box((a + b) / 2, 0, z, b - a, 0.45, 0.5, stone)
    for (const y of [0.6, 1.95]) m.box((a + b) / 2, y, z, b - a, 0.06, 0.06, iron)
    const n = Math.round((b - a) / 0.24)
    for (let i = 0; i < n; i++) {
      const x = a + ((i + 0.5) * (b - a)) / n
      m.box(x, 0.45, z, 0.035, 1.75, 0.035, iron)
      m.box(x, 2.2, z, 0.05, 0.14, 0.05, gilt)
    }
  }
}

// A plain low block with a row of tall windows on each side that can be seen.
function lodge(m: Mass, x0: number, x1: number, z0: number, z1: number, high: number, roof: boolean) {
  const x = (x0 + x1) / 2,
    z = (z0 + z1) / 2,
    w = x1 - x0,
    d = z1 - z0
  m.box(x, 0, z, w, high, d, wall)
  m.box(x, 0, z, w + 0.16, 0.7, d + 0.16, stone)
  m.box(x, high - 0.75, z, w + 0.2, 0.2, d + 0.2, stone)
  m.box(x, high - 0.16, z, w + 0.7, 0.3, d + 0.7, pale)
  if (roof) m.roof(x, high + 0.14, z, w + 0.4, 1.3, d + 0.4, 0, lead, Finish.lead)
  else m.box(x, high + 0.14, z, w, 0.62, d, stone)
  const row = (long: number) => {
    const n = Math.max(1, Math.floor((long - 1) / 3.1))
    for (let i = 0; i < n; i++) pane(((i + 0.5) / n - 0.5) * (long - 0.8))
  }
  const top = high - 1.35,
    sill = 1.1
  const pane = (u: number) => {
    m.box(u, sill, 0.03, 1.72, top - sill + 0.2, 0.12, stone)
    m.box(u, sill, 0.08, 1.24, top - sill, 0.06, 0x3a4347)
    m.box(u, sill, 0.1, 0.09, top - sill, 0.06, pale)
    for (let k = 1; k < 4; k++) m.box(u, sill + (k * (top - sill)) / 4, 0.1, 1.24, 0.05, 0.05, pale)
    m.box(u, top + 0.2, 0.14, 2, 0.16, 0.34, pale)
    m.box(u, sill - 0.16, 0.12, 1.9, 0.16, 0.3, pale)
  }
  m.at(x, 0, z1, 0, () => row(w))
  m.at(x0, 0, z, 90, () => row(d))
  m.at(x1, 0, z, -90, () => row(d))
}
function lodges(m: Mass) {
  // Extents and heights from IGN's outline, which matches A-144_0029. Its windows
  // are seen there on the river side; the other sides go on in the same way.
  lodge(m, 39.3, 49, 12, 20, 5.2, false)
  lodge(m, 39.3, 49, -14, 11.95, 7, false)
  lodge(m, -41, -21.7, -14.9, -6.5, 7.4, true)
}

export function bourbon(m: Mass) {
  // On the axis of the bridge, as surveyed. The houses round it stand up to 6 m off,
  // in the frame of the fair (frame.ts).
  m.at(392.75, 0, 131.51, 180 + 21, () => {
    for (const x of spots) column(m, x, 0)
    entablature(m, -21.3, 21.3, 0.72, 1.45)
    // Along both sides of the porch.
    for (const s of [-1, 1]) m.box(s * 20.55, head, (wing + 0) / 2 - 0.4, 1.5, 3.05, -wing - 0.7, stone)
    crown(m, -22.3, 22.3, 0.6, wing)
    pediment(m)
    doors(m)
    wings(m)
    stairs(m)
    railing(m)
    lodges(m)
    // The hall behind, out of sight from the river. Plain walls and a lead roof.
    m.box(0, 0, -31, 60, 19.5, 11, wall)
    m.box(0, 0, wing - 5.6, 74, 20.5, 9.8, wall)
    m.roof(0, 19.5, -31, 60, 3, 11, 0, lead, Finish.lead)
  })
}
