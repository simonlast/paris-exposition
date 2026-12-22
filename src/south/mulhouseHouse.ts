// Maison de Mulhouse. The ridge runs east to west over a cross wing. The flare,
// bands, dormers and stepped lights follow A45549S and A45578S.
import * as T from 'three'
import { heap } from '../flowerBeds.ts'
import { backedPane, beam, box, drum, relief } from '../kit.ts'
import { clamp, dice, fuse, painted, planting, sheet, slab, turned, type V3 } from '../southKit.ts'
import { tiledFace, type Edge } from './roofTiles.ts'

const cz = 351.82,
  slate = 0x7a878c,
  white = 0xe9e8dc,
  timber = 0x8c9aa1,
  plaster = 0xeee9da
const field = [0xe4dbb6, 0xe0d5aa, 0xe7dfc0, 0xded6b4, 0xe3dfca, 0xddd9c3, 0xe2d7aa, 0xe6dcb5]
const pale = [0xe0dfd2, 0xd6d8d1, 0xe6e3d4, 0xcfd4d2, 0xdedac6]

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

const bands = [9.32, 7.82, 5.77, 3.62]
function tone(q: V3, row: number, column: number, roll: number, sparse = 0) {
  const y = q[1]
  for (const b of bands)
    if (Math.abs(y - b) < 0.12)
      return (((column % 5) + 5) % 5) + (row & 1 ? 0 : 0) > 3 - sparse ? white : slate
  return 0
}
const pick = (a: number[], r: number) => a[Math.floor(r * a.length)]
function mainTone(q: V3, row: number, column: number, roll: number) {
  const band = tone(q, row, column, roll)
  if (band) return band
  // A pale upright stripe carries four-tile crosses beside the gable.
  const d = Math.abs(q[0] + 20.05)
  if (d < 0.17) return pick(pale, roll)
  for (const y of [8.15, 6.32, 6.05, 5.45, 7.5]) if (d < 0.42 && Math.abs(q[1] - y) < 0.07) return slate
  return pick(field, roll)
}
const wingTone = (q: V3, row: number, column: number, roll: number) =>
  tone(q, row, column, roll) || pick(roll < 0.3 ? pale : field, (roll * 7) % 1)
const hoodTone = (q: V3, row: number, column: number, roll: number) =>
  row % 5 === 3 && column % 3 !== 0 ? slate : pick(pale, roll)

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
    // North recedes to the glazed bay below 5.4 m. South sails past it.
    const at = (y: number): V3 => [s < 0 && y < 5.45 ? -18.95 : eastEdge(y), y, cz + s * main(y)]
    const w = (y: number): V3 => [westEdge(y), y, cz + s * main(y)]
    for (const [lo, hi] of s < 0
      ? [
          [2.75, 5.4],
          [5.46, 9.58],
        ]
      : [[2.6, 9.58]]) {
      const e = knots(lo, hi, at),
        f = knots(lo, hi, w)
      faces.push(
        s < 0
          ? tiledFace(e, f, mainTone, 11, 0.15, 0.19, covered)
          : tiledFace(f, e, mainTone, 12, 0.15, 0.19, covered),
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
    ),
    tiledFace(
      knots(8.03, 9.58, (y) => [eastEdge(y), y, cz + main(y)], 4),
      knots(8.03, 9.58, (y) => [eastEdge(y), y, cz - main(y)], 4),
      wingTone,
      14,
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
      s < 0 ? tiledFace(e, w, wingTone, 15) : tiledFace(w, e, wingTone, 16),
      s < 0 ? tiledFace(eb, e, wingTone, 17) : tiledFace(e, eb, wingTone, 18),
      s < 0 ? tiledFace(w, wb, wingTone, 19) : tiledFace(wb, w, wingTone, 20),
    )
    cap(lifted(e))
    cap(lifted(w))
    caps.push([[wx, 8.17, hz(8.1)], [wx, 8.17, cz + s * 0.9], 0.16])
  }
  // Ridge tiles alternate with raised white knobs.
  for (let x = -25.9; x < -19.6; x += 0.31) {
    faces.push(slab(x + 0.15, 9.55, cz, 0.3, 0.11, 0.24, 0x9aa7ab))
    faces.push(slab(x + 0.15, 9.65, cz, 0.14, 0.09, 0.13, white))
  }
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
          cz + s * (4.22 + 3.75 - 0.32 * j),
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
    faces.push(painted(g, 0xe4e3da))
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
        ? tiledFace([a, apex], [b, apex], hoodTone, seed, 0.13, 0.15)
        : tiledFace([b, apex], [a, apex], hoodTone, seed, 0.13, 0.15),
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
  out.push(slab(x, y - h + 0.05, zf + s * 0.02, 0.36, h - 0.06, 0.03, 0x20282a))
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

