import { Vector3 } from 'three'
import type { Form, XYZ } from '../cours/form.ts'
import { hallRoom as R } from './autrichePlan.ts'
import {
  beaker,
  bowl,
  box,
  cup,
  dish,
  flowersIn,
  goblet,
  rough,
  soft,
  teapot,
  trunk,
  tureen,
  vase,
  type Ring,
} from './autricheWares.ts'
import { blade } from './shrub.ts'

// What stood in the cases of the long hall. The west end and the first bays of the north side
// follow photograph 258849 piece by piece, the china at the east end follows 259250. Elsewhere the
// kinds are those of the photographs and the places are inferred. All colours are inferred, from a
// coloured picture of the next room and from pieces of the workshop that survive.
type P = [number, number]
const cream = 0xe8e2d2
const ink = 0x24211f
const paints = [0x34466a, 0x8f4130, 0x4b5f45, 0x5a4354, 0xa57a3c, 0x24211f, 0x46666a, 0x6b4a33]
const grounds = [0xe2dac8, 0xd8ccb4, 0xcfc4ae, 0xe6e0d2]
const leathers = [0x3a241a, 0x5a3320, 0x231c19, 0x74472a, 0x4a1d1c, 0x27382e]
const petals = [0xe9dfd0, 0xd9774b, 0xc9a13b, 0xe6d6c4, 0xa8456a]
const roller = (seed: number) => (k: number) => {
  const v = Math.sin((seed + k * 7.7) * 12.9898) * 43758.5453
  return v - Math.floor(v)
}

export function shelves(
  f: Form,
  side: 'north' | 'south' | 'east',
  i: number,
  a: number,
  b: number,
  back: number,
  from: number,
  row: number,
) {
  const roll = roller(i * 13 + (side === 'north' ? 5 : side === 'south' ? 0 : 9))
  const [mid, w] = [(a + b) / 2, b - a]
  f.use('wood', 0x2a2522)
  if (!from) f.box(mid, 0, -back / 2 - 0.02, w, 0.08, back - 0.05)
  if (side === 'north' && (i === 2 || i === 3)) return cloths(f, i, a, -back)
  if (side === 'south' && from) return overDoor(f, a, b, -back, from * row, i)
  // Black backs behind glass and silver.
  if (side === 'north' && i < 9) {
    f.use('wood', 0x171412)
    f.quad(
      [a - 0.04, 0, 0.004 - back],
      [b + 0.04, 0, 0.004 - back],
      [b + 0.04, R.h, 0.004 - back],
      [a - 0.04, R.h, 0.004 - back],
    )
  }
  const kind =
    side === 'south'
      ? i < 4
        ? 'leather'
        : i < 9
          ? 'pots'
          : i < 15
            ? 'bowls'
            : 'mixed'
      : side === 'east'
        ? 'mixed'
        : i > 14
          ? 'china'
          : i > 9
            ? 'pots'
            : i === 1
              ? 'silver'
              : 'glass'
  for (let k = Math.max(0, from); k < 7; k++) {
    const y = k ? k * row : 0.08
    if (k) {
      f.use('wood', kind === 'china' ? 0x6b655c : 0x2f2a26)
      f.box(mid, y - 0.012, -back / 2 - 0.02, w + 0.07, 0.022, back - 0.07)
    }
    // The upper shelves were nearly bare.
    if (k > 4 && roll(k + 20) < 0.6) continue
    const put = (u: number, z: number, turn: number, fn: () => void, tilt = 0) =>
      f.at(a + w * u, y + 0.0105, -0.06 - (back - 0.12) * z, turn, fn, tilt)
    set(f, kind, k, roll, put)
  }
}
type Put = (u: number, z: number, turn: number, fn: () => void, tilt?: number) => void
// One shelf: tall pieces at the back, small ones before them, nothing in line.
function set(f: Form, kind: string, k: number, roll: (k: number) => number, put: Put) {
  const r = (q: number) => roll(k * 19 + q)
  const c = (q: number) => paints[Math.floor(r(q) * 97) % paints.length]
  const jig = (q: number, n: number, i: number) => (i + 0.5 + 0.4 * (r(q) - 0.5)) / n
  if (kind === 'china') {
    const paint = c(1)
    if (k === 0) {
      put(0.3, 0.62, 10, () =>
        rough(
          f,
          cream,
          [
            [0, 0.1],
            [0.03, 0.12],
            [0.1, 0.17],
            [0.17, 0.18],
            [0.22, 0.15],
            [0.25, 0.155],
            [0.27, 0.175],
          ],
          0.004,
          3,
        ),
      )
      put(0.74, 0.55, 0, () => dish(f, 0.16, cream, paint))
      put(0.45, 0.2, 0, () => dish(f, 0.13, cream, c(2)))
      put(0.82, 0.16, 30, () => cup(f, 0.036, cream, paint))
      return
    }
    put(jig(3, 3, 0), 0.7, 40 * (r(4) - 0.5), () => tureen(f, 0.095 + 0.02 * r(5), cream, paint))
    put(jig(6, 3, 1), 0.78, 180 * (r(7) > 0.5 ? 1 : 0), () =>
      r(8) < 0.55 ? teapot(f, 0.07, cream, paint) : vase(f, 4, 0.24, cream, paint, 0),
    )
    put(jig(9, 3, 2), 0.72, 0, () =>
      r(10) < 0.5 ? tureen(f, 0.085, cream, paint) : vase(f, 2, 0.2, cream, c(11), 0),
    )
    put(0.18 + 0.1 * r(12), 0.24, 50 * r(13), () => cup(f, 0.038, cream, paint))
    put(0.45 + 0.1 * r(14), 0.18, -60 * r(15), () => cup(f, 0.036, cream, paint))
    put(0.76, 0.26, 0, () => (r(16) < 0.5 ? dish(f, 0.1, cream, paint) : teapot(f, 0.05, cream, paint)))
    if (r(17) > 0.35)
      put(jig(18, 1, 0), 0.93, 0, () => f.at(0, 0.13, 0, 0, () => dish(f, 0.13, cream, paint), 1.36))
    return
  }
  if (kind === 'glass' || kind === 'silver') {
    if (kind === 'silver') {
      // White cloths lie on some of these shelves and hang over their edge.
      if (k % 2 === 0)
        put(0.5, 0, 0, () =>
          soft(
            f,
            (i, j) => {
              const [u, t] = [i / 24 - 0.5, j / 10]
              const over = Math.max(0, t - 0.5) * 2
              return [
                u * 0.62,
                0.002 - over * 0.17 * (1 - 3.2 * u * u) + 0.004 * Math.sin(u * 40) * over,
                -0.2 * (1 - 2 * Math.min(0.5, t)) + 0.012 + 0.012 * over,
              ]
            },
            24,
            10,
            () => 0xe6dfd0,
          ),
        )
      const shine = 0xd5d2ca
      put(0.2 + 0.2 * r(1), 0.55 + 0.2 * r(2), 60 * r(3), () =>
        r(4) < 0.5
          ? teapot(f, 0.05 + 0.03 * r(5), shine, ink, 'metal')
          : beaker(f, 0.22, 0x9fb6b2, c(6)),
      )
      put(0.62 + 0.15 * r(7), 0.6 + 0.2 * r(8), 0, () =>
        r(9) < 0.5 ? bowl(f, 0.1 + 0.03 * r(10), shine, ink, 'metal') : vase(f, 2, 0.2, cream, c(11), 0),
      )
      for (let i = 0; i < 3; i++)
        put(0.25 + 0.2 * i + 0.1 * r(12 + i), 0.2 + 0.12 * r(16 + i), 0, () =>
          r(20 + i) < 0.5
            ? cup(f, 0.033, shine, ink)
            : bowl(f, 0.04, i ? shine : 0xc8a55a, ink, 'metal'),
        )
      if (k === 4) put(0.45, 0.75, 0, () => flowersIn(f, 0.2, 0.16, 22, petals))
      return
    }
    // Glasses stand in rows of one pattern.
    const [h, tone] = [
      0.09 + 0.08 * r(1),
      [0xd6e2de, 0xd6e2de, 0x86a7b8, 0xb9874d][Math.floor(r(2) * 4)],
    ]
    const n = 5 + Math.floor(3 * r(3))
    for (let i = 0; i < n; i++)
      put((i + 0.6) / (n + 0.2), 0.2 + 0.05 * (i % 2), 0, () => goblet(f, h, tone))
    put(0.28 + 0.1 * r(4), 0.66, 0, () =>
      r(5) < 0.5 ? bowl(f, 0.12, cream, c(6)) : beaker(f, 0.24, 0x9fb6b2, c(6)),
    )
    put(0.7, 0.72, 0, () =>
      r(7) < 0.4
        ? box(f, 0.26, 0.12, 0.1, 0x9b958a, false)
        : vase(
            f,
            [1, 4, 3][Math.floor(r(8) * 3)],
            0.24 + 0.1 * r(9),
            r(10) < 0.5 ? cream : c(11),
            ink,
            1 + Math.floor(r(12) * 3),
          ),
    )
    if (k === 4 || k === 5) put(0.5, 0.6, 0, () => flowersIn(f, 0.16, 0.16, 18, petals))
    return
  }
  if (kind === 'leather') {
    let u = 0.04
    for (let q = 0; u < 0.8; q++) {
      const wide = 0.16 + 0.2 * r(q * 3)
      if (u + wide > 1) break
      const colour = leathers[Math.floor(r(q * 3 + 1) * 89) % leathers.length]
      put(u + wide / 2, 0.55 + 0.2 * r(q * 3 + 2), 12 * (r(q + 30) - 0.5), () =>
        k < 3
          ? trunk(f, 0.76 * wide, 0.12 + 0.18 * r(q + 40), 0.22, colour)
          : box(f, 0.7 * wide, 0.05 + 0.1 * r(q + 40), 0.14, colour),
      )
      put(u + wide / 2, 0.14, 40 * (r(q + 50) - 0.5), () =>
        box(f, 0.07 + 0.05 * r(q + 60), 0.018, 0.06, leathers[(q + k) % leathers.length]),
      )
      u += wide + 0.05
    }
    return
  }
  // Pots, bowls and a mixture of both with boxes.
  const n = kind === 'pots' ? 4 : 3
  for (let i = 0; i < n; i++) {
    const q = 10 * i
    const light = r(q + 1) < 0.6
    const [ground, paint] = light
      ? [grounds[Math.floor(r(q + 5) * 71) % 4], c(q + 2)]
      : [c(q + 2), 0xcdbf9f]
    put(jig(q + 3, n, i), 0.62 + 0.25 * r(q + 4), 0, () => {
      const s = r(q + 5)
      if (kind === 'bowls' && s < 0.7) bowl(f, 0.1 + 0.04 * r(q + 6), ground, paint)
      else if (kind === 'mixed' && s < 0.35) box(f, 0.17, 0.1, 0.12, leathers[Math.floor(s * 100) % 6])
      else
        vase(
          f,
          Math.floor(s * 31),
          0.15 + 0.27 * r(q + 6) ** 1.5,
          ground,
          paint,
          [0, 4, 0, 4, 3, 1, 4, 2][Math.floor(r(q + 7) * 8)],
        )
    })
    put(jig(q + 8, n, i), 0.18, 0, () => {
      const s = r(q + 9)
      if (s < 0.3) bowl(f, 0.055, 0xc8a55a, ink, 'metal')
      else if (s < 0.6) vase(f, 2, 0.1, ground, paint, 0)
      else if (s < 0.8) cup(f, 0.034, cream, paint)
      else box(f, 0.09, 0.04, 0.07, leathers[(i + k) % 6])
    })
  }
}

