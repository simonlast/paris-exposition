import * as T from 'three'
import { Form, type XYZ } from './form.ts'
import { sculpt, type Limb } from './figure.ts'
import { masks, plate, provinces } from './netherlandsArmsPlate.ts'
import { gablePicture } from './netherlandsGable.ts'
import { capitals } from './netherlandsLetters.ts'
import { pot, pots } from './netherlandsGarden.ts'
import { holland } from './netherlandsPlan.ts'
import { dice } from '../../kit/southKit.ts'

// The Dutch pavilion, plot 67, by J. F. Staal. The front follows A45545,
// A45546, A45631S and the Rijksmuseum's card RP-F-2012-96-157, the garden end
// A45413S and A45414S. The free-standing entrance wall further west is on no
// photograph we have, so it is left out.
export const clay = 0x876f5f
const deepClay = 0x84654c
const paleClay = 0xc8b798
// Hue read off A45414S (red over green, linear: gable 1.45, low wall 1.65; 0xae8868 drew 1.40 and 1.42).
// Beside its white figures the plate's gable is about a third darker than that drew; this goes part of
// the way, set by eye, because the plate may have burnt out the white.
const rosy = 0xa37a5c
const white = 0xdedcd2
export const slate = 0x5c6a80
// Dark slates without a blue cast, by A45546 and A45545.
const slab = 0x868992
const steel = 0x8f9cab
const ochre = 0xc08a34
const cobalt = 0x2a50a8
const orange = 0xb66216
const courses = 0.055

type Lay = { stand?: boolean; weave?: number; top?: 'x' | 'z'; bottom?: boolean }
// A block of brickwork. Courses run level, or on end with `stand`. The top is
// laid with bricks across its length.
export function masonry(
  f: Form,
  [x0, x1]: number[],
  [y0, y1]: number[],
  [z0, z1]: number[],
  { stand, weave, top, bottom }: Lay = {},
) {
  const lay = (p: XYZ, along: number): number[] => (stand ? [p[1], p[along]] : [p[along], p[1]])
  const face = (along: number, ...q: [XYZ, XYZ, XYZ, XYZ]) => {
    if (weave) return woven(f, q, weave)
    f.quad(
      ...q,
      q.flatMap((p) => lay(p, along)),
    )
  }
  face(0, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1])
  face(0, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0])
  face(2, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1])
  face(2, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0])
  const across = (top ?? (x1 - x0 > z1 - z0 ? 'x' : 'z')) === 'x'
  const flat = (p: XYZ) => (across ? [p[2], p[0]] : [p[0], p[2]])
  const lid = (y: number, ...q: number[][]) => {
    const p = q.map(([x, z]) => [x, y, z] as XYZ) as [XYZ, XYZ, XYZ, XYZ]
    f.quad(...p, p.flatMap(flat))
  }
  lid(y1, [x0, z1], [x1, z1], [x1, z0], [x0, z0])
  if (bottom) lid(y0, [x0, z0], [x1, z0], [x1, z1], [x0, z1])
}

// The walls of the beds are woven: a brick on end, or two on edge, beside three or four laid flat,
// by turns from row to row (A45545).
function woven(f: Form, [a, b, c, d]: [XYZ, XYZ, XYZ, XYZ], colour: number) {
  const [wide, high] = [Math.hypot(b[0] - a[0], b[2] - a[2]), d[1] - a[1]]
  const n = Math.max(1, Math.round(wide / 0.115)),
    m = high / 0.215
  const at = (u: number, v: number): XYZ => [
    a[0] + u * (b[0] - a[0]) + v * (d[0] - a[0]),
    a[1] + v * high,
    a[2] + u * (b[2] - a[2]) + v * (d[2] - a[2]),
  ]
  void c
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const top = Math.min(1, (j + 1) / m),
        part = top * m - j
      const o = 0.225 * Math.floor(50 * f.random()),
        r = 2 * courses * Math.floor(50 * f.random())
      f.use('brick', colour, f.vary(0.13))
      const uv = (u: number, v: number) => {
        // Upright: the course runs up the wall, one broad brick or two narrow ones.
        if ((i + j) % 2) return [o + v * 0.225, r + u * courses * (i % 5 < 2 ? 2 : 1)]
        return [o + 0.0 + u * 0.1125, r + v * courses * 4]
      }
      f.quad(at(i / n, j / m), at((i + 1) / n, j / m), at((i + 1) / n, top), at(i / n, top), [
        ...uv(0, 0),
        ...uv(1, 0),
        ...uv(1, part),
        ...uv(0, part),
      ])
    }
}

// Bricks stood on end side by side, each a little out of line with the next.
// `way` is the direction in which they follow each other.
function palisade(f: Form, way: 'x' | 'z', x: number[], y: number[], z: number[]) {
  const [from, to] = way === 'x' ? x : z
  const n = Math.round((to - from) / 0.058),
    pitch = (to - from) / n
  // Mortar shows between the bricks.
  f.use('stone', 0x51443a)
  const inset = 0.014
  f.box(
    (x[0] + x[1]) / 2,
    y[0],
    (z[0] + z[1]) / 2,
    x[1] - x[0] - 2 * inset,
    y[1] - y[0] - 0.01,
    z[1] - z[0] - 2 * inset,
  )
  for (let i = 0; i < n; i++) {
    const c = from + (i + 0.5) * pitch,
      h = y[1] - y[0] + 0.012 * (f.random() - 0.5)
    const wide = pitch - 0.009
    f.use('brick', clay, f.vary(0.1))
    // Two leaves of brick make the thickness.
    const [a, b] = way === 'x' ? z : x
    const leaves = Math.max(1, Math.round((b - a) / 0.225))
    for (let k = 0; k < leaves; k++) {
      const d = (b - a) / leaves,
        m = a + (k + 0.5) * d + 0.007 * (f.random() - 0.5)
      const [p, q] = way === 'x' ? [c, m] : [m, c]
      const [w, l] = way === 'x' ? [wide, d - 0.008] : [d - 0.008, wide]
      // One brick fills the width, so that the shader draws only its ends.
      const row = 7 * i + 3 * k,
        u = (t: number) => (row + 0.5 + 0.8 * t) * courses
      const [X0, X1, Z0, Z1] = [p - w / 2, p + w / 2, q - l / 2, q + l / 2]
      const [Y0, Y1] = [y[0], y[0] + h]
      const side = (A: XYZ, B: XYZ, C: XYZ, D: XYZ, broad: boolean) => {
        const o = f.random()
        const t = broad ? 0.225 / 0.8 / 0.05 : 0.5
        void t
        f.quad(A, B, C, D, [o, u(-0.5), o, u(0.5), o + h, u(0.5), o + h, u(-0.5)])
      }
      side([X0, Y0, Z1], [X1, Y0, Z1], [X1, Y1, Z1], [X0, Y1, Z1], w > l)
      side([X1, Y0, Z0], [X0, Y0, Z0], [X0, Y1, Z0], [X1, Y1, Z0], w > l)
      side([X1, Y0, Z1], [X1, Y0, Z0], [X1, Y1, Z0], [X1, Y1, Z1], l > w)
      side([X0, Y0, Z0], [X0, Y0, Z1], [X0, Y1, Z1], [X0, Y1, Z0], l > w)
      // Header on top, inside one brick of the bond, bleached by dust and tread (A45545).
      f.use('brick', 0xa8957e, f.vary(0.09))
      const s = (q0: number) => q0 * 0.225
      const cap: number[] =
        way === 'x'
          ? [s(0.06), u(-0.5), s(0.06), u(0.5), s(0.94), u(0.5), s(0.94), u(-0.5)]
          : [s(0.06), u(-0.5), s(0.94), u(-0.5), s(0.94), u(0.5), s(0.06), u(0.5)]
      f.quad([X0, Y1, Z1], [X1, Y1, Z1], [X1, Y1, Z0], [X0, Y1, Z0], shiftOdd(cap, row))
    }
  }
}
// Every second row of the bond starts half a brick on.
const shiftOdd = (uv: number[], row: number) =>
  row % 2 ? uv.map((v, i) => (i % 2 ? v : v - 0.1125)) : uv

