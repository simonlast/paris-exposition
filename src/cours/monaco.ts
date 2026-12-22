import { painting } from '../paintings.ts'
import { Vector3 } from 'three'
import { Form, letters, type XYZ } from './form.ts'
import { geranium } from './sweden.ts'

// Principauté de Monaco, Julien Médecin. Fitted to A45403, the only plate in
// reach, so the sides and rear are kept plain. x runs right across the front,
// y = 0 is the ground and z = 0 the wall between the engaged columns.
export const monaco = { half: 6.11, floor: 0.45, bay: 3.24, depth: 12.2, steps: 1.95 }
const { floor } = monaco
const plaster = 0xd9d6c9,
  pale = 0xe4e1d5,
  slate = 0x61666a,
  chalk = 0xcfd2cd,
  iron = 0x1b1c1e,
  stone = 0xd8d2c3
// Three cut plaster panels by Joseph Bouchon, copied from A45403.
const panel = { w: 2.28, h: 3.52, foot: 3.3 }
export function sgraffiti() {
  const { w, h, foot } = panel
  const outline: [number, number][] = [
    [-w / 2, 0],
    [w / 2, 0],
    [w / 2, h],
    [-w / 2, h],
  ]
  for (const [i, x] of [-monaco.bay, 0, monaco.bay].entries())
    painting('bouchon-' + (i + 1), outline, x, at(foot), 0.012, { tone: 0x606060, cut: true })
}
const at = (y: number) => floor + y

