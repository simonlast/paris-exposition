import { Vector3 as Vector } from 'three'
import type { Form, XYZ } from '../cours/form.ts'
import { paper } from '../../kit/paintings.ts'
import { maghreb, patio, terrace } from './maghrebPlan.ts'

// What stands behind the entrance of Tunisia, all from A47100: a passage with a
// horseshoe arch, a parapet of tiles just past it, and across the open court a
// door of turned lattice in a frame of rose stone. Depths come from the foot of
// each thing, where its line of sight meets the floor. Seen: this one view.
// Inferred: the other three walls of the court, and the foot of the fountain.
const T = maghreb.tunisia
const lime = 0xe9e5da
const both = [-1, 1]
const floor = 0.07
export const arch = { z: -0.38, half: 0.86, x: 67.86 } // its face to the visitor
const parapet = { z: -0.46, x0: 66.8, x1: 68.92, deep: 0.34, top: 0.58, tile: 0.226 }
const across = -5.65 // face of the wall with the door
const [l, r] = [T - 1.12, T + 1.12] // walls of the passage
const door = { x: 67.815, half: 0.72, top: 2.66 }

// Pictures on the sheet, in its own pixels from the top left.
const sheet = {
  rosette: [0, 0, 256, 256],
  bird: [256, 0, 256, 256],
  roundel: [512, 0, 256, 256],
  panel: [768, 0, 256, 512],
  lattice: [0, 256, 512, 512],
} as const
type Tile = { x: number; y: number; w: number; h: number; z: number; from: readonly number[] }
const inset = 1.5
function tiles(): Tile[] {
  const list: Tile[] = []
  const { rosette, bird, roundel, panel, lattice } = sheet
  for (let i = 0; i < 9; i++)
    list.push({
      x: parapet.x0 + 0.043 + parapet.tile * i,
      y: 0.29,
      w: parapet.tile,
      h: parapet.tile,
      z: parapet.z + 0.006,
      from: rosette,
    })
  // Birds along the top of the tiled walls, beside the arch.
  for (const [a, n] of [
    [arch.x - arch.half - 0.03, -3],
    [arch.x + arch.half + 0.03, 3],
  ] as const)
    for (let i = 0; i < 3; i++)
      list.push({
        x: a + 0.112 * (n < 0 ? -i - 1 : i),
        y: 0.862,
        w: 0.112,
        h: 0.112,
        z: arch.z + 0.006,
        from: bird,
      })
  list.push({ x: 67.6, y: 3.9, w: 0.385, h: 0.375, z: across + 0.012, from: roundel })
  list.push({ x: 69.085, y: 0.915, w: 0.37, h: 0.775, z: across + 0.012, from: panel })
  // Lattice in whole pieces of sixteen holes and what is left over.
  const net = (x: number, y: number, w: number, h: number) => {
    const piece = 0.368
    for (let u = 0; u < w - 1e-6; u += piece)
      for (let v = 0; v < h - 1e-6; v += piece) {
        const [a, b] = [Math.min(piece, w - u), Math.min(piece, h - v)],
          [p, q] = [(a / piece) * 512, (b / piece) * 512]
        list.push({
          x: x + u,
          y: y + v,
          w: a,
          h: b,
          z: across - 0.1,
          from: [lattice[0], lattice[1] + 512 - q, p, q],
        })
      }
  }
  for (const e of both) {
    const c = door.x + e * 0.365
    net(c - 0.265, 0.885, 0.53, 1.125)
    net(c - 0.265, 0.63, 0.53, 0.18)
    for (const s of both) net(c + s * 0.15 - 0.115, 2.09, 0.23, 0.25)
  }
  return list
}
export function tunisTiles() {
  const p: number[] = [],
    uv: number[] = [],
    index: number[] = []
  for (const {
    x,
    y,
    w,
    h,
    z,
    from: [a, b, c, d],
  } of tiles()) {
    const k = p.length / 3,
      e = a === 0 && b >= 256 ? 0 : inset
    p.push(x, y, z, x + w, y, z, x + w, y + h, z, x, y + h, z)
    const [u0, u1, v0, v1] = [
      (a + e) / 1024,
      (a + c - e) / 1024,
      1 - (b + d - e) / 1024,
      1 - (b + e) / 1024,
    ]
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1)
    index.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  paper('tunis-tiles', p, uv, index, { tone: 0xa79a86, glaze: true })
}

