import { Shape } from 'three'
import { boss, eggs, stamp } from './carved.ts'
import { Finish, type Mass } from './mass.ts'
import drawn from './invalidesRelief.json' with { type: 'json' }

// The north front of the Hôtel des Invalides, square on, z towards the river.
// Every opening and moulding follows the elevation of 1756 (Pérau, plate 13)
// and the gate its plate 3, both to scale. IGN's laser survey gives the length,
// 202 m, the depth and the heights: cornice 16.8 m, ridge 24.8 m, crown of the
// arch 25.2 m above the court. Metres from the middle of the front.
const stone = 0x5e5547,
  pale = 0x786d59,
  soot = 0x514839,
  slate = 0x3a3f47,
  brick = 0x463b34,
  glass = 0x22272a,
  sash = 0x8a8372,
  oak = 0x33291f
const plain = 0.26

// Where the walls stand: corner pavilions and gate in front, the wings behind.
const near = -0.6,
  wing = -5.2,
  back = -19.6
const eaves = 17.05,
  ridge = 24.8

// One opening with its reveal, frame and small-paned sashes. `rise` is the
// height of the arched head.
interface Hole {
  x: number
  w: number
  y: number
  top: number
  rise: number
}
const headed = ({ x, w, top, rise }: Hole, n = rise > 1 ? 12 : rise ? 6 : 1) =>
  Array.from({ length: n + 1 }, (_, i): [number, number] => {
    const t = (2 * i) / n - 1
    return [x + (w / 2) * t, top - rise + rise * Math.sqrt(Math.max(0, 1 - t * t))]
  })

// A wall from `a` to `b` between two levels, left open at each hole.
function wall(
  m: Mass,
  a: number,
  b: number,
  low: number,
  high: number,
  z: number,
  holes: Hole[],
  deep: number,
  color = stone,
) {
  const face = (l: number, r: number, y: number, Y: number) =>
    r - l > 0.01 &&
    Y - y > 0.01 &&
    m.quad([l, y, z], [r, y, z], [r, Y, z], [l, Y, z], color, Finish.stone, l, y)
  let at = a
  for (const h of [...holes].sort((p, q) => p.x - q.x)) {
    const l = h.x - h.w / 2,
      r = h.x + h.w / 2
    face(at, l, low, high)
    face(l, r, low, h.y)
    const head = headed(h)
    for (let i = 1; i < head.length; i++) {
      const [[p, y], [q, Y]] = [head[i - 1], head[i]]
      m.quad([p, y, z], [q, Y, z], [q, high, z], [p, high, z], color, Finish.stone, p, y)
      m.quad([p, y, z - deep], [q, Y, z - deep], [q, Y, z], [p, y, z], color)
    }
    const foot = h.top - h.rise
    m.quad(
      [l, h.y, z],
      [l, h.y, z - deep],
      [l, foot, z - deep],
      [l, foot, z],
      color,
      Finish.stone,
      0,
      h.y,
    )
    m.quad(
      [r, h.y, z - deep],
      [r, h.y, z],
      [r, foot, z],
      [r, foot, z - deep],
      color,
      Finish.stone,
      0,
      h.y,
    )
    m.quad([l, h.y, z], [r, h.y, z], [r, h.y, z - deep], [l, h.y, z - deep], color)
    at = r
  }
  face(at, b, low, high)
}
function sashes(m: Mass, { x, w, y, top }: Hole, z: number, bars = 4) {
  m.quad(
    [x - w / 2, y, z],
    [x + w / 2, y, z],
    [x + w / 2, top, z],
    [x - w / 2, top, z],
    glass,
    Finish.window,
  )
  const h = top - y
  for (const k of [-1, 1]) {
    m.box(x + k * (w / 2 - 0.05), y, z + 0.04, 0.1, h, 0.06, sash)
    m.box(x + k * w * 0.25, y, z + 0.03, 0.035, h, 0.04, sash)
  }
  m.box(x, y, z + 0.05, 0.13, h, 0.08, sash)
  for (let i = 0; i <= bars; i++)
    m.box(x, y + (i * (h - 0.08)) / bars, z + 0.03, w, i % bars ? 0.035 : 0.08, 0.05, sash)
}
// The flat stone frame round a window.
function frame(m: Mass, h: Hole, z: number, wide = 0.24, out = 0.07) {
  for (const k of [-1, 1])
    m.box(h.x + (k * (h.w + wide)) / 2, h.y, z + out / 2, wide, h.top - h.rise - h.y, out, pale)
  const head = headed(h)
  const outer = headed({ ...h, w: h.w + 2 * wide, top: h.top + wide, rise: h.rise ? h.rise + 0.06 : 0 })
  for (let i = 1; i < head.length; i++) {
    const [a, b, c, d] = [head[i - 1], head[i], outer[i], outer[i - 1]]
    m.quad([...a, z + out], [...b, z + out], [...c, z + out], [...d, z + out], pale)
    m.quad([...d, z + out], [...c, z + out], [...c, z], [...d, z], pale)
  }
}

