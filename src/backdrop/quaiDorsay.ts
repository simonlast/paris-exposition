import { Path, Shape, type Vector3Tuple } from 'three'
import { boss, stamp } from './carved.ts'
import { Finish, type Mass } from './mass.ts'
import { place, statue } from './sculpture.ts'

// The house of the foreign minister on the quai d'Orsay, by Lacornée, 1845 to 1855. The
// outline is IGN's. D-117_0035, from the air on 9 October 1925, laid flat with its solved
// camera, gives the roof, the chimneys, the stairs and the yard. The house still stands,
// and street photographs of the City of Paris (Panoramax, September 2023 and July 2025,
// Licence Ouverte) show the front: thirteen bays between two pavilions. Heights come from
// both, to about half a metre. The sides to the garden are inferred from the front.
const stone = 0xb0a68f,
  pale = 0xc0b7a2,
  dark = 0x8d8470,
  marble = 0x8a5f55,
  white = 0xcfcabd,
  slate = 0x62676e,
  lead = 0x9a9d9f,
  sash = 0xb9b7ad,
  oak = 0x4a4034,
  iron = 0x24292a,
  leaf = 0x3d4a30

type Point = readonly [x: number, z: number]
// Corners from the north-east one along the quay to the west and round.
const ring: Point[] = [
  [238.5, 122.2],
  [227.6, 121.9],
  [227.5, 126],
  [182.6, 125.2],
  [182.6, 120.5],
  [171.9, 120.3],
  [171.1, 126.8],
  [165.3, 126.5],
  [164.4, 147.9],
  [170.9, 148.2],
  [170.7, 159.7],
  [181.2, 160.1],
  [181.8, 149.5],
  [198.2, 149.9],
  [200.3, 153.6],
  [203.9, 154.7],
  [207.8, 153.1],
  [209.3, 150.3],
  [225.7, 150.8],
  [225.2, 161.5],
  [236.9, 161.9],
  [237.5, 151.2],
  [243.3, 151.4],
  [244.4, 129.2],
  [238.6, 128.9],
]
// The survey joins this house to the wing along the esplanade and draws a later building
// in the yard, where the plate has a wall and planting.
export const ministryYard: Point = [149.4, 104.9]
export const inMinistry = (x: number, z: number) => x > 156 && x < 246 && z > 118 && z < 164

const floor = 2.1,
  middle = 9.8,
  sill = 10.5,
  cornice = 17.6,
  top = 19.4

// Walls are drawn along x from 0 to `w`, facing +z, as one stands before them.
function along(m: Mass, a: Point, b: Point, draw: (w: number) => void) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1]
  m.at(a[0], 0, a[1], (Math.atan2(dz, dx) * 180) / Math.PI, () => draw(Math.hypot(dx, dz)))
}

// A window with its two leaves and three bars, set back into the wall.
function sashes(m: Mass, x: number, y: number, w: number, h: number, back: number) {
  m.box(x, y, back, w, h, 0.06, 0x20262a, Finish.window)
  const bar = (u: number, v: number, a: number, b: number) => m.box(u, v, back + 0.06, a, b, 0.07, sash)
  for (const s of [-1, 1]) bar(x + s * (w / 2 - 0.05), y, 0.1, h)
  bar(x, y, 0.13, h)
  for (const s of [-1, 1]) for (let k = 1; k < 4; k++) bar(x + (s * w) / 4, y + (k * h) / 4, w / 2, 0.05)
  bar(x, y + h - 0.1, w, 0.1)
  bar(x, y, w, 0.12)
}
// Wall round one opening of a storey.
function round(
  m: Mass,
  x: number,
  w: number,
  y0: number,
  y1: number,
  hole: number,
  a: number,
  b: number,
) {
  const side = (w - hole) / 2
  for (const s of [-1, 1]) m.box(x + (s * (hole + side)) / 2, y0, -0.3, side, y1 - y0, 0.6, stone)
  m.box(x, y0, -0.3, hole, a - y0, 0.6, stone)
  m.box(x, b, -0.3, hole, y1 - b, 0.6, stone)
}