// Diamonds in three glazes between dark borders, on a wall seen from +z or a side.
function dado(f: Form, a: XYZ, b: XYZ) {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]),
    n = Math.max(2, Math.round(long / 0.0385)),
    m = 18,
    [y0, y1] = [0.1, 0.822]
  const at = (u: number, y: number): XYZ => [
    a[0] + ((b[0] - a[0]) * u) / n,
    y,
    a[2] + ((b[2] - a[2]) * u) / n,
  ]
  const strip = (from: number, to: number, c: number, k = 1) => {
    f.use('tile', c, k)
    f.quad(at(0, from), at(n, from), at(n, to), at(0, to))
  }
  strip(y0, y1, 0xd3d0c4)
  const out: XYZ = [(-(b[2] - a[2]) / long) * -0.003, 0, ((b[0] - a[0]) / long) * 0.003]
  const lift = ([x, y, z]: XYZ): XYZ => [x - ((b[2] - a[2]) / long) * 0.003, y, z + out[2]]
  const h = (y1 - y0) / m
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const y = y0 + (j + 0.5) * h
      f.use(
        'tile',
        [0x6b6a66, 0x4c5260, 0x7d7264, 0x5b6a68, 0x3e424c][Math.floor(f.random() * 5)],
        f.vary(0.14),
      )
      f.quad(
        lift(at(i + 0.1, y)),
        lift(at(i + 0.5, y - 0.4 * h)),
        lift(at(i + 0.9, y)),
        lift(at(i + 0.5, y + 0.4 * h)),
      )
    }
  strip(0.07, y0, 0x23272f)
  strip(y1, y1 + 0.033, 0x23272f)
  strip(0.855, 0.98, 0x5d6c5e)
  strip(0.98, 0.998, 0xd0ccbe)
  strip(0.998, 1.03, 0x23272f)
}

function passage(f: Form) {
  const front = maghreb.south - maghreb.thick,
    top = 3.55
  f.use('stone', 0xc9c2b4)
  f.box(T, -0.06, maghreb.south + 0.44, 3.35, 0.15, 1.16, 0.03)
  f.quad(
    [l - 0.02, floor, maghreb.south - 0.05],
    [r + 0.02, floor, maghreb.south - 0.05],
    [r + 0.02, floor, across],
    [l - 0.02, floor, across],
  )
  f.use('limewash', lime)
  f.quad([l, 0, front], [l, 0, arch.z], [l, top, arch.z], [l, top, front])
  f.quad([r, 0, arch.z], [r, 0, front], [r, top, front], [r, top, arch.z])
  f.quad([l, top, arch.z], [r, top, arch.z], [r, top, front], [l, top, front])
  // Horseshoe. The ring runs on below its middle and turns out on two ledges.
  const R = 0.853,
    mid = 2.49,
    hole: number[][] = []
  const low = Math.asin((mid - 2.21) / R)
  hole.push(
    [arch.x + arch.half + 0.02, 0.02],
    [arch.x + arch.half + 0.02, 2.2],
    [arch.x + R * Math.cos(low), 2.21],
  )
  for (let i = 0; i <= 44; i++) {
    const a = -low + (i / 44) * (Math.PI + 2 * low)
    hole.push([arch.x + R * Math.cos(a), mid + R * Math.sin(a)])
  }
  hole.push(
    [arch.x - R * Math.cos(low), 2.21],
    [arch.x - arch.half - 0.02, 2.2],
    [arch.x - arch.half - 0.02, 0.02],
  )
  f.slab(
    [
      [l, 0],
      [r, 0],
      [r, 4.4],
      [l, 4.4],
    ],
    arch.z - 0.2,
    0.2,
    [hole],
    true,
  )
  dado(f, [l + 0.006, 0, front], [l + 0.006, 0, arch.z])
  dado(f, [r - 0.006, 0, arch.z], [r - 0.006, 0, front])
  dado(f, [l, 0, arch.z + 0.003], [arch.x - arch.half - 0.022, 0, arch.z + 0.003])
  dado(f, [arch.x + arch.half + 0.022, 0, arch.z + 0.003], [r, 0, arch.z + 0.003])
  lamp(f)
}