function grounds(f: Form) {
  const { pool, planter, piers, steps, lift } = holland
  const down = -lift - 0.05
  // Clinker between the pools: pairs of bricks by turns lengthwise and across.
  // Towards the pools the bricks run across, along a scalloped line.
  const cell = 0.23
  const west = pool.z1 + 1.4
  for (let i = -12; i < 12; i++)
    for (let j = 0; j * cell < west - 3.8; j++) {
      const x = i * cell,
        z = west - (j + 1) * cell
      const mid = Math.abs(x + cell / 2)
      const scallop = 1.35 + 0.33 * Math.abs(Math.sin((Math.PI * (z - 0.6)) / 1.66))
      if (z > pool.z1 && mid > 1.72) continue
      const woven = mid < scallop
      const turned = woven ? (i + j) & 1 : 1
      f.use('brick', woven ? paleClay : 0xb8a287, f.vary(0.07))
      const u = 0.225 * Math.floor(40 * f.random()),
        v = courses * 2 * Math.floor(40 * f.random())
      const y = (0.004 * (f.random() - 0.5) * (woven ? 1 : 0)) as number
      const uv = (a: number, b: number) =>
        turned ? [u + b * 0.225, v + a * courses * 4] : [u + a * 0.225, v + b * courses * 4]
      f.quad(
        [x, y, z + cell],
        [x + cell, y, z + cell],
        [x + cell, y, z],
        [x, y, z],
        [...uv(0, 0), ...uv(1, 0), ...uv(1, 1), ...uv(0, 1)],
      )
    }
  // Edge of the paving on the gravel.
  f.use('brick', 0xa3846c)
  masonry(f, [-1.72, 1.72], [down, 0.006], [west - 0.02, west + 0.09], { top: 'x' })
  for (const s of [-1, 1]) {
    const mirror = (a: number, b: number) => (s > 0 ? [a, b] : [-b, -a])
    // Ledge along the water.
    f.use('brick', clay, 0.9)
    masonry(f, mirror(pool.x0 - 0.13, pool.x0), [down, -0.006], [pool.z0, pool.z1], { top: 'z' })
    // Low walls of the pool, bricks on end.
    const { wall, top } = pool
    palisade(f, 'x', mirror(1.62, pool.x1 + wall), [down, top], [pool.z1, pool.z1 + wall])
    palisade(f, 'z', mirror(pool.x1, pool.x1 + wall), [down, top], [pool.z0, pool.z1])
    // Loose ends of the front wall step down to the path.
    palisade(f, 'x', mirror(1.45, 1.62), [down, 0.13], [pool.z1 + 0.04, pool.z1 + 0.3])
    // Brick blocks between path and pool, with a small one before each.
    for (const w of piers.west) {
      palisade(f, 'x', mirror(piers.x0, piers.x1), [0, piers.top], [w - piers.deep, w])
      palisade(f, 'x', mirror(piers.x0 - 0.24, piers.x0 - 0.005), [0, 0.1], [w - 0.42, w - 0.08])
    }
    // Beds, over a set-back base that stands in the water.
    const { x0, x1, front, back, low, shoulder } = planter
    f.use('brick', clay, 0.86)
    masonry(f, mirror(shoulder + 0.03, x1 - 0.03), [down, 0.24], [front - 0.4, front - 0.05], {
      stand: true,
    })
    f.use('brick', clay)
    const t = 0.33
    masonry(f, mirror(x0, x1), [0.24, planter.top], [front - t, front], { weave: clay, bottom: true })
    masonry(f, mirror(x1 - t, x1), [down, planter.top], [back, front - t], { weave: clay })
    masonry(f, mirror(x0, x0 + t), [0.24, planter.top], [0, front - t], { weave: clay })
    masonry(f, mirror(5.45, x1 - t), [down, planter.top], [back, back + t], { weave: clay })
    masonry(f, mirror(shoulder, x0), [0.24, low], [front - 0.5, front], { weave: clay, bottom: true })
    // Turned soil.
    f.use('roughcast', 0x4a3426)
    const [a, b] = mirror(x0 + t, x1 - t)
    const soil = (X0: number, X1: number, Z0: number, Z1: number) =>
      f.quad([X0, 0.86, Z1], [X1, 0.86, Z1], [X1, 0.86, Z0], [X0, 0.86, Z0])
    soil(a, b, 0, front - t)
    const [c, d] = mirror(5.45, x1 - t)
    soil(c, d, back + t, 0)
  }
  // Two steps and the landing. The upper one runs on to the beds.
  const [first, second] = steps
  palisade(f, 'x', [-1.62, 1.62], [0, first[1]], [second[0], first[0]])
  palisade(f, 'x', [-2.74, 2.74], [0, second[1]], [second[0] - 0.24, second[0]])
  f.use('brick', 0xa98c74)
  masonry(f, [-2.74, 2.74], [0, second[1] - 0.004], [0, second[0] - 0.235], { top: 'x' })
}

