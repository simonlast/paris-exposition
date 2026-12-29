import { Color, Vector3 } from 'three'
import { Form, letters, type XYZ } from '../cours/form.ts'
import { arch, ellipse, rect, rim, wall, type P } from './alsace.ts'
import { teaTerrace } from './bretagneGarden.ts'
import relief from './bretonRelief.json' with { type: 'json' }
import {
  granite as streetGranite,
  innSign,
  stoop,
  streetArch,
  streetDoor,
  streetWindow,
  surrounds,
} from './bretagneStreet.ts'
import { rubble } from './masonry.ts'
import { bretagne } from './plan.ts'
import { slates } from './slates.ts'

// Ti Breiz, the house of Brittany by Lucien Vaugeois, plot 128 of the scene. Metres in
// its own frame: the origin is the north-west corner, x runs south along the west front,
// z comes out of it towards the west, y is up. The cameras of A45689S, A47993 and plate
// II-60 were solved together. The rooms were not photographed, so they stay dim behind
// their glass. See research/atlas/bretagne.md.
const cream = 0x989590
const pale = 0xb9b6af
// Woodwork against the wall beside it in A45689S and A47993. The shutters have faded.
const blue = 0x76819f
const faded = 0x929ab4
const granite = [0x8f8e8b, 0x858481, 0x969591, 0x898885, 0x91908c]
// Blue-grey, against the sunlit coping of the ridge in A45611S. The joints hardly show there.
const slate = [0x7d8086, 0x82848a, 0x797c83, 0x888a8f, 0x7f8288, 0x7b7e85]
const zinc = 0x8b9196
const dark = 0x2a2723
const roofing = { colours: slate, bed: 0x565b63 }

// The four slopes. Each gives its height at a point of the plan.
const top = { x: 5.76, y: 13.45, z: -7.78 }
const west = (z: number) => top.y - 1.1 * (z - top.z)
const south = (x: number) => top.y - 1.025 * (x - top.x)
const north = (x: number) => top.y - 1.048 * (top.x - x)
const end = -21.7
const verge = 12.14
const upper = 11.3 // outer face of the wall over the low south rooms
const dormers = [-6.9, -11.1, -15.15]
const low = {
  // Where the eaves of A45440 and A45610S meet, and in line with those of A45689S and A47993.
  eave: 3.5,
  crest: 5.82,
  a: [12, 0.7],
  b: [17.8, -4.4],
  c: [17.97, -19.8],
  d: [12.27, -23],
  A: [11.83, -2.51],
  // Set so that each slope is one plane, at most 0.2 m from where the plates put them.
  B: [13.95, -4.38],
  C: [14.11, -18.675],
  D: [11.87, -19.93],
}
// The floor of the house, at the head of the steps to its front door.
const sill = bretagne.steps.rise * bretagne.steps.count
export const outline: P[] = bretagne.walls as unknown as P[]

const stoneColour = (f: Form) => {
  f.use('stone', granite[Math.floor(f.random() * granite.length)], f.vary(0.07))
}
// Dressed granite, squared and even in tone (A47993, A45689S), a little proud of the roughcast. Box by centre, foot and size.
function block(
  f: Form,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  colours = granite,
) {
  f.at(0, 0, z + d / 2 - 0.016, 0, () =>
    rubble(f, x, y, w - 0.014, h, 0.022, d - 0.016, colours, 0.32, true),
  )
}
// The course above the footing. Blocks of uneven length with a raked joint, and here
// and there one that hangs a little lower, as if the wall had been built with them.
function course(f: Form, from: number, to: number, y = 0.5, h = 0.22) {
  let x = from
  while (x < to - 0.05) {
    let w = 0.42 + 0.75 * f.random()
    if (to - x - w < 0.35) w = to - x
    const drop = f.random() < 0.06 ? 0.1 : 0.02 * f.random()
    block(f, x + w / 2, y - drop, -0.018, w - 0.018, h + drop, 0.1)
    x += w
  }
}
// The same where the photographs show each joint.
function joints(f: Form, at: number[], y = 0.5, h = 0.23) {
  for (let i = 1; i < at.length; i++)
    block(f, (at[i - 1] + at[i]) / 2, y, -0.018, at[i] - at[i - 1] - 0.016, h, 0.1)
}
function loose(f: Form, at: [number, number, number, number][], colours = granite) {
  for (const [x, y, w, h] of at) block(f, x, y, -0.016, w, h, 0.09, colours)
}