// Three brass dishes on chains, and a glass for the oil below them.
function lamp(f: Form) {
  const [x, z] = [67.89, -0.1]
  const dishes = [
    [3.41, 0.148, 0.05],
    [3.168, 0.185, 0.04],
    [2.938, 0.213, 0.052],
  ] as const
  const dish = (y: number, R: number, deep: number) => {
    f.use('metal', 0x6f6047)
    const line: number[][] = [[y - deep, 0.001]]
    for (let i = 1; i <= 8; i++) line.push([y - deep * (1 - (i / 8) ** 2.4), (R * i) / 8])
    f.lathe(x, z, line, 40)
    f.lathe(
      x,
      z,
      [
        [y, R],
        [y + 0.007, R + 0.004],
        [y + 0.004, R - 0.008],
        ...line
          .slice(1, -1)
          .reverse()
          .map(([v, q]) => [v + 0.006, q]),
        [y - deep + 0.006, 0.001],
      ],
      40,
    )
  }
  for (const [y, R, deep] of dishes) dish(y, R, deep)
  const chain = (a: XYZ, b: XYZ) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      n = Math.round(long / 0.026)
    f.use('metal', 0x5a4f3f)
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        c = a.map((v, k) => v + (b[k] - v) * t),
        way = i % 2 ? [0.006, 0] : [0, 0.006]
      const link: XYZ[] = []
      for (let k = 0; k <= 8; k++) {
        const q = (k * Math.PI) / 4
        link.push([c[0] + way[0] * Math.sin(q), c[1] + 0.016 * Math.cos(q), c[2] + way[1] * Math.sin(q)])
      }
      f.tube(link, 0.0021, 4)
    }
  }
  for (let k = 0; k < 3; k++) {
    const a = 0.5 + (k * 2 * Math.PI) / 3,
      rim = (y: number, R: number): XYZ => [
        x + (R - 0.012) * Math.sin(a),
        y + 0.004,
        z + (R - 0.012) * Math.cos(a),
      ]
    chain([x, 3.55, z], rim(3.41, 0.148))
    chain(rim(3.41, 0.148), rim(3.168, 0.18))
    chain(rim(3.168, 0.18), rim(2.938, 0.213))
  }
  f.use('glass', 0xc9d2cd)
  f.lathe(
    x,
    z,
    [
      [2.945, 0.05],
      [2.9, 0.052],
      [2.84, 0.046],
      [2.8, 0.03],
      [2.775, 0.012],
      [2.752, 0.014],
      [2.745, 0.002],
    ],
    20,
  )
}

// Low wall of tiles under a slab, that keeps visitors out of the court.
function parapetWall(f: Form) {
  const { x0, x1, z, deep, top } = parapet,
    [c, w] = [(x0 + x1) / 2, x1 - x0]
  f.use('limewash', lime)
  f.box(c, 0.05, z - deep / 2, w, top - 0.1, deep)
  f.use('tile', 0x23272f)
  f.box(c, 0.07, z - deep / 2, w + 0.004, 0.035, deep + 0.012)
  for (const y of [0.255, 0.517]) f.box(c, y, z - deep / 2, w, 0.032, deep + 0.01)
  f.box(x0 + 0.02, 0.285, z - deep / 2, 0.034, 0.234, deep + 0.01)
  f.use('stone', 0xd9d5c9)
  f.box(c, 0.55, z - deep / 2 + 0.01, w + 0.02, 0.05, deep + 0.03, 0.012)
}