// The bands that run round the whole house: plinth, the two cornices and the parapet.
// `turns` has the corner at either end: 1 stands out, -1 goes in, 0.4 and -0.4 are gentle bends. At one
// that stands out the bands go on round it, and those of the next wall start behind them.
type Turns = [start: number, end: number]
function bands(m: Mass, w: number, [start, end]: Turns) {
  const band = (y: number, h: number, out: number, color = pale) => {
    const from = start === 1 ? 0.6 : -start * out,
      to = w + (end === -1 ? 0 : end * out)
    m.box((from + to) / 2, y, out / 2 - 0.3, to - from, h, out + 0.6, color)
  }
  band(-0.3, 0.8, 0.24, stone)
  m.box(w / 2, 0.4, -0.3, w, 1.4, 0.6, stone)
  band(1.75, 0.35, 0.2)
  band(8, 0.5, 0.14, stone)
  band(8.5, 0.55, 0.08, stone)
  band(9.05, 0.2, 0.3)
  band(9.25, 0.25, 0.62)
  band(middle - 0.3, 0.7, 0.16, stone)
  band(16, 0.5, 0.14, stone)
  band(16.5, 0.6, 0.08, stone)
  band(17.1, 0.2, 0.3, dark)
  band(17.3, 0.3, 0.72)
  band(cornice, 0.55, 0.12, stone)
  band(top - 0.24, 0.24, 0.2)
  const n = Math.max(1, Math.round(w / 0.62))
  for (let i = 0; i < n; i++) m.box(((i + 0.5) * w) / n, 17.12, 0.4, 0.24, 0.17, 0.4, pale)
}
// The parapet between its blocks: open panels of small balusters.
function parapet(m: Mass, w: number, bays: number) {
  const step = w / bays
  // The wall before this one has the block of the first corner.
  for (let i = 1; i <= bays; i++) m.box(i * step, cornice + 0.5, -0.08, 0.72, 1.1, 0.46, stone)
  for (let i = 0; i < bays; i++) {
    const open = step - 0.72,
      n = Math.max(1, Math.round(open / 0.34))
    for (let k = 0; k < n; k++)
      m.box(i * step + 0.36 + ((k + 0.5) * open) / n, cornice + 0.5, -0.08, 0.15, 1.06, 0.15, pale)
  }
}