// Painted casements in a reveal: frame, one or more lights, thin glazing bars.
export interface Sash {
  lights?: number
  cols?: number
  rows?: number
  frame?: number
  curtain?: number
  dim?: number
  colour?: number
}
export function sash(
  f: Form,
  [l, b, r, t]: number[],
  z: number,
  { lights = 2, cols = 2, rows = 3, frame = 0.07, curtain = 0, dim = 0.9, colour = blue }: Sash = {},
) {
  f.use('plaster', colour)
  rim(f, rect(l, b, r, t), rect(l + frame, b + frame, r - frame, t - frame), z, 0.09)
  const w = (r - l - 2 * frame) / lights
  for (let i = 0; i < lights; i++) {
    const [x0, x1] = [l + frame + i * w, l + frame + (i + 1) * w]
    f.use('plaster', colour)
    if (i) f.box(x0, b + frame, z - 0.045, 0.045, t - b - 2 * frame, 0.1, 0.006)
    const [g0, g1, h0, h1] = [x0 + 0.022, x1 - 0.022, b + frame, t - frame]
    f.paint(colour, 0.97)
    rim(f, rect(g0, h0, g1, h1), rect(g0 + 0.045, h0 + 0.05, g1 - 0.045, h1 - 0.045), z - 0.016, 0.05)
    for (let k = 1; k < cols; k++)
      f.box(g0 + ((g1 - g0) * k) / cols, h0, z - 0.04, 0.022, h1 - h0, 0.032)
    for (let k = 1; k < rows; k++)
      f.box((g0 + g1) / 2, h0 + ((h1 - h0) * k) / rows - 0.011, z - 0.04, g1 - g0, 0.022, 0.03)
    if (curtain) cafe(f, g0 + 0.03, g1 - 0.03, h0, h0 + (h1 - h0) * curtain, z - 0.13)
  }
  f.use('pane', 0x9aa8a8)
  f.quad([l, b, z - 0.045], [r, b, z - 0.045], [r, t, z - 0.045], [l, t, z - 0.045])
  if (dim) room(f, [l, b, r, t], z - 0.1, dim)
}
// Dark walls right behind a window whose room nobody saw.
export function room(f: Form, [l, b, r, t]: number[], z: number, deep: number) {
  f.use('plaster', 0x3a352d)
  const [L, B, R, T] = [l - 0.12, b - 0.12, r + 0.12, t + 0.12]
  f.quad([L, B, z - deep], [R, B, z - deep], [R, T, z - deep], [L, T, z - deep])
  f.quad([L, B, z], [L, B, z - deep], [L, T, z - deep], [L, T, z])
  f.quad([R, B, z - deep], [R, B, z], [R, T, z], [R, T, z - deep])
  f.paint(0x25211c)
  f.quad([L, T, z - deep], [R, T, z - deep], [R, T, z], [L, T, z])
  f.quad([L, B, z], [R, B, z], [R, B, z - deep], [L, B, z - deep])
}
// Short curtains on a rod across the lower panes (A47993).
function cafe(f: Form, l: number, r: number, b: number, t: number, z: number) {
  f.use('metal', 0xb09a62)
  f.tube(
    [
      [l, t, z],
      [r, t, z],
    ],
    0.006,
    5,
  )
  const n = Math.max(10, Math.round((r - l) / 0.022))
  const at = (i: number, y: number): XYZ => {
    const u = i / n,
      q = u * (r - l) * 62 + 3 * Math.sin(u * 9 + l * 5)
    return [l + (r - l) * u, y, z + 0.014 * Math.sin(q) * (y < t ? 1.25 : 0.8)]
  }
  for (let i = 0; i < n; i++) {
    f.use(
      'plaster',
      0xd2c8b2,
      0.9 + 0.12 * Math.sin((i / n) * (r - l) * 62 + 3 * Math.sin((i / n) * 9 + l * 5)),
    )
    const [p, q, s, u] = [at(i, b), at(i + 1, b), at(i + 1, t + 0.012), at(i, t + 0.012)]
    f.quad(p, q, s, u)
    f.quad(q, p, u, s)
  }
}
// Ledged shutter laid back against the wall, with a hole cut near its head.
function shutter(f: Form, l: number, b: number, r: number, t: number, round: boolean, z = 0.03) {
  const [x, y] = [(l + r) / 2, t - 0.27]
  const hole = round ? ellipse(x, y, 0.075, 0.075, 18) : rect(x - 0.1, y - 0.11, x + 0.1, y + 0.11)
  f.use('plaster', faded)
  // Three boards with a shallow groove between them.
  wall(f, rect(l, b, r, t), z + 0.03, 0.03, [hole])
  f.use('plaster', 0x5f6b90)
  for (const k of [1, 2]) {
    const g = l + ((r - l) * k) / 3
    if (Math.abs(g - x) > 0.11) f.box(g, b + 0.005, z + 0.0305, 0.006, t - b - 0.01, 0.002)
  }
  f.use('plaster', 0x6d6a62)
  f.quad(
    ...([
      [x - 0.12, y - 0.13, z - 0.012],
      [x + 0.12, y - 0.13, z - 0.012],
      [x + 0.12, y + 0.13, z - 0.012],
      [x - 0.12, y + 0.13, z - 0.012],
    ] as [XYZ, XYZ, XYZ, XYZ]),
  )
  // A board across the foot. No strap or stay shows on any of the photographs.
  f.use('plaster', faded, 0.95)
  f.box(x, b, z + 0.036, r - l - 0.004, 0.2, 0.012, 0.003)
}
// A half-round gutter between two points, on straps every 60 cm.
function gutter(f: Form, a: XYZ, b: XYZ, r = 0.075) {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]),
    [dx, dz] = [(b[0] - a[0]) / l, (b[2] - a[2]) / l]
  const p = (t: number, k: number, q: number): XYZ => {
    const c = Math.cos(q) * k,
      s = Math.sin(q) * k
    return [a[0] + dx * t - dz * c, a[1] + ((b[1] - a[1]) * t) / l + s, a[2] + dz * t + dx * c]
  }
  f.use('zinc', zinc)
  for (let i = 0; i < 8; i++) {
    const [u, v] = [Math.PI + (i * Math.PI) / 8, Math.PI + ((i + 1) * Math.PI) / 8]
    f.quad(p(0, r, u), p(l, r, u), p(l, r, v), p(0, r, v))
    f.quad(p(0, r - 0.004, v), p(l, r - 0.004, v), p(l, r - 0.004, u), p(0, r - 0.004, u))
  }
  for (const e of [0, l])
    for (let i = 0; i < 8; i++) {
      const [u, v] = [Math.PI + (i * Math.PI) / 8, Math.PI + ((i + 1) * Math.PI) / 8]
      f.tri(p(e, 0, 0), p(e, r, u), p(e, r, v))
      f.tri(p(e, 0, 0), p(e, r, v), p(e, r, u))
    }
  for (const e of [0, Math.PI]) f.tube([p(0, r, e), p(l, r, e)], 0.008, 6)
  f.paint(0x767c80)
  for (let t = 0.25; t < l; t += 0.6)
    f.tube(
      Array.from({ length: 7 }, (_, i) => p(t, r + 0.006, Math.PI + (i * Math.PI) / 6)),
      0.007,
      4,
    )
}
// Downpipe through its bends, with a collar where two lengths join.
function pipe(f: Form, line: XYZ[], collars: number[] = []) {
  f.use('zinc', zinc)
  const smooth: XYZ[] = []
  line.forEach((p, i) => {
    if (!i || i === line.length - 1) return smooth.push(p)
    const [a, b] = [line[i - 1], line[i + 1]]
    const pull = (q: XYZ, k: number): XYZ => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]),
        m = Math.min(0.12, l / 2.2) * k
      return [
        p[0] + ((q[0] - p[0]) * m) / l,
        p[1] + ((q[1] - p[1]) * m) / l,
        p[2] + ((q[2] - p[2]) * m) / l,
      ]
    }
    smooth.push(pull(a, 1), pull(a, 0.4), pull(b, 0.4), pull(b, 1))
  })
  f.tube(smooth, 0.045, 12)
  const foot = line[line.length - 1]
  for (const y of collars) f.box(foot[0], y, foot[2], 0.115, 0.06, 0.115, 0.02)
}
// Ridge of half-round tiles, each with a small tooth (A47993).
function crest(f: Form, a: XYZ, b: XYZ) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    n = Math.round(l / 0.33)
  const at = (t: number, h = 0): XYZ => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t + h,
    a[2] + (b[2] - a[2]) * t,
  ]
  for (let i = 0; i < n; i++) {
    f.use('tile', slate[i % slate.length], 0.85 * f.vary(0.08))
    f.tube([at(i / n), at((i + 1.08) / n)], (t) => (t ? 0.075 : 0.088), 10)
    const [x, y, z] = at((i + 0.12) / n, 0.06)
    f.box(x, y - 0.01, z, 0.05, 0.1, 0.05, 0.012)
  }
}
// Lead over a hip or in a valley.
function lead(f: Form, a: XYZ, b: XYZ, r = 0.035) {
  f.use('zinc', 0x7c848e)
  f.tube([a, b], r, 8)
}
function spike(f: Form, x: number, y: number, z: number, h: number) {
  f.use('zinc', 0xa9adae)
  f.lathe(
    x,
    z,
    [
      [y - 0.3, 0.24],
      [y - 0.05, 0.17],
      [y + 0.05, 0.14],
      [y + h - 0.1, 0.066],
    ],
    4,
  )
  f.use('zinc', 0x4e5156)
  f.box(x, y + h - 0.1, z, 0.26, 0.03, 0.26, 0.006)
  f.box(x, y + h - 0.07, z, 0.08, 0.05, 0.08, 0.01)
}
// Sloped coping of a gable, a flat white band that stands over the slates.
function coping(f: Form, a: P, b: P, z: number, d = 0.28, up = 0.09) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]],
    l = Math.hypot(dx, dy),
    n: P = [(-dy / l) * up, (dx / l) * up]
  const s = n[1] < 0 ? -1 : 1
  const line: P[] = [a, b, [b[0] + s * n[0], b[1] + s * n[1]], [a[0] + s * n[0], a[1] + s * n[1]]]
  wall(f, line, z, d)
}

function chimney(f: Form, x: number, z: number, w: number, d: number, foot: number, crown: number) {
  const shoulder = crown - 0.72
  f.use('patchy', cream)
  const [a, b] = [
    [w / 2, d / 2],
    [w / 2 - 0.17, d / 2 - 0.17],
  ]
  const ring = (k: number[], y: number): XYZ[] => [
    [x - k[0], y, z + k[1]],
    [x + k[0], y, z + k[1]],
    [x + k[0], y, z - k[1]],
    [x - k[0], y, z - k[1]],
  ]
  // One skin from the roof to the top: a rounded box left a bright slit under the cap.
  const [o, p, q] = [ring(a, foot), ring(a, shoulder), ring(b, crown)]
  for (let i = 0; i < 4; i++) f.quad(o[i], o[(i + 1) % 4], p[(i + 1) % 4], p[i])
  for (let i = 0; i < 4; i++) f.quad(p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i])
  f.quad(q[0], q[1], q[2], q[3])
  // Square vents under the shoulder, dark inside a pale edge.
  const vents = (wide: number, face: number, bearing: number) =>
    f.at(x, 0, z, bearing, () => {
      const n = wide > 1 ? 2 : 1
      for (let i = 0; i < n; i++) {
        const u = n === 1 ? 0 : (i - 0.5) * wide * 0.46
        f.use('plaster', 0x1d1b19)
        f.box(u, shoulder - 0.38, face, 0.27, 0.3, 0.006)
        f.use('patchy', cream)
        rim(
          f,
          rect(u - 0.15, shoulder - 0.4, u + 0.15, shoulder - 0.06),
          rect(u - 0.13, shoulder - 0.38, u + 0.13, shoulder - 0.08),
          face + 0.005,
          0.02,
        )
      }
    })
  vents(w, d / 2, 0)
  vents(w, d / 2, 180)
  vents(d, w / 2, 90)
  vents(d, w / 2, -90)
}