function doorway(f: Form) {
  const z = across,
    x = door.x
  const rose = 0xb89a84
  // Frame of rose stone: a broad flat band with a raised edge all round.
  const ring = (half: number, top: number, wide: number, deep: number, tone: number) => {
    f.use('stone', rose, tone * f.vary(0.02))
    // Courses of cut stone, a little different from each other.
    const n = 5
    for (const e of both)
      for (let i = 0; i < n; i++) {
        f.use('stone', rose, tone * f.vary(0.045))
        const y0 = floor + ((top - wide - floor) * i) / n,
          y1 = floor + ((top - wide - floor) * (i + 1)) / n
        f.box(
          x + e * (half - wide / 2),
          y0,
          z + deep / 2 - 0.02,
          wide,
          y1 - y0 - 0.002,
          deep + 0.04,
          0.003,
        )
      }
    f.use('stone', rose, tone * f.vary(0.02))
    f.box(x, top - wide, z + deep / 2 - 0.02, 2 * half, wide, deep + 0.04, 0.004)
  }
  ring(1.03, 2.97, 0.31, 0.06, 1)
  ring(1.162, 3.09, 0.125, 0.1, 1.03)
  f.use('stone', rose, 0.9)
  f.box(x, floor, z - 0.06, 1.46, 0.06, 0.3, 0.005)
  // The small window on top, with its own frame.
  const [wx, hw] = [67.8, 0.33]
  for (const e of both) f.box(wx + e * 0.255, 3.09, z + 0.025, 0.15, 0.7, 0.09, 0.005)
  f.use('stone', rose)
  f.box(wx, 3.65, z + 0.025, 2 * hw, 0.14, 0.09, 0.005)
  f.use('wood', 0x96846c)
  for (const e of both) f.box(wx + e * 0.165, 3.1, z - 0.03, 0.03, 0.55, 0.06, 0.003)
  f.box(wx, 3.62, z - 0.03, 0.36, 0.03, 0.06, 0.003)
  f.use('limewash', 0xb9b4a6)
  f.quad(
    [wx - 0.15, 3.1, z - 0.055],
    [wx + 0.15, 3.1, z - 0.055],
    [wx + 0.15, 3.63, z - 0.055],
    [wx - 0.15, 3.63, z - 0.055],
  )
  f.use('wood', 0xcfc3a6)
  for (let i = -12; i < 12; i++)
    for (const e of both) {
      // Slats run both ways and stop at the frame.
      const y0 = 3.1 + 0.55 * ((i + 0.5) / 12),
        a: XYZ = [wx - 0.15, y0, z - 0.04 + 0.004 * e],
        b: XYZ = [wx + 0.15, y0 + 0.3, z - 0.04 + 0.004 * e]
      const t0 = Math.max(0, (3.1 - y0) / 0.3),
        t1 = Math.min(1, (3.63 - y0) / 0.3)
      if (t1 - t0 < 0.05) continue
      const p = (t: number): XYZ => [wx + e * (a[0] + (b[0] - a[0]) * t - wx), y0 + 0.3 * t, a[2]]
      f.bar(p(t0), p(t1), 0.009, 0.006)
    }
  // Two leaves of pale wood.
  const back = z - 0.13,
    wood = (k = 1) => f.use('wood', 0xa8957a, k * f.vary(0.05))
  f.use('wood', 0x2b2119)
  f.quad(
    [x - 0.74, floor, back - 0.03],
    [x + 0.74, floor, back - 0.03],
    [x + 0.74, 2.68, back - 0.03],
    [x - 0.74, 2.68, back - 0.03],
  )
  wood()
  f.box(x, floor + 0.03, back + 0.024, 0.09, 2.6, 0.056, 0.006)
  for (const e of both) {
    wood(0.9)
    f.box(x + e * 0.7, floor, back + 0.03, 0.06, 2.6, 0.1, 0.006)
    const c = x + e * 0.365
    for (const s of both) {
      wood()
      f.box(c + s * 0.295, floor + 0.03, back + 0.02, 0.058, 2.55, 0.05, 0.005)
      // A bead stands along each stile.
      f.box(c + s * 0.262, floor + 0.05, back + 0.032, 0.01, 2.5, 0.045, 0.003)
    }
    const rail = (y: number, h: number) => {
      wood()
      f.box(c, y, back + 0.02, 0.54, h, 0.05, 0.005)
      f.box(c, y + h - 0.004, back + 0.034, 0.54, 0.012, 0.045, 0.003)
      f.box(c, y - 0.008, back + 0.034, 0.54, 0.012, 0.045, 0.003)
    }
    rail(2.6, 0.06)
    rail(2.345, 0.045)
    rail(2.015, 0.07)
    rail(0.815, 0.065)
    rail(0.56, 0.065)
    rail(floor + 0.03, 0.09)
    wood()
    f.box(c, 2.08, back + 0.02, 0.06, 0.27, 0.05, 0.005)
    // Turned spindles let air through at the top.
    for (let i = 0; i < 14; i++) {
      wood(1.05)
      const u = c - 0.246 + (0.492 * i) / 13
      f.lathe(
        u,
        back + 0.02,
        [
          [2.39, 0.009],
          [2.42, 0.009],
          [2.43, 0.013],
          [2.44, 0.008],
          [2.5, 0.012],
          [2.56, 0.008],
          [2.57, 0.013],
          [2.6, 0.009],
        ],
        8,
      )
    }
    // Three plain boards at the foot, in a sunk panel.
    for (let i = 0; i < 3; i++) {
      wood(0.92)
      f.box(c - 0.177 + 0.177 * i, floor + 0.12, back, 0.172, 0.375, 0.03, 0.004)
    }
  }
}

