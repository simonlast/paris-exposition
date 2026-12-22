// Maison de Mulhouse. The ridge runs east to west over a cross wing. The flare,
// bands, dormers and stepped lights follow A45549S and A45578S.
import * as T from 'three'
import { heap } from '../flowerBeds.ts'
import { backedPane, beam, box, drum, relief } from '../kit.ts'
import { clamp, dice, fuse, painted, planting, sheet, slab, turned, type V3 } from '../southKit.ts'
import { front, room } from './mulhouseFront.ts'
import { tiledFace, type Edge } from './roofTiles.ts'

const cz = 351.82,
  slate = 0x6c787d,
  white = 0xf0eee4,
  timber = 0x93a0a7,
  plaster = 0xeee9da
// Straw-yellow tiles with grey-white ones among them. A45578S and A45549S.
const field = [
  0xdad2b0, 0xd6ceaa, 0xded5b5, 0xd0caac, 0xd9d5c2, 0xcecec6, 0xdccdb6, 0xd3d2be, 0xd1d1d0, 0xdad0a6,
]
const pale = [0xdedccd, 0xcfd1ca, 0xe3e0d0, 0xc3c8c5, 0xdcd4b4]
const slates = [0x78848a, 0x828d92, 0x6b777c, 0x8b9597]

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

// Slate courses with every third tile pale. Sixteen courses lie from one to the
// next in A45578S, and a tile is a third wider than its course is high.
const course = 0.15
const tile = 0.205
const bands = [7.82, 5.77, 3.62]
const third = (column: number, shift: number) => (((column + shift) % 3) + 3) % 3 === 0
function tone(q: V3, row: number, column: number) {
  const y = q[1]
  // Two courses under the ridge, the pale pairs one step apart.
  if (y > 9.16 && y < 9.42) return third(column, y > 9.29 ? 0 : 1) ? white : slate
  for (const b of bands) if (Math.abs(y - b) < course * 0.46) return third(column, 0) ? white : slate
  return 0
}
const pick = (a: number[], r: number) => a[Math.floor(r * a.length)]
// Slate tiles set singly beside the gable in A45578S, as [metres along, height].
const spots = [
  [-20.32, 6.27],
  [-20.73, 6.27],
  [-20.42, 6.03],
  [-20.83, 6.03],
  [-20.8, 7.98],
  [-21.21, 7.98],
]
// The last courses turn to slate with a few white tiles between. A47222.
function eaves(y: number, roll: number) {
  if (roll > 1.15 * clamp((3.36 - y) / 0.55)) return 0
  return (roll * 13) % 1 < 0.16 ? white : pick(slates, (roll * 29) % 1)
}
// Two files of white tiles run down from the ridge near the gable. A45549S.
const file = (q: V3, row: number) =>
  q[1] > 5.9 && row % 2 === 0 && [-20.62, -21.55].some((x) => Math.abs(q[0] - x) < 0.1)
function mainTone(q: V3, row: number, column: number, roll: number) {
  const band = tone(q, row, column)
  if (band) return band
  for (const [x, y] of spots) if (Math.abs(q[0] - x) < 0.1 && Math.abs(q[1] - y) < 0.066) return slate
  if (file(q, row)) return white
  return eaves(q[1], roll) || pick(field, roll)
}
const wingTone = (q: V3, row: number, column: number, roll: number) =>
  tone(q, row, column) || eaves(q[1], roll) || pick(roll < 0.3 ? pale : field, (roll * 7) % 1)
const hoodTone = (q: V3, row: number, column: number, roll: number) =>
  row % 6 === 3 && column % 3 !== 0 ? slate : pick(pale, roll)

const eastEdge = (y: number) =>
  y > 8.03 ? -18.18 - (1.4 * (y - 8.03)) / 1.55 : -18.18 + (0.3 * (8.03 - y)) / 5.3