function walls(f: Form) {
  const { wall, sill, box, floor, porch } = holland
  f.use('raked', deepClay)
  for (const s of [-1, 1]) {
    const m = (a: number, b: number) => (s > 0 ? [a, b] : [-b, -a])
    // Front, up to the glass, and its return along the side.
    masonry(f, m(porch.clear + 0.2, box.half), [0, box.low], [-0.3, 0])
    masonry(f, m(box.half, wall), [0, sill], [-0.3, 0])
    masonry(f, m(wall - 0.25, wall), [0, sill], [-10.3, -0.3])
    masonry(f, m(box.half, 4.75), [sill, 4.3], [-0.55, -0.3])
    // Lead on the shoulder of the wall.
    f.use('zinc', 0x7f8688)
    const [a, b] = m(4.72, wall + 0.01)
    f.box((a + b) / 2, sill, -5.2, b - a, 0.02, 10)
    // The strip of glass below the eaves stands well back from the wall. Its
    // lower lights slope outwards.
    const x = 4.72,
      foot = 5.18
    f.use('glass', 0x8fa0ae)
    const bays = 12,
      z = (i: number) => -0.55 - (8.9 * i) / bays
    for (let i = 0; i < bays; i++) {
      const q = (X0: number, Y0: number, X1: number, Y1: number) =>
        s > 0
          ? f.quad([X0, Y0, z(i)], [X0, Y0, z(i + 1)], [X1, Y1, z(i + 1)], [X1, Y1, z(i)])
          : f.quad([-X0, Y0, z(i + 1)], [-X0, Y0, z(i)], [-X1, Y1, z(i)], [-X1, Y1, z(i + 1)])
      for (let k = 0; k < 4; k++) q(x, 2.98 + 0.33 * k, x, 2.98 + 0.33 * (k + 1))
      q(foot, 2.73, x, 2.98)
    }
    f.use('metal', slate, 0.8)
    for (let i = 0; i <= bays; i++) {
      f.box(s * x, 2.98, z(i), 0.045, 1.32, 0.03)
      f.bar([s * foot, 2.73, z(i)], [s * x, 2.99, z(i)], 0.03)
    }
    for (let k = 0; k < 5; k++) f.box(s * x, 2.965 + 0.33 * k, -5, 0.05, 0.03, 8.9)
    f.box(s * foot, 2.705, -5, 0.05, 0.03, 8.9)
    f.use('raked', deepClay)
  }
  // Threshold and floor of the porch.
  f.use('stone', 0x8d8f90)
  f.box(0, 0.02, porch.out / 2 - 0.05, 2 * porch.clear + 0.1, floor - 0.012, porch.out + 0.1)
  // Row of stamped slabs of glass on the projecting front, each row lapping
  // the one below. Two thin ochre laths run along every joint, with a dark gap under them. Nine rows of
  // 29 cm, by their lines in A45545 and A45546, which agree to 3 cm.
  const rows = 9,
    h = (box.top - box.low) / rows
  const joints = [
    -3.98, -3.5, -3.01, -2.52, -2.02, -1.5, -1, -0.5, 0, 0.5, 1, 1.45, 1.93, 2.42, 2.93, 3.45, 3.98,
  ]
  for (let k = 0; k < rows; k++) {
    const y = box.low + k * h,
      out = box.out - 0.02
    for (let i = 1; i < joints.length; i++) {
      const [a, b] = [joints[i - 1], joints[i]]
      if (y < 2.9 && Math.max(Math.abs(a), Math.abs(b)) <= 1.01) continue
      f.use('tile', slab, f.vary(0.09))
      f.quad(
        [a + 0.004, y + 0.012, out + 0.02],
        [b - 0.004, y + 0.012, out + 0.02],
        [b - 0.004, y + h - 0.008, out],
        [a + 0.004, y + h - 0.008, out],
      )
      f.use('metal', 0x8b929c)
      f.box(b, y + 0.012, out + 0.003, 0.006, h - 0.02, 0.012)
    }
    for (const [a, b] of y < 2.9
      ? [
          [-3.99, -1.2],
          [1.2, 3.99],
        ]
      : [[-3.99, 3.99]]) {
      f.use('metal', ochre)
      for (const up of [-0.006, 0.02]) f.box((a + b) / 2, y + up, out + 0.014, b - a, 0.011, 0.03)
      f.use('metal', 0x2b2f38)
      f.box((a + b) / 2, y - 0.018, out + 0.004, b - a, 0.05, 0.03)
    }
    for (const s of [-1, 1]) {
      f.use('tile', slab, 0.9)
      const X = s * box.half
      const p = [
        [0.02, y + 0.012],
        [out, y + 0.012],
        [out, y + h - 0.008],
        [0.02, y + h - 0.008],
      ].map(([z, Y]) => [X, Y, z] as XYZ)
      if (s < 0) f.quad(p[0], p[1], p[2], p[3])
      else f.quad(p[1], p[0], p[3], p[2])
      f.use('metal', ochre)
      f.box(X, y - 0.004, out / 2, 0.026, 0.011, out)
    }
  }
  // Frames of the box and its floor over the brickwork.
  f.use('metal', slate, 0.85)
  for (const s of [-1, 1]) {
    f.box(
      (s * (box.half + 1.24)) / 2,
      box.low - 0.05,
      box.out / 2,
      box.half - 1.24,
      0.045,
      box.out,
      0.004,
    )
    f.box(s * box.half, box.low, box.out - 0.02, 0.035, box.top - box.low, 0.035)
  }
}

function porch(f: Form) {
  const { porch, floor } = holland
  const { half, clear, out } = porch
  // Two rendered cheeks, painted a cool grey, and the white slab on them.
  for (const s of [-1, 1]) {
    f.use('plaster', steel)
    f.box(
      (s * (half + clear + 0.16)) / 2,
      floor,
      out / 2 - 0.01,
      half - clear - 0.16,
      2.5,
      out - 0.02,
      0.008,
    )
    // Dark foot of the post, then discs with yellow rings.
    f.use('wood', 0x39404e)
    f.box(s * (clear + 0.12), floor, out - 0.1, 0.1, 1.38, 0.18, 0.008)
    const x = s * (clear + 0.085),
      z = out - 0.11
    for (let k = 0; k < 4; k++) {
      const y = floor + 1.42 + 0.19 * k
      f.use('metal', 0xd2a22c)
      f.lathe(
        x,
        z,
        [
          [y - 0.045, 0],
          [y - 0.045, 0.085],
          [y - 0.02, 0.085],
          [y - 0.02, 0],
        ],
        20,
      )
      f.use('stone', 0x75849a)
      f.lathe(
        x,
        z,
        [
          [y - 0.02, 0],
          [y - 0.02, 0.085],
          [y + 0.005, 0.128],
          [y + 0.035, 0.145],
          [y + 0.075, 0.145],
          [y + 0.105, 0.128],
          [y + 0.13, 0.085],
          [y + 0.13, 0],
        ],
        28,
      )
    }
    f.use('metal', 0xd2a22c)
    f.lathe(
      x,
      z,
      [
        [2.4, 0],
        [2.4, 0.085],
        [2.46, 0.085],
        [2.46, 0],
      ],
      20,
    )
    // Leaves of the outer doors folded against the cheeks, bright blue.
    f.use('wood', cobalt)
    for (let k = 0; k < 2; k++)
      f.box(s * (clear + 0.03 - 0.035 * k), floor + 0.02, out - 0.55 - 0.03 * k, 0.028, 2.1, 0.72, 0.004)
    f.use('wood', white)
    f.box(s * (clear - 0.022), floor + 0.05, out - 0.93, 0.006, 2.02, 0.07)
    f.use('wood', 0xa8322a)
    f.box(s * (clear - 0.022), floor + 0.05, out - 1.03, 0.006, 2.02, 0.1)
    // Boards of rosewood on the inside of the porch.
    f.use('wood', 0x54301f)
    f.box(s * (clear + 0.04), floor, 0.42, 0.05, 2.2, 0.8, 0.004)
  }
  f.use('plaster', 0xe6e4da)
  f.box(0, 2.77, out / 2 + 0.02, 3.02, 0.37, out, 0.012)
  f.use('plaster', 0xb9bdbd)
  f.box(0, 2.46, 0.8, 2 * clear + 0.2, 0.03, 1.5)
  // Name board, letters standing proud in orange.
  f.use('wood', 0x3d4659)
  f.box(0, floor + 2.21, out - 0.05, 2.06, 0.43, 0.08, 0.004)
  f.use('plaster', orange)
  const board = { pitch: 0.2256, wide: 0.19, tall: 0.193, deep: 0.05 }
  capitals(f, 'NEDERLAND', -1.0, floor + 2.443, out - 0.012, board)
  capitals(f, 'PAYSBAS', -1.0 + board.pitch, floor + 2.222, out - 0.012, board)
}

