import { block, setLine } from './block.ts'
import { arc, poly, rect, type Form } from './pen.ts'
import type { Sign } from './relief.ts'

// Belgium. Square letters sunk in the shaded front, on a grid of about 8 cm.
// Straightened from A47136S, confirmed on A47137S. The foot of the L is double.
export function belgique(): Sign {
  const s = 0.082,
    low = -0.115,
    high = 0.305,
    mid = 0.07
  const forms: Form[] = []
  const up = (x: number, a = low, b = high) => forms.push(rect(x, a, x + s, b)),
    bar = (x: number, r: number, y: number) => forms.push(rect(x, y, r, y + s))
  const top = high - s
  // B
  up(-1.51)
  up(-1.238 - s)
  for (const y of [low, mid, top]) bar(-1.51, -1.238, y)
  // E
  up(-1.1)
  for (const y of [low, mid, top]) bar(-1.1, -0.83, y)
  // L
  up(-0.69)
  for (const y of [low, 0.02]) bar(-0.69, -0.42, y)
  // G
  up(-0.285)
  bar(-0.285, -0.015, top)
  bar(-0.285, -0.015, low)
  up(-0.015 - s, low, mid + 0.035)
  up(0.158)
  // Q
  up(0.33)
  up(0.61 - s)
  bar(0.33, 0.61, top)
  bar(0.33, 0.61, low)
  up(0.435, -0.215, 0.025)
  // U
  up(0.74)
  up(1.02 - s)
  bar(0.74, 1.02, low)
  // E
  up(1.14)
  for (const y of [low, mid, top]) bar(1.14, 1.42, y)
  // The device at each end.
  for (const x of [-2.18, 1.65]) {
    up(x, -0.1, 0.15)
    up(x + 0.37, -0.1, 0.15)
    up(x + 0.185, 0.07, high)
    bar(x + 0.095, x + 0.347, 0.155)
    bar(x + 0.13, x + 0.31, -0.035)
  }
  return { forms, depth: -0.055, paint: 0x4d443b, cover: 0.45 }
}

// Primavera. The name is read edge by edge from A47102S. The two smaller lines
// keep the position and height of the plate, set in the same alphabet.
export function primaveraSign(): Sign {
  const y = 0.262,
    h = 0.383,
    s = 0.09,
    t = 0.082
  const at = (c: string, x: number, r: number) => block(c, x, r, y, h, { s, t, waist: 0.5 })
  const bowed = (x: number, r: number): Form => [
    [[x, y + h], ...arc(r - 0.12, y + h - 0.122, 0.12, 0.122, 90, -90), [x, y + 0.139]],
    [[x + s, y + 0.139 + t], ...arc(r - 0.135, y + h - 0.122, 0.045, 0.04, -90, 90), [x + s, y + h - t]],
  ]
  const pillar = (x: number) => rect(x, y, x + s, y + h)
  const r = (x: number): Form[] => [
    pillar(x),
    bowed(x, x + 0.335),
    poly([x + 0.165, y + 0.15], [x + 0.275, y + 0.15], [x + 0.36, y], [x + 0.253, y]),
  ]
  const a = (x: number): Form[] => [
    [
      [
        [x, y],
        [x + 0.15, y + h],
        [x + 0.243, y + h],
        [x + 0.393, y],
        [x + 0.29, y],
        [x + 0.267, y + 0.068],
        [x + 0.126, y + 0.068],
        [x + 0.103, y],
      ],
      [
        [x + 0.155, y + 0.163],
        [x + 0.238, y + 0.163],
        [x + 0.197, y + 0.273],
      ],
    ],
  ]
  const small = { s: 0.037, t: 0.032 }
  return {
    depth: 0.03,
    fine: 380,
    forms: [
      pillar(-1.62),
      bowed(-1.62, -1.285),
      ...r(-1.247),
      pillar(-0.8),
      pillar(-0.62),
      pillar(-0.31),
      poly(
        [-0.62, y + h],
        [-0.503, y + h],
        [-0.42, y + 0.253],
        [-0.337, y + h],
        [-0.22, y + h],
        [-0.31, y + 0.21],
        [-0.388, y + 0.12],
        [-0.452, y + 0.12],
        [-0.53, y + 0.21],
      ),
      ...a(-0.195),
      poly(
        [0.21, y + h],
        [0.315, y + h],
        [0.388, y + 0.208],
        [0.487, y + h],
        [0.588, y + h],
        [0.437, y],
        [0.327, y],
      ),
      ...at('E', 0.615, 0.945),
      ...r(0.985),
      ...a(1.395),
      ...[0.083, -0.045].flatMap((v) => [rect(-1.62, v, -1, v + 0.032), rect(1.12, v, 1.79, v + 0.032)]),
      ...setLine("ATELIER D'ART", -0.88, 1.03, -0.043, 0.155, small, 0.24),
      ...setLine('DES GRANDS MAGASINS DU PRINTEMPS', -2.25, 2.38, -0.345, 0.165, small, 0.24),
    ],
  }
}
