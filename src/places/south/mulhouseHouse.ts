// Maison de Mulhouse. The ridge runs east to west over a cross wing. The flare,
// bands, dormers and stepped lights follow A45549S and A45578S. The west half,
// its bands, dark squares and great oval window follow pc-esplanade-night, which
// looks down on it from the wine tower.
import * as T from 'three'
import { heap } from '../../plants/flowerBeds.ts'
import { backedPane, beam, box, drum, relief } from '../../kit/kit.ts'
import {
  clamp,
  dice,
  fuse,
  painted,
  planting,
  sheet,
  slab,
  turned,
  type V3,
} from '../../kit/southKit.ts'
import { front, room } from './mulhouseFront.ts'
import { tiledFace, type Edge } from './roofTiles.ts'

const cz = 351.82,
  slate = 0x55626a,
  white = 0xefeee9,
  timber = 0x93a0a7,
  plaster = 0xebe9e2
// Straw-yellow tiles with grey-white ones among them. A45578S and A45549S.
const field = [
  0xdad2b0, 0xd6ceaa, 0xded5b5, 0xd0caac, 0xd7d5cc, 0xcecec6, 0xdccdb6, 0xd2d1c9, 0xd1d1d0, 0xdad0a6,
]
const pale = [0xdddcd5, 0xcfd1ca, 0xe1e0d9, 0xc3c8c5, 0xdcd4b4]
const slates = [0x5d6a71, 0x67747a, 0x525f66, 0x74818a]

function profile(points: [number, number][]) {
  return (y: number) => {
    for (let i = 1; i < points.length; i++) {
      const [Y, s] = points[i - 1],
        [y1, s1] = points[i]
      if (y >= y1) return s + (s1 - s) * clamp((Y - y) / (Y - y1))
    }
    return points[points.length - 1][1]
  }
}
// Half depth of the main roof and half width of the cross wing by height.
const main = profile([
  [9.58, 0],
  [8.03, 0.95],
  [6.7, 1.62],
  [5.4, 2.3],
  [4.5, 2.83],
  [3.9, 3.26],
  [3.4, 3.72],
  [3, 4.2],
  [2.75, 4.6],
])
// West of the wing the slopes flare out sooner, to a higher eave. Four corners of
// the hip, each seen on both sides, give these within a pixel.
const westEave = 3.71
const west = profile([
  [9.58, 0],
  [8.03, 0.95],
  [6.7, 1.62],
  [5.4, 2.3],
  [4.5, 2.86],
  [4.25, 3.15],
  [3.95, 3.58],
  [westEave, 3.96],
])
const westEdge = profile([
  [9.58, -25.72],
  [8.03, -26.65],
  [6.17, -27.9],
  [4.5, -29.02],
  [4.25, -29.28],
  [3.95, -29.92],
  [westEave, -30.52],
])
const wing = profile([
  [8.1, 0],
  [6.9, 0.55],
  [5.77, 1.1],
  [4.7, 1.68],
  [4, 2.15],
  [3.5, 2.5],
  [3.1, 2.78],
  [2.9, 2.95],
])
const reach = profile([
  [8.1, 0],
  [5.77, 0.9],
  [4.7, 1.36],
  [4, 1.75],
  [3.5, 2.15],
  [3.1, 2.65],
  [2.9, 2.95],
])
const knots = (lo: number, hi: number, at: (y: number) => V3, n = 14): Edge =>
  Array.from({ length: n + 1 }, (_, i) => at(lo + ((hi - lo) * i) / n))

// Slate courses: two dark tiles, then a white one. Sixteen courses lie from one
// to the next in A45578S, and a tile is a third wider than its course is high.
const course = 0.135
const tile = 0.185
const bands = [7.96, 6.05, 4.22]
const third = (column: number, shift: number) => (((column + shift) % 3) + 3) % 3 === 0
function tone(q: V3, row: number, column: number) {
  const y = q[1]
  // Two courses under the ridge, the pale pairs one step apart.
  if (y > 9.16 && y < 9.42) return third(column, y > 9.29 ? 0 : 1) ? white : slate
  for (const b of bands) if (Math.abs(y - b) < course * 0.46) return column % 3 ? slate : white
  return 0
}
const pick = (a: number[], r: number) => a[Math.floor(r * a.length)]
// Dark squares set two by two beside the dormers, as [metres along, heights].
const spots: [number, number[]][] = [
  [-21.27, [7.96, 8.2]],
  [-20.27, [6.05, 6.31, 6.57]],
  [-25.91, [7.96, 8.2]],
  [-26.9, [6.05, 6.31, 6.57]],
]
const spotted = (q: V3) =>
  spots.some(
    ([x, rows]) =>
      Math.abs(Math.abs(q[0] - x) - tile) < 0.093 && rows.some((y) => Math.abs(q[1] - y) < 0.06),
  )