const strings: [y: number, high: number, out: number][] = [
  [0, 0.75, 0.1],
  [5.72, 0.22, 0.12],
  [9.3, 0.24, 0.1],
  [9.54, 0.32, 0.2],
  [12.2, 0.14, 0.07],
  [13, 0.26, 0.16],
  [13.26, 0.34, 0.42],
  [16, 0.12, 0.08],
  [16.4, 0.26, 0.2],
  [16.66, 0.4, 0.62],
]
// A length of front with one window to each storey over an arcade. The middle
// bays with quoins stand a little forward.
function run(m: Mass, a: number, b: number, z: number, bays: number[], gate = false, turned = false) {
  const middle = (a + b) / 2,
    long = b - a
  const at = (w: number, y: number, top: number, rise: number) =>
    bays.map((x): Hole => ({ x, w, y, top, rise }))
  const arcade = at(2.45, 0, 4.95, 1.22)
  wall(m, a, b, 0, 5.8, z, arcade, 0.55)
  if (gate)
    for (const h of arcade) {
      m.quad(
        [h.x - 1.25, 0, z - 0.55],
        [h.x + 1.25, 0, z - 0.55],
        [h.x + 1.25, 5, z - 0.55],
        [h.x - 1.25, 5, z - 0.55],
        oak,
        Finish.iron,
      )
      m.box(h.x, 0, z - 0.52, 0.1, 5, 0.08, oak, Finish.iron)
      m.box(h.x, 3.5, z - 0.5, 2.45, 0.16, 0.1, oak, Finish.iron)
    }
  else {
    const inner = at(1.5, 1.75, 4.7, 0.3)
    for (const h of inner) {
      wall(m, h.x - 1.25, h.x + 1.25, 0, 5, z - 0.55, [h], 0.3)
      frame(m, h, z - 0.55, 0.2)
      sashes(m, h, z - 0.85, 5)
      m.box(h.x, 1.6, z - 0.48, 2, 0.15, 0.2, pale)
    }
  }
  for (const h of arcade) {
    frame(m, { ...h, y: 3.78 }, z, 0.26, 0.09)
    m.box(h.x, 4.85, z + 0.12, 0.34, 0.8, 0.24, pale)
  }
  // Imposts run from arch to arch.
  const edges = [a, ...bays.flatMap((x) => [x - 1.225, x + 1.225]), b]
  for (let i = 0; i < edges.length; i += 2)
    m.box((edges[i] + edges[i + 1]) / 2, 3.58, z + 0.07, edges[i + 1] - edges[i], 0.2, 0.14, pale)
  for (const [low, high, holes] of [
    [5.8, 9.5, at(1.5, 6, 8.45, 0)],
    [9.5, 13, at(1.5, 9.95, 11.85, 0.28)],
    [13, 16.9, at(1.5, 13.7, 15.4, 0)],
  ] as const) {
    wall(m, a, b, low, high, z, holes as Hole[], 0.32)
    for (const h of holes as Hole[]) {
      frame(m, h, z)
      sashes(m, h, z - 0.32, 4)
    }
  }
  for (const [y, high, out] of strings)
    if (y) m.box(middle, y, z + out / 2 - 0.05, long + (turned ? 2 * out : 0), high, out + 0.1, pale)
  for (let i = 0; i < edges.length; i += 2)
    m.box((edges[i] + edges[i + 1]) / 2, 0, z + 0.05, edges[i + 1] - edges[i], 0.75, 0.1, pale)
  for (const [y, h] of [
    [13.16, 0.1],
    [16.55, 0.12],
  ])
    for (let x = a + 0.2; x < b; x += 0.42) m.box(x, y, z + 0.24, 0.2, h, 0.2, pale)
}
function quoin(m: Mass, x: number, z: number) {
  for (let y = 0.82; y < 16; y += 0.46) {
    if (strings.some(([s, h]) => s && y + 0.4 > s && y < s + h)) continue
    m.box(x, y, z + 0.05, 1.15, 0.39, 0.12, stone)
  }
}

