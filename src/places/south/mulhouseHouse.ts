// Maison de Mulhouse. The ridge runs east to west over a cross wing. The flare,
// bands, dormers and stepped lights follow A45549S and A45578S. The garden side
// with its bay is measured on A45500, and its mirror image stands for the south. The west half,
// its bands, dark squares and great oval window follow pc-esplanade-night, which
// looks down on it from the wine tower.
import * as T from 'three'
import { grow } from '../../plants/bedding.ts'
import { heap } from '../../plants/flowerBeds.ts'
import { backedPane, beam, box, drum, relief } from '../../kit/kit.ts'
import { clamp, dice, fuse, painted, sheet, slab, turned, type V3 } from '../../kit/southKit.ts'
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
const slates = [0x505a61, 0x5c666d, 0x475158, 0x68737a]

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
// The eave of the wing towards the garden. The scan of A45500 shows its ends 3.25 m from the
// middle and lower than on the first drawing by a tile.
const wingEave = 2.7
const wing = profile([
  [8.1, 0],
  [6.9, 0.55],
  [5.77, 1.1],
  [4.7, 1.68],
  [4, 2.15],
  [3.5, 2.47],
  [3.1, 2.73],
  [2.85, 2.99],
  [wingEave, 3.25],
])
const reach = profile([
  [8.1, 0],
  [5.77, 0.9],
  [4.7, 1.36],
  [4, 1.75],
  [3.5, 2.15],
  [3.1, 2.53],
  [2.85, 2.77],
  [wingEave, 3.02],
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

// Over the bay the last courses swell out and hang 16 cm lower, in one long wave (A45500).
const sag =
  (s: number) =>
  ([x, y, z]: V3): V3 => {
    const u = (x + 23.2) / 1.2
    const t = clamp((3.35 - y) / (3.35 - wingEave))
    if (Math.abs(u) >= 1 || !t) return [x, y, z]
    const swell = Math.cos((u * Math.PI) / 2) ** 2 * t ** 1.6
    return [x, y - 0.16 * swell, z + s * 0.32 * swell]
  }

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
    const e = knots(wingEave, 8.1, (y) => [wx + wing(y), y, hz(y)], 40),
      w = knots(wingEave, 8.1, (y) => [wx - wing(y), y, hz(y)], 40)
    const eb = knots(wingEave, 8.1, (y) => [wx + wing(y), y, cz + s * Math.max(0.2, main(y) - 0.3)], 40),
      wb = knots(wingEave, 8.1, (y) => [wx - wing(y), y, cz + s * Math.max(0.2, main(y) - 0.3)], 40)
    faces.push(
      s < 0
        ? tiledFace(e, w, wingTone, 15, course, tile, undefined, sag(s), 40)
        : tiledFace(w, e, wingTone, 16, course, tile, undefined, sag(s), 40),
      s < 0
        ? tiledFace(eb, e, wingTone, 17, course, tile)
        : tiledFace(e, eb, wingTone, 18, course, tile),
      s < 0
        ? tiledFace(w, wb, wingTone, 19, course, tile)
        : tiledFace(wb, w, wingTone, 20, course, tile),
    )
    cap(lifted(e), 0.1)
    cap(lifted(w), 0.1)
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
      [-21.32, 6.28, 7.62, 0.47, 0.95],
      [-20.0, 4.42, 5.68, 0.45, 0.9],
      [-24.94, 8.18, 9.25, 0.44, 0.75],
      [-25.92, 6.28, 7.62, 0.47, 0.95],
      [-26.98, 4.42, 5.68, 0.45, 0.9],
    ])
      hood(faces, x, y, top, half, s, (h) => cz + s * main(h), deep)
    // On the wing one more, over a broad hipped one with a window between two such lights.
    const z = (h: number) => cz + s * (4.22 + reach(h))
    hood(faces, wx, 6.1, 7.48, 0.43, s, z, 0.55)
    const [low, high, half, crest] = [4.52, 5.76, 1.18, 0.33]
    const front = z(low) + s * 0.78
    const top = (q: number): V3 => [wx + q * crest, high, z(high) + s * 0.03],
      eave = (q: number): V3 => [wx + q * half, low, front],
      root = (q: number): V3 => [wx + q * half * 0.86, low, z(low) - s * 0.05]
    const face = (a: Edge, b: Edge, seed: number) =>
      faces.push(
        s < 0
          ? tiledFace(a, b, shedTone, seed, 0.085, 0.14)
          : tiledFace(b, a, shedTone, seed, 0.085, 0.14),
      )
    face([eave(1), top(1)], [eave(-1), top(-1)], 31)
    face([root(1), top(1)], [eave(1), top(1)], 32)
    face([eave(-1), top(-1)], [root(-1), top(-1)], 33)
    for (const q of [-1, 1]) cap([eave(q), top(q)], 0.07)
    cap([top(1), top(-1)], 0.06)
    lantern(faces, wx, low, 0.68, 0.38, 0.8, s, z, 0x4a4638)
    // Rafter ends under the hood.
    faces.push(slab(wx, low - 0.05, front - s * 0.08, 2 * half - 0.12, 0.045, 0.06, timber))
    for (let i = 0; i < 9; i++)
      faces.push(
        slab(wx + (i / 4 - 1) * (half - 0.1), low - 0.07, front - s * 0.04, 0.05, 0.05, 0.1, white),
      )
    // A board under the edge of the tiles follows the eave.
    faces.push(
      sheet(
        48,
        1,
        (u, v) => {
          const [x, y, at] = sag(s)([wx + s * wing(wingEave) * (1 - 2 * u), wingEave, z(wingEave)])
          return [x, y - 0.11 + 0.08 * v, at - s * 0.03]
        },
        timber,
      ),
    )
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
// The body under a hood stands on the slope and narrows to its front: a post, or a window
// when `half` is wide enough for one, between two glazed cheeks that run back to `wide` at the
// roof. The white frame of each cheek climbs the tiles in steps (A45500, A45578S, A45549S).
function lantern(
  out: T.BufferGeometry[],
  x: number,
  y: number,
  h: number,
  half: number,
  wide: number,
  s: number,
  z: (y: number) => number,
  glass: number,
) {
  const foot = y - h,
    front = z(foot) + s * 0.05,
    steps = 4
  const level = (i: number) => foot + 0.03 + ((h - 0.03) * i) / steps
  // How far back a cheek reaches at a height, from none at the front to all at the hood.
  const deep = Math.abs(front - z(y))
  const back = (at: number) => clamp(Math.abs(front - z(at)) / deep)
  for (const q of [-1, 1]) {
    const run = (wide - half) * q,
      turn = Math.atan2(s * deep, run),
      long = Math.hypot(run, deep)
    // A piece of the cheek between two shares of its length, `rise` before the glass.
    const piece = (a: number, b: number, y0: number, y1: number, thick: number, c: number) => {
      const g = new T.BoxGeometry((b - a) * long, y1 - y0, thick)
      g.rotateY(turn)
      const t = (a + b) / 2
      out.push(painted(g.translate(x + q * half + run * t, (y0 + y1) / 2, front - s * deep * t), c))
    }
    const w = 0.035 / long
    for (let i = 0; i < steps; i++) {
      const low = level(i),
        high = level(i + 1),
        end = Math.max(back((low + high) / 2), 2 * w),
        before = i ? Math.max(back((level(i - 1) + low) / 2), 2 * w) : 0
      piece(0, end, low, high, 0.02, glass)
      piece(Math.max(0, before - w), end, low - 0.012, low + 0.026, 0.045, white)
      piece(end - w, end + w * 0.2, low - 0.012, high + 0.026, 0.045, white)
    }
    piece(0, 1, y - 0.045, y - 0.005, 0.045, white)
    out.push(slab(x + q * half, foot - 0.04, front, 0.07, h + 0.04, 0.07, timber))
    piece(w * 1.2, w * 2.4, level(0), y, 0.045, white)
  }
  if (half < 0.1) return
  out.push(slab(x, foot, front - s * 0.03, 2 * half, h, 0.03, glass))
  for (const at of [foot + 0.02, y - 0.05])
    out.push(slab(x, at, front, 2 * half - 0.07, 0.045, 0.05, white))
  for (const q of [-1, 1])
    out.push(slab(x + q * (half - 0.057), foot + 0.02, front, 0.045, h - 0.03, 0.05, white))
  out.push(slab(x, foot - 0.09, front, 2 * half + 0.1, 0.1, 0.09, timber))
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
  const h = 0.5
  lantern(out, x, y, h, 0.03, 0.3, s, z, 0x23292a)
  out.push(slab(x, y - 0.05, front - s * 0.06, half * 1.9, 0.045, 0.06, timber))
  // Slate shield with a white heart below the sill, following the slope.
  const from = y - h - 0.02,
    shield = Math.min(0.95, from - (x < -26.5 ? westEave : wingEave) - 0.03)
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
// Half the wing, a hand inside its eaves.
const wingHalf = 3.0
// Its frame is a pale blue: in the shade it stands a third brighter than the plaster beside it.
const sash = 0xd3dde4
// Window in three parts towards the garden, with looped curtains and a ribbed sill (A45500).
// The lights beside the middle one are turned away a little.
const bay = { half: 0.95, mid: 0.36, out: 0.3, foot: 0.96, top: 2.42 }
function gardenBay(parts: T.BufferGeometry[], panes: T.BufferGeometry[], front: number, s: number) {
  const wx = -23.2,
    { half, mid, out, foot, top } = bay
  const h = top - foot
  const light = (a: [number, number], b: [number, number], full: boolean) => {
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]],
      long = Math.hypot(dx, dz),
      turn = Math.atan2(-s * dz, dx)
    // Placed along the light from its middle, `rise` before its face.
    const put = (g: T.BufferGeometry, to = parts) =>
      to.push(g.rotateY(turn).translate(wx + (a[0] + b[0]) / 2, foot, front + (s * (a[1] + b[1])) / 2))
    const bar = (u: number, y: number, w: number, tall: number, rise: number, c: number) =>
      put(slab(u, y, s * rise, w, tall, 0.06, c))
    put(slab(0, 0, -s * 0.03, long, h, 0.02, 0x1b2224), panes)
    for (const e of [-1, 1]) {
      bar(e * (long / 2 - 0.02), 0, 0.08, h, 0.01, sash)
      bar(e * (long / 2 - 0.075), 0.05, 0.035, h - 0.1, 0.005, white)
    }
    for (const [y, tall] of [
      [0, 0.07],
      [h * 0.68, 0.07],
      [h - 0.07, 0.07],
    ])
      bar(0, y, long, tall, 0.01, sash)
    for (const y of [0.07, h * 0.68 - 0.03, h * 0.68 + 0.07, h - 0.1])
      bar(0, y, long - 0.12, 0.03, 0.004, white)
    if (full) bar(0, h * 0.31, long - 0.12, 0.02, 0, white)
    // Muslin: gathered in arcs across the middle, drawn to the outside on the others.
    const outer = a[0] + b[0] < 0 ? -1 : 1,
      w = long - 0.14
    const cloth = sheet(
      26,
      14,
      (u, v): V3 => {
        const fold = 0.012 * Math.sin(u * 40)
        if (full) {
          const drop = 0.24 + 0.1 * Math.abs(Math.sin(u * Math.PI * 2.5))
          return [(u - 0.5) * w, h - 0.09 - drop * (1 - v), s * (0.006 * u * u + fold * 0.4 - 0.008)]
        }
        const tie = clamp((v - 0.4) / 0.6)
        const spread = v > 0.4 ? 0.16 + (w - 0.16) * tie ** 1.4 : 0.16 + 0.05 * Math.sin((0.4 - v) * 4)
        return [
          outer * (w / 2 - spread * u),
          0.08 + (h - 0.16) * v,
          s * (0.006 * u * u + fold * 0.4 - 0.008),
        ]
      },
      (x) => (Math.sin(x * 90) > 0 ? 0xdcdcd6 : 0xbfc1bd),
    )
    // Seen from both sides.
    put(cloth.clone())
    const reverse = cloth.clone()
    const index = reverse.index!
    for (let i = 0; i < index.count; i += 3) {
      const k = index.getX(i)
      index.setX(i, index.getX(i + 1))
      index.setX(i + 1, k)
    }
    reverse.computeVertexNormals()
    put(reverse)
  }
  light([-half, 0.03], [-mid, out], false)
  light([-mid, out], [mid, out], true)
  light([mid, out], [half, 0.03], false)
  // Breast, sill and head follow the three sides.
  const plan = new T.Shape(
    [
      [-half - 0.04, -0.05],
      [half + 0.04, -0.05],
      [half + 0.04, 0.05],
      [mid + 0.03, out + 0.05],
      [-mid - 0.03, out + 0.05],
      [-half - 0.04, 0.05],
    ].map(([x, z]) => new T.Vector2(x, z)),
  )
  const course = (y: number, tall: number, c: number, k = 1) => {
    const g = new T.ExtrudeGeometry(plan, { depth: tall, bevelEnabled: false })
    // Drawn flat with z out, then stood up. The south one is turned round.
    g.rotateX(Math.PI / 2).translate(0, tall, 0)
    if (s < 0) g.rotateY(Math.PI)
    parts.push(painted(g.scale(k, 1, k).translate(wx, y, front), c))
  }
  course(0, foot - 0.24, plaster, 0.94)
  course(foot - 0.24, 0.17, 0xd2d0c8, 0.96)
  course(foot - 0.07, 0.07, white, 1.04)
  course(top, 0.5, timber, 0.98)
  // Short ribs under the sill.
  for (let i = 0; i < 9; i++)
    parts.push(
      slab(
        wx + (i / 8 - 0.5) * 2 * mid,
        foot - 0.23,
        front + s * (out + 0.055),
        0.045,
        0.14,
        0.03,
        white,
      ),
    )
  for (const q of [-1, 1])
    for (let i = 1; i < 6; i++) {
      const t = i / 6
      parts.push(
        slab(
          wx + q * (mid + (half - mid) * t),
          foot - 0.23,
          front + s * (0.055 + out - (out - 0.03) * t),
          0.045,
          0.14,
          0.03,
          white,
        ),
      )
    }
}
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
    parts.push(slab(wx, 0, cz + s * 5.095, 2 * wingHalf, 2.84, 3.1, plaster))
  }
  for (const s of [-1, 1]) {
    const front = cz + s * 6.65,
      back = cz + s * 3.55
    // To the height of a man the render is sunk by a finger's width, with slim round ribs left
    // standing in it. The large scan of A45500 shows the ribs as thin bright lines in the sun, and
    // in the shade as hairlines under a dashed one, all of one white. Rafter ends under the eaves.
    const step = 0.143
    // On the wing towards the garden they are bolder, and the hollows between them see less of the sky.
    const sunk = (from: number, to: number, z: number, top: number, left: number, right: number) => {
      const wing = z === front,
        deep = wing ? 0.05 : 0.028,
        half = wing ? 0.03 : 0.024
      parts.push(
        slab((from + to) / 2, 0.1, z + s * 0.001, to - from, 1.78, 0.008, wing ? 0xc6c4be : 0xe3e1da),
      )
      const coat = (x0: number, x1: number, y0: number, y1: number) =>
        parts.push(slab((x0 + x1) / 2, y0, z + s * (deep / 2), x1 - x0, y1 - y0, deep, plaster))
      coat(from, to, 1.88, top)
      if (left) coat(from, from + left, 0.1, 1.88)
      if (right) coat(to - right, to, 0.1, 1.88)
      const a = from + left,
        n = Math.round((to - right - a) / step)
      for (let i = left ? 1 : 0; i < n; i++) {
        const x = a + (i * (to - right - a)) / n
        parts.push(
          sheet(
            6,
            1,
            (u, v): V3 => {
              const q = Math.PI * (s > 0 ? 1 - u : u)
              return [x + half * Math.cos(q), 0.1 + 1.78 * v, z + s * (deep * Math.sin(q))]
            },
            () => plaster,
          ),
        )
      }
    }
    const [west, east] = [wx - wingHalf, wx + wingHalf]
    sunk(ends.wall + 0.02, west, back, 3.4, 0.17, 0)
    sunk(east, -19, back, 3.4, 0, 0.1)
    sunk(west, wx - bay.half - 0.06, front, 2.84, 0.15, 0.1)
    sunk(wx + bay.half + 0.06, east, front, 2.84, 0.1, 0.15)
    for (let x = -30.06; x < -19; x += 0.48) {
      const inWing = Math.abs(x - wx) < wingHalf
      const z = inWing ? front : back
      const under = inWing ? 2.66 : x < wx ? westEave - 0.14 : 2.72
      parts.push(
        slab(
          x,
          under,
          z + s * (inWing ? 0.25 : x < wx ? 0.2 : 0.55),
          0.07,
          0.1,
          inWing ? 0.55 : x < wx ? 0.4 : 0.9,
          white,
        ),
      )
    }
    parts.push(slab(wx, 0, front + s * 0.02, 2 * wingHalf + 0.06, 0.1, 0.1, 0xd7d6d1))
    parts.push(
      slab((ends.wall - 19) / 2, 0, back + s * 0.02, -19 - ends.wall + 0.05, 0.1, 0.1, 0xd7d6d1),
    )
    gardenBay(parts, panes, front, s)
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
      ) => to.push(slab(wx + q * (wingHalf + out / 2), y, cz + s * z, out, h, w, paint))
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
            wx + q * (wingHalf + 0.115),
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
  // Two young firs stand at the corners of the wing, dark against the white. A45500.
  grow(
    'plume',
    [
      [-20.37, 344.62, 1.95],
      [-20.33, 344.6, 1.7],
      [-26.02, 344.62, 1.85],
      [-26.05, 344.6, 1.6],
    ].map(([x, z, h], i) => ({
      x,
      y: -0.03,
      z,
      size: h / 6.4,
      height: h / 6,
      turn: 5 * x + 1.3 * i,
      shade: 0.32,
    })),
  )
  for (let x = -21.2; x < -18.6; x += 0.8)
    heap('marigold', x, 347.6, 1.1, 1, {
      y: 0,
      tall: 1.3,
      step: 0.2,
      power: 2,
      colours: [0xd9803a, 0xe8c34a],
    })
}