// ---- printed cloths and papers ----
// A flat length that hangs from `top` to `foot`, with a pale roll at its end. `print` gets a pen that
// draws in metres from the lower left corner and drops what leaves the cloth.
type Pen = (colour: number, shape: P[]) => void
function length(
  f: Form,
  x: number,
  w: number,
  top: number,
  foot: number,
  z: number,
  ground: number,
  print: (pen: Pen, w: number, h: number) => void,
  end = true,
) {
  f.at(x, foot, z, 0, () => {
    const h = top - foot
    f.use('leaf', ground)
    f.quad([0, 0, 0], [w, 0, 0], [w, h, 0], [0, h, 0])
    let layer = 0
    print(
      (colour, shape) => {
        if (shape.some(([u, v]) => u < 0.002 || u > w - 0.002 || v < 0.002 || v > h - 0.002)) return
        f.use('leaf', colour)
        layer = (layer + 1) % 3
        f.slab(shape, 0.0014 + layer * 0.0004, 0)
      },
      w,
      h,
    )
    if (!end) return
    f.use('leaf', 0xe3dccb)
    f.tube(
      [
        [-0.012, 0, 0.026],
        [w + 0.012, 0, 0.026],
      ],
      0.027,
      12,
    )
  })
}
const oval = (x: number, y: number, a: number, b: number, turn = 0, n = 12): P[] =>
  Array.from({ length: n }, (_, i): P => {
    const e = (i * 2 * Math.PI) / n
    const [p, q] = [a * Math.cos(e), b * Math.sin(e)]
    return [x + p * Math.cos(turn) - q * Math.sin(turn), y + p * Math.sin(turn) + q * Math.cos(turn)]
  })
const spear = (x: number, y: number, long: number, wide: number, turn: number): P[] =>
  [
    [0, 0],
    [0.25, 0.72],
    [0.5, 1],
    [0.78, 0.62],
    [1, 0],
    [0.78, -0.62],
    [0.5, -1],
    [0.25, -0.72],
  ].map(([p, q]): P => [
    x + long * p * Math.cos(turn) - wide * q * Math.sin(turn),
    y + long * p * Math.sin(turn) + wide * q * Math.cos(turn),
  ])
const block = (x: number, y: number, w: number, h: number): P[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
]
const halfHeart = (x: number, y: number, s: number, e: number): P[] =>
  [
    [0, 0],
    [0.1, 0.24],
    [0.34, 0.55],
    [0.44, 0.78],
    [0.36, 0.95],
    [0.2, 1],
    [0.05, 0.9],
    [0, 0.78],
  ].map(([p, q]): P => [x + e * p * s, y + q * s])