// The last courses turn to slate with a few white tiles between. A47222.
function eaves(y: number, roll: number) {
  if (roll > 1.15 * clamp((3.36 - y) / 0.55)) return 0
  return (roll * 13) % 1 < 0.16 ? white : pick(slates, (roll * 29) % 1)
}
// Two files of white tiles run down from the ridge near the gable. A45549S.
const file = (q: V3, row: number) =>
  q[1] > 5.9 && row % 2 === 0 && [-20.62, -21.55].some((x) => Math.abs(q[0] - x) < 0.095)
function mainTone(q: V3, row: number, column: number, roll: number) {
  if (spotted(q)) return slate
  const band = tone(q, row, column)
  if (band) return band
  if (file(q, row)) return white
  return (q[0] < -23.2 ? border(q, row, column) : eaves(q[1], roll)) || pick(field, roll)
}
const wingTone = (q: V3, row: number, column: number, roll: number) =>
  tone(q, row, column) || eaves(q[1], roll) || pick(roll < 0.3 ? pale : field, (roll * 7) % 1)
// The western eave has a broad dark border with white tiles set in it.
const border = (q: V3, row: number, column: number) => {
  if (q[1] > westEave + 0.21) return 0
  return row === 2 && column % 5 === 2 ? white : pick(slates, (((row * 7 + column * 3) % 11) + 0.5) / 11)
}
// The great oval window of the west slope, on the axis of the house, in a ring of
// dark tiles that runs down to the eave in a point. Heights are on the slope.
const eye = { y: 5.18, wide: 1.2, high: 0.72 }
const around = (q: V3): [number, number] => {
  const a = (q[2] - cz) / eye.wide,
    b = (q[1] - eye.y) / eye.high
  return [Math.hypot(a, b), Math.atan2(b, a)]
}
function hipTone(q: V3, row: number, column: number, roll: number) {
  const [r, turn] = around(q)
  if (r < 1.36) {
    const step = ((turn / (2 * Math.PI)) * 22 + 22) % 1
    return r > 1.1 && r < 1.27 && step < 0.42 ? white : slate
  }
  const foot = (q[1] - westEave) / (eye.y - 1.15 * eye.high - westEave)
  if (foot < 1 && Math.abs(q[2] - cz) < 0.08 + 0.75 * Math.max(0, foot) ** 1.6) return slate
  return (
    border(q, row, column) || tone(q, row, column) || pick(roll < 0.3 ? pale : field, (roll * 7) % 1)
  )
}
// On each hood of a dormer the dark tiles draw an H.
const hoodTone =
  (at: number, y: number, top: number) => (q: V3, _row: number, _column: number, roll: number) => {
    const u = Math.abs(q[0] - at),
      v = (q[1] - y) / (top - y)
    const post = u > 0.085 && u < 0.2 && v > 0.3 && v < 0.52,
      bar = u <= 0.085 && v > 0.37 && v < 0.45
    return post || bar ? slate : pick(pale, roll)
  }
// The broad shed has small groups of three.
const shedTone = (q: V3, row: number, column: number, roll: number) =>
  (row % 5 === 3 && column % 4 < 2) || (row % 5 === 2 && column % 4 === 1) ? slate : pick(pale, roll)

const eastEdge = (y: number) =>
  y > 8.03 ? -18.18 - (1.4 * (y - 8.03)) / 1.55 : -18.18 + (0.3 * (8.03 - y)) / 5.3

// Tiles of the main slopes that lie well inside the cross wing.
const covered = ([x, y]: V3) => y < 7.9 && Math.abs(x + 23.2) < wing(y + 0.2) - 0.12
type Cap = [V3, V3, number]
const caps: Cap[] = []
const cap = (e: Edge, w = 0.13) => {
  for (let i = 1; i < e.length; i++) caps.push([e[i - 1], e[i], w])
}
const lifted = (e: Edge) => e.map(([x, y, z]) => [x, y + 0.045, z] as V3)

