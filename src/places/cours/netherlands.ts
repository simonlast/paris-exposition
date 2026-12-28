import * as T from 'three'
import { Form, type XYZ } from './form.ts'
import { sculpt, type Limb } from './figure.ts'
import { lion } from './netherlandsArms.ts'
import { capitals } from './netherlandsLetters.ts'
import { pot, pots } from './netherlandsGarden.ts'
import { holland } from './netherlandsPlan.ts'
import { dice } from '../../kit/southKit.ts'

// The Dutch pavilion, plot 67, by J. F. Staal. The front follows A45545,
// A45546, A45631S and the Rijksmuseum's card RP-F-2012-96-157, the garden end
// A45413S and A45414S. The free-standing entrance wall further west is on no
// photograph we have, so it is left out.
export const clay = 0x8d7064
const paleClay = 0xb8a085
// Tan and orange on A45414S.
const rosy = 0xb1845f
const white = 0xdedcd2
export const slate = 0x5c6a80
const slab = 0xa4b0c8
const steel = 0x8f9cab
const ochre = 0xc08a34
const cobalt = 0x2a50a8
const orange = 0xb66216
const courses = 0.055

type Lay = { stand?: boolean; top?: 'x' | 'z'; bottom?: boolean }
// A block of brickwork. Courses run level, or on end with `stand`. The top is
// laid with bricks across its length.
export function masonry(
  f: Form,
  [x0, x1]: number[],
  [y0, y1]: number[],
  [z0, z1]: number[],
  { stand, top, bottom }: Lay = {},
) {
  const lay = (p: XYZ, along: number): number[] => (stand ? [p[1], p[along]] : [p[along], p[1]])
  const face = (along: number, ...q: [XYZ, XYZ, XYZ, XYZ]) =>
    f.quad(
      ...q,
      q.flatMap((p) => lay(p, along)),
    )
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

// Bricks stood on end side by side, each a little out of line with the next.
// `way` is the direction in which they follow each other.
function palisade(f: Form, way: 'x' | 'z', x: number[], y: number[], z: number[]) {
  const [from, to] = way === 'x' ? x : z
  const n = Math.round((to - from) / 0.058),
    pitch = (to - from) / n
  // Mortar shows between the bricks.
  f.use('stone', 0x8a7a69)
  const inset = 0.012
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
    f.use('raked', clay, f.vary(0.1))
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
      // Header on top, inside one brick of the bond.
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
      f.use('raked', woven ? paleClay : 0xa3846c, f.vary(0.09))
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
  f.use('raked', 0xa3846c)
  masonry(f, [-1.72, 1.72], [down, 0.006], [west - 0.02, west + 0.09], { top: 'x' })
  for (const s of [-1, 1]) {
    const mirror = (a: number, b: number) => (s > 0 ? [a, b] : [-b, -a])
    // Ledge along the water.
    f.use('raked', clay, 0.9)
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
    f.use('raked', clay, 0.86)
    masonry(f, mirror(shoulder + 0.03, x1 - 0.03), [down, 0.24], [front - 0.4, front - 0.05], {
      stand: true,
    })
    f.use('raked', clay)
    const t = 0.33
    masonry(f, mirror(x0, x1), [0.24, planter.top], [front - t, front], { stand: true, bottom: true })
    masonry(f, mirror(x1 - t, x1), [down, planter.top], [back, front - t], { stand: true })
    masonry(f, mirror(x0, x0 + t), [0.24, planter.top], [0, front - t], { stand: true })
    masonry(f, mirror(5.45, x1 - t), [down, planter.top], [back, back + t], { stand: true })
    masonry(f, mirror(shoulder, x0), [0.24, low], [front - 0.5, front], { stand: true, bottom: true })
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
  f.use('raked', 0xa98c74)
  masonry(f, [-2.74, 2.74], [0, second[1] - 0.004], [0, second[0] - 0.235], { top: 'x' })
}

function walls(f: Form) {
  const { wall, sill, box, floor, porch } = holland
  f.use('raked', clay)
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
    f.use('raked', clay)
  }
  // Threshold and floor of the porch.
  f.use('stone', 0x8d8f90)
  f.box(0, 0.02, porch.out / 2 - 0.05, 2 * porch.clear + 0.1, floor - 0.012, porch.out + 0.1)
  // Row of stamped slabs of glass on the projecting front, each row lapping
  // the one below, with an ochre bar at every joint.
  const rows = 7,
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
      f.use('metal', 0x6b7280)
      f.box(b, y + 0.006, out, 0.013, h - 0.006, 0.012)
    }
    for (const [a, b] of y < 2.9
      ? [
          [-3.99, -1.2],
          [1.2, 3.99],
        ]
      : [[-3.99, 3.99]]) {
      f.use('metal', ochre)
      f.box((a + b) / 2, y - 0.004, out + 0.012, b - a, 0.017, 0.03)
      f.use('metal', 0x39424f)
      f.box((a + b) / 2, y + 0.007, out + 0.008, b - a, 0.01, 0.026)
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

const bleached = [0xbfa99d, 0xc3ac9c, 0xbca49a, 0xc4aea0, 0xbba8a1, 0xc0a698]
// Rain and dust shade a big roof in soft clouds, a few metres wide.
const cloud = (across: number, course: number) =>
  1 + 0.045 * Math.sin(1.3 * across + 0.21 * course) + 0.04 * Math.sin(0.55 * across - 0.13 * course + 2)
type Ring = { x: number; z: number; y: number }
// Flat clay tiles in level courses round three sides, each lapping the next.
function tiles(f: Form, ring: (t: number) => Ring, back: number, pitch = 0.118) {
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
  const wide = 0.185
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
        return [s * (half - 0.115 - 2.23 * k), y - 0.012, out - 0.115 - 1.98 * k]
      }),
      0.034,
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
  // Lamps in cobalt holders hang in a row under the eaves.
  for (let i = 0; i < 17; i++) lamp(f, -4 + i * 0.5, low + 0.03, 1.3, 0)
  for (const s of [-1, 1]) for (let i = 0; i < 20; i++) lamp(f, s * 4.95, low + 0.03, 0.2 - i * 0.5, s)
  // End of the roof towards the gable, hung with the same clay.
  f.use('raked', 0x7f6153)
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
        [0, 11.7],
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
  f.box(0, 9.45, Z - 0.03, 2 * X, 0.16, 0.07, 0.006)
  for (const s of [-1, 1])
    f.box(s * (X - 0.03), 9.45, (Z + back) / 2 - 0.03, 0.07, 0.16, Z - back, 0.006)
  f.use('zinc', 0x6e7678)
  f.box(0, 9.47, (Z + back) / 2, 2 * X - 0.1, 0.02, Z - back - 0.1)
  f.use('wood', 0xb07a52)
  for (let i = 0; i < 7; i++) f.box(-2.62 + i * 0.873, 9.6, Z - 0.05, 0.13, 0.1, 0.16, 0.004)
  for (const s of [-1, 1])
    for (let i = 0; i < 11; i++) f.box(s * (X - 0.05), 9.6, Z - 0.7 - i * 0.9, 0.16, 0.1, 0.13, 0.004)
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
  // The cap leans out over it. Tiles hang on its edge too.
  const e = { x: 3.2, z: 0.85, y: 10.2 }
  f.use('plaster', 0xa9aca8)
  const [i, j] = [X - inner, Z - inner]
  f.quad([-i, 10.02, j], [i, 10.02, j], [e.x, e.y, e.z], [-e.x, e.y, e.z])
  f.quad([i, 10.02, j], [i, 10.02, back], [e.x, e.y, back], [e.x, e.y, e.z])
  f.quad([-i, 10.02, back], [-i, 10.02, j], [-e.x, e.y, e.z], [-e.x, e.y, back])
  const ridge = { y: 11.72, z: -2.3 }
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
    0.12,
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
  const [dx, dz] = side ? [side * 0.1, 0] : [0, 0.1]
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
// Laid flat, A45414S shows how the bricks of the gable run. From both sides the
// courses fall by 20 degrees to the joint in the middle, as sails hang from a
// mast. Below the poop they fall away from the sternpost, and in it they lie level.
function gableFace(f: Form, outline: number[][]) {
  const { foot, half } = holland.gable
  const hull = 5.44,
    poop = 6.06,
    ship = 1.25
  const fall = (20 * Math.PI) / 180
  const lay = (points: number[][], turn: number) => {
    const shape = points.map(([x, y]) => new T.Vector2(x, y))
    if (T.ShapeUtils.isClockWise(shape)) shape.reverse()
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    for (const face of T.ShapeUtils.triangulateShape(shape, [])) {
      const [p, q, r] = face.map((i): XYZ => [shape[i].x, shape[i].y, 0])
      f.tri(
        p,
        q,
        r,
        undefined,
        [p, q, r].flatMap(([x, y]) => [x * c + y * s, y * c - x * s]),
      )
    }
  }
  const top = Math.max(...outline.map(([, y]) => y))
  for (const s of [-1, 1]) {
    const edge = outline.filter(([x, y]) => s * x > 0.01 && y > foot).sort((a, b) => a[1] - b[1])
    lay(
      [
        [s * ship, foot],
        [s * half, foot],
        ...edge,
        [0, top],
        [0, poop],
        [s * ship, poop],
        [s * ship, hull],
      ],
      s * fall,
    )
    const block = (y0: number, y1: number) => [
      [0, y0],
      [s * ship, y0],
      [s * ship, y1],
      [0, y1],
    ]
    lay(block(hull, poop), 0)
    lay(block(foot, hull), -s * fall)
  }
  // The edge of the face, down to the wall behind it.
  for (let i = 0; i < outline.length; i++) {
    const [a, b] = [outline[i], outline[(i + 1) % outline.length]]
    f.quad([a[0], a[1], -0.02], [b[0], b[1], -0.02], [b[0], b[1], 0], [a[0], a[1], 0])
  }
}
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
  f.use('raked', rosy)
  f.at(0, 0, back, 180, () => {
    f.slab(outline, back - front, front - back - 0.02, [], true)
    gableFace(f, outline)
    reliefs(f)
  })
  arms(f)
  // Wall below the gable, with the two long windows of stained glass.
  const w = 2.62,
    [y0, y1] = [2.5, 3.98]
  masonry(f.use('raked', rosy), [-w, w], [0, y0], [back, front])
  masonry(f, [-w, w], [y1, foot + 0.001], [back, front], { bottom: true })
  for (const s of [-1, 1]) {
    const m = (a: number, b: number) => (s > 0 ? [a, b] : [-b, -a])
    f.use('raked', rosy)
    masonry(f, m(w, 5.2), [0, foot], [back, front], { bottom: true })
    // Wings on both sides of the terrace, corbelled over a dark plinth.
    masonry(f, m(annex.inner, wall), [annex.low, annex.top], [annex.back, back], { bottom: true })
    masonry(f, m(annex.inner, 3.22), [annex.top, 4.5], [annex.back + 0.02, back])
    f.use('raked', 0x6d4436)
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
    f.use('raked', 0xb58a72)
    capitals(f, 'HOLLANDE', -1.1, 1.5, -0.01, { pitch: 0.305, wide: 0.25, tall: 0.25, deep: 0.085 })
  })
  // Paved terrace.
  f.use('raked', 0x94705f)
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
// Small painted heads on the corners of the wings.
function heads(f: Form, s: number) {
  f.at(s * 2.82, 4.08, -11.97, 180, () => {
    f.use('stone', 0xd8d3c4)
    f.box(0, 0, 0, 0.26, 0.46, 0.2, 0.02)
    f.use('stone', 0xc9ab86)
    f.box(0, 0.09, 0.1, 0.17, 0.27, 0.06, 0.02)
    f.box(0, 0.17, 0.135, 0.035, 0.1, 0.04, 0.01)
    f.use('stone', 0x3c5480)
    for (const e of [-1, 1]) f.box(e * 0.045, 0.255, 0.128, 0.04, 0.018, 0.012)
    f.box(0, 0.37, 0.1, 0.2, 0.05, 0.05, 0.012)
    f.use('stone', 0xb0553c)
    f.box(0, 0.135, 0.13, 0.06, 0.016, 0.012)
  })
}