// Measured on A45689S, A47993 and plate II-60 straightened to the wall: three cameras, so the
// depth of each window is known as well.
function westFront(f: Form) {
  const windows = [
    { l: 2.69, r: 4.25, shut: [1.87, 5.03], over: 3.45 },
    { l: 9.08, r: 10.6, shut: [8.32, 11.42], over: 9.9 },
  ]
  const door = rect(5.95, sill, 8, 3.2)
  f.use('patchy', cream)
  wall(f, rect(0, 0, 11.86, 4.85), 0, 0.46, [...windows.map(({ l, r }) => rect(l, 1.54, r, 3.13)), door])
  for (const { l, r, shut, over } of windows) {
    sash(f, [l, 1.54, r, 3.13], -0.36, { rows: 3, curtain: l > 5 ? 0.667 : 0, frame: 0.075 })
    // A single long stone for the lintel, and a thinner one to sit under the sill.
    block(f, over, 3.15, 0.012, 2.06, 0.49, 0.11)
    block(f, over - 0.02, 1.33, 0.06, 1.88, 0.21, 0.3)
    shutter(f, shut[0], 1.55, l - 0.02, 3.13, true)
    shutter(f, r + 0.03, 1.55, shut[1], 3.13, true)
  }
  joints(f, [0.63, 1.5, 2.28, 2.78, 3.3, 3.65, 4.32, 5.17, 5.93])
  joints(f, [8.44, 8.85, 9.6, 10.25, 10.52, 11.05])
  block(f, 11.45, 0.32, -0.018, 0.8, 0.41, 0.12)
  loose(f, [
    [1.36, 1.51, 0.55, 0.25],
    [1.98, 0.05, 0.62, 0.25],
    [11.62, 0, 0.46, 0.27],
  ])
  quoins(f)

  // Doorway, a plank door folded back into a dark hall, and the name over it.
  room(f, [5.95, sill, 8, 3.2], -0.46, 1.5)
  f.at(7.86, 0, -0.4, 84, () => {
    f.use('plaster', blue, 0.92)
    f.box(-0.5, sill + 0.03, 0, 0.9, 2.42, 0.05, 0.006)
    f.paint(blue)
    for (const y of [0.9, 1.8, 2.75]) f.box(-0.5, y, 0.03, 0.86, 0.11, 0.03, 0.006)
  })
  // Its name stands on the long lintel, small and close under the tie of the porch (A47993).
  block(f, 6.95, 3.07, 0.012, 3.4, 0.48, 0.12)
  f.use('plaster', 0x2b2a2c)
  letters(f, 'BRETAGNE', 7.14, 3.235, 0.076, 1.3, 0.165, 0.022, 0.04)
}
// Granite at the north-west corner, with the course carried round it and a heavy stone at the foot
// (plate II-60 for both sides, A45689S for the front).
function quoins(f: Form) {
  for (const [y, h, west, north, proud] of [
    [0, 0.45, 0.78, 0.86, 0.06],
    [0.46, 0.27, 0.62, 0.77, 0.035],
    [0.74, 0.37, 0.75, 0.38, 0.03],
    [1.12, 0.61, 0.44, 0.7, 0.03],
    [1.74, 0.44, 0.6, 0.42, 0.03],
  ])
    block(f, west / 2 - proud, y, proud - north / 2, west, h - 0.012, north)
}

// Steps climb beside the wall to a landing behind the parapet. The front roof runs
// down over it on two brackets.
function porch(f: Form) {
  const { rise, tread, count, first } = bretagne.steps
  const floor = rise * count
  f.use('stone', 0xa5a097)
  // The first step runs out in front of the carved stone, the others end behind the parapet.
  for (let i = 0; i < count - 1; i++) {
    f.paint(granite[(i * 3) % granite.length], 1.06)
    const x = first + i * tread
    f.box((x + 6.2) / 2, 0, 0.82, 6.2 - x, rise * (i + 1), 1.62, 0.016)
    if (!i) f.box(x + 0.14, 0, 1.79, 0.28, rise, 0.42, 0.016)
  }
  f.paint(0x9b968c)
  f.box(
    (first + tread * (count - 1) + 8.3) / 2,
    0,
    0.82,
    8.3 - first - tread * (count - 1),
    floor,
    1.62,
    0.01,
  )
  // Parapet: roughcast, a granite coping and big stones at the corner.
  f.use('patchy', cream)
  f.box(7.02, 0, 1.8, 2.7, 1.27, 0.34)
  f.box(8.22, 0, 0.85, 0.34, 1.27, 1.7)
  f.use('stone')
  let x = 5.78
  for (const w of [0.76, 1.06, 0.8]) {
    block(f, x + w / 2, 1.26, 1.8, w - 0.012, 0.23, 0.42)
    x += w
  }
  block(f, 8.22, 1.26, 0.8, 0.42, 0.23, 1.54)
  // Up from the ground: how high, how far along the front and how far back along the side.
  let y = 0
  for (const [h, w, d] of [
    [0.51, 0.38, 0.88],
    [0.32, 0.8, 0.43],
    [0.42, 0.48, 0.72],
  ]) {
    block(f, 8.42 - w / 2, y, 1.99 - d / 2, w, h - 0.015, d)
    y += h
  }
  carving(f)

  // The front slope carried on over the steps.
  const [l, r, out, eave] = [5.2, 8.78, 1.83, 3.06]
  const head = west(0.36)
  slates(
    f,
    [
      [l, eave, out],
      [r, eave, out],
      [r, head, 0.36],
      [l, head, 0.36],
    ],
    { ...roofing, under: blue },
  )
  gutter(f, [l - 0.02, eave + 0.02, out + 0.07], [r + 0.02, eave + 0.02, out + 0.07], 0.06)
  f.use('plaster', blue)
  for (const x of [l + 0.03, r - 0.03])
    f.bar([x, eave - 0.05, out - 0.02], [x, head - 0.05, 0.34], 0.05, 0.1)
  // Two frames of a post, a tie and a brace, measured on A47993 and A45689S. The tie
  // runs out to the rafter just over the name. The post ends in a collar and a round foot.
  for (const x of [6, 8.32]) {
    f.box(x, 2.1, 0.11, 0.17, 2.3, 0.17, 0.012)
    f.bar([x, 3.45, 0.1], [x, 3.45, 1.36], 0.13, 0.17)
    f.bar([x, 2.3, 0.14], [x, 3.4, 1.26], 0.13, 0.17)
    f.box(x, 1.9, 0.11, 0.165, 0.22, 0.165, 0.03)
    f.paint(pale)
    f.box(x, 2.1, 0.115, 0.2, 0.13, 0.2, 0.012)
    f.paint(blue)
  }
  // The purlin half way up, its cut end left pale.
  f.box((l + r) / 2 - 0.02, 3.62, 0.86, r - l - 0.06, 0.12, 0.12, 0.01)
  f.paint(pale)
  f.box(r - 0.02, 3.62, 0.86, 0.06, 0.12, 0.12, 0.01)
  // The gutter drains by a thin pipe that comes back to the brace and follows it down.
  f.use('metal', zinc)
  f.tube(
    [
      [8.2, eave - 0.03, out + 0.07],
      [8.3, 2.98, 1.45],
      [8.4, 2.95, 0.92],
      [8.4, 2.42, 0.36],
      [8.41, 2.3, 0.24],
      [8.41, 1.95, 0.2],
    ],
    0.028,
    8,
  )
  f.tube(
    [
      [8.78, 1.5, 0.05],
      [8.78, 0.04, 0.05],
    ],
    0.03,
    8,
  )
}