function roof() {
  const faces: T.BufferGeometry[] = []
  const wx = -23.2
  caps.length = 0
  for (const s of [-1, 1]) {
    // Below 5.4 m both slopes stop short, behind the upper roof on its jetty.
    const at = (y: number): V3 => [y < 5.45 ? -18.52 : eastEdge(y), y, cz + s * main(y)]
    const inner =
      (half: (y: number) => number) =>
      (y: number): V3 => [wx, y, cz + s * half(y)]
    const w = (y: number): V3 => [westEdge(y), y, cz + s * west(y)]
    const lay = (e: Edge, f: Edge, seed: number) =>
      faces.push(
        s < 0
          ? tiledFace(e, f, mainTone, seed, course, tile, covered)
          : tiledFace(f, e, mainTone, seed, course, tile, covered),
      )
    for (const [lo, hi] of [
      [2.75, 5.4],
      [5.46, 9.58],
    ]) {
      const e = knots(lo, hi, at)
      lay(e, knots(lo, hi, inner(main)), s < 0 ? 11 : 12)
      cap(lifted(e), 0.12)
    }
    const f = knots(westEave, 9.58, w, 24)
    lay(knots(westEave, 9.58, inner(west), 24), f, s < 0 ? 21 : 22)
    cap(lifted(f), 0.13)
  }
  // West hip, then the clipped east gable.
  faces.push(
    tiledFace(
      knots(westEave, 9.58, (y) => [westEdge(y), y, cz - west(y)], 24),
      knots(westEave, 9.58, (y) => [westEdge(y), y, cz + west(y)], 24),
      hipTone,
      13,
      course,
      tile,
      (q) => around(q)[0] < 0.9,
    ),
    tiledFace(
      knots(8.03, 9.58, (y) => [eastEdge(y), y, cz + main(y)], 4),
      knots(8.03, 9.58, (y) => [eastEdge(y), y, cz - main(y)], 4),
      wingTone,
      14,
      course,
      tile,
    ),
  )
  oval(faces)
  for (const s of [-1, 1]) {
    const hz = (y: number) => cz + s * (4.22 + reach(y))
    const e = knots(2.9, 8.1, (y) => [wx + wing(y), y, hz(y)]),
      w = knots(2.9, 8.1, (y) => [wx - wing(y), y, hz(y)])
    const eb = knots(2.9, 8.1, (y) => [wx + wing(y), y, cz + s * Math.max(0.2, main(y) - 0.3)]),
      wb = knots(2.9, 8.1, (y) => [wx - wing(y), y, cz + s * Math.max(0.2, main(y) - 0.3)])
    faces.push(
      s < 0 ? tiledFace(e, w, wingTone, 15, course, tile) : tiledFace(w, e, wingTone, 16, course, tile),
      s < 0
        ? tiledFace(eb, e, wingTone, 17, course, tile)
        : tiledFace(e, eb, wingTone, 18, course, tile),
      s < 0
        ? tiledFace(w, wb, wingTone, 19, course, tile)
        : tiledFace(wb, w, wingTone, 20, course, tile),
    )
    cap(lifted(e))
    cap(lifted(w))
    caps.push([[wx, 8.17, hz(8.1)], [wx, 8.17, cz + s * 0.9], 0.16])
  }
  // Ridge tiles alternate with raised white knobs.
  const knob = () =>
    turned(
      [
        [0.05, 0],
        [0.045, 0.05],
        [0.07, 0.08],
        [0.065, 0.12],
        [0.03, 0.15],
        [0, 0.155],
      ],
      8,
      white,
    )
  for (let x = -25.9; x < -19.6; x += 0.31) {
    faces.push(slab(x + 0.15, 9.55, cz, 0.3, 0.09, 0.22, Math.round(x / 0.31) % 2 ? 0xb9c0bf : 0xa7b0b1))
    faces.push(knob().translate(x + 0.15, 9.63, cz))
  }
  for (const s of [-1, 1])
    for (let d = 1.1; d < 4.05; d += 0.31) faces.push(knob().translate(wx, 8.22, cz + s * d))
  // Dormer hoods.
  for (const s of [-1, 1]) {
    for (const [x, y, top, half, deep] of [
      [-22.22, 8.18, 9.25, 0.44, 0.75],
      [-21.32, 6.38, 7.74, 0.47, 0.95],
      [-20.0, 4.66, 5.85, 0.45, 0.9],
      [-24.94, 8.18, 9.25, 0.44, 0.75],
      [-25.92, 6.38, 7.74, 0.47, 0.95],
      [-26.98, 4.66, 5.85, 0.45, 0.9],
    ])
      hood(faces, x, y, top, half, s, (h) => cz + s * main(h), deep)
    hood(faces, -23.85, 6.3, 7.75, 0.47, s, (h) => cz + s * (4.22 + reach(h)), 0.62)
    // The broad shed over the window in the wing.
    const z = (h: number) => cz + s * (4.22 + reach(h))
    const l: Edge = [
        [-22.75, 4.93, z(4.93) + s * 0.82],
        [-23.5, 6.05, z(6.05)],
      ],
      r: Edge = [
        [-25.05, 4.93, z(4.93) + s * 0.82],
        [-23.95, 6.05, z(6.05)],
      ]
    faces.push(s < 0 ? tiledFace(l, r, shedTone, 31) : tiledFace(r, l, shedTone, 32))
    cap(lifted(l), 0.09)
    cap(lifted(r), 0.09)
    lantern(faces, -23.9, 4.9, 0.94, 0.42, s, z, 0x8d8353)
    // A curved eyebrow of tiles over each porch.
    const strips = 8
    for (let i = 0; i < strips; i++) {
      const at = (k: number): Edge => {
        const u = (2 * k) / strips - 1,
          arch = 0.34 * Math.cos((u * Math.PI) / 2)
        return [0, 1, 2, 3].map((j) => [
          wx - 1.5 * u,
          2.2 + arch * (1 - j * 0.15) + 0.22 * j,
          cz + s * (4.22 + 3.3 - 0.3 * j),
        ])
      }
      const a = at(i),
        b = at(i + 1)
      faces.push(s < 0 ? tiledFace(a, b, wingTone, 33 + i) : tiledFace(b, a, wingTone, 33 + i))
      faces.push(
        stick(
          [a[0][0], a[0][1] - 0.07, a[0][2]],
          [b[0][0], b[0][1] - 0.07, b[0][2]],
          0.07,
          0.12,
          timber,
        ),
      )
    }
  }
  for (const [a, b, w] of caps) {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      l = d.length()
    const g = new T.CylinderGeometry(w * 0.48, w * 0.55, l + 0.02, 6, 1, true)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()))
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
    faces.push(painted(g, 0xf0efeb))
  }
  return faces
}
// Faceted glazing that stands out from the slope: a tall middle light of two panes
// by two, and sloping lights round it to a white frame.
function oval(out: T.BufferGeometry[]) {
  const lean = (westEdge(6) - westEdge(4.6)) / 1.4,
    long = Math.hypot(1, lean)
  const at = (u: number, v: number, rise: number): V3 => {
    const y = eye.y + v * eye.high
    return [westEdge(y) - rise / long, y + (rise * lean) / long, cz + u * eye.wide]
  }
  const rim = Array.from({ length: 8 }, (_, i) => {
    const a = ((i + 0.5) / 8) * 2 * Math.PI
    return [0.97 * Math.cos(a), 0.97 * Math.sin(a)]
  })
  const top = rim.map(([u, v]) => [
    0.52 * Math.sign(u) * (Math.abs(u) > 0.6 ? 1 : 0.62),
    0.66 * Math.sign(v) * (Math.abs(v) > 0.6 ? 1 : 0.62),
  ])
  const high = 0.34
  const bar = (a: V3, b: V3, w: number, tint = white) => {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      l = d.length()
    const g = new T.CylinderGeometry(w / 2, w / 2, l, 6)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()))
    out.push(painted(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), tint))
  }
  const pane = (a: V3, b: V3, c: V3, d: V3, tint: number) => {
    const mix = (p: V3, q: V3, t: number) => p.map((k, i) => k + (q[i] - k) * t) as V3
    out.push(sheet(1, 1, (u, v) => mix(mix(a, b, u), mix(d, c, u), v), tint))
  }
  const glass = [0x5c6a70, 0x55636a, 0x647278, 0x4f5c62, 0x6a777c, 0x59676d, 0x536067, 0x616e74]
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    const a = at(rim[i][0], rim[i][1], 0.03),
      b = at(rim[j][0], rim[j][1], 0.03),
      c = at(top[j][0], top[j][1], high),
      d = at(top[i][0], top[i][1], high)
    pane(b, a, d, c, glass[i])
    bar(a, b, 0.09)
    bar(a, d, 0.05)
    bar(d, c, 0.05)
  }
  const pts = top.map(([u, v]) => at(u, v, high))
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3))
  shape.setIndex([0, 1, 2, 3, 4, 5, 6, 7].slice(1, 7).flatMap((k) => [0, k + 1, k]))
  shape.computeVertexNormals()
  out.push(painted(shape, 0x5f6d73))
  bar(at(0, 0.66, high), at(0, -0.66, high), 0.05)
  bar(at(-0.52, 0, high), at(0.52, 0, high), 0.05)
}
// The body under a hood stands on the slope. Its cheeks are glazed, and the white
// frame of each climbs the tiles in steps (A45578S, A45549S).
function lantern(
  out: T.BufferGeometry[],
  x: number,
  y: number,
  h: number,
  half: number,
  s: number,
  z: (y: number) => number,
  glass: number,
) {
  // An apron of slates lifts the foot of the frame off the slope.
  const foot = (at: number) => z(at) + s * 0.2 * Math.min(1, (y - at) / h)
  const front = foot(y - h) + s * 0.05,
    post = Math.min(0.1, half * 0.4),
    steps = 4
  const across = (from: number, to: number, y0: number, y1: number, at: number, w: number, c: number) =>
    out.push(slab(at, y0, (from + to) / 2, w, y1 - y0, Math.abs(to - from), c))
  const level = (i: number) => y - h + 0.05 + ((h - 0.05) * i) / steps
  for (let i = 0; i < steps; i++) {
    const low = level(i),
      high = level(i + 1),
      back = foot(low),
      before = i ? foot(level(i - 1)) : front - s * post
    across(back - s * 0.02, front - s * 0.05, low, high, x, 2 * half - 0.05, glass)
    for (const q of [-1, 1]) {
      const cheek = x + q * (half - 0.02)
      across(back - s * 0.02, before + s * 0.02, low, low + 0.04, cheek, 0.05, white)
      across(back - s * 0.02, back + s * 0.02, low, high + 0.04, cheek, 0.05, white)
    }
    // Slates fill the corner under a step.
    across(z(high), before, i ? level(i - 1) : low - 0.1, low, x, 2 * half - 0.03, 0x66737a)
  }
  for (const q of [-1, 1]) {
    const cheek = x + q * (half - 0.02)
    across(front - s * (post + 0.035), front - s * post, level(0), y, cheek, 0.05, white)
    out.push(
      slab(
        x + q * (half - post / 2),
        y - h - 0.05,
        front - s * (post / 2),
        post,
        h + 0.05,
        post,
        timber,
      ),
    )
    out.push(
      slab(x + q * (half - post - 0.015), y - h + 0.05, front - s * 0.04, 0.035, h - 0.05, 0.05, white),
    )
  }
  const wide = 2 * (half - post)
  out.push(slab(x, y - h - 0.05, front - s * 0.05, wide, 0.1, 0.1, timber))
  out.push(slab(x, y - h + 0.05, front - s * 0.04, wide, 0.035, 0.05, white))
  out.push(slab(x, y - 0.06, front - s * 0.04, wide, 0.035, 0.05, white))
}
function hood(
  out: T.BufferGeometry[],
  x: number,
  y: number,
  top: number,
  half: number,
  s: number,
  z: (y: number) => number,
  deep: number,
) {
  const front = z(y) + s * deep
  // The hood ends in a short level edge, not in a point.
  const peak = (q: number): V3 => [x + q * half * 0.3, top, z(top) + s * 0.03]
  const l: V3 = [x + half, y, front],
    r: V3 = [x - half, y, front],
    lb: V3 = [x + half * 0.86, y, z(y) - s * 0.05],
    rb: V3 = [x - half * 0.86, y, z(y) - s * 0.05]
  const paint = hoodTone(x, y, top)
  const face = (a: Edge, b: Edge, seed: number) =>
    out.push(
      s < 0 ? tiledFace(a, b, paint, seed, 0.085, 0.14) : tiledFace(b, a, paint, seed, 0.085, 0.14),
    )
  face([l, peak(1)], [r, peak(-1)], 41)
  face([lb, peak(1)], [l, peak(1)], 42)
  face([r, peak(-1)], [rb, peak(-1)], 43)
  cap([l, peak(1)], 0.06)
  cap([r, peak(-1)], 0.06)
  cap([peak(1), peak(-1)], 0.05)
  const h = 0.56
  lantern(out, x, y, h, 0.17, s, z, 0x23292a)
  out.push(slab(x, y - 0.05, front - s * 0.06, half * 1.9, 0.045, 0.06, timber))
  // Slate shield with a white heart below the sill, following the slope.
  const from = y - h - 0.02,
    shield = Math.min(0.95, from - (x < -26.5 ? westEave : 2.9) - 0.03)
  const scale = (u: number, v: number): V3 => {
    const w = half * 0.85 * Math.sqrt(Math.max(0, 1 - Math.pow(v, 2.2)))
    const yy = from - v * shield
    return [x + (s < 0 ? -1 : 1) * (2 * u - 1) * w, yy, z(yy) + s * 0.05]
  }
  const edge = (u: number): Edge => Array.from({ length: 9 }, (_, i) => scale(u, 1 - i / 8))
  out.push(
    tiledFace(
      edge(0),
      edge(1),
      (q) => (Math.hypot((q[0] - x) * 1, (q[1] - from + 0.3) * 1.3) < 0.13 ? white : 0x66737a),
      44,
      0.13,
      0.17,
    ),
  )
}