// On A45546 the roof is red over green 1.39 and red over blue 1.93, linear, nearly as light as the eave.
const bleached = [0xcfaa8c, 0xd4ad8b, 0xcca589, 0xd5af8f, 0xcba990, 0xd1a788]
// Rain and dust shade a big roof in soft clouds, a few metres wide.
const cloud = (across: number, course: number) =>
  1 + 0.045 * Math.sin(1.3 * across + 0.21 * course) + 0.04 * Math.sin(0.55 * across - 0.13 * course + 2)
type Ring = { x: number; z: number; y: number }
// Flat clay tiles in level courses round three sides, each lapping the next. The courses repeat
// every 10.5 cm and the joints every 16.7 cm, by the beat of their lines in A45545 and A45546.
function tiles(f: Form, ring: (t: number) => Ring, back: number, pitch = 0.105) {
  const fine = 400
  let length = 0
  const run = [0]
  for (let i = 1; i <= fine; i++) {
    const a = ring((i - 1) / fine),
      b = ring(i / fine)
    length += Math.hypot(b.z - a.z, b.y - a.y)
    run.push(length)
  }
  const n = Math.round(length / pitch)
  const at = (k: number) => {
    const s = (Math.min(n, Math.max(0, k)) / n) * length
    let i = run.findIndex((r) => r >= s)
    if (i < 1) i = 1
    return ring((i - 1 + (s - run[i - 1]) / (run[i] - run[i - 1] || 1)) / fine)
  }
  const wide = 0.167
  const roll = dice(67)
  for (let k = 0; k < n; k++) {
    const a = at(k),
      b = at(k + 1)
    // Outward normal of the slope, seen in section.
    const slope = Math.atan2(b.y - a.y, a.z - b.z)
    const nx = Math.sin(slope),
      ny = Math.cos(slope)
    const butt = 0.03
    const side = (
      low: number,
      high: number,
      from: number,
      to: number,
      put: (s: number, k: 0 | 1, l: number) => XYZ,
    ) => {
      // A dark layer below, so that no light comes through the joints.
      f.use('stone', 0x4a3c35)
      f.quad(
        put(Math.max(-low, from), 0, -0.012),
        put(Math.min(low, to), 0, -0.012),
        put(Math.min(high, to), 1, -0.012),
        put(Math.max(-high, from), 1, -0.012),
      )
      // Joints run straight up the slope and are cut to the hip.
      const shift = (k % 2) * 0.5
      const first = Math.floor(from / wide - shift) - 1,
        last = Math.ceil(to / wide - shift) + 1
      // The line of dirt wavers from joint to joint.
      let shade = -0.17
      for (let i = first; i <= last; i++) {
        const l = (i + shift) * wide + 0.0025,
          r = l + wide - 0.005
        if (r <= -low || l >= low || r <= from || l >= to) continue
        const L = Math.max(l, -low, from),
          R = Math.min(r, low, to),
          l1 = Math.max(l, -high, from),
          r1 = Math.max(l1, Math.min(r, high, to))
        // One firing, bleached by the sun to a dusty pink, with a burnt tile here and there
        // (A45545, A45546).
        const burnt = roll() < 0.05 ? 0.82 : 1
        f.use(
          'stone',
          bleached[Math.floor(bleached.length * roll())],
          burnt * cloud(l, k) * (0.97 + 0.06 * roll()),
        )
        const lift = butt + 0.004 * roll() ** 3 + 0.002 * roll(),
          tip = 0.004,
          skew = 0.0025 * (roll() - 0.5),
          slip = 0.07 * (roll() - 0.5),
          turn = 0.05 * (roll() - 0.5)
        const u = put(r1, 1, tip),
          v = put(l1, 1, tip)
        // Laid by hand, each hangs a little higher or lower than its neighbour.
        const hang = (q: XYZ, top: XYZ, by: number) =>
          [0, 1, 2].map((j) => q[j] + by * (top[j] - q[j])) as unknown as XYZ
        const p = hang(put(L, 0, lift), v, slip - turn),
          q = hang(put(R, 0, lift + skew), u, slip + turn)
        f.quad(p, q, u, v)
        f.quad(put(L, 0, -0.004), put(R, 0, -0.004), q, p)
        if (!k) continue
        // Dirt and shade under the edge draw every course as a dark line, however far off.
        f.use('stone', 0x665a59, 0.75 + 0.5 * roll())
        const before = shade
        shade = -0.1 - 0.14 * roll()
        const over = 0.012
        f.quad(
          hang(put(L, 0, over + 0.005), put(l1, 1, over + 0.005), before),
          hang(put(R, 0, over + 0.005), put(r1, 1, over + 0.005), shade),
          put(R, 0, over),
          put(L, 0, over),
        )
      }
    }
    side(a.x, b.x, -a.x, a.x, (s, e, l) => {
      const r = e ? b : a
      return [s, r.y + ny * l, r.z + nx * l]
    })
    for (const m of [-1, 1])
      side(1e3, 1e3, m > 0 ? -a.z : back, m > 0 ? -back : a.z, (s, e, l) => {
        const r = e ? b : a
        const z = m > 0 ? Math.min(-s, e ? b.z : a.z) : Math.min(s, e ? b.z : a.z)
        return [m * (r.x + nx * l), r.y + ny * l, z]
      })
  }
}