// The print of blocks, ladders of triangles and split hearts, seen twice in two colourings.
function hearts(dark: number, light: number, mid: number) {
  return (pen: Pen, w: number, h: number) => {
    const [tw, th] = [0.36, 0.46]
    for (let row = 0; row * th < h; row++)
      for (let col = 0; col * tw < w; col++) {
        const at = (shape: P[]) => shape.map(([u, v]): P => [u + col * tw, v + row * th])
        const ladder = (x: number, y: number, n: number, s: number, e = 1) => {
          for (let k = 0; k < n; k++)
            pen(
              dark,
              at([
                [x, y + k * s],
                [x + e * s * 1.25, y + (k + 0.5) * s],
                [x, y + (k + 1) * s],
              ]),
            )
        }
        for (const [x, s] of [
          [0.012, 0.022],
          [0.052, 0.034],
          [0.122, 0.062],
          [0.205, 0.016],
        ])
          pen(dark, at(block(x, 0.312, s, 0.138)))
        pen(mid, at(block(0.098, 0.312, 0.014, 0.138)))
        ladder(0.235, 0.312, 6, 0.023)
        ladder(0.318, 0.312, 6, 0.023, -1)
        pen(light, at(block(0.33, 0.312, 0.022, 0.138)))
        // The middle row: chevrons, a frame with two peaks, a split heart.
        for (let k = 0; k < 4; k++)
          pen(
            k % 2 ? mid : dark,
            at([
              [0.008, 0.175 + k * 0.031],
              [0.05, 0.2 + k * 0.031],
              [0.092, 0.175 + k * 0.031],
              [0.092, 0.189 + k * 0.031],
              [0.05, 0.214 + k * 0.031],
              [0.008, 0.189 + k * 0.031],
            ]),
          )
        pen(light, at(block(0.108, 0.168, 0.01, 0.132)))
        pen(light, at(block(0.118, 0.288, 0.132, 0.012)))
        for (const x of [0.13, 0.19])
          pen(
            dark,
            at([
              [x, 0.275],
              [x + 0.055, 0.275],
              [x + 0.0275, 0.212],
            ]),
          )
        pen(mid, at(block(0.13, 0.17, 0.115, 0.03)))
        pen(dark, at(halfHeart(0.306, 0.172, 0.112, -1)))
        pen(light, at(halfHeart(0.31, 0.172, 0.112, 1)))
        // The lower row.
        pen(dark, at(block(0.012, 0.012, 0.03, 0.14)))
        ladder(0.052, 0.012, 6, 0.023)
        pen(mid, at(block(0.092, 0.012, 0.02, 0.14)))
        ladder(0.158, 0.012, 6, 0.023, -1)
        pen(light, at(block(0.17, 0.012, 0.014, 0.14)))
        pen(dark, at(block(0.198, 0.012, 0.01, 0.14)))
        pen(dark, at(block(0.222, 0.092, 0.118, 0.06)))
        ladder(0.228, 0.012, 3, 0.024)
        ladder(0.3, 0.012, 3, 0.024)
      }
  }
}
// White paper with one great flower among spear-shaped leaves.
function greatFlower(pen: Pen, w: number, h: number) {
  const [dark, mid, stalk] = [0x26324c, 0x7f8f9d, 0x3d4a3a]
  for (let y = 0; y < h + 0.2; y += 0.42) {
    const [cx, cy] = [w / 2, y + 0.125]
    for (let k = 0; k < 7; k++)
      pen(k % 2 ? mid : 0xa9b1b2, spear(cx, cy, 0.105, 0.028, (k * 2 * Math.PI) / 7 + 0.2))
    pen(dark, oval(cx, cy, 0.023, 0.021))
    for (const [u, v, l, t] of [
      [0.34, 0.17, 0.1, 1.05],
      [0.36, 0.1, 0.09, 0.6],
      [0.34, 0.03, 0.085, 0.45],
      [0.05, 0.05, 0.08, 0.7],
      [0.04, 0.0, 0.08, 0.6],
      [0.1, 0.2, 0.06, 2.1],
      [0.06, 0.25, 0.055, 1.9],
      [0.03, 0.28, 0.05, 2.2],
    ] as const)
      pen(dark, spear((u * w) / 0.46, y + v, l, 0.014, t))
    for (const [u, v, l, t] of [
      [0.12, 0.17, 0.1, 1.2],
      [0.15, 0.23, 0.1, 0.35],
      [0.31, 0.18, 0.09, 1.1],
    ] as const)
      pen(stalk, spear((u * w) / 0.46, y + v, l, 0.003, t))
    for (const [u, turn] of [
      [0.2, 0],
      [0.34, -0.1],
      [0.08, 0.1],
    ] as const)
      for (const e of [-1, 1])
        pen(e < 0 ? dark : mid, halfHeart((u * w) / 0.46, y + 0.315, 0.1 + turn * 0.1, e))
  }
}
// Black with small round blossoms and dots.
function dots(colours: number[], pitch: number, size: number) {
  return (pen: Pen, w: number, h: number) => {
    let k = 0
    for (let y = pitch / 2; y < h; y += pitch * 0.86)
      for (let x = pitch / 2; x < w; x += pitch) {
        k++
        const v = Math.sin(k * 91.7) * 4375.85
        const r = v - Math.floor(v)
        const [u, t] = [x + (r - 0.5) * pitch * 0.7, y + (((r * 7) % 1) - 0.5) * pitch * 0.6]
        const s = size * (0.55 + 0.8 * ((r * 13) % 1))
        pen(colours[k % colours.length], oval(u, t, s, s * 0.85, r * 3, 7))
        if (k % 5 === 0) pen(0xd9c9a0, oval(u, t, s * 0.4, s * 0.35, 0, 6))
      }
  }
}
// Bars of lattice between bands of bending twigs.
function trellis(pen: Pen, w: number, h: number) {
  const dark = 0x2d2a26
  for (let y = 0.02; y < h; y += 0.3) {
    for (let k = 0; k < 4; k++) pen(dark, block(0.05, y + k * 0.03, w - 0.16, 0.007))
    for (let k = 0; k < 9; k++) pen(dark, block(0.07 + (k * (w - 0.21)) / 9, y - 0.012, 0.007, 0.118))
    for (let k = 0; k < 5; k++) {
      const x = 0.05 + (k * (w - 0.1)) / 5
      pen(dark, spear(x, y + 0.17 + 0.03 * Math.sin(k * 2), 0.1, 0.004, 0.3 * Math.sin(k * 3)))
      for (const [d, t] of [
        [0.02, 1],
        [0.05, -0.9],
        [0.075, 0.8],
      ])
        pen(dark, spear(x + d, y + 0.175 + 0.03 * Math.sin(k * 2), 0.035, 0.009, t))
    }
  }
}
function peaks(pen: Pen, w: number, h: number) {
  for (let y = 0.02; y < h; y += 0.115)
    pen(0x2b2622, [
      [0.02, y],
      [w - 0.02, y],
      [w / 2 + 0.03, y + 0.1],
    ])
}
function rings(pen: Pen, w: number, h: number) {
  for (let k = 0; k < 26; k++) {
    const [x, y] = [0.04 + ((k * 0.137) % 1) * (w - 0.08), 0.03 + ((k * 0.271) % 1) * (h - 0.06)]
    pen(0xe9e2d0, oval(x, y, 0.024, 0.024, 0, 14))
    pen(0x7b8168, oval(x, y, 0.014, 0.014, 0, 10))
    for (const t of [0.6, 2.2, 4])
      pen(0xe9e2d0, spear(x + 0.028 * Math.cos(t), y + 0.028 * Math.sin(t), 0.055, 0.005, t + 0.4))
  }
}
function bloom(pen: Pen, w: number, h: number) {
  dots([0xcfc6b2, 0x9fa58d], 0.026, 0.006)(pen, w, h)
  for (let k = 0; k * 0.2 < h; k++) {
    const [x, y] = [w * (k % 2 ? 0.62 : 0.38), 0.06 + k * 0.2]
    for (const e of [-1, 1]) {
      pen(0xece5d3, spear(x, y + 0.05, 0.13, 0.021, Math.PI / 2 + e * 2.15))
      pen(0xc8b995, spear(x + e * 0.05, y + 0.1, 0.1, 0.015, Math.PI / 2 - e * 0.9))
    }
    pen(0xb8452b, oval(x, y + 0.07, 0.018, 0.018))
  }
}
// The second and third bays from the west end.
function cloths(f: Form, i: number, a: number, back: number) {
  const z = (k: number) => back + 0.07 + 0.035 * k
  if (i === 2) {
    drape(f, a + 0.02, a + 0.34, R.h - 0.35, 0.09, z(1), 0xb9b2a2, 9)
    length(f, a + 0.5, 0.36, 3.75, 2.86, z(3), 0xd9d1be, dots([0xa8a18f, 0x8d9a86], 0.07, 0.014))
    length(
      f,
      a + 0.44,
      0.41,
      2.84,
      2.2,
      z(4),
      0xdfd7c4,
      dots([0x7f8a6e, 0xb9874d, 0x6e7b88], 0.05, 0.015),
      false,
    )
    length(
      f,
      a + 0.42,
      0.44,
      2.18,
      1.05,
      z(2),
      0x1f1b1c,
      dots([0xd8cfba, 0xb8452b, 0xc78a2c, 0x6b7f9a], 0.036, 0.0095),
      false,
    )
    length(f, a + 0.4, 0.46, 1.03, 0.12, z(3), 0x8f927a, rings)
    return
  }
  length(f, a + 0.06, 0.34, 4, 2.97, z(2), 0xcfc7b4, dots([0x9c8f7a, 0x7d8a78], 0.08, 0.017))
  length(f, a + 0.42, 0.4, 4.15, 2.98, z(1), 0x39413a, bloom, false)
  length(f, a + 0.05, 0.38, 2.94, 1.62, z(3), 0xc07f45, hearts(0x2b2320, 0xead9b8, 0x8c5a33), false)
  length(f, a + 0.45, 0.375, 2.96, 1.72, z(4), 0xeee7d6, hearts(0x24211f, 0xb8452b, 0x9c9a8d))
  length(
    f,
    a + 0.08,
    0.34,
    1.6,
    1.06,
    z(2),
    0x1f1b1c,
    dots([0xd8cfba, 0xb8452b, 0xc78a2c, 0x6b7f9a], 0.036, 0.0095),
    false,
  )
  length(f, a + 0.36, 0.47, 1.68, 1.1, z(5), 0xf0ead9, greatFlower, false)
  length(f, a + 0.05, 0.33, 1.02, 0.13, z(2), 0x9a7f63, peaks)
  length(f, a + 0.4, 0.42, 1.04, 0.12, z(3), 0xa89a7c, trellis)
}
// A soft plain length in folds.
function drape(
  f: Form,
  l: number,
  r: number,
  top: number,
  foot: number,
  z: number,
  colour: number,
  folds: number,
) {
  const [n, m] = [folds * 6, 12]
  const at = (i: number, j: number): XYZ => {
    const [u, t] = [i / n, j / m]
    return [
      l + (r - l) * (u + 0.04 * Math.sin(t * 4 + u * 5) * t),
      top - (top - foot) * t,
      z + (0.012 + 0.018 * t) * Math.sin(u * folds * 6.283 + 1.2 * Math.sin(t * 3)),
    ]
  }
  soft(f, at, n, m, () => colour)
}