const bay = -18.5
function gable() {
  const parts: T.BufferGeometry[] = []
  // The upper face steps forward on a jetty at 5.5 m.
  const face = (x: number, lo: number, hi: number, trim: number, paint: number) =>
    parts.push(
      sheet(
        1,
        8,
        (u, v) => {
          const y = lo + (hi - lo) * v
          return [x, y, cz + (1 - 2 * u) * (main(y) - trim)]
        },
        paint,
      ),
    )
  face(-18.36, 5.5, 8.05, 0.03, plaster)
  face(-18.97, 0, 5.6, 0.45, plaster)
  const bar = (y: number, h: number, half: number, x = -18.31, c = timber) =>
    parts.push(slab(x, y, cz, 0.13, h, half * 2, c))
  bar(5.45, 0.17, 2.24, -18.24)
  bar(6.98, 0.13, 1.45)
  bar(7.95, 0.1, 0.98)
  // Triple lights with mullions, then the larger row below them.
  const lights = (y: number, h: number, half: number, n: number) => {
    parts.push(slab(-18.32, y, cz, 0.07, h, half * 2, timber))
    for (let i = 0; i < n; i++) {
      const w = (half * 2) / n,
        z = cz - half + (i + 0.5) * w
      parts.push(slab(-18.28, y + 0.07, z, 0.05, h - 0.14, w - 0.12, white))
      parts.push(slab(-18.262, y + 0.11, z, 0.04, h - 0.22, w - 0.2, 0x46545b))
      parts.push(slab(-18.25, y + h * 0.62, z, 0.05, 0.035, w - 0.18, white))
    }
  }
  lights(7.12, 0.8, 0.72, 3)
  lights(5.68, 1.15, 1.02, 4)
  for (const s of [-1, 1]) {
    // Raking timbers follow the verge, with grey boards under the sailing roof.
    for (let y = 5.5; y < 7.9; y += 0.4)
      parts.push(
        stick(
          [-18.3, y, cz + s * (main(y) - 0.12)],
          [-18.3, y + 0.42, cz + s * (main(y + 0.42) - 0.12)],
          0.1,
          0.13,
          timber,
        ),
      )
    parts.push(stick([-18.93, 0, cz + s * 1.5], [-18.93, 5.4, cz + s * 1.95], 0.12, 0.14, timber))
    parts.push(stick([-18.93, 2.2, cz + s * 3.6], [-18.93, 3.8, cz + s * 1.9], 0.1, 0.13, timber))
    // Carved brackets below the jetty.
    for (let i = 0; i < 3; i++)
      parts.push(
        slab(-18.6, 5.31 - i * 0.14, cz + s * (2 - 0.06 * i), 0.62 - i * 0.17, 0.13, 0.17, timber),
      )
  }
  // The wide barge board of the south verge reaches down to the eave.
  const barge = Array.from({ length: 13 }, (_, i) => 2.6 + i * 0.45)
  for (let i = 1; i < barge.length; i++) {
    const a = barge[i - 1],
      b = barge[i]
    for (const [dx, w, d, c] of [
      [0.02, 0.05, 0.2, 0xbfc4c0],
      [-0.13, 0.28, 0.045, 0xa5afb0],
    ] as const)
      parts.push(
        stick(
          [eastEdge(a) + dx, a - 0.12, cz + main(a) - 0.05],
          [eastEdge(b) + dx, b - 0.12, cz + main(b) - 0.05],
          w,
          d,
          c,
        ),
      )
  }
  // Glazed bay, two storeys of small panes.
  const z0 = 350.94,
    z1 = 352.7
  parts.push(slab((bay - 18.95) / 2, 0, (z0 + z1) / 2, 0.42, 5.46, z1 - z0 - 0.06, 0x3c4a50))
  for (const [y, h] of [
    [0.25, 3.9],
    [4.33, 1.08],
  ]) {
    const n = 6
    for (let i = 0; i <= n; i++) {
      const edge = i === 0 || i === n
      if (i > 1 && i < n - 1 && i !== n / 2) continue
      parts.push(
        slab(
          bay,
          y,
          z0 + ((z1 - z0) * i) / n,
          edge ? 0.12 : 0.045,
          h,
          edge ? 0.12 : 0.045,
          edge ? timber : white,
        ),
      )
    }
    for (let k = 0; k <= 4; k++)
      parts.push(slab(bay, y + (h * k) / 4, (z0 + z1) / 2, 0.05, 0.05, z1 - z0, k % 4 ? white : timber))
    for (const z of [z0, z1]) {
      for (const x of [bay, -18.92]) parts.push(slab(x, y, z, 0.09, h, 0.09, timber))
      for (const q of [0, 0.4, 0.72, 1])
        parts.push(slab(-18.71, y + h * q - 0.02, z, 0.42, 0.05, 0.06, q % 1 ? white : timber))
    }
  }
  for (const y of [0, 4.17, 5.4])
    parts.push(slab(-18.72, y, (z0 + z1) / 2, 0.52, 0.16, z1 - z0 + 0.12, timber))
  // Side timbers and panes on the recessed wall to the north.
  parts.push(slab(-18.9, 0, 350.2, 0.12, 5.45, 0.16, timber))
  parts.push(slab(-18.9, 0, 349.2, 0.12, 4.2, 0.14, timber))
  return fuse(...parts)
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

function walls() {
  const parts: T.BufferGeometry[] = []
  const wx = -23.2
  parts.push(slab(-22.95, 0, cz, 7.96, 3.4, 7.1, plaster))
  parts.push(slab(wx, 0, cz, 4.6, 3.1, 12.2, plaster))
  for (const s of [-1, 1]) {
    const front = cz + s * 6.1,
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
        stick([wx + q * 1.2, 1.75, front], [wx + q * 1.2, 2.55, front + s * 1.45], 0.09, 0.1, timber),
      )
      parts.push(slab(wx + q * 1.7, 0.95, front + s * 0.04, 0.62, 1.3, 0.09, timber))
      parts.push(slab(wx + q * 1.7, 1.02, front + s * 0.08, 0.46, 1.16, 0.06, 0x35424a))
      parts.push(slab(wx + q * 1.7, 1.62, front + s * 0.1, 0.46, 0.035, 0.05, white))
    }
    for (const x of [-19.8, -26.3]) {
      parts.push(slab(x, 0.9, back + s * 0.04, 0.8, 1.4, 0.1, timber))
      parts.push(slab(x, 0.98, back + s * 0.08, 0.64, 1.24, 0.07, 0x35424a))
      parts.push(slab(x, 1.6, back + s * 0.1, 0.64, 0.04, 0.06, white))
      parts.push(slab(x, 0.98, back + s * 0.1, 0.04, 1.24, 0.06, white))
    }
  }
  // Slats on the wing returns and beside the glazed bay.
  for (const s of [-1, 1]) {
    for (const q of [-1, 1])
      for (let v = 3.75; v < 6.1; v += 0.24)
        parts.push(slab(wx + q * 2.32, 0.1, cz + s * v, 0.09, 1.35, 0.13, 0xfaf4e6))
    for (let v = 2.15; v < 3.5; v += 0.24)
      parts.push(slab(-18.95, 0.1, cz + s * v, 0.09, 1.35, 0.13, 0xfaf4e6))
    parts.push(slab(-18.93, 1.45, cz + s * 2.78, 0.1, 0.07, 1.45, 0xd8d6cb))
    for (const q of [-1, 1]) {
      parts.push(slab(wx + q * 2.32, 1.45, cz + s * 4.9, 0.1, 0.07, 2.5, 0xd8d6cb))
      parts.push(slab(wx + q * 2.33, 1.62, cz + s * 5, 0.09, 1.05, 0.8, timber))
      parts.push(slab(wx + q * 2.36, 1.69, cz + s * 5, 0.07, 0.9, 0.64, 0x35424a))
      parts.push(slab(wx + q * 2.38, 1.69, cz + s * 5, 0.07, 0.9, 0.04, white))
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
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 11; j++) {
      const over = (i + j) % 2
      const y = 6.3 + j * 0.075 + (roll() - 0.5) * 0.006
      parts.push(
        slab(
          -18.33 + i * 0.081,
          y,
          352.08 + (over ? 0.012 : -0.012),
          0.084,
          0.064,
          0.034,
          over ? 0xcdb27c : 0xa88a58,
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
  relief('mulhouse-gable', gable, 0, 0, 0, 1, 1, 1, 0xffffff)
  relief('mulhouse-walls', walls, 0, 0, 0, 1, 1, 1, 0xffffff)
  relief('mulhouse-sign', sign, 0, 0, 0, 1, 1, 1, 0xffffff)
  // Polished panes in the bay.
  for (const [y, h] of [
    [0.3, 3.8],
    [4.38, 0.98],
  ]) {
    backedPane(bay - 0.02, y, 351.82, 0.03, h, 1.66, 0x6d7f86)
    for (const z of [350.93, 352.71]) backedPane(-18.71, y, z, 0.36, h, 0.03, 0x4d5d66)
  }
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
    heap('marigold', x, 347.6, 1.1, 1, { y: 0, tall: 1.3, step: 0.2, power: 2, colours: [0xd9803a, 0xe8c34a] })
}