// A suit of armour whose breast is the window, under a plumed helmet.
function armour(m: Mass) {
  const c = 0x6f6656
  const ring = (rx: number, ry: number, k: number): [number, number] => {
    const a = (k / 20) * 2 * Math.PI
    return [Math.sin(a) * rx, 1.12 + Math.cos(a) * ry]
  }
  m.box(0, 0.1, -1.3, 1.5, 1.8, 2.2, slate, Finish.lead)
  for (let k = 0; k < 20; k++) {
    const [a, b] = [ring(0.55, 0.62, k), ring(0.55, 0.62, k + 1)],
      [d, e] = [ring(0.72, 0.8, k), ring(0.72, 0.8, k + 1)],
      [f, g] = [ring(0.95, 0.98, k), ring(0.95, 0.98, k + 1)]
    m.quad([...a, 0.05], [...d, 0.42], [...e, 0.42], [...b, 0.05], soot, Finish.stone, plain, plain)
    m.quad([...d, 0.42], [...f, 0], [...g, 0], [...e, 0.42], c, Finish.stone, plain, plain)
    m.triangle(
      m.vertex(...b, 0.05, 0, 0, 1, 0, 0, 0x16191b, Finish.iron),
      m.vertex(...a, 0.05, 0, 0, 1, 0, 0, 0x16191b, Finish.iron),
      m.vertex(0, 1.12, 0.05, 0, 0, 1, 0, 0, 0x16191b, Finish.iron),
    )
  }
  // Skirt of the tunic, scaled collar.
  for (let k = -5; k <= 5; k++)
    boss(m, k * 0.22, 0.12, 0.12 + 0.26 * Math.cos(k * 0.26), 0.3, 0.5, 0.2, c, k * 0.06)
  for (let k = -4; k <= 4; k++) boss(m, k * 0.17, 1.94 - k * k * 0.012, 0.22, 0.3, 0.34, 0.24, c)
  for (const s of [-1, 1]) {
    // Shoulder plate, upper arm, elbow, and the gauntlet on the hip.
    boss(m, s * 0.86, 1.78, -0.1, 0.86, 0.74, 0.56, c, -s * 0.35)
    boss(m, s * 1.1, 1.42, -0.05, 0.56, 1, 0.44, c, s * 0.4)
    boss(m, s * 1.32, 1.06, 0, 0.44, 0.5, 0.42, c)
    boss(m, s * 1.16, 0.74, 0.05, 0.42, 0.9, 0.36, c, -s * 0.55)
    boss(m, s * 0.95, 0.5, 0.15, 0.4, 0.34, 0.3, c)
    // Plumes, in three curling rows.
    for (const [x, y, w, h, lean] of [
      [0.42, 2.5, 0.5, 0.62, -0.5],
      [0.74, 2.66, 0.42, 0.56, -0.9],
      [0.58, 2.98, 0.5, 0.66, -0.5],
      [0.3, 3.1, 0.42, 0.7, -0.2],
      [0.66, 3.32, 0.34, 0.46, -0.8],
      [0.34, 3.56, 0.36, 0.6, -0.4],
    ])
      boss(m, s * x, y, -0.05, w, h, 0.34, c, s * lean)
  }
  for (const [y, h] of [
    [3.2, 0.8],
    [3.72, 0.84],
  ])
    boss(m, 0, y, 0, 0.32, h, 0.36, c)
  boss(m, 0, 2.58, 0.05, 0.7, 0.84, 0.5, c)
  boss(m, 0, 2.5, 0.42, 0.42, 0.24, 0.15, 0x2a2620)
  boss(m, 0, 2.2, 0.2, 0.46, 0.34, 0.34, c)
}
// Pikes, flags and drums behind a cuirass, over the two windows of each corner.
function arms(m: Mass) {
  const c = 0x6f6656
  for (const s of [-1, 1]) {
    for (const [a, long] of [
      [0.35, 2.3],
      [0.62, 2.7],
      [0.85, 2.9],
      [1.05, 3],
      [1.22, 3.1],
    ]) {
      const x = Math.sin(a) * long,
        y = 0.2 + Math.cos(a) * long * 0.9
      m.beam([s * 0.2, 0.2, 0.2], [s * x, y, 0.1], 0.09, c, Finish.stone)
      boss(m, s * x, y, 0.05, 0.16, 0.36, 0.1, c, -s * a)
    }
    // Two flags hang from their poles in folds.
    for (let k = 0; k < 4; k++) {
      boss(m, s * (0.85 + k * 0.26), 1.62 - k * 0.2, 0.1, 0.34, 0.95 - k * 0.1, 0.24, c, -s * 0.75)
      boss(m, s * (1.4 + k * 0.24), 0.86 - k * 0.12, 0.14, 0.34, 0.74, 0.26, c, -s * 1)
    }
    boss(m, s * 2.75, 0.36, 0, 0.72, 0.72, 0.5, c)
    boss(m, s * 2.1, 0.3, 0.15, 0.66, 0.5, 0.45, c)
    boss(m, s * 0.5, 0.55, 0.25, 0.5, 0.8, 0.36, c, -s * 0.4)
  }
  boss(m, 0, 0.75, 0.2, 0.95, 1.2, 0.6, c)
  boss(m, 0, 1.6, 0.2, 0.52, 0.62, 0.45, c)
  boss(m, 0, 2.05, 0.15, 0.3, 0.6, 0.3, c)
}
function firePot(m: Mass) {
  const c = 0x6f6656
  m.box(0, 0, 0, 0.86, 0.62, 0.86, pale)
  m.turned(
    0,
    0,
    [
      [0.3, 0.62],
      [0.17, 0.78],
      [0.36, 0.95],
      [0.46, 1.22],
      [0.38, 1.5],
      [0.17, 1.66],
      [0.23, 1.76],
      [0.26, 1.95],
      [0.12, 2.25],
      [0.02, 2.5],
    ],
    10,
    c,
  )
  for (const s of [-1, 1])
    m.at(s * 0.44, 1.35, 0, 0, () =>
      m.turned(
        0,
        0,
        [
          [0.1, -0.1],
          [0.16, 0.08],
          [0.02, 0.42],
        ],
        6,
        c,
      ),
    )
}