// Half-round columns: plain Doric below, with leaves above.
function lowerColumn(m: Mass) {
  m.box(0, 1.9, 0.1, 1.02, 0.4, 0.86, pale)
  m.turned(
    0,
    0.1,
    [
      [0.47, 2.3],
      [0.49, 2.42],
      [0.4, 2.56],
      [0.4, 3.6],
      [0.35, 7.4],
      [0.41, 7.44],
      [0.35, 7.5],
      [0.35, 7.66],
      [0.5, 7.84],
    ],
    16,
    pale,
  )
  m.box(0, 7.84, 0.1, 1.04, 0.18, 1.04, pale)
}
function upperColumn(m: Mass) {
  m.box(0, middle, 0.1, 0.96, 0.72, 0.82, stone)
  m.turned(
    0,
    0.1,
    [
      [0.45, 10.5],
      [0.46, 10.62],
      [0.37, 10.76],
      [0.37, 11.8],
      [0.31, 15.18],
      [0.36, 15.22],
      [0.3, 15.28],
      [0.33, 15.6],
      [0.46, 15.88],
    ],
    16,
    pale,
  )
  for (const a of [-60, 0, 60])
    m.at(0, 0, 0.1, a, () => {
      boss(m, 0, 15.42, 0.31, 0.3, 0.3, 0.12, pale)
      boss(m, 0, 15.72, 0.36, 0.26, 0.2, 0.16, pale)
    })
  m.box(0, 15.86, 0.1, 0.94, 0.16, 0.94, pale)
}
// Round picture of white stone in a moulded frame, with a garland on either side.
function roundel(m: Mass) {
  const frame = new Shape().absarc(0, 0, 0.66, 0, 2 * Math.PI, false)
  frame.holes.push(new Path().absarc(0, 0, 0.5, 0, 2 * Math.PI, true))
  m.slab(frame, 0.05, 0.16, pale, Finish.stone, 14)
  m.slab(new Shape().absarc(0, 0, 0.51, 0, 2 * Math.PI, false), 0, 0.08, white, Finish.stone, 14)
  // The head on it is too small in every photograph to tell whose it is.
  boss(m, 0, 0.03, 0.04, 0.36, 0.56, 0.1, white)
  for (const s of [-1, 1])
    for (let k = 0; k < 5; k++)
      boss(m, s * (0.78 + 0.06 * Math.sin(k)), 0.42 - k * 0.2, 0.0, 0.17, 0.2, 0.1, pale)
}
const hole = 1.6
function bay(m: Mass, x: number, w: number) {
  round(m, x, w, 1.75, 8, hole, floor, 6.15)
  sashes(m, x, floor, hole, 4.05, -0.34)
  // A panel of red marble over the window, between two mouldings.
  m.box(x, 6.15, 0.05, hole + 0.36, 0.2, 0.16, pale)
  m.box(x, 7, 0.02, hole + 0.1, 0.56, 0.06, pale)
  m.box(x, 7.06, 0.04, hole - 0.12, 0.44, 0.08, marble)
  round(m, x, w, middle, 16, hole, sill, 13.05)
  sashes(m, x, sill, hole, 2.55, -0.34)
  for (const s of [-1, 1]) m.box(x + s * (hole / 2 + 0.12), sill, 0.03, 0.24, 2.8, 0.12, pale)
  m.box(x, 13.05, 0.03, hole + 0.48, 0.24, 0.14, pale)
  m.box(x, 13.3, 0.12, hole + 0.7, 0.16, 0.36, pale)
  m.at(x, 15.05 - 0.28, 0.02, 0, () => stamp(m, 'quai roundel', roundel))
}
function order(m: Mass, w: number, bays: number, turns: Turns) {
  const step = w / bays
  bands(m, w, turns)
  parapet(m, w, bays)
  for (let i = 0; i < bays; i++) bay(m, (i + 0.5) * step, step)
  for (let i = 0; i <= bays; i++)
    m.at(i * step, 0, 0, 0, () => {
      stamp(m, 'quai lower column', lowerColumn)
      stamp(m, 'quai upper column', upperColumn)
    })
}

// An opening with a round head in a wall of its own.
function arch(
  m: Mass,
  x: number,
  w: number,
  y0: number,
  y1: number,
  open: number,
  foot: number,
  crown: number,
) {
  const r = open / 2,
    spring = crown - r
  const s = new Shape()
    .moveTo(-w / 2, y0)
    .lineTo(-r, y0)
    .lineTo(-r, spring)
    .absarc(0, spring, r, Math.PI, 0, true)
    .lineTo(r, y0)
    .lineTo(w / 2, y0)
    .lineTo(w / 2, y1)
    .lineTo(-w / 2, y1)
  m.at(x, 0, 0, 0, () => {
    m.slab(s, -0.3, 0.6, stone, Finish.stone, 12)
    const ringed = new Shape()
      .moveTo(-r - 0.3, foot)
      .lineTo(-r, foot)
      .lineTo(-r, spring)
      .absarc(0, spring, r, Math.PI, 0, true)
      .lineTo(r, foot)
      .lineTo(r + 0.3, foot)
      .lineTo(r + 0.3, spring)
      .absarc(0, spring, r + 0.3, 0, Math.PI, false)
    m.slab(ringed, 0.04, 0.16, pale, Finish.stone, 12)
    m.box(0, crown - 0.1, 0.1, 0.42, 0.7, 0.32, pale)
    if (y0 < foot) m.box(0, y0, -0.3, open, foot - y0, 0.6, stone)
  })
}
const disc = (r: number, foot: number, spring: number) =>
  new Shape().moveTo(-r, foot).lineTo(r, foot).lineTo(r, spring).absarc(0, spring, r, 0, Math.PI, false)