function stick(a: V3, b: V3, w: number, d: number, paint: number) {
  const v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    l = v.length()
  const g = new T.BoxGeometry(w, l, d)
  g.rotateX(Math.atan2(Math.hypot(v.x, v.z), v.y) * Math.sign(v.z || 1))
  if (Math.abs(v.x) > 1e-6) {
    const q = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, v.y, v.z).normalize(),
      v.normalize(),
    )
    g.applyQuaternion(q)
  }
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
  return painted(g, paint)
}

// A white curtain looped to the jamb: full at the rail, gathered at its tie and
// falling free below it. `to` is the way it spreads along z.
function drape(x: number, jamb: number, to: number, wide: number, out: number) {
  const c = new T.Color()
  return sheet(
    20,
    14,
    (u, v): V3 => {
      const tie = clamp((v - 0.34) / 0.66)
      const w =
        v > 0.34
          ? 0.1 + (wide - 0.1) * Math.pow(tie, 1.5)
          : 0.1 + 0.05 * Math.sin(((0.34 - v) / 0.34) * 1.6)
      return [x + 0.008 * Math.sin(u * 26) * out, 1.02 + 1.6 * v, jamb + to * w * u]
    },
    (_x, _y, z) =>
      c
        .setHex(0xd9d9d4)
        .multiplyScalar(0.86 + 0.14 * Math.sin((Math.abs(z - jamb) / wide) * 34))
        .getHex(),
    out * to > 0,
  )
}