// The carved stone at the head of the steps, a man in a round hat who bends forward. Its
// shape is worked out from the light on two plates, see tools/breton_relief.py. It stays
// as soft as they are.
const carved = {
  ...relief,
  rise: Uint8Array.from(atob(relief.rise), (c) => c.charCodeAt(0)),
  tone: Uint8Array.from(atob(relief.tone), (c) => c.charCodeAt(0)),
}
function carving(f: Form) {
  const [l, r, b, t, z] = [4.87, 5.82, 0.16, 1.61, 1.99]
  block(f, 5.35, 0, 1.73, 1.02, 0.18, 0.6)
  f.use('stone', 0xb9b2a3)
  f.box((l + r) / 2, b, z - 0.23, r - l, t - b, 0.32, 0.02)
  const [L, R, B, T] = [l + 0.11, r - 0.11, b + 0.07, t - 0.14]
  rim(f, rect(l, b, r, t), rect(L, B, R, T), z, 0.07)
  const { width: w, height: h, rise, tone } = carved
  const at = (i: number, j: number): XYZ => {
    const edge = Math.min(i, w - 1 - i, j, h - 1 - j)
    return [
      L + ((R - L) * i) / (w - 1),
      T - ((T - B) * j) / (h - 1),
      z - 0.072 + 0.07 * (rise[j * w + i] / 255) * Math.min(1, edge / 4),
    ]
  }
  // Smooth normals from the neighbours, and a trace of the tone for hollows too fine
  // for the light to find.
  const normal = (i: number, j: number) => {
    const [a, b, c, d] = [
      at(Math.max(0, i - 1), j),
      at(Math.min(w - 1, i + 1), j),
      at(i, Math.min(h - 1, j + 1)),
      at(i, Math.max(0, j - 1)),
    ]
    return new Vector3(b[0] - a[0], 0, b[2] - a[2])
      .cross(new Vector3(0, d[1] - c[1], d[2] - c[2]))
      .normalize()
  }
  const base = new Color(0xaca595)
  const shade = (i: number, j: number): XYZ => {
    const k = 0.5 + 0.78 * (tone[j * w + i] / 255)
    return [base.r * k, base.g * k, base.b * k]
  }
  const corner = (i: number, j: number) => ({ p: at(i, j), n: normal(i, j), c: shade(i, j) })
  f.use('stone')
  for (let j = 1; j < h; j++)
    for (let i = 1; i < w; i++) {
      const [a, b, c, d] = [corner(i - 1, j), corner(i, j), corner(i, j - 1), corner(i - 1, j - 1)]
      f.tri(a.p, b.p, c.p, [a.n, b.n, c.n], undefined, [a.c, b.c, c.c])
      f.tri(a.p, c.p, d.p, [a.n, c.n, d.n], undefined, [a.c, c.c, d.c])
    }
}

// The long dormer over the porch, under a hipped roof of its own.
function lucarne(f: Form) {
  const [l, r, b, t, z] = [5.77, 10.47, 5.0, 6.42, -0.08]
  const back = (y: number) => top.z + (top.y - y) / 1.1
  f.use('plaster', blue)
  // Sill board, posts and rail, then the two pairs of casements.
  f.box((l + r) / 2, b - 0.03, z + 0.03, r - l + 0.12, 0.1, 0.24, 0.012)
  f.box((l + r) / 2, 4.8, z + 0.01, r - l + 0.06, 0.3, 0.22)
  for (const x of [l + 0.1, (l + r) / 2, r - 0.1]) f.box(x, b, z - 0.12, 0.2, 6.92 - b, 0.28, 0.012)
  f.box((l + r) / 2, t - 0.14, z - 0.08, r - l - 0.02, 0.2, 0.15, 0.01)
  f.box((l + r) / 2, b, z - 0.08, r - l - 0.02, 0.14, 0.15, 0.01)
  // A pale apron sheds the rain on to the slates (A45689S).
  f.use('zinc', 0xa3abb8)
  const [ay, az] = [4.94, z + 0.13]
  f.quad(
    [l - 0.07, west(az + 0.07) + 0.03, az + 0.07],
    [r + 0.07, west(az + 0.07) + 0.03, az + 0.07],
    [r + 0.06, ay, az],
    [l - 0.06, ay, az],
  )
  // The wall runs up behind the rafters, so that no gap shows under the eaves.
  f.use('roughcast', pale)
  f.box((l + r) / 2, t + 0.06, z - 0.12, r - l, 6.95 - t - 0.06, 0.1)
  const m = (l + r) / 2
  sash(f, [l + 0.2, b + 0.14, m - 0.1, t - 0.12], z - 0.17, { rows: 2, cols: 2, dim: 0.6 })
  sash(f, [m + 0.1, b + 0.14, r - 0.2, t - 0.12], z - 0.17, { rows: 2, cols: 2, dim: 0.6 })
  // Cheeks down to the slates.
  f.use('roughcast', pale)
  for (const [x, s] of [
    [l + 0.02, -1],
    [r - 0.02, 1],
  ]) {
    const a: XYZ = [x, west(z) - 0.05, z],
      c: XYZ = [x, 6.93, z],
      d: XYZ = [x, 6.93, back(6.93) - 0.05]
    if (s > 0) f.tri(a, d, c)
    else f.tri(a, c, d)
  }
  const [x0, x1, x2, y0, y1, e, k] = [5.01, 11.12, 8.03, 6.49, 8.56, 0.43, -1.5]
  const soffit = { ...roofing, under: 0x8b97ab }
  slates(
    f,
    [
      [x0, y0, e],
      [x1, y0, e],
      [x2, y1, k],
    ],
    soffit,
  )
  slates(
    f,
    [
      [x0, y0, e],
      [x2, y1, k],
      [x2, y1, back(y1)],
      [x0, y0, back(y0)],
    ],
    soffit,
  )
  slates(
    f,
    [
      [x1, y0, e],
      [x1, y0, back(y0)],
      [x2, y1, back(y1)],
      [x2, y1, k],
    ],
    soffit,
  )
  lead(f, [x0, y0 + 0.02, e], [x2, y1 + 0.02, k], 0.02)
  lead(f, [x1, y0 + 0.02, e], [x2, y1 + 0.02, k], 0.02)
  crest(f, [x2, y1 + 0.03, k - 0.1], [x2, y1 + 0.03, back(y1)])
  spike(f, x2, y1 + 0.02, k - 0.05, 0.68)
  // Blue rafter ends all along the eaves.
  f.use('plaster', blue)
  const slope = (y1 - y0) / (e - k)
  for (let x = x0 + 0.55; x < x1 - 0.4; x += 0.46) {
    // Near a hip the rafter stops under the slope of the side.
    const run = Math.min(0.55, (0.8 * Math.min(x - x0, x1 - x) * (y1 - y0)) / 3.05 / slope)
    f.bar([x, y0 - 0.085, e - 0.03], [x, y0 - 0.085 + run * slope, e - 0.03 - run], 0.07, 0.09)
  }
  for (const [x, s] of [
    [x0, 1],
    [x1, -1],
  ])
    for (let q = e - 0.75; q > back(y0) + 0.2; q -= 0.46)
      f.bar(
        [x + s * 0.03, y0 - 0.085, q],
        [x + s * 0.4, y0 - 0.085 + (0.37 * (y1 - y0)) / 3.05, q],
        0.07,
        0.09,
      )
}