// Two bays above the way to the show halls (photograph 259252): stuffs woven in little bricks on
// either side, plain curtains, and a pale print of fans, fruits and leaves between them.
type Mark = [number, P[]]
function printed(
  f: Form,
  l: number,
  r: number,
  foot: number,
  z: number,
  ground: number,
  folds: number,
  lean: number,
  marks: Mark[],
) {
  const top = R.h - 0.02
  const at = (u: number, t: number, out = 0): XYZ => [
    l + (r - l) * u + lean * (1 - t),
    foot + (top - foot) * t,
    z + out + (0.022 - 0.008 * t) * Math.sin(u * folds * 6.283 + 1.5 * Math.sin(t * 2.5)),
  ]
  const [n, m] = [Math.round(folds * 10), 14]
  soft(
    f,
    (i, j) => at(i / n, 1 - j / m),
    n,
    m,
    () => ground,
  )
  for (const [colour, line] of marks) {
    f.use('leaf', colour)
    const p = line.map(([x, y]) =>
      at(Math.min(1, Math.max(0, x / (r - l))), Math.min(1, y / (top - foot)), 0.0025),
    )
    for (let k = 2; k < p.length; k++) f.tri(p[0], p[k - 1], p[k])
  }
}
function bricks(w: number, h: number): Mark[] {
  const marks: Mark[] = []
  const [across, up] = [0.052, 0.031]
  for (let j = 0; j * up < h - up; j++)
    for (let i = 0; i * across < w; i++) {
      const [x, y] = [(i + (j % 2) * 0.5) * across - 0.01, j * up]
      const c = [0xb7ac93, 0xa39a86, 0xc7bca2][(i * 5 + j * 3) % 3]
      if ((i + 2 * j) % 5 === 2)
        for (let k = 0; k < 3; k++)
          marks.push([c, block(x + 0.012 + k * 0.008, y - 0.006, 0.0045, 0.037)])
      else for (let k = 0; k < 3; k++) marks.push([c, block(x, y + k * 0.0078, 0.043, 0.0048)])
    }
  return marks
}
function fruits(w: number, h: number): Mark[] {
  const marks: Mark[] = []
  const tones = [0xa9a48f, 0x8f9a86, 0xc2a878, 0x7d7f78, 0xb98f72]
  const roll = roller(71)
  for (let k = 0; k * 0.06 < h; k++) {
    const [x, y] = [w * (0.12 + 0.76 * ((k * 0.382) % 1)), 0.04 + k * 0.06]
    const c = tones[Math.floor(roll(k) * 5)]
    const kind = k % 4
    if (kind === 0)
      for (let i = 0; i < 6; i++)
        marks.push([
          tones[(k + i) % 5],
          [
            [x, y],
            [x + 0.06 * Math.cos(0.4 + i * 0.42), y + 0.06 * Math.sin(0.4 + i * 0.42)],
            [x + 0.06 * Math.cos(0.72 + i * 0.42), y + 0.06 * Math.sin(0.72 + i * 0.42)],
          ],
        ])
    else if (kind === 1)
      marks.push(
        [c, oval(x, y, 0.036, 0.042)],
        [tones[(k + 2) % 5], oval(x + 0.012, y + 0.05, 0.02, 0.018)],
      )
    else if (kind === 2)
      for (const e of [-1, 0, 1]) marks.push([c, spear(x, y, 0.09, 0.02, 1.57 + e * 0.7)])
    else
      marks.push(
        [c, block(x - 0.03, y - 0.03, 0.05, 0.055)],
        [tones[(k + 1) % 5], oval(x - 0.005, y + 0.035, 0.03, 0.014)],
      )
  }
  return marks
}
function overDoor(f: Form, a: number, b: number, back: number, foot: number, i: number) {
  const w = b - a
  const x = (u: number) => a + w * u
  const h = R.h - foot
  f.use('wood', 0x2f2a26)
  f.box((a + b) / 2, foot - 0.012, back / 2 - 0.02, w + 0.07, 0.022, -back - 0.07)
  const y = foot + 0.012
  if (i % 2 === 0) {
    printed(f, x(0.02), x(0.3), y, back + 0.3, 0x3a3430, 2, 0, bricks(w * 0.28, h))
    drape(f, x(0.32), x(0.78), R.h - 0.02, y, back + 0.16, 0xd6cdb9, 4)
    printed(f, x(0.8), x(1.02), y, back + 0.3, 0xe6dfcc, 1.4, 0, fruits(w * 0.22, h))
  } else {
    printed(f, x(-0.02), x(0.33), y, back + 0.3, 0xe6dfcc, 2.2, 0.02, fruits(w * 0.35, h))
    drape(f, x(0.38), x(0.66), R.h - 0.02, y, back + 0.14, 0x8d877a, 4)
    printed(f, x(0.66), x(0.92), y, back + 0.28, 0x3a3430, 2, 0, bricks(w * 0.26, h))
  }
}