const ends = { wall: -30.2 }
// The walls, or only the glass of their windows and doors.
function walls(glazed = false) {
  const parts: T.BufferGeometry[] = [],
    panes: T.BufferGeometry[] = []
  const wx = -23.2
  // Solid behind the public room, whose side walls run on to the front. Towards
  // the gallery the eave is higher and the walls with it.
  parts.push(slab((ends.wall + -25.4) / 2, 0, cz, -25.4 - ends.wall, 3.78, 7.1, plaster))
  parts.push(slab((room.back - 26.93) / 2, 0, cz, room.back + 26.93, 3.4, 7.1, plaster))
  for (const s of [-1, 1]) {
    parts.push(slab((room.back - 18.97) / 2, 0, cz + s * 3.485, -18.97 - room.back, 3.4, 0.13, plaster))
    parts.push(slab(wx, 0, cz + s * 5.095, 4.6, 3.1, 3.1, plaster))
  }
  for (const s of [-1, 1]) {
    const front = cz + s * 6.65,
      back = cz + s * 3.55
    // Raised slats and rafter ends give the low walls their fine shadow.
    for (let x = -30.06; x < -19; x += 0.24) {
      const inWing = Math.abs(x - wx) < 2.3
      const z = inWing ? front : back
      if (inWing && Math.abs(x - wx) < 0.85) continue
      parts.push(slab(x, 0.1, z + s * 0.02, 0.13, 1.35, 0.09, 0xf7f4ee))
      const under = inWing ? 2.86 : x < wx ? westEave - 0.14 : 2.72
      parts.push(
        slab(
          x,
          under,
          z + s * (inWing ? 0.45 : x < wx ? 0.2 : 0.55),
          0.07,
          0.1,
          x < wx - 2.3 ? 0.4 : 0.9,
          timber,
        ),
      )
    }
    parts.push(slab(wx, 0.08, front + s * 0.005, 4.5, 1.4, 0.03, 0xcdccc7))
    parts.push(
      slab((ends.wall - 19.05) / 2, 0.08, back + s * 0.005, -19.05 - ends.wall, 1.4, 0.03, 0xcdccc7),
    )
    parts.push(
      slab((ends.wall - 19) / 2, 1.45, back + s * 0.03, -19 - ends.wall + 0.05, 0.07, 0.09, 0xd7d6d1),
    )
    parts.push(slab(wx, 1.45, front + s * 0.02, 4.62, 0.07, 0.07, 0xd7d6d1))
    // Door with stepped jambs under the curved tile eyebrow.
    parts.push(slab(wx, 0, front + s * 0.05, 1.5, 2.5, 0.16, timber))
    for (const q of [-1, 1]) {
      parts.push(slab(wx + q * 0.35, 0.1, front + s * 0.12, 0.58, 2.2, 0.09, white))
      panes.push(slab(wx + q * 0.35, 0.95, front + s * 0.155, 0.44, 1.2, 0.05, 0x1b2021))
      parts.push(slab(wx + q * 0.35, 1.5, front + s * 0.17, 0.44, 0.04, 0.05, white))
      parts.push(
        stick([wx + q * 1.2, 1.75, front], [wx + q * 1.2, 2.55, front + s * 1.0], 0.09, 0.1, timber),
      )
      parts.push(slab(wx + q * 1.7, 0.95, front + s * 0.04, 0.62, 1.3, 0.09, timber))
      panes.push(slab(wx + q * 1.7, 1.02, front + s * 0.08, 0.46, 1.16, 0.06, 0x1d2223))
      parts.push(slab(wx + q * 1.7, 1.62, front + s * 0.1, 0.46, 0.035, 0.05, white))
    }
    // Three-light window beside the gable, with looped white curtains. A47222.
    for (const [x, w] of [
      [-19.95, 1.5],
      [-26.2, 0.9],
      [-28.7, 1.5],
    ]) {
      const n = w > 1 ? 3 : 2
      parts.push(slab(x, 0.86, back + s * 0.04, w, 1.62, 0.1, timber))
      for (let i = 0; i < n; i++) {
        const l = w / n - 0.08,
          at = x + ((i + 0.5) / n - 0.5) * w
        parts.push(slab(at, 0.94, back + s * 0.075, l, 1.46, 0.07, white))
        panes.push(slab(at, 0.98, back + s * 0.09, l - 0.07, 1.38, 0.06, 0x1d2223))
        parts.push(slab(at, 1.98, back + s * 0.1, l, 0.035, 0.06, white))
        // Curtain drawn to the outer jamb, narrowing downwards.
        if (i !== 1 || n < 3)
          for (let k = 0; k < 5; k++)
            parts.push(
              slab(
                at + (i ? 1 : -1) * (l / 2 - 0.06 - 0.012 * k),
                0.99 + 0.196 * k,
                back + s * 0.1,
                0.05 + 0.05 * k,
                0.2,
                0.045,
                0xd8d8d2,
              ),
            )
      }
      parts.push(slab(x, 0.8, back + s * 0.07, w + 0.1, 0.07, 0.18, 0xd7d6d1))
    }
  }
  // The wing's returns: a broad window against the main body, then a slatted
  // pier at the corner. A47222 shows both ends of the front.
  for (const s of [-1, 1])
    for (const q of [-1, 1]) {
      const face = (
        z: number,
        y: number,
        w: number,
        h: number,
        out: number,
        paint: number,
        to = parts,
      ) => to.push(slab(wx + q * (2.3 + out / 2), y, cz + s * z, out, h, w, paint))
      for (let v = 5.97; v < 6.65; v += 0.2) face(v, 0.1, 0.1, 1.98, 0.05, 0xf7f4ee)
      face(6.31, 2.08, 0.72, 0.07, 0.07, 0xd7d6d1)
      face(4.74, 0.1, 2.28, 0.74, 0.04, 0xf7f4ee)
      face(4.74, 0.84, 2.32, 0.07, 0.15, 0xd7d6d1)
      face(4.74, 0.91, 2.24, 1.82, 0.06, 0xcfd0c8)
      for (const [z, w] of [
        [5.42, 0.68],
        [4.68, 0.68],
        [3.96, 0.64],
      ]) {
        face(z, 0.94, w, 1.76, 0.09, white)
        face(z, 0.99, w - 0.08, 1.66, 0.1, 0x1b2326, panes)
        face(z, 2.0, w, 0.04, 0.115, white)
        // Looped curtain, narrowing downwards on the outer jamb.
        parts.push(
          drape(
            wx + q * 2.415,
            cz + s * (z + (z > 4.5 ? 1 : -1) * (w / 2 - 0.05)),
            (z > 4.5 ? -1 : 1) * s,
            w * 0.62,
            q,
          ),
        )
      }
    }
  // West end wall.
  for (let z = cz - 3.3; z < cz + 3.4; z += 0.24)
    parts.push(slab(ends.wall - 0.01, 0.1, z, 0.09, 1.35, 0.13, 0xf7f4ee))
  if (!glazed) return fuse(...parts)
  const g = fuse(...panes)
  g.name = 'glazed window of the Mulhouse house'
  return g
}
// The wicker panel projects over the avenue from the middle of the gable. Its four
// corners triangulate to within 3 cm between A45578S and A45549S.
function sign() {
  const parts: T.BufferGeometry[] = []
  const roll = dice(5)
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 17; j++) {
      // Two mats with a gap between them. Openings run down them in files, and
      // the sky shows through. A45578S.
      if (i === 11 || i === 12 || (i % 4 === 1 && j % 2)) continue
      const over = (i + j) % 2
      const y = 6.28 + j * 0.05 + (roll() - 0.5) * 0.006
      parts.push(
        slab(
          -18.35 + i * 0.0405,
          y,
          352.08 + (over ? 0.01 : -0.01),
          0.044,
          0.036,
          0.022,
          over ? 0xd9cba0 : 0xb79f70,
        ),
      )
    }
  for (const x of [-18.39, -17.38]) parts.push(slab(x, 6.24, 352.08, 0.045, 0.94, 0.05, 0xb49a68))
  for (const y of [6.24, 7.13]) parts.push(slab(-17.885, y, 352.08, 1.03, 0.045, 0.05, 0xb49a68))
  parts.push(stick([-18.4, 7.62, 352.08], [-17.38, 7.18, 352.08], 0.025, 0.025, 0x59615f))
  return fuse(...parts)
}