const westEdge = (y: number) => -25.9 - 0.6 * main(y)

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
  caps.length = 0
  for (const s of [-1, 1]) {
    // Below 5.4 m both slopes stop short, behind the upper roof on its jetty.
    const at = (y: number): V3 => [y < 5.45 ? -18.52 : eastEdge(y), y, cz + s * main(y)]
    const w = (y: number): V3 => [westEdge(y), y, cz + s * main(y)]
    for (const [lo, hi] of [
      [2.75, 5.4],
      [5.46, 9.58],
    ]) {
      const e = knots(lo, hi, at),
        f = knots(lo, hi, w)
      faces.push(
        s < 0
          ? tiledFace(e, f, mainTone, 11, course, tile, covered)
          : tiledFace(f, e, mainTone, 12, course, tile, covered),
      )
      cap(lifted(e), 0.12)
      cap(lifted(f), 0.13)
    }
  }
  // West hip, then the clipped east gable.
  faces.push(
    tiledFace(
      knots(2.75, 9.58, (y) => [westEdge(y), y, cz - main(y)]),
      knots(2.75, 9.58, (y) => [westEdge(y), y, cz + main(y)]),
      wingTone,
      13,
      course,
      tile,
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
  const wx = -23.2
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
      [-25, 8.2, 9.25, 0.42, 0.75],
    ])
      hood(faces, x, y, top, half, s, (h) => cz + s * main(h), deep)
    hood(faces, -23.85, 6.3, 7.75, 0.47, s, (h) => cz + s * (4.22 + reach(h)), 0.62)
    // The broad shed over the two-light window in the wing.
    const z = (h: number) => cz + s * (4.22 + reach(h))
    const l: Edge = [
        [-22.75, 4.93, z(4.93) + s * 0.55],
        [-23.5, 6.05, z(6.05)],
      ],
      r: Edge = [
        [-25.05, 4.93, z(4.93) + s * 0.55],
        [-23.95, 6.05, z(6.05)],
      ]
    faces.push(s < 0 ? tiledFace(l, r, hoodTone, 31) : tiledFace(r, l, hoodTone, 32))
    cap(lifted(l), 0.09)
    cap(lifted(r), 0.09)
    const zz = z(4.6) + s * 0.12
    faces.push(slab(-23.9, 3.98, zz, 2.05, 0.98, 0.3, timber))
    for (const x of [-23.4, -24.35]) {
      faces.push(slab(x, 4.12, zz + s * 0.13, 0.74, 0.76, 0.06, white))
      faces.push(slab(x, 4.18, zz + s * 0.155, 0.6, 0.62, 0.05, 0x8d8353))
    }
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
    faces.push(painted(g, 0xf1efe6))
  }
  return faces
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
  const apex: V3 = [x, top, z(top) + s * 0.03]
  const l: V3 = [x + half, y, front],
    r: V3 = [x - half, y, front],
    lb: V3 = [x + half * 0.86, y, z(y) - s * 0.05],
    rb: V3 = [x - half * 0.86, y, z(y) - s * 0.05]
  const face = (a: V3, b: V3, seed: number) =>
    out.push(
      s < 0
        ? tiledFace([a, apex], [b, apex], hoodTone, seed, 0.085, 0.14)
        : tiledFace([b, apex], [a, apex], hoodTone, seed, 0.085, 0.14),
    )
  face(l, r, 41)
  face(lb, l, 42)
  face(r, rb, 43)
  cap([l, apex], 0.08)
  cap([r, apex], 0.08)
  // A narrow light with stepped jambs under the hood.
  const h = 0.56,
    zf = z(y - h * 0.5) + s * (deep * 0.52)
  out.push(slab(x, y - h, zf - s * 0.2, 0.62, h, 0.42, timber))
  out.push(slab(x, y - h + 0.05, zf + s * 0.02, 0.36, h - 0.06, 0.03, 0x3a4547))
  for (const q of [-1, 1])
    for (let i = 0; i < 3; i++)
      out.push(
        slab(
          x + q * (0.09 + 0.05 * i),
          y - h + 0.06 + 0.13 * i,
          zf + s * 0.035,
          0.05,
          0.16,
          0.05,
          white,
        ),
      )
  out.push(slab(x, y - 0.06, front - s * 0.1, half * 1.8, 0.06, 0.1, white))
  // Slate shield with a white heart below the sill, following the slope.
  const from = y - h - 0.02,
    shield = 0.95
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
        .setHex(0xdad9ce)
        .multiplyScalar(0.86 + 0.14 * Math.sin((Math.abs(z - jamb) / wide) * 34))
        .getHex(),
    out * to > 0,
  )
}