// Bronze fountain: two shallow dishes on a stem, a small temple at the top.
function fountain(f: Form) {
  const [x, z] = [67.86, -3.9]
  f.use('stone', 0xb9b3a6)
  f.lathe(
    x,
    z,
    [
      [floor, 0.3],
      [0.14, 0.3],
      [0.16, 0.27],
      [0.16, 0.001],
    ],
    8,
  )
  f.use('metal', 0x46545c)
  f.lathe(
    x,
    z,
    [
      [0.16, 0.13],
      [0.19, 0.12],
      [0.22, 0.07],
      [0.3, 0.045],
      [0.4, 0.04],
      [0.47, 0.06],
      [0.5, 0.045],
      [0.545, 0.07],
      [0.6, 0.17],
      [0.64, 0.275],
      [0.655, 0.3],
      [0.662, 0.3],
      [0.65, 0.27],
      [0.61, 0.1],
      [0.605, 0.001],
    ],
    40,
  )
  f.lathe(
    x,
    z,
    [
      [0.6, 0.05],
      [0.68, 0.035],
      [0.78, 0.03],
      [0.9, 0.035],
      [0.945, 0.05],
      [0.985, 0.11],
      [1.012, 0.172],
      [1.02, 0.174],
      [1.012, 0.155],
      [0.99, 0.05],
      [0.99, 0.001],
    ],
    36,
  )
  f.box(x, 0.985, z, 0.09, 0.03, 0.09, 0.004)
  f.box(x, 1.015, z, 0.075, 0.085, 0.075, 0.004)
  f.box(x, 1.1, z, 0.09, 0.012, 0.09, 0.003)
  f.lathe(
    x,
    z,
    [
      [1.11, 0.03],
      [1.13, 0.024],
      [1.2, 0.022],
      [1.205, 0.03],
      [1.215, 0.03],
      [1.225, 0.02],
      [1.27, 0.014],
      [1.285, 0.018],
      [1.3, 0.012],
      [1.33, 0.002],
    ],
    14,
  )
  // Water stands in both dishes.
  f.use('glass', 0x5d6f73)
  f.lathe(
    x,
    z,
    [
      [0.642, 0.255],
      [0.6421, 0.001],
    ],
    36,
  )
}

// Climbers up both sides of the door: thin stems with small lobed leaves.
function climbers(f: Form) {
  const z = across + 0.115
  climb(f, 66.86, z, 0.2, 2.95, 0.17, 13, 95)
  climb(f, 68.72, z, 0.2, 3.02, 0.2, 15, 95)
  climb(f, 69.16, z, 0.2, 2.35, 0.3, 6, 40)
}
// `n` stems from (x0, y0) to a height of `high`, with `per` leaves a metre each.
export function climb(
  f: Form,
  x0: number,
  z: number,
  y0: number,
  high: number,
  spread: number,
  n: number,
  per: number,
  size = 0.05,
) {
  const greens = [0x5f7040, 0x71804b, 0x4f6138, 0x86905a, 0x8d8a55]
  for (let i = 0; i < n; i++) {
    const long = high * (0.42 + 0.55 * f.random()),
      line: XYZ[] = [],
      drift = spread * (f.random() - 0.5) * 2,
      phase = 6.3 * f.random(),
      steps = 14
    for (let k = 0; k <= steps; k++) {
      const t = k / steps
      line.push([
        x0 + drift * t ** 0.7 + 0.045 * Math.sin(7 * t + phase),
        y0 + long * t,
        z + 0.02 + 0.03 * Math.abs(Math.sin(5 * t + phase)),
      ])
    }
    f.use('leaf', 0x6d5a41, f.vary(0.15))
    f.tube(line, (t) => 0.007 * (1.15 - 0.85 * t), 5)
    for (let k = Math.round(per * long); k > 0; k--) {
      const s = steps * (0.06 + 0.94 * f.random()) * 0.999,
        i0 = Math.floor(s)
      const p = line[i0].map(
        (v, j) => v + (line[i0 + 1][j] - v) * (s - i0) + [2.6, 1.2, 1][j] * size * (f.random() - 0.5),
      ) as unknown as XYZ
      f.leaf(
        [p[0], p[1], Math.max(z - 0.095, p[2])],
        new Vector(0.7 * (f.random() - 0.5), 0.1, 1),
        size * f.vary(0.4),
        greens,
      )
    }
  }
}