// Batches stay under 65,536 vertices, which keeps the indices short.
function roofBatches() {
  const parts: T.BufferGeometry[][] = [[]]
  let size = 0
  for (const g of roof()) {
    const n = g.attributes.position.count
    if (size + n > 65000) {
      parts.push([])
      size = 0
    }
    size += n
    parts[parts.length - 1].push(g)
  }
  if (parts.length !== batches) throw Error('The Mulhouse roof needs ' + parts.length + ' batches')
  return parts
}
const batches = 3

export function house() {
  // Lay the roof only when a batch is wanted. The workshop often has both.
  let laid: T.BufferGeometry[][] | undefined
  for (let i = 0; i < batches; i++)
    relief('mulhouse-roof' + i, () => fuse(...(laid ??= roofBatches())[i]), 0, 0, 0, 1, 1, 1, 0xffffff)
  front(main)
  relief('mulhouse-panes', () => walls(true), 0, 0, 0, 1, 1, 1, 0xffffff)
  relief('mulhouse-walls', () => walls(), 0, 0, 0, 1, 1, 1, 0xffffff)
  relief('mulhouse-sign', sign, 0, 0, 0, 1, 1, 1, 0xffffff)
  // Vane and turned finial at the east end of the ridge.
  relief(
    'mulhouse-finial',
    () =>
      turned(
        [
          [0.09, 0],
          [0.12, 0.08],
          [0.05, 0.16],
          [0.08, 0.26],
          [0.02, 0.4],
        ],
        10,
        0xd9d9d4,
      ),
    -19.58,
    9.66,
    cz,
    1,
    1,
    1,
    0xffffff,
  )
  drum(-19.58, 10, cz, 0.018, 1.05, 0x49524f, 6)
  box(-19.4, 10.72, cz, 0.36, 0.13, 0.012, 0x49524f)
  beam(-19.95, 10.78, cz, -19.58, 10.78, cz, 0.02, 0.02, 0x49524f)
  // Nothing taller than the border grows before the front. A47222, A45522S.
  for (const [x, z, h, w] of [
    [-19.9, 346.6, 2.2, 1.1],
    [-26.8, 346.4, 3.1, 1.4],
  ])
    planting('cone', x, 0, z, w, h, w)
  for (let x = -21.2; x < -18.6; x += 0.8)
    heap('marigold', x, 347.6, 1.1, 1, {
      y: 0,
      tall: 1.3,
      step: 0.2,
      power: 2,
      colours: [0xd9803a, 0xe8c34a],
    })
}