// Carving taken from the plate, as a surface that swells out of the wall.
export type Patch = { x: number; y: number; step: number; wide: number; top: number; data: string }
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
type Place = (u: number, v: number, h: number) => [number, number, number]
const carve = (m: Mass, name: keyof typeof drawn, place: Place, color = pale) =>
  carving(m, drawn[name] as Patch, place, color)
export function carving(m: Mass, { step, wide, top, data }: Patch, place: Place, color: number) {
  const cell = bytes(data),
    high = cell.length / wide
  const h = (i: number, j: number) =>
    i < 0 || j < 0 || i >= high || j >= wide || !cell[i * wide + j]
      ? 0
      : ((cell[i * wide + j] - 1) / 254) * top
  const known = new Map<number, number>()
  const vertex = (i: number, j: number) => {
    const key = i * wide + j
    let k = known.get(key)
    if (k !== undefined) return k
    // Folds lie in shade: compare each point with those around it.
    let round = 0
    for (const [p, q] of [
      [-3, 0],
      [3, 0],
      [0, -3],
      [0, 3],
      [-2, -2],
      [2, 2],
      [-2, 2],
      [2, -2],
    ])
      round += h(i + p, j + q) / 8
    const light = Math.min(1.12, Math.max(0.5, 0.9 + ((h(i, j) - round) / top) * 1.6))
    const tint = [16, 8, 0].reduce(
      (t, s) => t | (Math.min(255, Math.round(((color >> s) & 255) * light)) << s),
      0,
    )
    const p = place(j * step, i * step, h(i, j)),
      r = place((j + 1) * step, i * step, h(i, j + 1)),
      l = place((j - 1) * step, i * step, h(i, j - 1)),
      u = place(j * step, (i - 1) * step, h(i - 1, j)),
      d = place(j * step, (i + 1) * step, h(i + 1, j))
    const [a, b, c] = [r[0] - l[0], r[1] - l[1], r[2] - l[2]],
      [e, f, g] = [u[0] - d[0], u[1] - d[1], u[2] - d[2]]
    k = m.vertex(...p, b * g - c * f, c * e - a * g, a * f - b * e, plain, plain, tint, Finish.stone)
    known.set(key, k)
    return k
  }
  for (let i = 0; i < high - 1; i++)
    for (let j = 0; j < wide - 1; j++) {
      if (!(h(i, j) || h(i + 1, j) || h(i, j + 1) || h(i + 1, j + 1))) continue
      m.face(vertex(i + 1, j), vertex(i + 1, j + 1), vertex(i, j + 1), vertex(i, j))
    }
}
const flat = (name: keyof typeof drawn, z: number) => {
  const { x, y } = drawn[name] as Patch
  return (u: number, v: number, h: number): [number, number, number] => [x + u, y - v, z + h]
}