function furniture(f: Form) {
  const z = across + 0.36
  // Boxes of pale stone with green ferns, and a glazed jar by the door.
  for (const x of planters) {
    f.use('stone', 0xcfc8b8, f.vary(0.04))
    f.box(x, floor, z, 0.47, 0.17, 0.3, 0.012)
    f.use('stone', 0x4d3f31)
    f.box(x, floor + 0.15, z, 0.41, 0.03, 0.24)
  }
  f.use('tile', 0x8f8f7c)
  f.lathe(
    67.21,
    z + 0.02,
    [
      [floor, 0.07],
      [0.09, 0.075],
      [0.15, 0.115],
      [0.24, 0.135],
      [0.31, 0.125],
      [0.37, 0.085],
      [0.4, 0.06],
      [0.43, 0.062],
      [0.445, 0.075],
      [0.45, 0.068],
      [0.43, 0.05],
    ],
    30,
  )
  f.use('tile', 0x3b4650)
  for (const y of [0.17, 0.3])
    f.lathe(
      67.21,
      z + 0.02,
      [
        [y, y < 0.2 ? 0.1235 : 0.129],
        [y + 0.012, y < 0.2 ? 0.127 : 0.1265],
      ],
      30,
    )
  for (let k = 0; k < 7; k++) {
    const a = (k * 2 * Math.PI) / 7
    f.tube(
      [0, 1, 2, 3, 4].map(
        (i) =>
          [
            67.21 + 0.137 * Math.sin(a + 0.12 * i),
            0.19 + 0.025 * i,
            z + 0.02 + 0.137 * Math.cos(a + 0.12 * i),
          ] as XYZ,
      ),
      0.005,
      5,
    )
  }
  // Stone basin below the panel of tiles at the right.
  f.use('stone', 0xa9a79f)
  f.box(69.27, 0.46, across + 0.13, 0.5, 0.17, 0.26, 0.025)
  f.box(69.27, floor, across + 0.09, 0.2, 0.4, 0.16, 0.012)
  f.use('tile', 0x23272f)
  for (const [y, h] of [
    [0.885, 0.03],
    [1.69, 0.03],
  ])
    f.box(69.27, y, across, 0.43, h, 0.026, 0.002)
  for (const e of both) f.box(69.27 + e * 0.2, 0.63, across, 0.03, 1.09, 0.026, 0.002)
  f.use('tile', 0x6f7c8a)
  f.box(69.27, 0.63, across - 0.002, 0.38, 0.27, 0.026)
}
export const planters = [66.78, 67.52, 68.3, 68.83]
export const planterRow = { z: across + 0.36, y: 0.24 }

function court(f: Form) {
  const { x0, x1 } = patio,
    front = arch.z - 0.2,
    top = maghreb.roof + 0.25
  f.use('tile', 0xc0b6a4)
  f.quad([x0, floor, front], [x1, floor, front], [x1, floor, across], [x0, floor, across])
  f.use('limewash', lime)
  const { back, low } = terrace
  f.quad([x0, 0, front], [x0, 0, back], [x0, low, back], [x0, low, front])
  f.quad([x0, 0, back], [x0, 0, across], [x0, top, across], [x0, top, back])
  f.quad([x1, 0, across], [x1, 0, front], [x1, top, front], [x1, top, across])
  // The wall across, open where the door stands, and the back of the front hall.
  f.slab(
    [
      [x0, 0],
      [x1, 0],
      [x1, top],
      [x0, top],
    ],
    across - 0.02,
    0.02,
    [
      [
        [door.x - door.half, 0.02],
        [door.x + door.half, 0.02],
        [door.x + door.half, door.top],
        [door.x - door.half, door.top],
      ],
      [
        [67.65, 3.1],
        [67.95, 3.1],
        [67.95, 3.63],
        [67.65, 3.63],
      ],
    ],
  )
  for (const [a, b] of [
    [x0, l + 0.01],
    [r - 0.01, x1],
  ])
    f.quad([b, 0, front], [a, 0, front], [a, 4.4, front], [b, 4.4, front])
  const mid = (front + across) / 2
  for (const [x, w, z, d] of [
    [(x0 + x1) / 2, x1 - x0 + 0.4, across - 0.1, 0.2],
    [x0 - 0.1, 0.2, (back + across) / 2, back - across],
  ])
    f.box(x, maghreb.roof - 0.1, z, w, 0.4, d, 0.01)
  f.box(x1 + 0.104, terrace.floor, mid, 0.2, maghreb.roof + 0.3 - terrace.floor, front - across, 0.01)
  f.box(x0 - 0.1, terrace.floor, (front + back) / 2, 0.2, low - terrace.floor, front - back, 0.02)
}
export function tunisCourt(f: Form) {
  passage(f)
  parapetWall(f)
  court(f)
  doorway(f)
  fountain(f)
  climbers(f)
  furniture(f)
}