function walls() {
  const parts: T.BufferGeometry[] = []
  const wx = -23.2
  // Solid behind the public room, whose side walls run on to the front.
  parts.push(slab((room.back - 26.93) / 2, 0, cz, room.back + 26.93, 3.4, 7.1, plaster))
  for (const s of [-1, 1]) {
    parts.push(slab((room.back - 18.97) / 2, 0, cz + s * 3.485, -18.97 - room.back, 3.4, 0.13, plaster))
    parts.push(slab(wx, 0, cz + s * 5.095, 4.6, 3.1, 3.1, plaster))
  }
  for (const s of [-1, 1]) {
    const front = cz + s * 6.65,
      back = cz + s * 3.55
    // Raised slats and rafter ends give the low walls their fine shadow.
    for (let x = -26.7; x < -19; x += 0.24) {
      const inWing = Math.abs(x - wx) < 2.3
      const z = inWing ? front : back
      if (inWing && Math.abs(x - wx) < 0.85) continue
      parts.push(slab(x, 0.1, z + s * 0.02, 0.13, 1.35, 0.09, 0xfaf4e6))
      parts.push(slab(x, inWing ? 2.86 : 2.72, z + s * (inWing ? 0.45 : 0.55), 0.07, 0.1, 0.9, timber))
    }
    parts.push(slab(wx, 0.08, front + s * 0.005, 4.5, 1.4, 0.03, 0xcfccc0))
    parts.push(slab(-22.95, 0.08, back + s * 0.005, 7.8, 1.4, 0.03, 0xcfccc0))
    parts.push(slab(-22.95, 1.45, back + s * 0.03, 7.9, 0.07, 0.09, 0xd8d6cb))
    parts.push(slab(wx, 1.45, front + s * 0.02, 4.62, 0.07, 0.07, 0xd8d6cb))
    // Door with stepped jambs under the curved tile eyebrow.
    parts.push(slab(wx, 0, front + s * 0.05, 1.5, 2.5, 0.16, timber))
    for (const q of [-1, 1]) {
      parts.push(slab(wx + q * 0.35, 0.1, front + s * 0.12, 0.58, 2.2, 0.09, white))
      parts.push(slab(wx + q * 0.35, 0.95, front + s * 0.155, 0.44, 1.2, 0.05, 0x2f3b40))
      parts.push(slab(wx + q * 0.35, 1.5, front + s * 0.17, 0.44, 0.04, 0.05, white))
      parts.push(
        stick([wx + q * 1.2, 1.75, front], [wx + q * 1.2, 2.55, front + s * 1.0], 0.09, 0.1, timber),
      )
      parts.push(slab(wx + q * 1.7, 0.95, front + s * 0.04, 0.62, 1.3, 0.09, timber))
      parts.push(slab(wx + q * 1.7, 1.02, front + s * 0.08, 0.46, 1.16, 0.06, 0x35424a))
      parts.push(slab(wx + q * 1.7, 1.62, front + s * 0.1, 0.46, 0.035, 0.05, white))
    }
    // Three-light window beside the gable, with looped white curtains. A47222.
    for (const [x, w] of [
      [-19.95, 1.5],
      [-26.2, 0.9],
    ]) {
      const n = w > 1 ? 3 : 2
      parts.push(slab(x, 0.86, back + s * 0.04, w, 1.62, 0.1, timber))
      for (let i = 0; i < n; i++) {
        const l = w / n - 0.08,
          at = x + ((i + 0.5) / n - 0.5) * w
        parts.push(slab(at, 0.94, back + s * 0.075, l, 1.46, 0.07, white))
        parts.push(slab(at, 0.98, back + s * 0.09, l - 0.07, 1.38, 0.06, 0x35424a))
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
                0xd9d8cc,
              ),
            )
      }
      parts.push(slab(x, 0.8, back + s * 0.07, w + 0.1, 0.07, 0.18, 0xd8d6cb))
    }
  }
  // The wing's returns: a broad window against the main body, then a slatted
  // pier at the corner. A47222 shows both ends of the front.
  for (const s of [-1, 1])
    for (const q of [-1, 1]) {
      const face = (z: number, y: number, w: number, h: number, out: number, paint: number) =>
        parts.push(slab(wx + q * (2.3 + out / 2), y, cz + s * z, out, h, w, paint))
      for (let v = 5.97; v < 6.65; v += 0.2) face(v, 0.1, 0.1, 1.98, 0.05, 0xfaf4e6)
      face(6.31, 2.08, 0.72, 0.07, 0.07, 0xd8d6cb)
      face(4.74, 0.1, 2.28, 0.74, 0.04, 0xfaf4e6)
      face(4.74, 0.84, 2.32, 0.07, 0.15, 0xd8d6cb)
      face(4.74, 0.91, 2.24, 1.82, 0.06, 0xcfd0c8)
      for (const [z, w] of [
        [5.42, 0.68],
        [4.68, 0.68],
        [3.96, 0.64],
      ]) {
        face(z, 0.94, w, 1.76, 0.09, white)
        face(z, 0.99, w - 0.08, 1.66, 0.1, 0x1b2326)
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
    parts.push(slab(-26.94, 0.1, z, 0.09, 1.35, 0.13, 0xfaf4e6))
  return fuse(...parts)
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
const batches = 2

export function house() {
  // Lay the roof only when a batch is wanted. The workshop often has both.
  let laid: T.BufferGeometry[][] | undefined
  for (let i = 0; i < batches; i++)
    relief('mulhouse-roof' + i, () => fuse(...(laid ??= roofBatches())[i]), 0, 0, 0, 1, 1, 1, 0xffffff)
  front(main)
  relief('mulhouse-walls', walls, 0, 0, 0, 1, 1, 1, 0xffffff)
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
        0xdad9cf,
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