// ---- the west end ----
const grey = 0x7b7670
export function stage(f: Form, back: number) {
  const deep = back - 0.08
  // x from the south post, y the foot, z the depth behind the glass.
  const step = (l: number, r: number, top: number, near: number, far: number) => {
    f.use('plaster', grey)
    f.box((l + r) / 2, 0.02, -0.07 - (near + far) / 2, r - l, top - 0.02, far - near, 0.004)
  }
  f.use('plaster', grey)
  f.box((R.s - R.n) / 2, 0, -0.07 - deep / 2, R.s - R.n - 0.06, 0.05, deep)
  const d = (k: number) => deep * k
  step(0.42, 1.02, 0.34, d(0.06), d(0.3))
  step(0.4, 1.32, 0.86, d(0.3), d(0.52))
  step(0.4, 1.3, 1.2, d(0.52), d(0.74))
  step(0.42, 0.98, 1.43, d(0.74), d(0.98))
  step(1.06, 1.6, 0.23, d(0.08), d(0.3))
  step(1.32, 2.12, 0.93, d(0.36), d(0.56))
  step(1.32, 2.14, 1.25, d(0.56), d(0.76))
  step(1.3, 2.14, 1.45, d(0.76), d(0.98))
  step(1.22, 1.52, 1.82, d(0.8), d(0.98))
  step(3.42, 3.82, 0.92, d(0.3), d(0.62))
  step(3.4, 3.8, 1.27, d(0.62), d(0.96))
  const put = (x: number, y: number, z: number, fn: () => void, turn = 0) =>
    f.at(x, y, -0.07 - d(z), turn, fn)
  // Left: a tall painted case for a clock, a lamp, a framed picture, boxes and books.
  put(0.55, 1.43, 0.86, () => clock(f))
  put(0.84, 1.2, 0.64, () => lamp(f))
  put(0.52, 1.2, 0.62, () => tureen(f, 0.075, cream, 0x2f4f86))
  put(1.14, 1.2, 0.64, () => flowersIn(f, 0.12, 0.12, 12, [0xd9774b, 0xe9dfd0, 0xa8456a]))
  put(1.14, 1.2, 0.64, () => vase(f, 2, 0.14, 0x3f6b4a, cream, 2))
  put(0.76, 0.86, 0.42, () => picture(f))
  put(1.12, 0.86, 0.42, () => vase(f, 0, 0.27, 0x6d3f63, 0xd9c48a, 0))
  put(0.52, 0.86, 0.4, () => vase(f, 4, 0.3, cream, 0xb8452b, 1))
  put(0.6, 0.34, 0.17, () => box(f, 0.28, 0.1, 0.16, 0x33211a))
  put(0.6, 0.44, 0.17, () => box(f, 0.2, 0.05, 0.13, 0x5a3320))
  put(0.88, 0.34, 0.17, () => box(f, 0.05, 0.12, 0.05, ink))
  put(0.98, 0.34, 0.14, () => vase(f, 1, 0.17, 0x2f4f86, cream, 1), 10)
  put(0.72, 0.05, 0.025, () => card(f, 0.19, 0.29))
  for (let k = 0; k < 9; k++)
    put(0.4 + k * 0.028, 0.05, 0.03, () => {
      f.use('cloth', [0x8c3b2a, 0xd8c79a, 0x2f4f6f, 0x5a6b46][k % 4])
      f.box(0, 0, 0, 0.025, 0.085 + 0.012 * (k % 3), 0.12, 0.002)
    })
  striped(f, 0.17, d(0.35))
  // Middle: metalwork, plates, a clock, candles and cushions.
  put(1.42, 1.82, 0.88, () => vase(f, 3, 0.16, ink, 0xc8a55a, 3))
  put(1.42, 1.98, 0.88, () => flowersIn(f, 0, 0.17, 16, [0x6d7f45, 0xd9b04a, 0xe9dfd0]))
  put(1.6, 1.46, 0.9, () => f.at(0, 0.17, 0, 0, () => dish(f, 0.17, 0x2c2521, 0xc8a55a, false), 1.4))
  put(1.8, 1.45, 0.86, () => box(f, 0.09, 0.19, 0.07, 0xb7a98a, false))
  put(1.96, 1.45, 0.86, () => trumpet(f))
  put(2.08, 1.45, 0.86, () => box(f, 0.05, 0.15, 0.05, ink, false))
  put(1.46, 1.25, 0.66, () => vase(f, 2, 0.12, ink, cream, 3))
  put(1.6, 1.25, 0.66, () => cup(f, 0.04, 0xc8a55a, ink))
  put(1.8, 1.27, 0.7, () => f.at(0, 0.125, 0, 0, () => dish(f, 0.125, cream, 0x2f4f86), 1.36))
  put(1.8, 1.25, 0.6, () => bowl(f, 0.055, 0x4a2f22, 0xc8a55a))
  for (let k = 0; k < 4; k++)
    put(1.94 + k * 0.065, 1.25, 0.63 + 0.03 * (k % 2), () =>
      k % 2 ? bowl(f, 0.045, 0xd5d2ca, ink, 'metal') : teapot(f, 0.035, 0xd5d2ca, ink, 'metal'),
    )
  put(1.4, 0.93, 0.45, () => smallClock(f))
  put(1.58, 0.93, 0.45, () => teapot(f, 0.065, 0xd5d2ca, ink, 'metal'), 15)
  put(1.73, 0.93, 0.44, () => vase(f, 1, 0.15, 0xc8a55a, ink, 3))
  put(1.96, 0.94, 0.47, () => f.at(0, 0.155, 0, 0, () => dish(f, 0.155, 0xeee9db, 0x7b8a5c), 1.38))
  for (let k = 0; k < 4; k++)
    put(1.7 + k * 0.05, 0.05, 0.2 + 0.05 * (k % 2), () => candle(f, 0.36 + 0.07 * (k % 3)))
  put(1.28, 0.23, 0.18, () => box(f, 0.3, 0.09, 0.1, 0x6e6a5f, false))
  put(1.5, 0.05, 0.04, () => box(f, 0.24, 0.07, 0.1, 0x33211a))
  shawl(f, d(0.34))
  cushion(f, 1.98, 0.3, 0.16, -0.07 - d(0.2), 0xb9b0a0, 0.3)
  cushion(f, 2.2, 0.27, 0.15, -0.07 - d(0.12), 0x26211f, -0.4)
  cushion(f, 1.95, 0.15, 0.14, -0.07 - d(0.08), 0xc4552f, -0.15)
  cushion(f, 2.36, 0.22, 0.17, -0.07 - d(0.26), 0xd8a83c, 0.2)
  // Right: a globe of silver with flowers, a tall chased cylinder on the wall, wallets, a glass.
  put(2.98, 0.05, 0.22, () => box(f, 0.3, 0.82, 0.2, grey, false))
  put(2.98, 0.87, 0.22, () => globe(f))
  put(2.66, 0.05, 0.3, () => box(f, 0.28, 0.6, 0.2, grey, false))
  put(2.66, 0.65, 0.3, () => beads(f))
  put(2.62, 0.65, 0.4, () => vase(f, 0, 0.62, 0xd5d2ca, ink, 9))
  put(3.24, 1.68, 0.84, () => cylinder(f))
  f.use('wood', 0x4a4540)
  f.box(3.24, 1.655, -0.07 - d(0.86), 0.36, 0.024, d(0.24))
  put(3.52, 0.92, 0.45, () => box(f, 0.13, 0.13, 0.04, 0x5a3320))
  put(3.66, 0.92, 0.46, () => box(f, 0.12, 0.17, 0.04, 0x231c19))
  put(3.75, 0.92, 0.38, () => box(f, 0.13, 0.1, 0.05, 0x4a1d1c), 10)
  put(3.72, 1.27, 0.78, () => beaker(f, 0.27, 0x4d3a30, 0xd8c79a))
  put(3.52, 1.27, 0.8, () => vase(f, 4, 0.32, 0xc78a2c, ink, 0))
  put(3.58, 0.05, 0.12, () => box(f, 0.24, 0.12, 0.14, 0x74472a))
  put(3.8, 0.05, 0.1, () => vase(f, 3, 0.3, cream, 0x3f6b4a, 1))
  drape(f, 4.02, 4.2, 1.95, 0.75, -0.07 - d(0.25), 0xe6dfd0, 4)
  mirror(f, 2.12, 2.36, -0.07 - deep)
  wreath(f, 0.2, 1.62, -0.07 - deep)
  silks(f, deep)
}
// A painted case between two looped wires, on a waisted foot.
function clock(f: Form) {
  f.use('metal', 0xd5d2ca)
  f.lathe(
    0,
    0,
    [
      [0, 0.085],
      [0.02, 0.085],
      [0.05, 0.05],
      [0.12, 0.03],
      [0.15, 0.05],
    ],
    20,
  )
  f.use('glaze', ink)
  f.box(0, 0.15, 0, 0.15, 0.07, 0.11, 0.004)
  f.use('glaze', cream)
  f.box(0, 0.22, 0, 0.125, 0.42, 0.1, 0.004)
  f.lathe(
    0,
    0,
    [
      [0.64, 0.05],
      [0.67, 0.02],
      [0.73, 0.045],
      [0.728, 0.038],
    ],
    18,
  )
  f.use('glaze', 0xb8452b)
  for (const y of [0.225, 0.625]) f.box(0, y, 0.0505, 0.115, 0.006, 0.002)
  for (const e of [-1, 1]) f.box(e * 0.055, 0.23, 0.0505, 0.004, 0.4, 0.002)
  // Loose twigs on the panel.
  for (const [x, y, t] of [
    [-0.02, 0.3, 1.2],
    [0.015, 0.4, 1.9],
    [-0.01, 0.5, 1.1],
  ]) {
    f.use('glaze', 0x3f6b4a)
    f.slab(spear(x, y, 0.085, 0.004, t), 0.0515, 0)
    for (const e of [-1, 1])
      f.slab(spear(x + 0.03 * Math.cos(t), y + 0.03 * Math.sin(t), 0.035, 0.007, t + e * 0.8), 0.0515, 0)
    f.use('glaze', 0xc4552f)
    f.slab(oval(x + 0.085 * Math.cos(t), y + 0.085 * Math.sin(t), 0.011, 0.011), 0.0518, 0)
  }
  f.use('metal', 0x35302b)
  for (const e of [-1, 1])
    f.tube(
      [
        [0.07 * e, 0.17, 0],
        [0.12 * e, 0.2, 0],
        [0.105 * e, 0.3, 0],
        [0.125 * e, 0.42, 0],
        [0.1 * e, 0.52, 0],
        [0.12 * e, 0.6, 0],
        [0.065 * e, 0.62, 0],
      ],
      0.006,
      7,
    )
}
// The lamp with a wide domed shade in a check of three tones.
function lamp(f: Form) {
  f.use('wood', ink)
  f.lathe(
    0,
    0,
    [
      [0, 0.12],
      [0.02, 0.12],
      [0.035, 0.05],
      [0.12, 0.028],
      [0.2, 0.045],
      [0.26, 0.024],
      [0.42, 0.018],
    ],
    22,
  )
  const [ribs, rows] = [28, 7]
  const p = (i: number, j: number): XYZ => {
    const t = (j / rows) * 1.45
    const a = (i * 2 * Math.PI) / ribs
    const r = 0.215 * Math.cos(t) + 0.012
    return [r * Math.sin(a), 0.37 + 0.23 * Math.sin(t), r * Math.cos(a)]
  }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < ribs; i++) {
      f.use('leaf', [0xe9dfc6, 0xc9a566, 0x8b5a3a][(i % 4 < 2 ? 1 : 0) + (j % 3 === 1 ? 1 : 0)])
      f.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1))
    }
  f.use('leaf', 0x6a3f2a)
  f.lathe(
    0,
    0,
    [
      [0.35, 0.226],
      [0.375, 0.228],
    ],
    28,
  )
  f.use('wood', ink)
  f.lathe(
    0,
    0,
    [
      [0.59, 0.02],
      [0.61, 0.008],
      [0.625, 0.017],
      [0.64, 0],
    ],
    12,
  )
}
function picture(f: Form) {
  f.at(
    0,
    0,
    0,
    0,
    () => {
      f.use('wood', 0x2b211b)
      f.slab(
        [
          [-0.15, 0],
          [0.15, 0],
          [0.15, 0.33],
          [-0.15, 0.33],
        ],
        -0.012,
        0.024,
        [
          [
            [-0.115, 0.035],
            [0.115, 0.035],
            [0.115, 0.295],
            [-0.115, 0.295],
          ],
        ],
      )
      f.use('cloth', 0xeee8da)
      f.quad([-0.12, 0.03, -0.004], [0.12, 0.03, -0.004], [0.12, 0.3, -0.004], [-0.12, 0.3, -0.004])
      f.use('cloth', 0xb7ab93)
      f.slab(oval(0, 0.165, 0.085, 0.085, 0, 30), -0.003, 0)
      for (let k = 0; k < 11; k++) {
        f.use('cloth', [0x4f6a48, 0xb8452b, 0x2f4f86][k % 3])
        f.slab(spear(0, 0.165, 0.072, 0.012, k * 0.571), -0.002 + 0.0002 * k, 0)
      }
    },
    -0.12,
  )
}
function card(f: Form, w: number, h: number) {
  f.at(
    0,
    0,
    0,
    0,
    () => {
      f.use('cloth', 0xe9e2d0)
      f.box(0, 0, 0, w, h, 0.006)
      const at = 0.0036
      const tone = [0x2b2622, 0xb8452b, 0x5d7f8c, 0xc99b35]
      for (let k = 0; k < 14; k++) {
        f.use('cloth', tone[k % 4])
        const [x, y] = [-w / 2 + 0.015 + ((k * 0.043) % (w - 0.05)), 0.02 + Math.floor(k / 4) * 0.062]
        f.slab(block(x, y, 0.022, 0.03 + 0.024 * ((k * 5) % 3) * 0.5), at + 0.0002 * (k % 3), 0)
      }
    },
    -0.1,
  )
}
function trumpet(f: Form) {
  f.use('metal', 0x3a332c)
  f.lathe(
    0,
    0,
    [
      [0, 0.055],
      [0.015, 0.055],
      [0.03, 0.02],
      [0.28, 0.014],
      [0.3, 0.02],
      [0.45, 0.125],
      [0.448, 0.118],
      [0.31, 0.012],
    ],
    24,
  )
  f.use('metal', 0xc8a55a)
  for (const y of [0.1, 0.18, 0.26])
    f.lathe(
      0,
      0,
      [
        [y, 0.022],
        [y + 0.008, 0.022],
      ],
      16,
    )
}
function smallClock(f: Form) {
  f.use('glaze', 0xc8a55a)
  f.box(0, 0, 0, 0.09, 0.02, 0.05, 0.003)
  f.at(
    0,
    0.085,
    0.02,
    0,
    () => {
      f.use('metal', 0xc8a55a)
      f.lathe(
        0,
        0,
        [
          [-0.03, 0.06],
          [0.008, 0.066],
          [0.014, 0.06],
          [0.006, 0.054],
        ],
        26,
      )
      f.use('glaze', 0xf1ecdf)
      f.lathe(
        0,
        0,
        [
          [0.006, 0.054],
          [0.0065, 0],
        ],
        26,
      )
      f.use('glaze', ink)
      f.box(0, 0.007, -0.014, 0.004, 0.0015, 0.03)
      f.box(0.012, 0.007, 0.004, 0.026, 0.0015, 0.004)
      for (let k = 0; k < 12; k++)
        f.at(0, 0.0068, 0, k * 30, () => f.box(0, 0, 0.044, 0.003, 0.001, 0.009))
    },
    Math.PI / 2,
  )
}
function candle(f: Form, h: number) {
  f.use('metal', 0x2f2924)
  f.lathe(
    0,
    0,
    [
      [0, 0.034],
      [0.012, 0.034],
      [0.02, 0.009],
      [h - 0.02, 0.008],
      [h, 0.02],
      [h + 0.012, 0.018],
    ],
    14,
  )
  f.use('stucco', 0xefe9d8)
  f.lathe(
    0,
    0,
    [
      [h, 0.0115],
      [h + 0.2, 0.0105],
      [h + 0.215, 0.002],
    ],
    12,
  )
}
// A dark fringed shawl hung in a bow over the front of the middle steps.
function shawl(f: Form, deep: number) {
  const [n, m] = [40, 12]
  const at = (i: number, j: number): XYZ => {
    const [u, t] = [i / n - 0.5, j / m]
    const sag = 0.2 * (1 - 4 * u * u)
    return [
      1.75 + 0.78 * u,
      0.94 - sag - 0.24 * t * (1.15 - 2 * u * u),
      -0.055 - deep + 0.02 + 0.03 * t + 0.014 * Math.sin(i * 0.9 + 3 * t),
    ]
  }
  soft(f, at, n, m, (_, j) => (j === 3 || j === 4 ? 0xd9d0ba : j > 8 ? 0x4b4038 : 0x211c1b))
  f.use('leaf', 0x2b2422)
  for (let i = 0; i <= n * 2; i++) {
    const p = at(i / 2, m)
    f.quad(
      [p[0] - 0.003, p[1] - 0.09, p[2] + 0.006],
      [p[0] + 0.003, p[1] - 0.09, p[2] + 0.006],
      [p[0] + 0.004, p[1], p[2]],
      [p[0] - 0.004, p[1], p[2]],
    )
  }
}
function cushion(f: Form, x: number, y: number, r: number, z: number, colour: number, turn: number) {
  const n = 18
  const p = (i: number, j: number, e: number): XYZ => {
    const [u, v] = [(2 * i) / n - 1, (2 * j) / n - 1]
    const fat =
      e *
      0.42 *
      r *
      Math.sqrt(Math.max(0, (1 - u ** 4) * (1 - v ** 4))) *
      (1 + 0.05 * Math.sin(7 * u + 4 * v))
    const pull = 1 - 0.08 * (1 - (Math.abs(u) * Math.abs(v)) ** 0.5)
    const [a, b] = [u * r * pull, v * r * pull]
    return [
      x + a * Math.cos(turn) - b * Math.sin(turn),
      y + a * Math.sin(turn) + b * Math.cos(turn) + fat * 0.35,
      z + fat,
    ]
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      f.use('leaf', colour, (i + j) % 9 === 0 ? 0.7 : 1)
      f.quad(p(i, j, 1), p(i + 1, j, 1), p(i + 1, j + 1, 1), p(i, j + 1, 1))
      f.quad(p(i, j + 1, -1), p(i + 1, j + 1, -1), p(i + 1, j, -1), p(i, j, -1))
    }
}
function globe(f: Form) {
  const line: Ring[] = [
    [0, 0.09],
    [0.02, 0.092],
    [0.04, 0.05],
    [0.07, 0.06],
    [0.14, 0.12],
    [0.23, 0.145],
    [0.32, 0.12],
    [0.38, 0.075],
    [0.41, 0.07],
    [0.44, 0.095],
    [0.438, 0.088],
  ]
  f.use('metal', 0xd5d2ca)
  f.lathe(0, 0, line, 36)
  flowersIn(f, 0.42, 0.24, 34, [0xece4d4, 0xd9b04a, 0xe3c9b4, 0xd9774b])
}
function beads(f: Form) {
  // A rack hung with strings of large beads.
  f.use('metal', 0xc8a55a)
  for (const e of [-1, 1]) f.box(e * 0.12, 0, 0, 0.01, 0.36, 0.01)
  f.box(0, 0.355, 0, 0.25, 0.01, 0.01)
  for (let k = 0; k < 8; k++)
    for (let j = 0; j < 11 - (k % 3); j++) {
      f.use('glaze', [cream, 0xb8452b, 0x2f4f86, cream, 0xc8a55a][(k + Math.floor(j / 3)) % 5])
      const [x, y] = [-0.1 + k * 0.0286, 0.33 - j * 0.028]
      f.lathe(
        x,
        0.004,
        [
          [y - 0.012, 0.002],
          [y - 0.007, 0.0105],
          [y, 0.013],
          [y + 0.007, 0.0105],
          [y + 0.012, 0.002],
        ],
        9,
      )
    }
}
// The tall cylinder of chased metal on a bracket, with leaves standing in it.
function cylinder(f: Form) {
  f.use('metal', 0xcfcabd)
  f.lathe(
    0,
    0,
    [
      [0, 0.075],
      [0.02, 0.08],
      [0.04, 0.072],
      [0.86, 0.076],
      [0.9, 0.082],
      [0.898, 0.074],
    ],
    30,
  )
  for (let k = 0; k < 15; k++)
    f.tube(
      Array.from({ length: 9 }, (_, i): XYZ => {
        const a = (k * 2 * Math.PI) / 15 + 0.06 * Math.sin(i * 1.6)
        return [0.0765 * Math.sin(a), 0.06 + i * 0.098, 0.0765 * Math.cos(a)]
      }),
      0.0035,
      5,
    )
  for (let k = 0; k < 90; k++) {
    const a = k * 2.4
    const r = 0.26 * Math.sqrt((k + 1) / 90)
    blade(
      f,
      [r * Math.cos(a), 0.92 + 0.14 * f.random() + 0.1 * (1 - r / 0.26), 0.7 * r * Math.sin(a)],
      new Vector3(Math.cos(a), 0.45, Math.sin(a)),
      0.085,
      [0x5b6b3d, 0x7d8650, 0xa8843f, 0x46592f],
    )
  }
}
function mirror(f: Form, x: number, y: number, z: number) {
  f.use('wood', 0xcdbb92)
  f.box(x, y, z + 0.012, 0.22, 0.3, 0.02, 0.004)
  f.use('glaze', 0x5f6664)
  f.box(x, y + 0.045, z + 0.025, 0.12, 0.2, 0.01)
  for (let k = 0; k < 34; k++) {
    const t = k / 34
    const s = (t * 4) % 1
    const side = Math.floor(t * 4)
    const [u, v] =
      side === 0
        ? [s - 0.5, -0.5]
        : side === 1
          ? [0.5, s - 0.5]
          : side === 2
            ? [0.5 - s, 0.5]
            : [-0.5, 0.5 - s]
    f.at(x + u * 0.25, y + 0.15 + v * 0.33, z + 0.024, 0, () => {
      f.use('wood', 0xd8c79e)
      f.slab(spear(0, 0, 0.055, 0.014, k * 1.9), 0, 0.012)
      f.lathe(
        0,
        0.012,
        [
          [-0.012, 0.004],
          [0, 0.014],
          [0.012, 0.004],
        ],
        8,
      )
    })
  }
}
function wreath(f: Form, x: number, y: number, z: number) {
  for (let k = 0; k < 90; k++) {
    const a = k * 0.0698
    blade(
      f,
      [x + 0.17 * Math.cos(a), y + 0.17 * Math.sin(a), z + 0.05],
      new Vector3(Math.cos(a), Math.sin(a), 0.6),
      0.075,
      [0x3d4a30, 0x55683a, 0x6b4a2c],
    )
  }
}
// A roll of striped cloth that slides from the corner on to the floor.
function striped(f: Form, x: number, deep: number) {
  const [n, m] = [22, 16]
  const at = (i: number, j: number): XYZ => {
    const [u, t] = [i / n, j / m]
    return [
      x - 0.08 + 0.3 * u + 0.1 * Math.sin(2.6 * t) * u,
      0.78 * (1 - t) ** 1.7 + 0.055 + 0.1 * Math.sin(Math.PI * u) * (0.4 + t * 0.4),
      -0.1 - deep * (1 - t) - 0.05 * Math.sin(u * 3),
    ]
  }
  soft(f, at, n, m, (i) => [0x24211f, 0xe6dfcc, 0x8f4130, 0xe6dfcc][Math.floor(i / 2) % 4])
}
// Lengths of printed silk that fall from one ring, spread and lie on the floor.
function silks(f: Form, deep: number) {
  const [cx, top] = [2.72, 3.12]
  const lengths: readonly (readonly [number, number, number, number, number, number])[] = [
    // Foot from the ring, depth and width at the foot, ground, line, print.
    [-0.66, 0.44, 0.36, 0x241f20, 0xcfc4ab, 2],
    [-0.47, 0.2, 0.42, 0xddd2bb, 0x34466a, 1],
    [-0.2, 0.52, 0.5, 0x9c4a30, 0xddd2bb, 0],
    [-0.02, 0.24, 0.3, 0xd6cab2, 0x55694a, 1],
    [0.18, 0.5, 0.46, 0x3a5876, 0xd6cab2, 0],
    [0.4, 0.3, 0.36, 0xc0984a, 0x2a2521, 2],
  ]
  lengths.forEach(([foot, z, wide, ground, line, print], k) => {
    const [n, m] = [40, 170]
    const at = (i: number, j: number): XYZ => {
      const [u, t] = [i / n - 0.5, j / m]
      // The last sixth lies on the floor and runs forward.
      const fall = Math.min(1, t / 0.86)
      const lie = Math.max(0, (t - 0.86) / 0.14)
      const w = 0.05 + (wide - 0.05) * fall ** 0.8
      const swing = 0.035 * Math.sin(4.2 * fall + k * 1.7) * fall
      const fold =
        (0.012 + 0.05 * fall) * Math.sin(u * (11 + 2 * (k % 3)) + k * 2 + 1.4 * Math.sin(3 * fall + k))
      const twist = 0.5 * Math.sin(k * 2.3) * Math.sin(2.4 * fall)
      const x =
        cx +
        0.02 * (k - 2.5) +
        foot * fall ** 1.35 +
        swing +
        w * u * Math.cos(twist) +
        lie * 0.12 * Math.sin(k * 1.9)
      const back = 0.66 + (z - 0.66) * fall
      const zz = -0.09 - deep * back + fold + w * u * Math.sin(twist) + lie * 0.14
      const y = top - (top - 0.07) * fall + lie * (0.02 + 0.03 * Math.abs(Math.sin(u * 14 + k)))
      return [x, Math.max(0.056, y), Math.min(-0.045, Math.max(-deep - 0.05, zz))]
    }
    // Lengthwise stripes, strewn dabs, or small blossoms on a dark ground.
    const strewn = (i: number, j: number, wide: number, tall: number, size: number) => {
      const row = Math.floor(j / tall)
      const cell = Math.floor(i / wide)
      const v = Math.sin((cell * 17 + row * 31 + k * 5) * 12.9898) * 43758.5453
      const r = v - Math.floor(v)
      const [x, y] = [
        i - (cell + 0.3 + 0.4 * r) * wide,
        2 * (j - (row + 0.3 + 0.4 * ((r * 7) % 1)) * tall),
      ]
      return Math.hypot(x + (print === 1 ? 0.5 * y : 0), y * 0.8) < size * (0.6 + 0.6 * ((r * 11) % 1))
    }
    soft(f, at, n, m, (i, j) => {
      if (print === 0) return [5, 6, 7, 10, 28, 31, 32, 33].includes(i) ? line : ground
      if (print === 1) return strewn(i, j, 10, 9, 1.9) ? line : i < 2 || i > 37 ? 0x9c4a30 : ground
      return strewn(i, j, 6, 5, 1.6) ? line : strewn(i + 3, j + 2, 9, 8, 1.4) ? 0x9c4a30 : ground
    })
  })
  f.use('metal', 0xc3a25c)
  const z = -0.09 - deep * 0.66
  f.tube(
    Array.from({ length: 25 }, (_, i): XYZ => [
      cx + 0.11 * Math.cos((i * Math.PI) / 12),
      top - 0.02,
      z + 0.11 * Math.sin((i * Math.PI) / 12),
    ]),
    0.007,
    7,
  )
  for (const a of [0, 2.1, 4.2])
    f.tube(
      [
        [cx + 0.11 * Math.cos(a), top - 0.02, z + 0.11 * Math.sin(a)],
        [cx, top + 0.35, z],
      ],
      0.002,
      4,
    )
  f.tube(
    [
      [cx, top + 0.35, z],
      [cx, R.h, z],
    ],
    0.002,
    4,
  )
}