const spring = 15.9
function gate(m: Mass) {
  const rear = -1.15,
    niche = -1.75
  // The front of the arch: piers, and the band that carries the trophies.
  const front = new Shape()
  front.moveTo(-9.8, 0)
  front.lineTo(-7, 0)
  front.lineTo(-7.08, spring)
  front.absarc(0, spring, 7.08, Math.PI, 0, true)
  front.lineTo(7, 0)
  front.lineTo(9.8, 0)
  front.lineTo(9.8, 16.6)
  front.absarc(0, spring, 9.35, 0.08, Math.PI - 0.08, false)
  front.lineTo(-9.8, 16.6)
  m.slab(front, -1, 2, stone, Finish.stone, 28)
  const arc = (r: number, q: number, z: number, Z: number, color: number) => {
    const n = 36
    for (let i = 0; i < n; i++) {
      const p = (k: number, r: number, z: number): [number, number, number] => {
        const a = 0.1 + (k / n) * (Math.PI - 0.2)
        return [Math.cos(a) * r, spring + Math.sin(a) * r, z]
      }
      m.quad(p(i, r, z), p(i, q, Z), p(i + 1, q, Z), p(i + 1, r, z), color)
    }
  }
  arc(7.08, 7.2, 0.1, 0.1, pale)
  arc(8.86, 8.98, 0, 0.14, pale)
  arc(8.98, 9.16, 0.14, 0.16, pale)
  arc(9.16, 9.34, 0.3, 0.44, pale)
  arc(9.34, 9.52, 0.44, 0.44, pale)
  arc(9.52, 9.56, 0.44, -13, slate)
  for (const s of [-1, 1]) {
    // Two pilasters with capitals of rams' heads, under an entablature.
    for (const [a, b] of [
      [8.8, 9.77],
      [7.05, 8.1],
    ]) {
      const x = (s * (a + b)) / 2
      m.box(x, 3.6, 0.07, b - a, 7.9, 0.18, pale)
      m.box(x, 3.6, 0.1, b - a + 0.16, 0.34, 0.26, pale)
      m.box(x, 11.9, 0.14, b - a + 0.2, 0.14, 0.34, pale)
      for (const k of [-1, 1]) boss(m, x + k * 0.36, 11.7, 0.16, 0.36, 0.36, 0.2, pale)
      boss(m, x, 11.72, 0.16, 0.3, 0.4, 0.16, pale)
    }
    const c = s * 8.4
    for (const [y, h, out, w] of [
      [12.05, 0.36, 0.22, 2.95],
      [12.42, 0.75, 0.14, 2.8],
      [13.18, 0.16, 0.3, 3],
      [13.34, 0.26, 0.55, 3.3],
      [5.72, 0.12, 0.04, 2.8],
      [0, 0.72, 0.1, 2.9],
    ])
      m.box(c, y, out / 2, w, h, out, pale)
    // The pedestal of the statue.
    m.box(s * 8.42, 0, 0.62, 2.75, 3.1, 1.25, stone)
    m.box(s * 8.42, 0, 0.66, 2.95, 0.7, 1.36, pale)
    m.box(s * 8.45, 3.05, 0.66, 3, 0.14, 1.4, pale)
    m.box(s * 8.45, 3.19, 0.68, 3.2, 0.16, 1.56, pale)
    // Canted walls lead back to the wings.
    const from: [number, number] = [s * 9.8, -1.15],
      turn: [number, number] = [s * 11, -1.15],
      to: [number, number] = [s * 12.3, wing]
    for (const [p, q] of [
      [from, turn],
      [turn, to],
    ]) {
      const [l, r] = s > 0 ? [p, q] : [q, p]
      m.quad([l[0], 0, l[1]], [r[0], 0, r[1]], [r[0], 17, r[1]], [l[0], 17, l[1]], stone, Finish.stone)
      const nx = (r[1] - l[1]) * -1,
        nz = r[0] - l[0],
        n = Math.hypot(nx, nz)
      for (const [y, h, out] of strings) {
        const e: [number, number] = [(nx / n) * out, (nz / n) * out]
        const [a, b, c, d] = [l, r, [r[0] + e[0], r[1] + e[1]], [l[0] + e[0], l[1] + e[1]]]
        m.quad([d[0], y, d[1]], [c[0], y, c[1]], [c[0], y + h, c[1]], [d[0], y + h, d[1]], pale)
        m.quad([d[0], y + h, d[1]], [c[0], y + h, c[1]], [b[0], y + h, b[1]], [a[0], y + h, a[1]], pale)
        if (y > 3) m.quad([a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]], pale)
      }
    }
  }
  // The slate sweeps up from the eaves to the ridge on both sides.
  const roof = new Shape()
  const curve: [number, number][] = [
    [11.6, eaves],
    [10.4, 17.7],
    [9.5, 18.9],
    [8.6, 20.5],
    [7.6, 22.5],
    [6.3, 25],
  ]
  roof.moveTo(-11.6, eaves)
  for (const [x, y] of curve) roof.lineTo(x, y)
  for (const [x, y] of [...curve].reverse()) roof.lineTo(-x, y)
  m.slab(roof, -7.2, 10.6, slate, Finish.slate)

  // The screen inside the arch.
  const upper = [-4.5, 0, 4.48].map((x): Hole => ({ x, w: 1.88, y: 9.66, top: 14.45, rise: 0.34 }))
  const lower = [-4.48, 4.5].map((x): Hole => ({ x, w: 1.45, y: 1.8, top: 4.85, rise: 0.16 }))
  const door: Hole = { x: 0, w: 3.9, y: 0, top: 7.71, rise: 1.95 }
  wall(m, -7.1, 7.1, 9.2, spring, rear, upper, 0.3)
  wall(m, -7.1, 7.1, 0, 9.2, rear, [...lower, door], 0.4)
  for (const h of upper) {
    frame(m, h, rear, 0.3, 0.12)
    sashes(m, h, rear - 0.3, 6)
  }
  for (const h of lower) {
    frame(m, h, rear, 0.28, 0.12)
    sashes(m, h, rear - 0.4, 4)
    m.box(h.x, 1.62, rear + 0.1, 1.95, 0.18, 0.26, pale)
    for (let i = 0; i < 9; i++)
      m.box(h.x - 0.66 + i * 0.165, 1.8, rear - 0.08, 0.035, 3, 0.035, 0x1d1d1c, Finish.iron)
    for (const y of [2.6, 3.5, 4.4]) m.box(h.x, y, rear - 0.08, 1.45, 0.04, 0.04, 0x1d1d1c, Finish.iron)
    // Round window in its wreath.
    const y = 6.97
    const c = (k: number, r: number, z: number): [number, number, number] => {
      const a = (k / 24) * 2 * Math.PI
      return [h.x + Math.cos(a) * r, y + Math.sin(a) * r, z]
    }
    for (let k = 0; k < 24; k++) {
      m.quad(
        c(k, 0.66, rear + 0.06),
        c(k, 0.86, rear + 0.16),
        c(k + 1, 0.86, rear + 0.16),
        c(k + 1, 0.66, rear + 0.06),
        pale,
      )
      m.quad(
        c(k, 0.86, rear + 0.16),
        c(k, 0.94, rear),
        c(k + 1, 0.94, rear),
        c(k + 1, 0.86, rear + 0.16),
        pale,
      )
      m.quad(
        [h.x, y, rear + 0.03],
        c(k, 0.67, rear + 0.03),
        c(k + 1, 0.67, rear + 0.03),
        [h.x, y, rear + 0.03],
        0x1b1f21,
        Finish.iron,
      )
    }
  }
  // The door: two leaves, each a tall panel, a small one and a carved one.
  m.quad(
    [-1.95, 0, rear - 0.4],
    [1.95, 0, rear - 0.4],
    [1.95, 7.7, rear - 0.4],
    [-1.95, 7.7, rear - 0.4],
    oak,
    Finish.iron,
  )
  for (const s of [-1, 1]) {
    for (const [y, h] of [
      [0.3, 0.75],
      [1.2, 2.1],
      [3.5, 0.35],
      [4.1, 1.3],
    ]) {
      m.box(s * 0.98, y, rear - 0.38, 1.45, h, 0.08, 0x40342a, Finish.iron)
      m.box(s * 0.98, y + 0.12, rear - 0.34, 1.15, h - 0.24, 0.08, oak, Finish.iron)
    }
    m.box(s * 0.98, 3.36, rear - 0.3, 1.8, 0.12, 0.2, 0x40342a, Finish.iron)
    m.box(s * 2.35, 0, rear + 0.08, 0.5, 5.5, 0.18, pale)
  }
  m.box(0, 5.5, rear - 0.25, 3.9, 0.26, 0.3, 0x40342a, Finish.iron)
  frame(m, { ...door, y: 5.75 }, rear, 0.62, 0.16)
  carve(m, 'arms', flat('arms', rear - 0.38), 0x4a3d31)
  for (const [y, h, out, a, b] of [
    [5.5, 0.26, 0.2, 2.1, 6.95],
    [0, 0.65, 0.12, 2.6, 6.95],
  ])
    for (const s of [-1, 1]) m.box((s * (a + b)) / 2, y, rear + out / 2, b - a, h, out, pale)
  for (const [y, h, out] of [
    [8.78, 0.2, 0.14],
    [8.98, 0.2, 0.22],
    [9.18, 0.42, 0.45],
    [14.95, 0.16, 0.2],
    [15.11, 0.36, 0.5],
  ])
    m.box(0, y, rear + out / 2, 14.1, h, out, pale)
  eggs(m, 0, 9.1, rear + 0.24, 13.8, 0.14)
  for (const s of [-1, 1])
    for (const x of [2, 2.75, 6.45]) m.box(s * x, 9.6, rear + 0.05, 0.5, 5.4, 0.12, pale)
  for (const name of ['lion-left', 'lion-right', 'crown-mask', 'wreath-left', 'wreath-right'] as const)
    carve(m, name, flat(name, rear + 0.1))
  carve(m, 'hercules', flat('hercules', rear + 0.2))

  // The king between Prudence and Justice, before a wall that lies in shade.
  const field: [number, number, number][] = Array.from({ length: 25 }, (_, i) => {
    const a = (i / 24) * Math.PI
    return [Math.cos(a) * 7.15, spring + Math.sin(a) * 7.15, niche]
  })
  for (let i = 1; i < field.length; i++)
    m.quad([0, spring - 0.6, niche], field[i - 1], field[i], [0, spring - 0.6, niche], soot)
  m.quad([-7.15, 15.3, niche], [7.15, 15.3, niche], [7.15, spring, niche], [-7.15, spring, niche], soot)
  m.quad(
    [-7.1, 15.47, rear + 0.5],
    [7.1, 15.47, rear + 0.5],
    [7.1, 15.47, niche],
    [-7.1, 15.47, niche],
    pale,
  )
  m.box(0, 15.47, niche + 0.45, 4.3, 2, 0.9, pale)
  m.box(0, 15.47, niche + 0.5, 5, 0.42, 1, pale)
  m.box(0, 17.47, niche + 0.5, 4.75, 0.3, 1.05, pale)
  m.box(0, 15.98, niche + 0.92, 3.6, 1.35, 0.04, stone)
  carve(m, 'king', flat('king', niche - 0.02))
  carve(m, 'prudence', flat('prudence', niche))
  carve(m, 'justice', flat('justice', niche))
  carve(m, 'mars', flat('mars', 0.1))
  carve(m, 'minerva', flat('minerva', 0.1))
  const { outer, legs, mid } = drawn.ring
  carve(m, 'trophies', (u, v, h) => {
    const s = u - 0.07,
      r = outer - v + 0.07
    const a = Math.min(Math.PI, Math.max(0, (s - legs) / mid))
    const low = Math.max(0, legs - s) + Math.max(0, s - legs - Math.PI * mid)
    return [-Math.cos(a) * r, spring + Math.sin(a) * r - low, h - 0.01]
  })
}