// The pavilions: a door under an arch at the head of a stair, above it a tall round-headed
// window behind a balcony, and to either side a statue in a niche under a small roundel.
function pavilion(m: Mass, w: number, turns: Turns) {
  const x = w / 2
  bands(m, w, turns)
  parapet(m, w, 3)
  arch(m, x, w, 1.75, 8, 2.5, floor, 7)
  m.at(x, 0, 0, 0, () => {
    m.slab(disc(1.25, floor, 5.75), -0.42, 0.08, oak, Finish.iron, 12)
    m.box(0, floor, -0.36, 0.07, 4.9, 0.08, iron, Finish.iron)
    for (const s of [-1, 1])
      for (const [y, h] of [
        [2.3, 1],
        [3.5, 2],
      ])
        m.box(s * 0.6, y, -0.37, 0.84, h, 0.08, 0x57493a, Finish.iron)
    m.box(0, 5.65, -0.34, 2.5, 0.16, 0.14, oak, Finish.iron)
  })
  arch(m, x, w, middle, 16, 2.5, 10.3, 15.3)
  m.at(x, 0, 0, 0, () => {
    m.slab(disc(1.25, 10.3, 14.05), -0.42, 0.06, 0x20262a, Finish.window, 12)
    for (const u of [-1.18, 0, 1.18]) m.box(u, 10.3, -0.34, 0.13, u ? 3.8 : 4.9, 0.08, sash)
    for (const v of [11.5, 12.7, 13.95]) m.box(0, v, -0.35, 2.4, 0.09, 0.07, sash)
  })
  // The balcony on four brackets.
  m.box(x, 9.5, 0.62, 4.3, 0.3, 1.24, pale)
  for (const u of [-1.7, -0.6, 0.6, 1.7]) m.box(x + u, 8.75, 0.5, 0.34, 0.76, 0.9, pale)
  for (let k = 0; k < 13; k++) m.box(x - 1.92 + k * 0.32, 9.8, 1.1, 0.14, 0.75, 0.14, pale)
  for (const s of [-1, 1]) m.box(x + s * 2.05, 9.8, 0.62, 0.2, 0.75, 1.1, pale)
  m.box(x, 10.55, 1.1, 4.4, 0.16, 0.3, pale)
  for (const s of [-1, 1]) {
    // Pairs of pilasters, with the niche between those of the upper floor.
    const near = 2.05,
      far = w / 2 - 0.55,
      mid = (near + far) / 2
    for (const u of [near, far]) {
      const p = x + s * u
      m.box(p, 1.9, 0.08, 0.92, 0.5, 0.34, pale)
      m.box(p, 2.4, 0.06, 0.74, 4.4, 0.26, pale)
      // Long scrolled brackets hang under the first cornice.
      for (let k = 0; k < 3; k++)
        boss(m, p, 7.7 - k * 0.42, 0.19, 0.56 - k * 0.07, 0.42, 0.24 - k * 0.05, pale)
      m.box(p, middle, 0.06, 0.88, 0.8, 0.3, pale)
      m.box(p, 10.6, 0.05, 0.7, 4.6, 0.22, pale)
      for (const v of [15.35, 15.65])
        for (const q of [-0.2, 0.2]) boss(m, p + q, v, 0.16, 0.32, 0.32, 0.16, pale)
      m.box(p, 15.84, 0.08, 0.9, 0.16, 0.36, pale)
    }
    m.at(x + s * mid, 0, 0, 0, () => {
      m.slab(disc(0.52, 10.75, 13), 0.03, 0.06, dark, Finish.stone, 12)
      m.box(0, 10.55, 0.2, 0.95, 0.22, 0.44, pale)
      m.at(0, 10.77, 0.16, 0, () => place(m, statue(s < 0), white, Finish.stone), 2.2)
    })
    m.at(x + s * mid, 14.7, 0.02, 0, () => stamp(m, 'quai roundel', roundel), 0.82)
  }
}

// The lower blocks to the west and east hold four storeys of small windows.
function side(m: Mass, w: number, bays: number, turns: Turns) {
  const step = w / bays
  bands(m, w, turns)
  parapet(m, w, bays)
  m.box(w / 2, 0.5, -0.34, w, 17, 0.5, stone)
  for (let i = 0; i < bays; i++) {
    const x = (i + 0.5) * step
    for (const [y, h] of [
      [floor, 2.5],
      [5.6, 1.7],
      [sill, 2.3],
      [13.7, 1.8],
    ]) {
      m.box(x, y, -0.06, 1.16, h, 0.06, 0x20262a, Finish.window)
      for (const u of [-0.55, 0, 0.55]) m.box(x + u, y, -0.02, 0.08, h, 0.05, sash)
      for (const s of [-1, 1]) m.box(x + s * 0.72, y, 0, 0.26, h, 0.2, pale)
      m.box(x, y + h, 0.02, 1.7, 0.26, 0.26, pale)
      m.box(x, y - 0.18, 0.05, 1.76, 0.18, 0.34, pale)
    }
  }
}