// Half column between two fillets, all run from the terrace to the cornice.
function shaft(f: Form, x: number, wide = 0.27) {
  f.use('plaster', pale)
  const top = 6.98
  const section = (r: number, cx: number, z: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const p = (k: number): [number, number, Vector3] => {
        const a = -Math.PI / 2 + (k * Math.PI) / n
        return [
          cx + r * Math.sin(a),
          z + r * 0.86 * Math.cos(a),
          new Vector3(Math.sin(a), 0, Math.cos(a)),
        ]
      }
      const [a, b] = [p(i), p(i + 1)]
      f.tri([a[0], floor, a[1]], [b[0], floor, b[1]], [b[0], at(top), b[1]], [a[2], b[2], b[2]])
      f.tri([a[0], floor, a[1]], [b[0], at(top), b[1]], [a[0], at(top), a[1]], [a[2], b[2], a[2]])
    }
  }
  section(wide, x, 0.12, 18)
  for (const s of [-1, 1]) {
    f.box(x + s * (wide + 0.055), floor, 0.03, 0.09, top, 0.16, 0.008)
    section(0.045, x + s * (wide + 0.145), 0.03, 8)
  }
}
// Pale plait on slate, cut as shallow relief.
function plait(f: Form, x: number, y0: number, y1: number, z: number, w: number) {
  const pitch = 0.075,
    n = Math.round((y1 - y0) / pitch)
  f.use('plaster', chalk)
  for (let i = 0; i < n; i++) {
    const y = y0 + (i + 0.2) * pitch
    for (const s of [-1, 1])
      for (const [a, b] of [
        [0.06, 0.24],
        [0.27, 0.45],
      ]) {
        const [l, r] = [x + s * a * w, x + s * b * w]
        const lift = 0.045 * (a < 0.2 ? 1 : 0.4)
        const p: XYZ[] = [
          [l, y + lift, z],
          [r, y + lift + 0.04, z],
          [r, y + lift + 0.062, z],
          [l, y + lift + 0.022, z],
        ]
        if (s < 0) p.reverse()
        f.quad(p[0], p[1], p[2], p[3])
      }
  }
}
function gate(f: Form, x: number, open: boolean) {
  const half = 0.785,
    high = 2.62
  f.use('metal', iron)
  for (const s of [-1, 1]) f.box(x + s * (half - 0.03), floor, -0.1, 0.06, high, 0.07)
  f.box(x, at(high - 0.055), -0.1, 2 * half, 0.055, 0.07)
  const leaf = () => {
    const w = half - 0.05
    f.use('metal', iron)
    for (const u of [0.025, w - 0.03]) f.box(u, 0.02, 0, 0.055, high - 0.09, 0.04)
    for (const v of [0.02, high - 0.13]) f.box(w / 2, v, 0, w, 0.055, 0.04)
    for (const u of [0.15, 0.27, w - 0.27, w - 0.15]) f.box(u, 0.05, -0.004, 0.011, high - 0.2, 0.012)
    // Four tall diamonds share their points down the centre of each leaf.
    const n = 3.5,
      d = (high - 0.24) / n
    for (let i = 0; i < 2 * n; i++) {
      const [a, b] = [0.06 + (i * d) / 2, 0.06 + ((i + 1) * d) / 2]
      const [l, r] = i % 2 ? [0.06, w - 0.06] : [w / 2, w / 2]
      const [L, R] = i % 2 ? [w / 2, w / 2] : [0.06, w - 0.06]
      f.bar([l, a, 0.012], [L, b, 0.012], 0.02, 0.014)
      f.bar([r, a, 0.012], [R, b, 0.012], 0.02, 0.014)
    }
    // Scroll ladders beside the uprights.
    for (const u of [0.21, w - 0.21])
      for (let i = 0; i < 26; i++) {
        const v = 0.1 + i * 0.092,
          s = i % 2 ? 1 : -1
        f.tube(
          [
            [u - s * 0.05, v, 0],
            [u + s * 0.03, v + 0.01, 0],
            [u + s * 0.045, v + 0.045, 0],
            [u + s * 0.01, v + 0.062, 0],
            [u - s * 0.012, v + 0.036, 0],
          ],
          0.0065,
          4,
        )
      }
    f.use('metal', 0x2a2723)
    f.slab(
      Array.from({ length: 14 }, (_, k) => [
        w - 0.03 + 0.1 * Math.cos((k * Math.PI) / 7),
        1.02 + 0.16 * Math.sin((k * Math.PI) / 7),
      ]),
      -0.01,
      0.03,
      [],
      true,
    )
  }
  f.at(x - half + 0.05, floor, -0.1, 0, leaf)
  if (open) f.at(x + half - 0.05, floor, -0.13, 98, () => f.at(0, 0, 0, 180, leaf))
  else f.at(x + half - 0.05, floor, -0.1, 180, leaf)
}
// A salon with yellow curtains behind the grilles, so that parallax holds.
function salon(f: Form) {
  const back = -5.4,
    wide = 5.1,
    high = 3.6
  f.use('plaster', 0xa89a80)
  f.quad([-wide, floor, back], [wide, floor, back], [wide, at(high), back], [-wide, at(high), back])
  f.quad([-wide, floor, -0.2], [-wide, floor, back], [-wide, at(high), back], [-wide, at(high), -0.2])
  f.quad([wide, floor, back], [wide, floor, -0.2], [wide, at(high), -0.2], [wide, at(high), back])
  f.use('plaster', 0xbdb4a3)
  f.quad(
    [-wide, at(high), back],
    [wide, at(high), back],
    [wide, at(high), -0.2],
    [-wide, at(high), -0.2],
  )
  f.use('wood', 0x7a5a3c)
  f.quad(
    [-wide, at(0.004), -0.2],
    [wide, at(0.004), -0.2],
    [wide, at(0.004), back],
    [-wide, at(0.004), back],
  )
  for (const x of [-3.9, -2.35, 2.5, 4.0]) {
    f.use('plaster', 0xd8b458)
    for (let i = 0; i < 9; i++)
      f.lathe(
        x + (i - 4) * 0.075,
        back + 0.25 + (i % 2) * 0.05,
        [
          [floor, 0.05],
          [at(3.3), 0.04],
        ],
        8,
      )
  }
  f.use('wood', 0x4a2f22)
  f.box(0, floor, back + 0.3, 1.9, 2.2, 0.35, 0.02)
  f.box(0, floor, -2.7, 1.7, 0.74, 0.9, 0.02)
  for (const x of [-3.3, 3.3]) {
    f.box(x, at(0.3), -2.2, 0.75, 0.14, 0.7, 0.05)
    f.box(x, at(0.4), -2.55, 0.75, 0.55, 0.12, 0.05)
  }
  f.use('plaster', 0xb0644a)
  f.box(-0.45, at(0.5), back + 0.5, 0.55, 1.5, 0.05)
}
// Sword leaves for the yucca and dracaena in the garden jars.
function swords(f: Form, x: number, y: number, z: number, count: number, length: number, arch: number) {
  for (let i = 0; i < count; i++) {
    const a = i * 2.399963,
      rise = 0.15 + 1.25 * f.random(),
      l = length * (0.65 + 0.45 * f.random())
    f.use('leaf', [0x5f7443, 0x76884f, 0x4b6038][i % 3], f.vary(0.15))
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const p = (t: number): XYZ => {
      const out = l * t * Math.cos(rise) * (1 + 0.1 * t),
        up = l * t * Math.sin(rise) - arch * l * t * t
      return [x + c * out, y + up, z + s * out]
    }
    for (let k = 0; k < 5; k++) {
      const [t, T] = [k / 5, (k + 1) / 5]
      const wide = (q: number) => 0.026 * (0.5 + 1.4 * q) * (1 - q) ** 0.6 + 0.002
      const [a0, b0] = [p(t), p(T)]
      f.quad(
        [a0[0] - s * wide(t), a0[1], a0[2] + c * wide(t)],
        [a0[0] + s * wide(t), a0[1], a0[2] - c * wide(t)],
        [b0[0] + s * wide(T), b0[1], b0[2] - c * wide(T)],
        [b0[0] - s * wide(T), b0[1], b0[2] + c * wide(T)],
      )
    }
  }
}
function jar(f: Form, x: number, y: number, z: number, scale: number) {
  f.use('stone', 0xb68a69)
  f.lathe(
    x,
    z,
    [
      [0, 0.13],
      [0.03, 0.15],
      [0.2, 0.25],
      [0.36, 0.285],
      [0.5, 0.25],
      [0.58, 0.185],
      [0.62, 0.18],
      [0.66, 0.215],
      [0.7, 0.215],
      [0.7, 0.165],
      [0.55, 0.15],
      [0.55, 0],
    ].map(([h, r]) => [y + h * scale, r * scale]),
    30,
  )
}
// Round-backed iron garden chair, as on the left of the plate.
export function gardenChair(f: Form, x: number, z: number, bearing: number) {
  f.at(x, 0, z, bearing, () => {
    f.use('metal', 0x26282a)
    const ring = (r: number, y: number, from: number, to: number): XYZ[] =>
      Array.from({ length: 15 }, (_, i) => {
        const a = from + ((to - from) * i) / 14
        return [r * Math.sin(a), y, r * Math.cos(a)]
      })
    f.tube(ring(0.2, 0.45, 0, 2 * Math.PI), 0.011, 5)
    for (let i = -3; i <= 3; i++) {
      const w = Math.sqrt(0.2 ** 2 - (i * 0.055) ** 2)
      f.box(i * 0.055, 0.448, 0, 0.03, 0.006, 2 * w)
    }
    const hoop: XYZ[] = [
      [-0.17, 0.45, -0.12],
      [-0.2, 0.7, -0.19],
      [-0.15, 0.85, -0.23],
      [0, 0.89, -0.245],
      [0.15, 0.85, -0.23],
      [0.2, 0.7, -0.19],
      [0.17, 0.45, -0.12],
    ]
    f.tube(hoop, 0.011, 5)
    for (const u of [-0.1, -0.035, 0.035, 0.1])
      f.tube(
        [
          [u * 0.9, 0.45, -0.17],
          [u, 0.86, -0.236],
        ],
        0.006,
        4,
      )
    for (const [u, w] of [
      [-0.14, 0.13],
      [0.14, 0.13],
      [-0.14, -0.14],
      [0.14, -0.14],
    ])
      f.tube(
        [
          [u, 0.45, w],
          [u * 1.15, 0.2, w * 1.1],
          [u * 1.55, 0, w * 1.5],
        ],
        0.01,
        5,
      )
  })
}