// Section of the great roof: half width, projection and height.
const profile = [
  [0, 4.56],
  [0.12, 4.585],
  [0.22, 4.64],
  [0.31, 4.76],
  [0.41, 5.02],
  [0.51, 5.46],
  [0.64, 6.36],
  [0.79, 7.66],
  [0.89, 8.52],
  [1, 9.45],
]
function curve(t: number) {
  const k = Math.min(profile.length - 2, Math.floor(t * (profile.length - 1))),
    q = t * (profile.length - 1) - k
  const p = (i: number) => profile[Math.min(profile.length - 1, Math.max(0, i))]
  const mix = (j: number) => {
    const [a, b, c, d] = [p(k - 1)[j], p(k)[j], p(k + 1)[j], p(k + 2)[j]]
    return b + 0.5 * q * (c - a + q * (2 * a - 5 * b + 4 * c - d + q * (3 * (b - c) + d - a)))
  }
  return [mix(0), mix(1)]
}
function roof(f: Form) {
  const { eave, gable, box } = holland
  const { half, out, low, top } = eave
  const back = gable.front
  tiles(
    f,
    (t) => {
      const [s, y] = curve(t)
      return { x: half - 0.1 - 2.23 * s, z: out - 0.1 - 1.98 * s, y }
    },
    back,
  )
  // Mitred corners, closed from behind.
  f.use('stone', 0x86695a)
  for (const s of [-1, 1])
    f.tube(
      Array.from({ length: 25 }, (_, i): XYZ => {
        const [k, y] = curve(i / 24)
        return [s * (half - 0.11 - 2.23 * k), y - 0.012, out - 0.11 - 1.98 * k]
      }),
      0.024,
      6,
    )
  // White fascia round three sides and the boarded soffit.
  f.use('plaster', white)
  const long = out - back
  f.box(0, low, out - 0.03, 2 * half, top - low, 0.06, 0.006)
  for (const s of [-1, 1])
    f.box(s * (half - 0.03), low, out - 0.06 - long / 2, 0.06, top - low, long, 0.006)
  f.use('plaster', 0xc9c8c0)
  f.box(0, low + 0.03, (out + box.out) / 2 - 0.03, 2 * half - 0.1, 0.04, out - box.out + 0.1)
  for (const s of [-1, 1])
    f.box((s * (half + 4.0)) / 2, low + 0.03, (box.out + back) / 2, half - 4.0, 0.04, box.out - back)
  f.use('zinc', 0x8d8a80)
  f.box(0, top - 0.02, out - 0.1, 2 * half - 0.02, 0.02, 0.2)
  for (const s of [-1, 1]) f.box(s * (half - 0.1), top - 0.02, (out + back) / 2, 0.2, 0.02, long)
  // Lamps in cobalt holders hang in a row under the eaves and shine on the slabs. Fifteen of them,
  // sighted in A45545 and A45546.
  for (let i = 0; i < 15; i++) lamp(f, -3.48 + i * 0.497, low + 0.03, 1.54, 0)
  for (const s of [-1, 1]) for (let i = 0; i < 20; i++) lamp(f, s * 4.95, low + 0.03, 0.2 - i * 0.5, s)
  // End of the roof towards the gable, hung with the same clay.
  f.use('brick', 0x7f6153)
  const end: number[][] = []
  for (let i = 0; i <= 14; i++) {
    const [s, y] = curve(i / 14)
    end.push([half - 0.12 - 2.23 * s, y])
  }
  f.at(0, 0, back, 180, () => {
    f.slab([...end, ...end.map(([x, y]) => [-x, y]).reverse()], -0.02, 0.02)
    f.slab(
      [
        [-3.18, 10.2],
        [3.18, 10.2],
        [3.18, 10.43],
        [0, 11.92],
        [-3.18, 10.43],
      ],
      -0.02,
      0.02,
    )
  })
  // Kink of the roof: a white gutter on short blocks, then the strip of glass
  // that lights the inside of the roof.
  const X = 3.14,
    Z = 0.78
  f.use('plaster', white)
  // Two bands, the upper one a hand further out (A45545, A45546).
  for (const [low, high, d] of [
    [9.47, 0.14, 0.06],
    [9.61, 0.145, 0],
  ]) {
    f.box(0, low, Z - d - 0.035, 2 * (X + 0.035 - d), high, 0.07, 0.006)
    for (const s of [-1, 1])
      f.box(s * (X - d), low, (Z + back) / 2 - 0.035, 0.07, high, Z - back - 0.07, 0.006)
  }
  f.use('zinc', 0x6e7678)
  f.box(0, 9.47, (Z + back) / 2, 2 * X - 0.1, 0.02, Z - back - 0.1)
  f.use('wood', 0xb07a52)
  for (let i = 0; i < 7; i++) f.box(-2.62 + i * 0.873, 9.7, Z - 0.05, 0.14, 0.13, 0.17, 0.004)
  for (const s of [-1, 1])
    for (let i = 0; i < 11; i++) f.box(s * (X - 0.05), 9.7, Z - 0.7 - i * 0.9, 0.17, 0.13, 0.14, 0.004)
  const inner = 0.42
  f.use('glass', 0x7d8b98)
  f.quad(
    [-X + inner, 9.48, Z - inner],
    [X - inner, 9.48, Z - inner],
    [X - inner, 10.02, Z - inner],
    [-X + inner, 10.02, Z - inner],
  )
  f.quad(
    [X - inner, 9.48, Z - inner],
    [X - inner, 9.48, back],
    [X - inner, 10.02, back],
    [X - inner, 10.02, Z - inner],
  )
  f.quad(
    [-X + inner, 9.48, back],
    [-X + inner, 9.48, Z - inner],
    [-X + inner, 10.02, Z - inner],
    [-X + inner, 10.02, back],
  )
  f.use('metal', slate, 0.7)
  for (let i = 0; i <= 10; i++)
    f.box(-X + inner + (i * 2 * (X - inner)) / 10, 9.48, Z - inner, 0.03, 0.54, 0.03)
  for (const s of [-1, 1])
    for (let i = 1; i <= 18; i++) f.box(s * (X - inner), 9.48, Z - inner - i * 0.53, 0.03, 0.54, 0.03)
  // The cap leans out over it and hides the glass from below. Tiles hang on its edge too. Edge
  // and ridge were sighted from both corners.
  const e = { x: 3.2, z: 0.8, y: 10.15 }
  const sill = 9.9
  f.use('plaster', 0x716a61)
  const [i, j] = [X - inner, Z - inner]
  f.quad([-i, sill, j], [i, sill, j], [e.x, e.y, e.z], [-e.x, e.y, e.z])
  f.quad([i, sill, j], [i, sill, back], [e.x, e.y, back], [e.x, e.y, e.z])
  f.quad([-i, sill, back], [-i, sill, j], [-e.x, e.y, e.z], [-e.x, e.y, back])
  const ridge = { y: 11.95, z: -1.95 }
  tiles(
    f,
    (t) =>
      t < 0.07
        ? { x: e.x + 0.02, z: e.z + 0.02, y: e.y + (t / 0.07) * 0.24 }
        : {
            x: ((e.x + 0.02) * (1 - t)) / 0.93 + 0.001,
            z: e.z + 0.02 + ((ridge.z - e.z) * (t - 0.07)) / 0.93,
            y: e.y + 0.24 + ((ridge.y - e.y - 0.24) * (t - 0.07)) / 0.93,
          },
    back,
    0.105,
  )
  f.use('stone', 0x94675a)
  for (let k = 0; k < 24; k++) {
    const z = ridge.z - 0.15 - k * 0.3
    if (z < back + 0.1) break
    f.at(0, ridge.y - 0.05, z, 0, () => f.lathe(0, 0, [], 3))
    f.tube(
      [
        [0, ridge.y - 0.02, z + 0.16],
        [0, ridge.y - 0.02 + 0.012, z - 0.15],
      ],
      0.085,
      10,
    )
  }
}
function lamp(f: Form, x: number, y: number, z: number, side: number) {
  f.use('metal', cobalt)
  const [dx, dz] = side ? [-side * 0.1, 0] : [0, -0.1]
  f.box(x, y - 0.045, z, side ? 0.26 : 0.09, 0.05, side ? 0.09 : 0.26, 0.006)
  f.tube(
    [
      [x, y - 0.03, z],
      [x + dx, y - 0.1, z + dz],
    ],
    (t) => 0.035 + 0.02 * t,
    10,
  )
  f.use('stone', 0xe9e4d4)
  f.tube(
    [
      [x + dx, y - 0.1, z + dz],
      [x + 1.3 * dx, y - 0.13, z + 1.3 * dz],
    ],
    (t) => 0.045 - 0.03 * t,
    10,
  )
}