function northFront(f: Form) {
  f.at(0, 0, 0, 90, () => {
    const arches = [
      [-5.69, 1.32],
      [-9.2, 1.29],
      [-12.65, 1.28],
    ]
    const [sill, spring, crown] = [1.69, 2.5, 3.7]
    const arched = arches.map(([x, half]) => arch(x, half, sill, spring, crown, 24))
    const { l, b, r, t } = streetWindow
    const small = rect(l, b, r, t)
    const { at: corner, deep } = bretagne.recess
    const loggia = rect(-13.85, 5.3, -8.15, 6.95)
    const gable = rect(-5.83, 5.62, -4.54, 7.2)
    const window = rect(-17.28, 5.62, -16.01, 7.52)
    f.use('patchy', cream)
    wall(
      f,
      [
        [corner, 0],
        [0, 0],
        [0, west(0) - 0.1],
        [-5.12, 10.5],
        [-7.85, 7.32],
        [-13.76, 7.32],
        [-16.35, 12.7],
        [-19.15, 7.02],
        [corner, 7.02],
      ],
      0,
      0.42,
      [...arched, small, streetArch, loggia, gable, window],
    )
    // Beside the door the house steps back towards the bakery.
    f.at(corner, 0, 0, 90, () => wall(f, rect(-deep, 0, 0, 7.02), 0, 0.3))
    wall(f, rect(end, 0, corner + 0.1, north(deep) - 0.05), -deep, 0.42)
    // Copings of the two gables.
    f.use('plaster', pale)
    coping(f, [0.42, west(0.38) - 0.02], [-5.12, 10.58], 0.05)
    coping(f, [-5.12, 10.58], [-7.98, 7.18], 0.05)
    coping(f, [-13.7, 7.2], [-16.35, 12.78], 0.05)
    coping(f, [-16.35, 12.78], [-19.15, 7.12], 0.05)
    course(f, -17.7, -3.4, 0.48, 0.27)
    joints(f, [-3.4, -1.93, -1.35, -0.77], 0.49, 0.26)
    arches.forEach(([x, half], i) => {
      const inner = arch(x, half - 0.075, sill + 0.075, spring, crown - 0.075, 24)
      f.use('plaster', blue)
      rim(f, arched[i], inner, -0.27, 0.08)
      const span = (u: number) =>
        spring + (crown - spring - 0.075) * Math.sqrt(Math.max(0, 1 - (u / (half - 0.075)) ** 2))
      // A pair of casements of two panes between stiles, a narrow light at each side, and the head
      // of the arch over a transom (plate II-60; A48000 for the third).
      for (const [u, w, d] of [
        [0, 0.12, 0.07],
        [-0.65 * half, 0.1, 0.07],
        [0.65 * half, 0.1, 0.07],
        [-0.325 * half, 0.026, 0.036],
        [0.325 * half, 0.026, 0.036],
      ])
        f.box(x + u, sill + 0.05, -0.31, w, span(u) - sill - 0.05, d, 0.004)
      for (const [y, h, d] of [
        [2.12, 0.026, 0.034],
        [2.55, 0.026, 0.034],
        [2.99, 0.12, 0.066],
      ])
        f.box(x, y, -0.31, 2 * half * (y > 2.9 ? 0.9 : 0.97), h, d)
      f.use('pane', 0x9aa8a8)
      f.slab(
        arched[i].map((p) => [...p]),
        -0.316,
        0.001,
      )
      room(f, [x - half, sill, x + half, crown], -0.46, 1)
      // The stones beside the opening turn into it.
      for (const s of [-1, 1])
        for (const [y, h] of [
          [sill, 0.285],
          [sill + 0.3, 0.31],
        ]) {
          f.use('stone', streetGranite[(i + (y > 1.8 ? 2 : 0)) % streetGranite.length], f.vary(0.05))
          f.box(x + s * (half + 0.02), y, -0.13, 0.05, h, 0.27, 0.004)
        }
      block(f, x, sill - 0.2, 0.05, 2 * half + 0.34, 0.19, 0.3, streetGranite)
      // Two dark stones on each side of an opening, over the sill.
      loose(
        f,
        [
          [x - half - 0.35, sill, 0.7, 0.29],
          [x - half - 0.31, sill + 0.3, 0.62, 0.32],
          [x + half + (i ? 0.2 : 0.13), sill, i ? 0.4 : 0.26, 0.29],
          [x + half + (i ? 0.17 : 0.2), sill + 0.3, i ? 0.34 : 0.4, 0.32],
        ],
        streetGranite,
      )
      if (!i) loose(f, [[x + half + 0.34, 1.27, 0.54, 0.4]], streetGranite)
    })
    sash(f, [l, b, r, t], -0.24, { rows: 4, curtain: 1 })
    surrounds(f)
    sash(f, [-5.83, 5.62, -4.54, 7.2], -0.3, { rows: 4 })
    block(f, -5.18, 5.45, 0.05, 1.7, 0.17, 0.26)
    shutter(f, -6.57, 5.62, -5.86, 7.24, false)
    shutter(f, -4.51, 5.62, -3.77, 7.24, false)
    sash(f, [-17.28, 5.62, -16.01, 7.52], -0.3, { rows: 4 })
    block(f, -16.64, 5.45, 0.05, 1.7, 0.17, 0.26)
    shutter(f, -17.8, 5.62, -17.3, 7.52, false)
    shutter(f, -15.99, 5.62, -15.49, 7.52, false)
    // The door, up its stairs: blue boards deep in the granite.
    const d = streetDoor
    room(f, [d.x - d.half, d.foot, d.x + d.half, d.crown], -0.46, 0.8)
    f.use('plaster', 0x7480a4)
    wall(f, streetArch, -0.24, 0.05)
    f.use('plaster', 0x465a8c)
    for (let k = -2; k <= 2; k++) f.box(d.x + k * 0.2, d.foot + 0.02, -0.239, 0.008, 2.25, 0.003)
    f.use('metal', 0x3a3b40)
    for (const y of [1.15, 2.4]) f.box(d.x - 0.14, y, -0.23, 0.76, 0.045, 0.012, 0.004)
    f.box(d.x + 0.42, 1.75, -0.2, 0.05, 0.05, 0.05, 0.018)
    stoop(f)
    innSign(f)
    // Loggia: a deep shaded box, open to the garden. Its two posts stand well back from the front (A48000).
    room(f, [-13.85, 5.3, -8.15, 6.95], -0.4, 1.9)
    for (const x of [-12.95, -9.05]) {
      f.use('patchy', cream, 0.94)
      f.box(x, 5.3, -0.75, 0.5, 1.7, 0.44, 0.02)
      f.at(0, 0, -0.51, 0, () => rubble(f, x, 5.31, 0.84, 0.17, 0.03, 0.42, granite))
    }
    f.use('plaster', blue)
    f.box(-11, 6.8, -0.18, 5.7, 0.17, 0.2, 0.01)
    // Rafters run out under the slope of the roof to its gutter.
    const under = (out: number) => north(-out) - 0.15
    for (let x = -13.6; x < -8.2; x += 0.42)
      f.bar([x, under(-0.05), -0.05], [x, under(0.6), 0.6], 0.09, 0.12)
    f.use('stone')
    block(f, -11, 5.2, 0.03, 5.9, 0.11, 0.3)
    // Plate under it, whose words no photograph shows, and the carved band with two rows of small ornament.
    f.use('plaster', pale)
    f.box(-11.05, 4.4, 0.015, 1.5, 0.57, 0.04, 0.008)
    // Little proud of the wall and nearly as pale, with its corners cut off (plate II-60).
    f.use('plaster', 0xa9a498)
    const field = [
      [-1.9, 2.6],
      [-1.74, 2.38],
      [-0.86, 2.38],
      [-0.7, 2.6],
      [-0.7, 3.04],
      [-0.86, 3.26],
      [-1.74, 3.26],
      [-1.9, 3.04],
    ]
    f.slab(field, -0.01, 0.022)
    f.paint(0x9a9587)
    for (const y of [2.6, 3.03]) f.box(-1.3, y, 0.012, 1.18, 0.012, 0.012)
    for (const y of [2.43, 3.08])
      for (let i = 0; i < 9; i++) {
        const x = -1.7 + i * 0.1
        f.paint(0x7f7a6e)
        rim(
          f,
          ellipse(x, y + 0.06, 0.046, 0.06, 10),
          ellipse(x, y + 0.06, 0.026, 0.036, 10),
          0.024,
          0.012,
        )
        f.box(x, y + 0.045, 0.022, 0.026, 0.03, 0.012, 0.005)
      }
    loose(f, [
      [-2.63, 1.93, 0.43, 0.32],
      [-2.3, 1.52, 0.76, 0.39],
      [-1.44, 1.99, 0.45, 0.29],
      [-3.9, 0.05, 0.45, 0.16],
    ])
  })
}