// Three gabled lights side by side behind a broad pale rim, with a dark gutter
// all round, as the aerial photograph of 24 May 1925 shows them. Their glass
// reads as bright as the plaster, so it is taken as whitened. The bars are
// inferred.
function skylights(f: Form) {
  const { half, depth } = monaco
  const [w, z0, z1] = [half + 0.02, -0.25, -depth + 0.02]
  const [rim, y] = [1.0, at(7.58)]
  const [inner, near, far] = [w - rim, z0 - rim + 0.35, z1 + rim]
  f.use('plaster', pale)
  for (const s of [-1, 1]) f.box(s * (w - rim / 2), y - 0.02, (z0 + z1) / 2, rim, 0.13, z0 - z1, 0.012)
  f.box(0, y - 0.02, (z0 + near) / 2, 2 * inner, 0.13, z0 - near, 0.012)
  f.box(0, y - 0.02, (z1 + far) / 2, 2 * inner, 0.13, far - z1, 0.012)
  // Raised inner lip.
  for (const s of [-1, 1])
    f.box(s * (inner + 0.09), y, (near + far) / 2, 0.18, 0.24, near - far + 0.36, 0.01)
  for (const z of [near + 0.09, far - 0.09]) f.box(0, y, z, 2 * inner + 0.02, 0.24, 0.18, 0.01)
  f.use('zinc', 0x4c5254)
  f.quad(
    [-inner, y + 0.012, near],
    [inner, y + 0.012, near],
    [inner, y + 0.012, far],
    [-inner, y + 0.012, far],
  )
  const gutter = 0.42
  const [a, b, c] = [inner - gutter, near - gutter, far + gutter]
  const span = (2 * a) / 3,
    rise = 0.62,
    foot = y + 0.2
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * span
    const long = b - c,
      n = Math.round(long / 0.62)
    for (const s of [-1, 1]) {
      const at = (t: number, z: number, lift = 0): XYZ => [
        x + s * (span / 2 - 0.05) * (1 - t),
        foot + rise * t + lift,
        z,
      ]
      f.use('zinc', 0x7b8385)
      f.box(x + s * (span / 2 - 0.05), y, (b + c) / 2, 0.05, 0.21, long)
      for (let k = 0; k < n; k++) {
        const [p, q] = [b - (long * k) / n, b - (long * (k + 1)) / n]
        f.use('plaster', 0xe4e6e0, f.vary(0.045))
        for (const [t, u] of [
          [0, 0.5],
          [0.5, 1],
        ]) {
          const e = t ? 0 : 0.008
          if (s > 0) f.quad(at(t, p, e), at(t, q, e), at(u, q), at(u, p))
          else f.quad(at(t, q, e), at(t, p, e), at(u, p), at(u, q))
        }
        f.use('metal', 0xb9bebb)
        f.bar(at(0, p, 0.012), at(1, p, 0.012), 0.03, 0.03)
      }
      f.bar(at(0, c, 0.012), at(1, c, 0.012), 0.03, 0.03)
    }
    f.use('zinc', 0x8d9597)
    f.box(x, foot + rise - 0.01, (b + c) / 2, 0.16, 0.045, long + 0.06, 0.012)
    f.use('plaster', plaster)
    for (const [z, s] of [
      [b, 1],
      [c, -1],
    ]) {
      const g: XYZ[] = [
        [x - span / 2 + 0.05, y, z],
        [x + span / 2 - 0.05, y, z],
        [x + span / 2 - 0.05, foot, z],
        [x - span / 2 + 0.05, foot, z],
      ]
      const top: XYZ = [x, foot + rise, z]
      if (s > 0) {
        f.quad(g[0], g[1], g[2], g[3])
        f.tri(g[3], g[2], top)
      } else {
        f.quad(g[1], g[0], g[3], g[2])
        f.tri(g[2], g[3], top)
      }
    }
  }
}
export function monacoPavilion() {
  const f = new Form(64)
  const { half, bay, depth, steps } = monaco
  const top = 7.69
  const [door, high] = [0.785, 2.62]
  // Shell around the open salon.
  f.use('plaster', plaster)
  f.box(0, 0, -0.2 - depth / 2 - 2.7, 2 * half - 0.3, at(top) - 0.25, depth - 5.4)
  for (const s of [-1, 1]) {
    f.box(s * (half - 0.45), 0, -2.9, 0.6, at(top) - 0.25, 5.4)
    f.box(s * (bay + door + (half - bay - door) / 2), 0, -0.1, half - bay - door, at(high), 0.2)
    f.box(s * (bay / 2), 0, -0.1, bay - 2 * door, at(high), 0.2)
    // Rounded angles, half out of the wall.
    f.use('plaster', pale)
    f.lathe(
      s * (half - 0.15),
      -0.12,
      [
        [0, 0.27],
        [0.45, 0.27],
        [0.45, 0.22],
        [at(6.98), 0.22],
      ],
      26,
    )
    f.use('plaster', plaster)
  }
  f.box(0, at(high), -0.1, 2 * half - 0.3, top - high - 0.1, 0.2)
  f.box(0, at(3.62), -2.9, 2 * half - 0.5, top - 3.9, 5.4)
  salon(f)
  for (const x of [-1.5 * bay, -0.5 * bay, 0.5 * bay, 1.5 * bay]) shaft(f, x)
  for (const [i, x] of [-bay, 0, bay].entries()) {
    // The incised panel hangs under this shallow frame. See sgraffiti().
    const [w, y1] = [panel.w / 2, at(panel.foot + panel.h)]
    f.use('plaster', pale)
    f.box(x, y1, 0.04, 2 * w + 0.1, 0.1, 0.12, 0.01)
    // Slate board with one plaited line.
    f.use('plaster', slate)
    f.box(x, at(3.04), 0.13, 2.514, 0.26, 0.26, 0.012)
    f.use('plaster', chalk)
    for (let k = 0; k < 62; k++) {
      const u = x - 1.23 + (k + 0.5) * 0.0397,
        y = at(3.1)
      f.quad(
        [u - 0.016, y, 0.262],
        [u - 0.004, y, 0.262],
        [u + 0.016, y + 0.022, 0.262],
        [u + 0.004, y + 0.022, 0.262],
      )
      f.quad(
        [u + 0.004, y - 0.022, 0.262],
        [u + 0.016, y - 0.022, 0.262],
        [u - 0.004, y, 0.262],
        [u - 0.016, y, 0.262],
      )
    }
    // Plaited jambs and the reeded reveal around the grille.
    for (const s of [-1, 1]) {
      const u = x + s * 1.02
      f.use('plaster', slate)
      f.box(u, floor, 0.07, 0.27, 3.04, 0.14, 0.008)
      plait(f, u, at(0.06), at(2.62), 0.1425, 0.27)
      f.use('plaster', chalk)
      f.box(u, at(2.66), 0.14, 0.27, 0.035, 0.012)
      f.use('plaster', pale)
      for (let k = 0; k < 3; k++)
        f.box(x + s * (door + 0.02 + k * 0.034), floor, 0.03 + k * 0.012, 0.026, high, 0.05, 0.006)
    }
    f.use('plaster', pale)
    f.box(x, at(high), 0.02, 1.77, 0.42, 0.06)
    for (let k = 0; k < 34; k++) f.box(x - 0.86 + k * 0.052, at(high + 0.01), 0.055, 0.02, 0.4, 0.014)
    if (i === 1) {
      // Grimaldi shield between two draped supporters.
      f.use('stone', 0xeee7d6)
      f.box(x, at(2.72), 0.075, 0.27, 0.27, 0.02)
      f.use('stone', 0x9e3b2f)
      for (let a = 0; a < 5; a++)
        for (let b = 0; b < 5; b++) {
          const [u, v] = [x - 0.108 + a * 0.054, at(2.747) + b * 0.054]
          f.slab(
            [
              [u, v - 0.027],
              [u + 0.027, v],
              [u, v + 0.027],
              [u - 0.027, v],
            ],
            0.086,
            0.006,
          )
        }
      f.use('stone', 0x5a4636)
      for (const s of [-1, 1]) {
        f.box(x + s * 0.27, at(2.71), 0.075, 0.09, 0.29, 0.03, 0.01)
        f.box(x + s * 0.29, at(2.98), 0.075, 0.15, 0.05, 0.035, 0.01)
        f.bar([x + s * 0.24, at(2.93), 0.085], [x + s * 0.14, at(2.84), 0.085], 0.03, 0.02)
      }
      f.tube(
        [
          [x - 0.33, at(2.7), 0.085],
          [x - 0.15, at(2.68), 0.09],
          [x, at(2.655), 0.09],
          [x + 0.15, at(2.68), 0.09],
          [x + 0.33, at(2.7), 0.085],
        ],
        0.016,
        6,
      )
    } else {
      f.use('plaster', pale)
      f.box(x, at(2.77), 0.062, 1.34, 0.15, 0.02)
      f.use('metal', slate)
      for (const y of [2.768, 2.918]) f.box(x, at(y), 0.07, 1.34, 0.008, 0.012)
      letters(f, i ? 'DE MONACO' : 'PRINCIPAUTE', x, at(2.785), 0.074, 1.26, 0.112, 0.014, 0.008)
    }
    gate(f, x, i === 2)
  }
  // Entablature with long sunk panels, their ends hollowed.
  f.use('plaster', pale)
  f.box(0, at(6.96), 0.02, 2 * half, 0.1, 0.5, 0.015)
  f.box(0, at(7.06), -0.02, 2 * half, 0.42, 0.42)
  for (const x of [-bay, 0, bay]) {
    const [w, h0, h1, r] = [1.36, 7.1, 7.42, 0.12]
    const outline: number[][] = []
    for (const [cx, cy, from] of [
      [w, h0, Math.PI],
      [w, h1, -Math.PI / 2],
      [-w, h1, 0],
      [-w, h0, Math.PI / 2],
    ])
      for (let k = 0; k <= 5; k++) {
        const a = from - (k * Math.PI) / 10
        outline.push([x + cx + r * Math.cos(a), at(cy) + r * Math.sin(a)])
      }
    f.use('plaster', 0x8b8e8d)
    f.slab(outline, 0.17, 0.022)
    f.use('plaster', plaster)
    f.slab(
      outline.map(([u, v]) => [x + (u - x) * 0.978, at(7.26) + (v - at(7.26)) * 0.88]),
      0.17,
      0.03,
    )
  }
  f.use('plaster', pale)
  f.box(0, at(7.48), 0.06, 2 * half + 0.12, 0.08, 0.62, 0.015)
  f.box(0, at(7.56), 0.12, 2 * half + 0.3, 0.13, 0.8, 0.02)
  f.box(0, at(top) - 0.25, -depth / 2, 2 * half + 0.05, 0.14, depth, 0.02)
  skylights(f)
  // Two tall openings in the west wall, seen only from the air.
  for (const z of [-5, -7.2])
    f.at(half - 0.14, 0, z, -90, () => {
      const [w, y0, y1] = [0.45, at(0.7), at(4)]
      f.use('glass', 0x1e2628)
      f.box(0, y0, 0, 2 * w, y1 - y0, 0.03)
      f.use('plaster', pale)
      for (const x of [-w - 0.07, w + 0.07]) f.box(x, y0 - 0.06, 0.02, 0.14, y1 - y0 + 0.2, 0.1, 0.01)
      f.box(0, y1, 0.02, 2 * w, 0.14, 0.1, 0.01)
      f.box(0, y0 - 0.12, 0.05, 2 * w + 0.4, 0.12, 0.2, 0.012)
      f.use('metal', 0x4a4f4e)
      f.box(0, y0, 0.02, 0.05, y1 - y0, 0.04)
      for (let i = 1; i < 4; i++) f.box(0, y0 + ((y1 - y0) * i) / 4, 0.02, 2 * w, 0.035, 0.04)
    })
  // Terrace, three treads and the blocks that carry the jars.
  f.use('stone', stone)
  f.box(0, 0, steps / 2 - 0.55, 2 * half + 0.5, floor, 0.95 + 0.15, 0.014)
  for (let i = 0; i < 3; i++)
    f.box(
      0,
      0,
      1.0 + i * 0.16,
      2 * half - 0.5,
      (floor * (3 - i)) / 3 - 0.004,
      0.62 + i * 0.32 - 0.32,
      0.014,
    )
  for (const x of [-bay / 2, bay / 2]) {
    f.use('stone', stone)
    f.box(x, 0, 1.35, 0.68, floor - 0.02, 1.2, 0.012)
    f.box(x, floor - 0.02, 1.35, 0.74, 0.05, 1.26, 0.012)
    jar(f, x, floor + 0.03, 1.5, 0.98)
    geranium(f, x, floor + 0.3, 1.5, 1.1, false)
  }
  for (const s of [-1, 1]) {
    f.use('stone', stone)
    f.box(s * (half - 0.35), 0, 1.35, 1.5, floor + 0.02, 1.4, 0.012)
    jar(f, s * (half - 0.25), floor + 0.02, 1.1, 1.35)
    swords(f, s * (half - 0.25), floor + 0.9, 1.1, 60, 0.75, 0.5)
    f.use('wood', 0x54483a)
    f.tube(
      [
        [s * (half + 0.9), 0, 0.5],
        [s * (half + 0.95), 1.2, 0.45],
        [s * (half + 0.85), 2.3, 0.4],
      ],
      0.06,
      8,
    )
    swords(f, s * (half + 0.85), 2.3, 0.4, 90, 0.85, 0.35)
    for (let k = 0; k < 5; k++)
      swords(f, s * (half + 0.7 + 0.35 * k), 0.05, 1.6 + 0.4 * (k % 2), 26, 0.7, 0.35)
  }
  gardenChair(f, -6.35, 3.1, 25)
  gardenChair(f, -5.6, 3.2, 10)
  return f
}