function stairs(m: Mass) {
  // From the landing before the door towards the quay.
  const steps = 13,
    run = 0.34,
    w = 6.4,
    from = 1.5
  m.box(0, 0, from / 2, w, floor - 0.04, from, stone)
  for (let i = 0; i < steps; i++) {
    const h = floor * (1 - (i + 1) / (steps + 1))
    m.box(0, 0, from + (i + 0.5) * run, w, h, run + 0.01, i % 2 ? stone : pale)
  }
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + 0.25),
      end = from + steps * run
    m.box(x, 0, end / 2, 0.5, floor + 0.15, end, stone)
    m.box(x, floor + 0.15, end / 2, 0.62, 0.16, end + 0.1, pale)
    m.box(x, 0, end + 0.2, 0.95, floor + 0.3, 0.95, stone)
    m.box(x, floor + 0.3, end + 0.2, 1.1, 0.18, 1.1, pale)
  }
}

function roofs(m: Mass) {
  // Lead over everything, just behind the parapet.
  const shape = new Shape()
  ring.forEach(([x, z], i) => (i ? shape.lineTo(x, z) : shape.moveTo(x, z)))
  m.level(shape, cornice - 0.2, 0.2, lead)
  // Slate to north and south of a long flat of lead.
  const low = cornice + 0.1,
    high = 22.1
  const [w, e] = [183.4, 226.8],
    [n, s] = [127.6, 148.4],
    [a, b] = [138.6, 144]
  const at = (x: number, y: number, z: number): Vector3Tuple => [x, y, z]
  m.quad(at(e, low, n), at(w, low, n), at(w, high, a), at(e, high, a), slate, Finish.slate)
  m.quad(at(w, low, s), at(e, low, s), at(e, high, b), at(w, high, b), slate, Finish.slate)
  m.quad(at(w, high, b), at(e, high, b), at(e, high, a), at(w, high, a), lead, Finish.lead)
  for (const [x, back] of [
    [w, 1],
    [e, -1],
  ]) {
    const q = [at(x, low, n), at(x, low, s), at(x, high, b), at(x, high, a)]
    if (back < 0) q.reverse()
    m.quad(q[0], q[1], q[2], q[3], stone)
  }
  // Four slopes over each pavilion, and lower ones over the blocks beside them.
  for (const x of [177.25, 233.1]) m.roof(x, low, 129.4, 9.2, 3.9, 14.8, 4.4, slate)
  for (const [x, z] of [
    [175.9, 153.6],
    [231.1, 155.4],
  ])
    m.box(x, cornice, z, 7.4, 0.9, 9, lead, Finish.lead, Finish.lead)
  // The lantern of the stair behind the west pavilion.
  m.box(176.8, cornice, 137, 5.4, 4.4, 8, stone)
  m.box(176.8, cornice + 4.4, 137, 5.9, 0.25, 8.5, lead, Finish.lead, Finish.lead)
  // Chimneys, the long side towards the east and west.
  for (const [x, z] of [
    [189.3, 133.8],
    [199.4, 133.8],
    [210, 134],
    [226.6, 134.8],
    [181.7, 146.4],
    [188.6, 146.4],
    [200, 146.6],
    [209.6, 148],
    [226.4, 144.6],
  ]) {
    m.box(x, cornice, z, 0.95, 6, 2.5, stone)
    m.box(x, cornice + 6, z, 1.2, 0.2, 2.75, pale)
    for (const k of [-0.8, -0.27, 0.27, 0.8])
      m.turned(
        x,
        z + k,
        [
          [0.15, cornice + 6.2],
          [0.12, cornice + 6.75],
          [0.15, cornice + 6.8],
        ],
        8,
        0x9a5f45,
      )
  }
}