// A slate slope with four sides that ends in a small leaded terrace.
function hipped(m: Mass, x: number) {
  const base = [
    [x - 9.6, 0],
    [x + 9.6, 0],
    [x + 9.6, back - 0.6],
    [x - 9.6, back - 0.6],
  ]
  const top = [
    [x - 2.6, -7.2],
    [x + 2.6, -7.2],
    [x + 2.6, -12.8],
    [x - 2.6, -12.8],
  ]
  for (let i = 0; i < 4; i++) {
    const [a, b, c, d] = [base[i], base[(i + 1) % 4], top[(i + 1) % 4], top[i]]
    m.quad(
      [a[0], eaves, a[1]],
      [b[0], eaves, b[1]],
      [c[0], 25.1, c[1]],
      [d[0], 25.1, d[1]],
      slate,
      Finish.slate,
    )
    for (const y of [25.5, 25.9]) m.beam([d[0], y, d[1]], [c[0], y, c[1]], 0.06, 0x24272a)
    for (let k = 0; k < 6; k++)
      m.beam(
        [d[0] + ((c[0] - d[0]) * k) / 6, 25.1, d[1] + ((c[1] - d[1]) * k) / 6],
        [d[0] + ((c[0] - d[0]) * k) / 6, 25.9, d[1] + ((c[1] - d[1]) * k) / 6],
        0.05,
        0x24272a,
      )
  }
  m.quad(
    [top[0][0], 25.1, top[0][1]],
    [top[1][0], 25.1, top[1][1]],
    [top[2][0], 25.1, top[2][1]],
    [top[3][0], 25.1, top[3][1]],
    0x4c4e4c,
    Finish.lead,
  )
}