// Raised brickwork: a ship's stern under full sail among waves.
function reliefs(f: Form) {
  // Local x points left on site, towards -x. z = 0 is the face of the wall.
  const ridge = (line: number[][], out: number, thick: number, colour = rosy) => {
    f.use('raked', colour)
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]]
      f.bar([-a[0], a[1], out / 2 - 0.01], [-b[0], b[1], out / 2 - 0.01], thick, out + 0.02)
    }
  }
  // One wave: a steep flank, a crest, a long hollow and the next crest.
  const wave = (x: number, y: number, w: number, dir: number, lines: number) => {
    for (let k = 0; k < lines; k++) {
      const pts: number[][] = []
      const inset = k * 0.11,
        drop = k * 0.125
      const flat = Math.max(0, 1 - k * 0.3)
      for (let i = 0; i <= 16; i++) {
        const t = i / 16
        const crest = flat * (0.13 * Math.cos(2 * Math.PI * t) + 0.02 * Math.cos(4 * Math.PI * t))
        pts.push([x + dir * (inset + t * (w - 1.6 * inset)), y - drop + crest])
      }
      if (k < 1) {
        const [a, b] = pts[0]
        pts.unshift([a - dir * 0.05, b - 0.07], [a - dir * 0.12, Math.max(4.32, b - 0.62 + 0.1 * k)])
      }
      ridge(pts, 0.09 - 0.016 * k, 0.045)
      // The course below stands back, a dark line on the plate.
      ridge(
        pts.slice(k ? 0 : 2).map(([a, b]) => [a, b - 0.05]),
        0.014,
        k < 2 ? 0.06 : 0.032,
        0x4d3329,
      )
    }
  }
  // South of the keel, stepping down to it, and north of it, climbing away.
  wave(4.1, 5.8, 1.32, -1, 5)
  wave(3.1, 5.43, 1.17, -1, 5)
  wave(2.1, 5.03, 0.95, -1, 4)
  wave(1.28, 4.64, 0.84, -1, 3)
  wave(-0.22, 4.65, 0.86, -1, 3)
  wave(-0.9, 5.02, 0.98, -1, 4)
  wave(-1.65, 5.42, 1.2, -1, 5)
  wave(-2.45, 5.79, 1.48, -1, 6)
  // The ship was measured before the camera was settled, hence the factors.
  const up = (y: number) => (y - 4.26) * 1.105 + 4.3
  const ship = (line: number[][], out: number, thick: number) =>
    ridge(
      line.map(([x, y]) => [x * 1.07, up(y)]),
      out * 1.4,
      thick,
    )
  // Hull planks fall away from the sternpost.
  for (const s of [-1, 1]) {
    for (let k = 0; k < 7; k++) {
      const y = 5.44 - 0.17 * k,
        l = 1.16 - 0.03 * k - 0.05 * Math.abs(k - 2)
      ridge(
        [
          [s * 0.03, y],
          [s * l, y - 0.32 * (l / 1.1)],
        ],
        0.022,
        0.03,
      )
    }
    // Rails of the poop with their stanchions.
    for (let k = 0; k < 3; k++) {
      const w = 1.1 + 0.12 * k
      ridge(
        [
          [0, 5.86 - 0.1 * k],
          [s * w * 0.6, 5.84 - 0.1 * k],
          [s * w, 5.78 - 0.1 * k],
        ],
        0.03,
        0.035,
      )
    }
    for (let k = 0; k < 8; k++)
      ridge(
        [
          [s * (0.07 + 0.15 * k), 5.52 - 0.004 * k * k],
          [s * (0.15 + 0.15 * k), 5.52 - 0.004 * k * k],
        ],
        0.075,
        0.06,
      )
    for (const x of [0.22, 0.62, 1.0])
      ridge(
        [
          [s * x, 5.86],
          [s * x, 6.0],
        ],
        0.05,
        0.04,
      )
    // Stern lanterns and the stepped shields below them.
    f.use('raked', rosy)
    for (const [x, y, w, h, d] of [
      [0.46, 7.38, 0.26, 0.09, 0.13],
      [0.4, 7.48, 0.12, 0.07, 0.11],
      [0.52, 7.28, 0.1, 0.09, 0.1],
      [0.38, 7.24, 0.08, 0.06, 0.08],
      [0.18, 7.52, 0.1, 0.05, 0.06],
      [0.3, 7.58, 0.06, 0.06, 0.05],
    ])
      f.box(-s * x * 1.07, up(y), d / 2 - 0.01, w * 1.07, h * 1.1, d + 0.02)
    ridge(
      [
        [s * 0.86, 7.75],
        [s * 0.74, 7.38],
        [s * 0.6, 7.26],
        [s * 0.58, 7.06],
        [s * 0.36, 6.94],
      ],
      0.035,
      0.035,
    )
    ridge(
      [
        [s * 0.88, 7.05],
        [s * 0.74, 6.62],
        [s * 0.52, 6.6],
      ],
      0.04,
      0.035,
    )
    ridge(
      [
        [s * 0.34, 6.8],
        [s * 0.26, 6.56],
        [s * 0.1, 6.4],
      ],
      0.028,
      0.03,
    )
    // Bellied sails along the edge, three of them, with toothed seams.
    for (const [a, b] of [
      [12.6, 11.3],
      [10.5, 8.95],
      [8.2, 6.8],
    ]) {
      const edge = (y: number) => 4.62 - ((y - 4.3) * 2.41) / 8.44
      const pts: number[][] = []
      for (let i = 0; i <= 12; i++) {
        const y = a + ((b - a) * i) / 12
        pts.push([s * (edge(y) - 0.06 - 0.24 * Math.sin((Math.PI * i) / 13) ** 1.2), y])
      }
      ridge(pts, 0.08, 0.055)
      for (let i = 2; i < 12; i += 2)
        ridge([pts[i], [pts[i][0] - s * 0.2, pts[i][1] - 0.02]], 0.05, 0.035)
    }
  }
  // Sternpost and the joint that runs up as a mast.
  ridge(
    [
      [0, 4.3],
      [0, 5.5],
    ],
    0.03,
    0.03,
  )
  f.use('stone', 0x6d5040)
  f.box(0, 8.0, 0.001, 0.016, 5.8, 0.006)
}