// The yard: a wall to the esplanade and the corner, a railing along the quay, hedges.
function yard(m: Mass) {
  const wall = (a: Point, b: Point, high: number) =>
    along(m, a, b, (w) => {
      m.box(w / 2, 0, -0.25, w, high, 0.5, stone)
      m.box(w / 2, high, -0.25, w + 0.1, 0.18, 0.66, pale)
      m.box(w / 2, 0, -0.2, w, 0.5, 0.62, dark)
    })
  wall([138, 90.6], [137.9, 143.4], 3)
  wall([169.5, 89.6], [138, 90], 3)
  const railing = (a: Point, b: Point) =>
    along(m, a, b, (w) => {
      m.box(w / 2, 0, 0, w, 0.86, 0.42, stone)
      m.box(w / 2, 0.86, 0, w, 0.14, 0.5, pale)
      for (const y of [1.15, 2.6]) m.box(w / 2, y, 0, w, 0.05, 0.05, iron, Finish.iron)
      const n = Math.round(w / 0.16)
      for (let i = 0; i <= n; i++) {
        const x = (i * w) / n
        const post = i % 16 === 0
        m.box(x, 1, 0, post ? 0.07 : 0.024, post ? 2.1 : 1.9, post ? 0.07 : 0.024, iron, Finish.iron)
      }
    })
  railing([246, 88.4], [180.6, 89.4])
  // The gate, two leaves shut between posts of stone.
  for (const x of [170.2, 180]) {
    m.box(x, 0, 89.5, 1.1, 3.4, 1.1, stone)
    m.box(x, 3.4, 89.5, 1.35, 0.25, 1.35, pale)
  }
  for (let x = 171; x < 179.4; x += 0.16) m.box(x, 0.12, 89.5, 0.026, 2.8, 0.026, iron, Finish.iron)
  for (const y of [0.12, 1.1, 2.65]) m.box(175.1, y, 89.5, 8.7, 0.07, 0.06, iron, Finish.iron)
  // Clipped hedges.
  for (const [x, z, w, d, h] of [
    [149, 113.5, 1.5, 27, 1.9],
    [158, 99.4, 19, 1.1, 1.3],
  ])
    m.box(x, 0, z, w, h, d, leaf)
}

export function quaiDorsay(m: Mass) {
  const corner = (i: number) => {
    const n = ring.length
    const [a, b, c] = [ring[(i + n - 1) % n], ring[i % n], ring[(i + 1) % n]]
    const [p, q, u, v] = [b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1]]
    const turn = (q * u - p * v) / Math.hypot(p, q) / Math.hypot(u, v)
    return Math.sign(turn) * (Math.abs(turn) < 0.9 ? 0.4 : 1)
  }
  const wall = (i: number, draw: (w: number, turns: Turns) => void) =>
    along(m, ring[i], ring[(i + 1) % ring.length], (w) => draw(w, [corner(i), corner(i + 1)]))
  wall(0, (w, turns) => pavilion(m, w, turns))
  wall(1, (w, turns) => order(m, w, 1, turns))
  wall(2, (w, turns) => order(m, w, 13, turns))
  wall(3, (w, turns) => order(m, w, 1, turns))
  wall(4, (w, turns) => pavilion(m, w, turns))
  for (const [i, bays] of [
    [5, 2],
    [6, 1],
    [7, 6],
    [8, 2],
    [21, 1],
    [22, 6],
    [23, 1],
    [24, 2],
  ])
    wall(i, (w, turns) => side(m, w, bays, turns))
  for (const [i, bays] of [
    [9, 3],
    [10, 3],
    [11, 3],
    [12, 5],
    [13, 1],
    [14, 1],
    [15, 1],
    [16, 1],
    [17, 5],
    [18, 3],
    [19, 3],
    [20, 3],
  ])
    wall(i, (w, turns) => order(m, w, bays, turns))
  for (const [a, b] of [
    [ring[0], ring[1]],
    [ring[4], ring[5]],
  ])
    along(m, a, b, (w) => m.at(w / 2, 0, 0, 0, () => stairs(m)))
  roofs(m)
  yard(m)
}