export function northFront(m: Mass) {
  for (const s of [-1, 1]) {
    const length = (a: number, b: number, z: number, bays: number[], passage = false) =>
      run(
        m,
        Math.min(s * a, s * b),
        Math.max(s * a, s * b),
        z,
        bays.map((x) => s * x),
        passage,
        z === near,
      )
    length(83.2, 101.2, near, [98.3, 94.3, 90.1, 86.1])
    length(67.2, 83.2, wing, [81.2, 77.3, 73.4, 69.5])
    length(61.3, 67.2, wing + 0.35, [64.25], true)
    length(37.7, 61.3, wing, [59, 55.2, 51.5, 47.6, 43.7, 40])
    length(31.8, 37.7, wing + 0.35, [34.8])
    length(16.3, 31.8, wing, [29.85, 25.95, 22.05, 18.2])
    length(12.2, 16.3, wing + 0.35, [13.9])
    for (const x of [66.6, 61.9, 37.15, 32.4, 15.75]) quoin(m, s * x, wing + 0.35)
    for (const x of [100.6, 83.8]) quoin(m, s * x, near)
    // The sides and the back of the corner pavilion.
    const out = s * 101.2,
      into = s * 83.2
    const deep = (x: number, z: number, Z: number, bearing: number) =>
      m.at(x, 0, (z + Z) / 2, bearing, () => {
        const half = Math.abs(z - Z) / 2
        const n = Math.max(1, Math.round((2 * half) / 4.6))
        run(
          m,
          -half,
          half,
          0,
          Array.from({ length: n }, (_, i) => ((i + 0.5) / n - 0.5) * 2 * half * 0.92),
        )
      })
    deep(out, near, back, -s * 90)
    m.at(into, 0, (near + wing) / 2, s * 90, () => run(m, -(near - wing) / 2, (near - wing) / 2, 0, [0]))
    m.box(s * 92.2, 0, back - 0.05, 18, eaves, 0.1, stone, Finish.facade)
    hipped(m, s * 92.2)
    // Its dormer with two windows under a stand of arms.
    m.box(s * 92.2, eaves, -2.4, 6.6, 2.3, 2.6, stone)
    m.box(s * 92.2, eaves + 2.3, -2.3, 7.2, 0.3, 3, pale)
    for (const k of [-1, 1]) {
      const h: Hole = { x: s * 92.2 + k * 2.05, w: 1.3, y: eaves + 0.25, top: eaves + 1.95, rise: 0.25 }
      frame(m, h, -1.1, 0.22, 0.1)
      sashes(m, h, -1.08, 3)
      m.box(s * 92.2 + k * 3.7, eaves, -2.2, 0.9, 1.5, 2.2, pale)
    }
    m.at(s * 92.2, eaves + 2.6, -1.7, 0, () => stamp(m, 'stand of arms', arms))
    // Returns of the bays that stand forward.
    for (const x of [67.2, 61.3, 37.7, 31.8, 16.3]) m.box(s * x, 0, wing + 0.17, 0.05, eaves, 0.4, stone)
    for (const x of [77.3, 73.4, 64.25, 55.2, 51.5, 47.6, 43.7, 34.8, 25.95, 22.05, 13.9])
      m.at(s * x, eaves, wing + 0.42, 0, () => stamp(m, 'armour', armour))
    for (const [x, z] of [
      [66.6, wing],
      [61.9, wing],
      [37.15, wing],
      [32.4, wing],
      [15.75, wing],
      [100.6, near],
      [83.8, near],
    ])
      m.at(s * x, eaves, z + 0.15, 0, () => stamp(m, 'fire pot', firePot))
    // Chimneys on the northern slope and over the corner, at their surveyed places.
    for (const [x, z] of [
      [75.8, -9.6],
      [68.2, -9.6],
      [61.9, -9.6],
      [53.5, -9.6],
      [46.2, -9.6],
      [20.2, -9.6],
      [87, -14.5],
      [94.5, -18],
    ]) {
      m.box(s * x, 20, z, 1.6, 6.3, 2.5, brick)
      m.box(s * x, 26.3, z, 1.9, 0.3, 2.8, pale)
      for (const k of [-0.8, 0, 0.8]) m.box(s * x, 26.6, z + k, 0.36, 0.7, 0.36, 0x4b392e)
    }
  }
  // The long roof, and the plain back towards the courts.
  const half = 90
  m.quad(
    [-half, eaves, wing + 0.5],
    [half, eaves, wing + 0.5],
    [half, ridge, -12.4],
    [-half, ridge, -12.4],
    slate,
    Finish.slate,
  )
  m.quad(
    [half, eaves, back - 0.5],
    [-half, eaves, back - 0.5],
    [-half, ridge, -12.4],
    [half, ridge, -12.4],
    slate,
    Finish.slate,
  )
  for (const s of [-1, 1]) m.box(s * 48, ridge - 0.1, -12.4, 83, 0.25, 0.5, 0x4c4e4c, Finish.lead)
  m.box(0, 0, back - 0.05, 170, eaves, 0.1, stone, Finish.facade)
  gate(m)
}