function lowRooms(f: Form) {
  const face = (from: P, to: P, make: (length: number) => void) =>
    f.at(from[0], 0, from[1], (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI, () =>
      make(Math.hypot(to[0] - from[0], to[1] - from[1])),
    )
  const [a, b, c, d] = [outline[1], outline[2], outline[3], outline[4]]
  const crown = 3.94,
    tall = 3.94
  const bay = (length: number, l: number, r: number) => {
    f.use('patchy', cream)
    wall(f, rect(0, 0, length, tall), 0, 0.4, [rect(l, 1.72, r, 3.24)])
    // Two middle lights in a deeper frame, one more at each side.
    sash(f, [l, 1.72, r, 3.24], -0.13, {
      lights: 4,
      cols: 2,
      rows: 3,
      curtain: 0.667,
      frame: 0.075,
      dim: 1.1,
    })
    f.use('plaster', blue)
    for (const k of [1, 3])
      f.box(l + ((r - l) * k) / 4 - (k - 2) * 0.02, 1.76, -0.12, 0.1, 1.45, 0.13, 0.008)
    block(f, (l + r) / 2, 1.54, 0.07, r - l + 0.4, 0.17, 0.34)
    course(f, 0, length)
    loose(f, [
      [1.3, 0.24, 0.95, 0.22],
      [length - 1.9, 0.2, 0.42, 0.2],
    ])
    // Corner stones.
    block(f, length - 0.33, 0.2, 0.0, 0.7, 0.3, 0.1)
  }
  face(a, b, (length) => bay(length, 1.24, 4.94))
  face(c, d, (length) => bay(length, 0.95, 4.3))
  // Its short return to the corner of the house.
  face(d, [upper - 0.12, end + 0.12], (length) => {
    f.use('patchy', cream)
    wall(f, rect(0, 0, length, 3.5), 0, 0.3, [])
  })
  // The front to the road, with a porch cut back between two granite piers.
  const { near, far, deep, floor } = bretagne.porch
  face(b, c, (length) => {
    const [l, r] = [b[1] - near, b[1] - far]
    f.use('patchy', cream)
    wall(f, rect(0, 0, l, crown), 0, 0.4, [rect(0.64, 1.72, 1.62, 3.24)])
    wall(f, rect(r, 0, length, crown), 0, 0.4, [rect(r + 1.0, 1.72, r + 2.9, 3.24)])
    sash(f, [0.64, 1.72, 1.62, 3.24], -0.13, { lights: 1, rows: 3, curtain: 0.667 })
    sash(f, [r + 1, 1.72, r + 2.9, 3.24], -0.13, { lights: 2, rows: 3, curtain: 0.667 })
    block(f, 1.13, 1.54, 0.07, 1.36, 0.17, 0.34)
    block(f, r + 1.95, 1.54, 0.07, 2.3, 0.17, 0.34)
    course(f, 0.05, l - 0.02)
    course(f, r + 0.02, length - 0.05)
    for (const [x, s] of [
      [l, -1],
      [r, 1],
    ]) {
      let y = 0.72
      for (const [h, w] of [
        [0.5, 0.5],
        [0.42, 0.72],
        [0.5, 0.46],
        [0.4, 0.66],
        [0.44, 0.48],
      ]) {
        block(f, x + (s * w) / 2, y, -0.19, w, h - 0.014, 0.44)
        y += h
      }
      // The bakes do not reach this far, so the shade of the porch is in the paint.
      f.use('patchy', cream, 0.55)
      f.at(x, 0, 0, s < 0 ? 90 : -90, () =>
        wall(f, s < 0 ? rect(-deep, 0, 0, crown) : rect(0, 0, deep, crown), 0, 0.1),
      )
    }
    // An upright slab guards the foot of the steps. Base stones go down to the ground.
    block(f, 4.15, 0, 0.06, 0.34, 1.92, 0.62)
    for (const [from, to] of [
      [0, l],
      [r, length],
    ]) {
      let x = from
      while (x < to - 0.05) {
        let w = 0.55 + 0.6 * f.random()
        if (to - x - w < 0.4) w = to - x
        block(f, x + w / 2, 0, -0.03, w - 0.014, 0.49, 0.14)
        x += w
      }
    }
    // Back of the porch: glazed doors between two windows.
    f.at(0, 0, -deep, 0, () => {
      const m = (l + r) / 2
      f.use('patchy', cream, 0.42)
      wall(f, rect(l, 0, r, crown), 0, 0.3, [
        rect(m - 0.85, floor, m + 0.85, 3.1),
        rect(l + 0.45, 1.72, m - 1.25, 3.1),
        rect(m + 1.25, 1.72, r - 0.45, 3.1),
      ])
      sash(f, [m - 0.85, floor, m + 0.85, 3.1], -0.12, { rows: 5, frame: 0.08 })
      f.use('plaster', blue)
      for (const s of [-1, 1]) f.box(m + s * 0.4, floor + 0.1, -0.13, 0.66, 0.55, 0.05, 0.01)
      sash(f, [l + 0.45, 1.72, m - 1.25, 3.1], -0.12, { rows: 3, curtain: 0.667 })
      sash(f, [m + 1.25, 1.72, r - 0.45, 3.1], -0.12, { rows: 3, curtain: 0.667 })
      f.use('plaster', 0x6f6a60)
      f.quad([l, 3.22, 0], [r, 3.22, 0], [r, 3.22, deep], [l, 3.22, deep])
      f.quad([l, 3.22, deep], [r, 3.22, deep], [r, 3.22, 0], [l, 3.22, 0])
    })
    f.use('plaster', blue)
    f.box((l + r) / 2, 3.1, -0.2, r - l, 0.22, 0.18, 0.012)
    f.use('patchy', cream)
    f.box((l + r) / 2, 3.32, -0.2, r - l, 0.42, 0.4)
    // Landing at the far end, with steps that rise along the wall.
    const { steps } = bretagne.porch
    f.use('stone', 0x9d988d)
    f.box((steps.top + r) / 2, 0, -deep / 2 + 0.12, r - steps.top, floor, deep + 0.24, 0.015)
    for (let i = 0; i < steps.count - 1; i++) {
      const x = steps.foot + i * steps.tread
      stoneColour(f)
      f.box(
        (x + steps.top) / 2,
        0,
        -deep / 2 + 0.12,
        steps.top - x,
        (floor * (i + 1)) / steps.count,
        // Each a hair shorter than the one above, or their ends flicker in one another.
        deep + 0.24 - 0.012 * (steps.count - 1 - i),
        0.015,
      )
    }
  })

  // The low roof round it all, a flat behind its crest.
  const { eave, crest: y } = low
  const p = ([x, z]: number[], h: number): XYZ => [x, h, z]
  // Dark brown boards close it from below (A45440).
  const soffit = { ...roofing, under: 0x55443a }
  slates(f, [p(low.a, eave), p(low.b, eave), p(low.B, y), p(low.A, y)], soffit)
  slates(f, [p(low.b, eave), p(low.c, eave), p(low.C, y), p(low.B, y)], soffit)
  slates(f, [p(low.c, eave), p(low.d, eave), p(low.D, y), p(low.C, y)], soffit)
  // The roof turns back to the corner of the house.
  const home: XYZ = [11.7, eave + 0.02, end - 0.1]
  slates(f, [p(low.d, eave), home, p(low.D, y)], soffit)
  for (const [q, s] of [
    [low.b, low.B],
    [low.c, low.C],
  ])
    lead(f, p(q, eave + 0.02), p(s, y + 0.02), 0.022)
  f.use('zinc', zinc)
  const flat = [low.A, low.B, low.C, low.D].map((q) => p(q, y - 0.1))
  f.quad(flat[0], flat[1], [upper - 0.1, y - 0.1, low.B[1]], [upper - 0.1, y - 0.1, low.A[1]])
  f.quad([upper - 0.1, y - 0.1, low.B[1]], flat[1], flat[2], [upper - 0.1, y - 0.1, low.C[1]])
  f.quad([upper - 0.1, y - 0.1, low.C[1]], flat[2], flat[3], [upper - 0.1, y - 0.1, low.D[1]])
  // White coping along the crest, and down the ends against the house.
  f.use('plaster', pale)
  const band = (m: XYZ, n: XYZ) => f.bar(m, n, 0.24, 0.16)
  band(p(low.A, y + 0.03), p(low.B, y + 0.03))
  band(p(low.B, y + 0.03), p(low.C, y + 0.03))
  band(p(low.C, y + 0.03), p(low.D, y + 0.03))
  band(p(low.A, y + 0.03), [11.87, 3.7, 0.14])
  band(p(low.D, y + 0.03), [12.02, 3.7, -22.4])
  // Rafters show under the eaves (A45440).
  const wide = 0.62
  const slopes: [number, number[], number[], number[]][] = [
    [1, low.a, low.b, low.B],
    [2, low.b, low.c, low.C],
    [3, low.c, low.d, low.D],
  ]
  // Height over the eave of the slope that rises from q r to the crest.
  const over = (q: number[], r: number[], crest: number[], x: number, z: number) => {
    const from = (x: number, z: number) => (x - q[0]) * (r[1] - q[1]) - (z - q[1]) * (r[0] - q[0])
    return ((low.crest - low.eave) * from(x, z)) / from(crest[0], crest[1])
  }
  for (const [i, q, r, crest] of slopes) {
    const [m, n] = [outline[i], outline[(i + 1) % outline.length]]
    const l = Math.hypot(n[0] - m[0], n[1] - m[1])
    const count = Math.round(l / wide)
    const [tx, tz] = [(n[0] - m[0]) / l, (n[1] - m[1]) / l]
    // Against the house the roof turns back, so the last one is left out there.
    for (let k = 0; k <= count - (i === 3 ? 1 : 0); k++) {
      const t = 0.08 + ((l - 0.16) * k) / count
      const at = (e: number, y: number): XYZ => [m[0] + tx * t - tz * e, y, m[1] + tz * t + tx * e]
      // Out to the eave, square to the wall, and under the lowest slope that passes there.
      const [x, , z] = at(0, 0),
        [vx, , vz] = at(1, 0)
      const near = over(q, r, crest, x, z)
      const long = near / (near - over(q, r, crest, vx, vz))
      const high = Math.min(...slopes.map(([, q, r, crest]) => over(q, r, crest, x, z)))
      f.use('wood', 0x6b5040, f.vary(0.08))
      f.bar(at(-0.06, low.eave + high - 0.13), at(long - 0.04, low.eave - 0.1), 0.075, 0.11)
    }
  }
  // A board behind the gutters closes the gap between them and the slates.
  f.use('wood', 0x55443a)
  for (const [q, r] of [
    [low.a, low.b],
    [low.b, low.c],
    [low.c, low.d],
  ])
    f.bar([q[0], eave - 0.04, q[1]], [r[0], eave - 0.04, r[1]], 0.05, 0.13)
  const out = 0.07
  gutter(f, [low.a[0] + out, eave, low.a[1] + out], [low.b[0] + out, eave, low.b[1] + out], 0.065)
  gutter(f, [low.b[0] + out, eave, low.b[1]], [low.c[0] + out, eave, low.c[1]], 0.065)
  gutter(f, [low.c[0] + out, eave, low.c[1] - out], [low.d[0] + out, eave, low.d[1] - out], 0.065)
  // Two bends run into a cast head beside the window.
  const hopper = (x: number, z: number, bearing: number) =>
    f.at(x, 0, z, bearing, () => {
      f.use('plaster', blue)
      f.lathe(
        0,
        0.16,
        [
          [2.58, 0.055],
          [2.64, 0.075],
          [2.68, 0.075],
          [2.76, 0.125],
          [2.84, 0.15],
          [2.86, 0.17],
          [2.9, 0.17],
          [2.9, 0.145],
          [2.8, 0.1],
        ],
        20,
      )
      // An arm from each of the two gutters that meet here.
      f.use('zinc', zinc)
      for (const s of [-1, 1]) {
        f.tube(
          [
            [s * 0.42, 3.5, 0.72],
            [s * 0.42, 3.36, 0.7],
            [s * 0.36, 3.18, 0.52],
            [s * 0.2, 2.96, 0.28],
            [s * 0.07, 2.9, 0.18],
            [s * 0.06, 2.82, 0.16],
          ],
          0.04,
          12,
        )
        f.lathe(
          s * 0.42,
          0.68,
          [
            [3.38, 0.046],
            [3.44, 0.052],
            [3.49, 0.052],
          ],
          12,
        )
      }
      f.tube(
        [
          [0, 2.62, 0.15],
          [0, 2.5, 0.13],
          [0, 0.02, 0.13],
        ],
        0.048,
        12,
      )
      for (const y of [0.35, 1.5, 2.5]) f.box(0, y, 0.12, 0.13, 0.06, 0.13, 0.02)
    })
  hopper(12.42, -0.58, -45.97)
}

function gables(f: Form) {
  // Wall over the low roof. It dips where the stone gables stand before it.
  f.at(upper, 0, 0, -90, () => {
    const line: P[] = [
      [0, 3],
      [-end, 3],
      [-end, 7.66],
    ]
    for (const z of [...dormers].reverse())
      line.push([-z + 1.12, 7.66], [-z + 1.12, 6], [-z - 1.12, 6], [-z - 1.12, 7.66])
    line.push([2.5, 7.62], [0, west(0) - 0.05])
    f.use('patchy', cream)
    const eye = ellipse(19.95, 6.62, 0.2, 0.44, 24)
    wall(f, line, 0, 0.35, [eye])
    // A blind oval at the far end (A45611S).
    f.use('plaster', 0x35322e)
    f.slab(
      eye.map((p) => [...p]),
      -0.24,
      0.004,
    )
  })
  dormers.forEach((z, i) => {
    f.at(upper + 0.17, 0, z, -90, () => {
      const gable: P[] = [
        [-1.05, 6],
        [1.05, 6],
        [1.05, 7.35],
        [1.28, 8.15],
        [1.28, 8.42],
        [0.02, 9.87],
        [-0.04, 9.86],
        [-1.28, 8.42],
        [-1.28, 8.15],
        [-1.05, 7.35],
      ]
      f.use('patchy', cream)
      const recess = [
        [-0.24, 8.32],
        [-0.12, 8.14],
        [0.12, 8.14],
        [0.24, 8.32],
        [0.24, 8.72],
        [0.12, 8.9],
        [-0.12, 8.9],
        [-0.24, 8.72],
      ] as P[]
      const holes = [rect(-0.53, 6.42, 0.53, 7.72)]
      // The middle one has a long eight-sided niche with a small cross of four lobes.
      if (i === 1) holes.push(recess)
      wall(f, gable, 0.12, 0.46, holes)
      sash(f, [-0.53, 6.42, 0.53, 7.72], -0.14, { rows: 3, dim: 0.6, frame: 0.06 })
      if (i === 1) {
        f.use('patchy', cream, 0.45)
        wall(f, rect(-0.26, 8.1, 0.26, 8.94), -0.1, 0.02)
        f.use('plaster', 0x6f6a60)
        for (const [u, v] of [
          [0, 0.11],
          [0, -0.11],
          [0.085, 0],
          [-0.085, 0],
        ])
          f.slab(
            ellipse(u, 8.52 + v, 0.06, 0.075, 14).map((p) => [...p]),
            -0.09,
            0.04,
          )
      }
    })
    // Its two small slopes, running into the main one.
    const [ridge, foot, w] = [9.58, 8.24, 1.16]
    const back = (y: number) => top.x + (top.y - y) / 1.025
    for (const s of [-1, 1])
      slates(
        f,
        [
          [upper + 0.0, ridge, z],
          [back(ridge), ridge, z],
          [back(foot), foot, z + s * w],
          [upper + 0.0, foot, z + s * w],
        ],
        roofing,
      )
    crest(f, [upper - 0.02, ridge + 0.03, z], [back(ridge), ridge + 0.03, z])
    f.use('patchy', cream)
    for (const s of [-1, 1]) {
      const [x, k] = [upper, z + s * 1.05]
      const a: XYZ = [x, 6, k],
        b: XYZ = [x, foot + 0.12, k],
        c: XYZ = [back(foot + 0.12), foot + 0.12, k],
        d: XYZ = [x - 0.8, 6, k]
      if (s > 0) f.quad(d, a, b, c)
      else f.quad(c, b, a, d)
    }
  })
  // The tall blank wall to the east, with its coping over the ridge.
  f.at(0, 0, end, 180, () => {
    f.use('patchy', cream)
    const { deep } = bretagne.recess
    const line: P[] = [
      [-11.86, 0],
      [-deep, 0],
      [-deep, north(deep) - 0.05],
      [-top.x, top.y + 0.05],
      [-11.86, south(11.86) + 0.05],
    ]
    wall(f, line, 0, 0.42)
    f.use('plaster', pale)
    coping(f, [0.25 - deep, north(deep - 0.25)], [-top.x, top.y + 0.04], 0.05)
    coping(f, [-top.x, top.y + 0.04], [-verge, south(verge) + 0.02], 0.05)
    course(f, -11.8, -0.05 - deep)
  })
}

function roofs(f: Form) {
  const hip = (x: number) => top.z + (top.y - south(x)) / 1.1
  const nose = { x: 2.99, z: -5.12, y: 10.55 }
  // West: from the coping of the first gable to the verge over the low rooms.
  slates(
    f,
    [
      [0.22, west(0.42), 0.42],
      [verge, west(0.42), 0.42],
      [verge, south(verge), hip(verge)],
      [top.x, top.y, top.z],
      [nose.x, nose.y, nose.z],
      [0.22, nose.y, nose.z],
    ],
    { ...roofing, under: 0x8b97ab },
  )
  // South, notched round the three stone gables.
  const notched: XYZ[] = []
  for (const z of dormers)
    for (const [x, s] of [
      [verge, 1],
      [upper + 0.16, 1],
      [upper + 0.16, -1],
      [verge, -1],
    ])
      notched.push([x, south(x), z + s * 1.07])
  slates(
    f,
    [
      [top.x, top.y, top.z],
      [verge, south(verge), hip(verge)],
      ...notched,
      [verge, south(verge), end + 0.25],
      [top.x, top.y, end + 0.25],
    ],
    { ...roofing, under: 0x8b97ab },
  )
  // North, cut by the two cross gables.
  const eave = -0.3
  const foot = north(eave)
  // Over the loggia it reaches twice as far out (A48000), so that the timber stands in deep shade.
  const deep = -0.68
  const [g1, g2, g3] = [-8.03, -13.61, -19.1]
  const second = { x: 5.09, y: 12.75, z: -16.35 }
  // Past the corner beside the door the eave draws back with the wall.
  const [jog, back] = [-20.9, bretagne.recess.deep - 0.25]
  const boards = { ...roofing, under: 0x8b97ab }
  slates(
    f,
    [
      [deep, north(deep), g1 + 0.1],
      [eave, foot, g1 + 0.1],
      [eave, foot, g1],
      [nose.x, nose.y, nose.z],
      [top.x, top.y, top.z],
      [top.x, top.y, end + 0.25],
      [back, north(back), end + 0.25],
      [back, north(back), jog],
      [eave, foot, jog],
      [eave, foot, g3],
      [second.x, second.y, second.z],
      [eave, foot, g2],
      [eave, foot, g2 - 0.1],
      [deep, north(deep), g2 - 0.1],
    ],
    boards,
  )
  const cross = (z: number, y: number, x: number, zf: number) => {
    // The slope of a cross gable stops at its coping.
    const inner = 0.22,
      k = (inner - eave) / (x - eave)
    slates(
      f,
      [
        [inner, y, z],
        [x, y, z],
        [inner, foot + (y - foot) * k, zf + (z - zf) * k],
        [inner, foot, zf],
      ],
      roofing,
    )
  }
  cross(nose.z, nose.y, nose.x, g1)
  cross(second.z, second.y, second.x, g2)
  cross(second.z, second.y, second.x, g3)
  // Ridges, hips and valleys.
  crest(f, [top.x, top.y + 0.03, top.z - 0.15], [top.x, top.y + 0.03, end + 0.3])
  crest(f, [0.25, nose.y + 0.03, nose.z], [nose.x, nose.y + 0.03, nose.z])
  crest(f, [0.25, second.y + 0.03, second.z], [second.x, second.y + 0.03, second.z])
  lead(f, [top.x, top.y + 0.02, top.z], [verge, south(verge) + 0.02, hip(verge)], 0.022)
  lead(f, [top.x, top.y + 0.02, top.z], [nose.x, nose.y + 0.02, nose.z], 0.022)
  spike(f, top.x, top.y + 0.05, top.z, 0.95)

  // Blue verge boards over the end of the west front, and gutters.
  f.use('plaster', blue)
  const v0 = 0.4
  f.bar([verge, west(v0) - 0.1, v0], [verge, west(hip(verge)) - 0.1, hip(verge)], 0.045, 0.13)
  f.bar([upper + 0.02, 5.02, -0.36], [verge, 5.02, -0.36], 0.12, 0.15)
  f.bar([upper + 0.02, 4.6, -0.2], [verge, 5.0, -0.36], 0.09, 0.1)
  gutter(f, [-0.02, west(0.42) + 0.0, 0.5], [5.2, west(0.42), 0.5])
  gutter(f, [8.84, west(0.42), 0.5], [verge + 0.02, west(0.42), 0.5])
  const g = verge + 0.07,
    h = south(verge)
  const stops = [hip(verge) + 0.02, ...dormers.flatMap((z) => [z + 1.12, z - 1.12]), end + 0.2]
  for (let i = 0; i < stops.length; i += 2) gutter(f, [g, h, stops[i]], [g, h, stops[i + 1]])
  gutter(f, [deep - 0.07, north(deep), g2 - 0.12], [deep - 0.07, north(deep), g1 + 0.12])
  gutter(f, [eave - 0.07, foot, jog], [eave - 0.07, foot, g3 + 0.1])
  f.use('plaster', blue)
  f.bar([eave + 0.06, foot - 0.1, jog], [eave + 0.06, foot - 0.1, g3], 0.05, 0.14)
  pipe(
    f,
    [
      [eave - 0.07, foot - 0.06, jog + 0.12],
      [eave - 0.02, foot - 0.4, jog + 0.2],
      [-0.06, foot - 0.75, -20.36],
      [-0.06, 0.02, -20.36],
    ],
    [2.2, 4.3, 5.9],
  )
  // Pipes: both ends of the west front, the south eaves and the loggia.
  pipe(
    f,
    [
      [0.42, west(0.42) - 0.08, 0.5],
      [0.42, west(0.42) - 0.4, 0.36],
      [0.42, west(0.42) - 0.75, 0.1],
      [0.42, 0.02, 0.1],
    ],
    [0.4, 1.6, 2.9],
  )
  pipe(f, [
    [11.2, west(0.42) - 0.06, 0.5],
    [11.2, west(0.42) - 0.3, 0.4],
    [11.55, 3.95, 0.14],
    [11.95, 3.5, 0.2],
  ])
  pipe(f, [
    [g, h - 0.05, hip(verge) - 0.16],
    [upper + 0.25, h - 0.45, hip(verge) - 0.3],
    [upper + 0.1, h - 0.7, hip(verge) - 0.35],
    [upper + 0.1, 5.0, hip(verge) - 0.35],
    [upper + 0.45, 4.9, -1.5],
  ])
  pipe(f, [
    [g, h - 0.05, end + 0.5],
    [upper + 0.3, h - 0.3, end + 0.42],
    [upper + 0.1, h - 0.62, end + 0.4],
    [upper + 0.1, 5.1, end + 0.4],
    [upper + 0.5, 4.7, end + 0.3],
  ])
  pipe(
    f,
    [
      [deep - 0.07, north(deep) - 0.06, g1 + 0.02],
      [eave + 0.1, foot - 0.35, g1 + 0.2],
      [-0.09, foot - 0.7, g1 + 0.45],
      [-0.09, 0.02, g1 + 0.45],
    ],
    [0.4, 2.2, 4.3],
  )
  // Fascia under the open eaves.
  f.use('plaster', pale)
  f.box(6, west(0.2) - 0.22, 0.1, 11.7, 0.1, 0.2)
}

export function bretonHouse() {
  const f = new Form(128)
  westFront(f)
  porch(f)
  northFront(f)
  lowRooms(f)
  gables(f)
  roofs(f)
  teaTerrace(f)
  lucarne(f)
  chimney(f, 4.33, -2.7, 0.66, 1.28, 6.3, 11.1)
  chimney(f, 8.95, -18.6, 1.3, 0.7, 9, 13.5)
  // Dark floor and lining, so that no daylight shows through the house.
  f.use('plaster', dark)
  f.box(5.8, 0, -10.9, 10.6, 0.06, 20.6)
  return f
}