// The end towards the Concorde.
const crown = { y: 11.07, r: 2.77 } // centre and radius of the arched top
function gableEnd(f: Form) {
  const { gable, annex, screen, wall } = holland
  const { front, back, foot, half, spring, neck } = gable
  const reach = Math.asin(neck / crown.r)
  const outline: number[][] = [
    [-half, foot],
    [half, foot],
    [neck, spring],
  ]
  for (let i = 1; i < 20; i++) {
    const a = reach - (2 * reach * i) / 20
    outline.push([crown.r * Math.sin(a), crown.y + crown.r * Math.cos(a)])
  }
  outline.push([-neck, spring])
  // Bays seen from the garden have x to their left.
  f.at(0, 0, back, 180, () => gablePicture(f, outline, rosy, 0x7b5d4c))
  arms(f)
  // Wall below the gable, with the two long windows of stained glass.
  const w = 2.62,
    [y0, y1] = [2.5, 3.98]
  masonry(f.use('raked', rosy), [-w, w], [0, y0], [back, front])
  masonry(f, [-w, w], [y1, foot + 0.001], [back, front], { bottom: true })
  for (const s of [-1, 1]) {
    const m = (a: number, b: number) => (s > 0 ? [a, b] : [-b, -a])
    f.use('raked', rosy)
    masonry(f, m(w, 5.2), [0, foot + 0.09], [back, front], { bottom: true })
    // Wings on both sides of the terrace, corbelled over a dark plinth.
    masonry(f, m(annex.inner, wall), [annex.low, annex.top], [annex.back, back], { bottom: true })
    masonry(f, m(annex.inner, 3.22), [annex.top, 4.5], [annex.back + 0.02, back])
    f.use('brick', 0x6d4436)
    masonry(f, m(annex.inner + 0.25, wall - 0.35), [-0.2, annex.low], [annex.back + 0.45, back])
    f.use('zinc', 0x767c7c)
    const [a, b] = m(annex.inner - 0.01, wall + 0.01)
    f.box((a + b) / 2, annex.top, (annex.back + back) / 2, b - a, 0.012, back - annex.back + 0.02)
    // Leaning piers that carry the figures.
    f.use('raked', rosy)
    pier(f, s, 4.52, 5.32, 3.0, 5.85)
    heads(f, s)
  }
  // Grey stone frame, mullion and bars.
  f.use('stone', 0x9fa7a8)
  // The lintel ends inside the brick, or its arris catches the light as a dashed line.
  f.box(0, y1 - 0.21, back + 0.02, 2 * w, 0.225, 0.24, 0.006)
  f.box(0, y0 - 0.03, back + 0.02, 2 * w, 0.05, 0.28, 0.006)
  f.box(0, y0, back + 0.02, 0.36, y1 - y0, 0.24, 0.006)
  // Four lights to a window, between flat iron bars.
  f.use('metal', 0x8b929a)
  for (const q of [-1, 1]) {
    const [a, b] = [0.18, w]
    for (let i = 0; i <= 4; i++)
      f.box(q * (a + 0.02 + ((b - a - 0.04) * i) / 4), y0, back + 0.005, 0.04, y1 - y0 - 0.21, 0.05)
    for (const y of [y0 + 0.02, y1 - 0.24])
      f.box((q * (a + b)) / 2, y, back + 0.004, b - a, 0.035, 0.045)
  }
  // Screen before the terrace, lower in the middle, with its name in brick.
  const { near, back: far } = screen
  f.use('raked', rosy)
  const lowTop = 1.77,
    [r, l] = [-1.31, 1.12]
  masonry(f, [r, l], [-0.2, lowTop], [far, near])
  for (const [a, b] of [
    [-screen.half[0], r],
    [l, screen.half[1]],
  ]) {
    masonry(f, [a, b], [0.74, 2.45], [far, near], { bottom: true })
    // A course on end finishes the wall.
    masonry(f, [a, b], [2.45, 2.68], [far - 0.004, near + 0.004], { stand: true, top: 'x' })
    masonry(f, a < 0 ? [a + 0.24, b] : [a, b - 0.24], [-0.2, 0.74], [far, near])
  }
  // Slits and corbels at the ends of the screen.
  for (const x of [-4.28, 4.2]) {
    masonry(f.use('raked', rosy), [x - 0.03, x + 0.03], [0.72, 1.2], [far - 0.06, far])
    masonry(f, [x - 0.1, x + 0.1], [0.7, 0.78], [far - 0.05, far])
  }
  f.at(0, 0, far, 180, () => {
    f.use('raked', 0xc09a7c)
    capitals(f, 'HOLLANDE', -1.1, 1.5, -0.01, { pitch: 0.305, wide: 0.25, tall: 0.25, deep: 0.085 })
  })
  // Paved terrace.
  f.use('brick', 0x94705f)
  masonry(f, [-annex.inner, annex.inner], [-0.2, 0.01], [near, back], { top: 'x' })
}
function pier(f: Form, s: number, x0: number, x1: number, y0: number, y1: number) {
  // Battered on the inner side, plumb outside.
  const z0 = -10.75,
    z1 = -9.95
  const o = (x: number, y: number, z: number): XYZ => [s * x, y, z]
  const lean = 0.28
  const p = (y: number) => x0 + (lean * (y - y0)) / (y1 - y0)
  const put = (a: XYZ, b: XYZ, c: XYZ, d: XYZ, along: number) => {
    const q = (s > 0 ? [a, b, c, d] : [b, a, d, c]) as [XYZ, XYZ, XYZ, XYZ]
    f.quad(
      ...q,
      q.flatMap((v) => [v[along], v[1]]),
    )
  }
  put(o(p(y0), y0, z1), o(x1, y0, z1), o(x1, y1, z1), o(p(y1), y1, z1), 0)
  put(o(x1, y0, z0), o(p(y0), y0, z0), o(p(y1), y1, z0), o(x1, y1, z0), 0)
  put(o(x1, y0, z1), o(x1, y0, z0), o(x1, y1, z0), o(x1, y1, z1), 2)
  put(o(p(y0), y0, z0), o(p(y0), y0, z1), o(p(y1), y1, z1), o(p(y1), y1, z0), 2)
  put(o(p(y1), y1, z1), o(x1, y1, z1), o(x1, y1, z0), o(p(y1), y1, z0), 0)
  put(o(p(y0), y0, z0), o(x1, y0, z0), o(x1, y0, z1), o(p(y0), y0, z1), 0)
}
// Small painted heads on the corners of the wings, and the corbel on the side of each.
function heads(f: Form, s: number) {
  const sheet = Uint8Array.from(atob(masks), (c) => c.charCodeAt(0))
  f.at(s * 2.84, 4.02, -11.9, 180, () => {
    f.use('stone', 0xcfc8b6)
    f.box(0, 0, 0.09, 0.27, 0.54, 0.2, 0.012)
    f.use('stone')
    carved(f, sheet, s > 0 ? 0 : 1, 0.27, 0.54, 0.06, (x, y, out) => [x, y, 0.19 + out])
  })
  f.use('stone', 0xd6cdb8)
  const side = s > 0 ? annexSide.inner : -annexSide.outer
  f.box(side, 4.28, -11.35, 0.2, 0.16, 0.2, 0.03)
  f.box(side - 0.02, 4.18, -11.35, 0.12, 0.12, 0.13, 0.03)
}
const annexSide = { inner: 2.6, outer: 3.27 }