// Eleven provinces in glazed earthenware round the arch, by L. Zijl.
function arms(f: Form) {
  const { back, front } = holland.gable
  const n = 11,
    reach = 0.7,
    r = 2.88
  const deep = 0.8
  const glazes = [
    0xd9cda9, 0xd6cdb2, 0xddd2b4, 0xd0cbb6, 0xaab0bb, 0xd4cab2, 0xd3ad8b, 0xdcd3b8, 0xd8ccab, 0xe0d7bd,
    0xd9ceaf,
  ]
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
    // South, on the left in the photograph, is the positive side.
    const plain = glazes[n - 1 - i]
    f.use('tile', plain, 1.12)
    block(0, 0.02, back - 0.16, 0.45, 0.97, deep)
    f.use('raked', rosy)
    block(0.25, -0.12, back - 0.05, 0.05, 0.66, 0.4)
    const face = back - 0.16
    // Crown, then a shield with its charge, all in relief.
    f.use('tile', 0xa98a55)
    block(0, 0.74, face - 0.07, 0.34, 0.06, 0.1)
    for (let k = -2; k <= 2; k++)
      block(k * 0.075, 0.79, face - 0.075, 0.045, 0.085 - 0.012 * Math.abs(k), 0.09)
    f.use('tile', plain, 1.22)
    block(0, 0.08, face - 0.025, 0.31, 0.6, 0.04)
    if (n - 1 - i === 5) {
      // Zeeland: the lion rises from the waves.
      for (let k = 0; k < 4; k++) {
        f.use('tile', k % 2 ? 0x8fa3c4 : 0x5871a8)
        block(0, 0.1 + 0.065 * k, face - 0.045 - 0.006 * (k % 2), 0.31, 0.05, 0.04)
      }
      lion(f, put, face, 0.36, 0.3, 0xc58a72, i % 2 ? 1 : -1)
    } else lion(f, put, face, 0.12, 0.52, i % 3 ? 0xc6b588 : 0xb8996a, i % 2 ? 1 : -1)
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
  for (const s of [-1, 1]) {
    // Wedge of stone between the pier and the gable.
    f.at(0, 0, -10.62, 0, () => {
      const wedge = [
        [s * 4.6, 4.45],
        [s * 4.82, y],
        [s * 4.12, y],
      ]
      f.slab(wedge, 0, 0.6, [], true)
    })
    f.box(s * 4.85, y, -10.35, 1.0, 0.12, 0.78, 0.03)
  }
  const person = (x: number, lean: number): Limb[] => [
    [[x + lean, 0.93, 0.02], [x + lean, 0.9, 0.03], 0.068, 0.062],
    [[x + lean, 0.84, 0.01], [x, 0.78, 0], 0.045, 0.06],
    [[x - 0.085, 0.76, 0], [x + 0.085, 0.76, 0], 0.062, 0.062],
    [[x, 0.72, 0], [x, 0.46, 0], 0.115, 0.115],
    [[x, 0.46, 0], [x, 0.08, 0], 0.12, 0.13],
    [[x, 0.05, 0.01], [x, 0.02, 0.01], 0.15, 0.16],
  ]
  const couple: Limb[] = [
    ...person(-0.125, 0.02),
    ...person(0.125, -0.02),
    [[0.2, 0.77, -0.03], [0.02, 0.64, -0.12], 0.045, 0.04],
    [[0.02, 0.64, -0.12], [-0.14, 0.68, -0.11], 0.038, 0.032],
    [[-0.21, 0.75, 0.02], [-0.2, 0.52, 0.09], 0.045, 0.038],
    [[-0.2, 0.52, 0.09], [-0.02, 0.5, 0.15], 0.036, 0.032],
    [[0.22, 0.74, 0.02], [0.2, 0.5, 0.08], 0.045, 0.038],
    [[0.2, 0.5, 0.08], [0.03, 0.52, 0.15], 0.036, 0.032],
  ]
  f.at(4.72, y + 0.1, -10.35, 0, () =>
    sculpt(f, couple, [0, 0, 0], 1.5, 0.014, {
      hem: 0.05,
      top: 0.5,
      rise: 0,
      sag: 0,
      count: 0,
      depth: 0.012,
      pleats: 11,
    }),
  )
  const hood: Limb[] = [
    [[0.02, 0.8, 0.05], [-0.09, 0.62, 0.14], 0.2, 0.15],
    [[-0.09, 0.62, 0.14], [-0.13, 0.48, 0.17], 0.12, 0.09],
    [[0.12, 0.88, -0.08], [0.24, 0.5, -0.1], 0.09, 0.14],
    [[0.24, 0.94, -0.06], [0.27, 0.6, -0.08], 0.03, 0.09],
    [[0.05, 0.5, 0], [0, 0.12, 0], 0.24, 0.3],
    [[-0.18, 0.36, 0.1], [-0.3, 0.12, 0.08], 0.13, 0.13],
    [[0.2, 0.34, 0.08], [0.22, 0.1, 0.12], 0.13, 0.14],
    [[-0.12, 0.42, 0.2], [0.12, 0.34, 0.26], 0.055, 0.05],
  ]
  f.at(-4.78, y + 0.1, -10.35, 0, () =>
    sculpt(
      f,
      hood.map(([a, b, r, R]) => [[-a[0], a[1], a[2]], [-b[0], b[1], b[2]], r, R] as Limb),
      [0, 0, 0],
      1.45,
      0.016,
      { hem: 0.03, top: 0.72, rise: 0, sag: 0, count: 0, depth: 0.018, pleats: 9 },
    ),
  )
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