// Eleven provinces in glazed earthenware round the arch, by L. Zijl.
function arms(f: Form) {
  const { back, front } = holland.gable
  const n = 11,
    reach = 0.7,
    r = 2.88
  const deep = 0.8
  const sheet = Uint8Array.from(atob(provinces), (c) => c.charCodeAt(0))
  for (let i = 0; i < n; i++) {
    const a = -reach + (2 * reach * i) / (n - 1)
    // Lean of the block about the axis of the building.
    const put = (x: number, y: number, z: number): XYZ => {
      const [c, s] = [Math.cos(a), Math.sin(a)]
      return [x * c + (r + y) * s, crown.y + (r + y) * c - x * s, z]
    }
    const block = (x: number, y: number, z: number, w: number, h: number, d: number) => {
      const p = (i: number, j: number, k: number) => put(x + (i * w) / 2, y + j * h, z + k * d)
      f.quad(p(-1, 0, 1), p(1, 0, 1), p(1, 1, 1), p(-1, 1, 1))
      f.quad(p(1, 0, 0), p(-1, 0, 0), p(-1, 1, 0), p(1, 1, 0))
      f.quad(p(1, 0, 1), p(1, 0, 0), p(1, 1, 0), p(1, 1, 1))
      f.quad(p(-1, 0, 0), p(-1, 0, 1), p(-1, 1, 1), p(-1, 1, 0))
      f.quad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, 0), p(-1, 1, 0))
      f.quad(p(-1, 0, 0), p(1, 0, 0), p(1, 0, 1), p(-1, 0, 1))
    }
    f.use('stone', 0xddd6c4)
    block(0, 0.02, back - 0.13, 0.345, 0.93, deep - 0.03)
    f.use('brick', 0xc4a683)
    if (i) block(-0.21, -0.14, back - 0.15, 0.055, 0.2, 0.4)
    // South, on the left in the photograph, is the positive side.
    f.use('stone')
    carved(f, sheet, n - 1 - i, 0.36, 1.0, 0.05, (x, y, out) => put(-x, y - 0.03, back - 0.13 - out))
  }
}
// A block of glazed earthenware with the colours and the relief of its photograph.
const byte = (v: number) => (v / 255) ** 2.2
function carved(
  f: Form,
  sheet: Uint8Array,
  which: number,
  wide: number,
  high: number,
  deep: number,
  put: (x: number, y: number, out: number) => XYZ,
) {
  const { wide: W, high: H } = plate
  const texel = (i: number, j: number) => {
    const at =
      3 * (which * W * H + Math.max(0, Math.min(H - 1, j)) * W + Math.max(0, Math.min(W - 1, i)))
    return [byte(sheet[at]), byte(sheet[at + 1]), byte(sheet[at + 2])] as const
  }
  const light = (i: number, j: number) => {
    let sum = 0
    for (const [a, b, w] of [
      [0, 0, 4],
      [1, 0, 1],
      [-1, 0, 1],
      [0, 1, 1],
      [0, -1, 1],
    ])
      sum += texel(i + a, j + b)[1] * w
    return sum / 8
  }
  // Rim at the edge, the crown at the top further out than the shield.
  const out = (i: number, j: number) => {
    const rim = Math.min(1, Math.min(i, W - 1 - i, H - 1 - j) / 1.5)
    const crown = Math.exp(-(((j - 0.12 * H) / (0.09 * H)) ** 2))
    return Math.max(0, deep * Math.min(1, 1.25 * light(i, j)) * rim + 0.07 * crown * rim)
  }
  const point = (i: number, j: number) =>
    put((i / (W - 1) - 0.5) * wide, high * (1 - j / (H - 1)), j === 0 ? 0 : out(i, j))
  // The hollows keep the dark of the photograph: at this size they read as the drawing of the arms.
  const paint = (i: number, j: number): XYZ => {
    const [r, g, b] = texel(i, j)
    const lift = 0.72 * Math.max(0.05, g) ** 0.06
    return [0.95 * r * lift, 0.9 * g * lift, 0.88 * b * lift]
  }
  const normal = (i: number, j: number) => {
    const at = (a: number, b: number) =>
      new T.Vector3(...point(Math.max(0, Math.min(W - 1, a)), Math.max(0, Math.min(H - 1, b))))
    return at(i + 1, j)
      .sub(at(i - 1, j))
      .cross(at(i, j - 1).sub(at(i, j + 1)))
      .normalize()
  }
  for (let j = 0; j < H - 1; j++)
    for (let i = 0; i < W - 1; i++) {
      const c = [
        [i, j + 1],
        [i + 1, j + 1],
        [i + 1, j],
        [i, j],
      ]
      for (const t of [
        [0, 1, 2],
        [0, 2, 3],
      ]) {
        const k = t.map((q) => c[q])
        f.tri(
          point(k[0][0], k[0][1]),
          point(k[1][0], k[1][1]),
          point(k[2][0], k[2][1]),
          k.map(([a, b]) => normal(a, b)),
          undefined,
          k.map(([a, b]) => paint(a, b)),
        )
      }
    }
}
// Blue glazed pots on the brick blocks.
function flowerPots(f: Form) {
  const { foot, mouth, tall } = pot
  for (const { x, y, z } of pots) {
    f.use('tile', 0x34549c, f.vary(0.08))
    f.lathe(
      x,
      z,
      [
        [y, 0],
        [y, foot],
        [y + tall - 0.05, mouth - 0.015],
        [y + tall - 0.05, mouth],
        [y + tall, mouth + 0.006],
        [y + tall, mouth - 0.014],
        [y + tall - 0.05, mouth - 0.03],
      ],
      24,
    )
    f.use('roughcast', 0x3b2a1e)
    f.lathe(
      x,
      z,
      [
        [y + tall - 0.045, mouth - 0.01],
        [y + tall - 0.04, 0],
      ],
      16,
    )
  }
}
// White stone figures by Hildo Krop on the piers. Only their backs are on a
// photograph, A45414S: a couple arm in arm to the south and one bowed under a
// hood to the north. What they show to the front is inferred.
function figures(f: Form) {
  const stone = 0xe9e4d6
  const y = 5.85
  f.use('stone', stone)
  // Wedge of stone between the pier and the gable. On the north it carries on above the pier in
  // two steps, on the south it ends level with it.
  f.at(0, 0, -10.62, 0, () => {
    f.slab(
      [
        [4.6, 4.45],
        [4.82, y + 0.3],
        [4.05, y + 0.3],
      ],
      0,
      0.6,
      [],
      true,
    )
    f.slab(
      [
        [-4.6, 4.45],
        [-3.98, 6.45],
        [-4.42, 6.5],
        [-4.44, 6.82],
        [-4.8, 6.86],
        [-5.3, y],
        [-4.82, y],
      ],
      0,
      0.6,
      [],
      true,
    )
  })
  // Rounded blocks, as the carver left them: |x|^n + |y|^n + |z|^n = 1.
  const rounded = ([x, y, z]: XYZ, [a, b, c]: XYZ, n: number, lean = 0) => {
    const [U, V] = [40, 24]
    const power = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / n)
    const at = (i: number, j: number) => {
      const [u, v] = [(2 * Math.PI * i) / U, Math.PI * (j / V - 0.5)]
      const [p, q, r] = [
        power(Math.cos(v)) * power(Math.sin(u)),
        power(Math.sin(v)),
        power(Math.cos(v)) * power(Math.cos(u)),
      ]
      const g = (t: number) => Math.sign(t) * Math.abs(t) ** (n - 1)
      const up = new T.Vector3(g(p) / a, g(q) / b, g(r) / c).normalize()
      return { p: [x + a * p + lean * b * q, y + b * q, z + c * r] as XYZ, up }
    }
    for (let j = 0; j < V; j++)
      for (let i = 0; i < U; i++) {
        const [A, B, C, D] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
        f.tri(A.p, B.p, C.p, [A.up, B.up, C.up])
        f.tri(A.p, C.p, D.p, [A.up, C.up, D.up])
      }
  }
  // The couple: two heads close together over one mass of stone, an arm round a shoulder.
  const Z = -10.35
  rounded([4.72, y + 0.55, Z], [0.38, 0.62, 0.27], 3)
  rounded([4.93, y + 0.86, Z - 0.03], [0.21, 0.46, 0.24], 2.5)
  rounded([4.54, y + 0.87, Z - 0.02], [0.2, 0.46, 0.23], 2.5)
  rounded([4.9, y + 1.44, Z - 0.05], [0.13, 0.19, 0.155], 2.4)
  rounded([4.61, y + 1.47, Z - 0.04], [0.125, 0.19, 0.15], 2.4)
  rounded([5.14, y + 0.12, Z], [0.17, 0.2, 0.26], 3)
  const arm: Limb[] = [
    [[-0.13, 0.86, -0.13], [-0.03, 0.74, -0.2], 0.055, 0.05],
    [[-0.03, 0.74, -0.2], [0.1, 0.66, -0.19], 0.05, 0.036],
  ]
  f.at(4.62, y, Z + 0.02, 0, () => sculpt(f, arm, [0, 0, 0], 1.5, 0.016))
  // The hooded one: a heavy block of drapery behind four blades that sweep up like wings.
  rounded([-4.86, 7.36, Z], [0.36, 0.58, 0.33], 4.2, 0.03)
  rounded([-4.74, 6.86, Z], [0.36, 0.13, 0.36], 3)
  const blade = (
    foot: number[],
    bend: number[],
    tip: number[],
    wide: number,
    z: number,
    deep: number,
  ) => {
    const outer: number[][] = [],
      inner: number[][] = []
    for (let i = 0; i <= 14; i++) {
      const t = i / 14
      const at = (k: number) => (1 - t) ** 2 * foot[k] + 2 * t * (1 - t) * bend[k] + t * t * tip[k]
      const w = wide * Math.cos((t * Math.PI) / 2) ** 0.8
      outer.push([-at(0) - w * 0.5, at(1)])
      inner.push([-at(0) + w * 0.5, at(1)])
    }
    f.slab([...outer, ...inner.reverse()], z, deep, [], true)
  }
  rounded([-5.13, 6.62, Z], [0.24, 0.8, 0.36], 4)
  blade([4.99, 5.95], [4.92, 7.35], [5.35, 8.02], 0.34, Z - 0.4, 0.74)
  blade([5.12, 5.95], [5.06, 6.95], [5.36, 7.5], 0.26, Z - 0.45, 0.8)
  blade([5.17, 5.95], [5.14, 6.7], [5.37, 7.08], 0.24, Z - 0.5, 0.86)
  blade([5.21, 5.95], [5.2, 6.4], [5.38, 6.7], 0.22, Z - 0.54, 0.92)
  blade([4.72, 5.95], [4.68, 6.5], [4.95, 6.95], 0.24, Z - 0.45, 0.76)
  blade([4.86, 5.95], [4.84, 6.4], [5.0, 6.68], 0.2, Z - 0.5, 0.82)
}

export function dutchPavilion() {
  const f = new Form(67)
  // Everything stands on the raised paving.
  f.at(0, holland.lift, 0, 0, () => {
    grounds(f)
    walls(f)
    porch(f)
    roof(f)
    gableEnd(f)
    flowerPots(f)
    figures(f)
  })
  return f
}
