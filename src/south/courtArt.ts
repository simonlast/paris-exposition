// Murals, bronzes and carved panels for the Cour des Métiers. The paintings are
// new compositions on the period's themes. The originals are not reproduced.
import { Path, Shape, ExtrudeGeometry } from 'three'
import {
  ball,
  blend,
  block,
  clamp,
  dice,
  ease,
  figure,
  frieze,
  fuse,
  limb,
  model,
  painted,
  sheet,
  slab,
} from '../southKit.ts'

const mix = (a: number, b: number, t: number) => {
  t = clamp(t)
  const f = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s
  return f(16) | f(8) | f(0)
}
type Theme = 'workshop' | 'building' | 'garden' | 'harvest'
type Person = {
  x: number
  y: number
  t: number
  turn: number
  dress: number
  coat: number
  skin: number
  hair: number
  skirt: boolean
  stoop: number
  arms: [number, number, number, number]
  hat: number
}
const segment = (x: number, y: number, a: number, b: number, c: number, d: number) => {
  const t = clamp(((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 + 1e-9))
  return Math.hypot(x - a - t * (c - a), y - b - t * (d - b))
}
// One painted figure in units of its own height. Returns -1 outside.
function person(f: Person, X: number, Y: number) {
  const v = (Y - f.y) / f.t
  if (v < -0.02 || v > 1.1) return -1
  const u = ((X - f.x) / f.t) * f.turn - f.stoop * Math.max(0, v - 0.42)
  if (Math.abs(u) > 0.42) return -1
  const lit = (c: number) =>
    mix(c, u > 0 ? 0xfff0d0 : 0x2a2630, 0.14 + 0.7 * Math.min(0.35, Math.abs(u)))
  const [e, g, i, j] = f.arms
  if (Math.min(segment(u, v, 0.09, 0.77, e, g), segment(u, v, -0.08, 0.77, i, j)) < 0.028)
    return mix(f.coat, 0xffffff, 0.12)
  if (Math.hypot(u - e, v - g) < 0.038 || Math.hypot(u - i, v - j) < 0.036) return f.skin
  if (f.hat && v > 0.955 && v < 0.99 && Math.abs(u) < 0.13) return f.hat
  if (Math.hypot((u - 0.01) / 0.058, (v - 0.92) / 0.075) < 1)
    return v > 0.95 || u < -0.022 ? f.hat || f.hair : f.skin
  if (Math.abs(u) < 0.026 && v > 0.8 && v < 0.88) return f.skin
  if (v > 0.5 && v < 0.82) {
    const half = 0.075 + 0.05 * ease(0.5, 0.74, v) - 0.06 * ease(0.77, 0.82, v)
    if (Math.abs(u) < half) return lit(f.coat)
  }
  if (v <= 0.52) {
    if (f.skirt) {
      const half = 0.085 + 0.13 * ease(0.52, 0.04, v)
      if (Math.abs(u + 0.02) < half && v > 0.03)
        return Math.sin(u * 46 + v * 6) > 0.75 ? mix(f.dress, 0x2b2630, 0.35) : lit(f.dress)
    } else {
      const s = 0.055 + 0.055 * (1 - v * 2)
      if (Math.abs(u - s) < 0.047 || Math.abs(u + s) < 0.05) return v < 0.05 ? 0x2d2622 : lit(f.dress)
    }
  }
  return -1
}
// A painted canvas w by h metres, lower left at the origin of a centred panel.
export function mural(theme: Theme, w: number, h: number, seed: number) {
  const roll = dice(seed)
  const pick = (a: number[]) => a[Math.floor(roll() * a.length)]
  const span = (a: number, b: number) => a + (b - a) * roll()
  const noise = Array.from({ length: 1021 }, () => roll())
  const cell = (x: number, y: number) =>
    noise[(((Math.floor(x) * 73 + Math.floor(y) * 179) % 1021) + 1021) % 1021]
  // Broad strokes: jittered cells sheared along the brush.
  const stroke = (x: number, y: number, s: number, k = 0.6) =>
    cell((x + k * y + 0.05 * Math.sin(y * 9)) / s, (y - 0.3 * x + 0.05 * Math.sin(x * 7)) / (s * 0.42))
  const dress = {
    workshop: [0x3f5a92, 0x8a4f36, 0xd9cbb0, 0x58606a, 0xb98444],
    building: [0x33507c, 0xa3512f, 0xd8c9a8, 0x5d4636, 0x6e7f8a],
    garden: [0xf1e7cf, 0xefd68c, 0xe9dfd8, 0x8c76a4, 0xd79a7d],
    harvest: [0x3e4f69, 0xe2d8c2, 0x7c3f2f, 0x5b4a3b, 0x7393a8],
  }[theme]
  const person1 = (x: number, y: number, t: number): Person => {
    const gown = roll() < (theme === 'garden' ? 0.8 : 0.3)
    return {
      x,
      y,
      t,
      turn: roll() < 0.5 ? 1 : -1,
      dress: pick(dress),
      coat: pick(dress),
      skin: pick([0xcf9f78, 0xbd8760, 0xdcb494]),
      hair: pick([0x35251d, 0x4b3021, 0x7a5030]),
      skirt: gown,
      stoop: span(-0.1, 0.55),
      arms: [span(0.16, 0.36), span(0.42, 0.98), span(-0.3, 0.2), span(0.36, 0.7)],
      hat: roll() < 0.4 ? pick([0x3b3028, 0xe6d19a, 0xc6a25c]) : 0,
    }
  }
  const people: Person[] = []
  for (const [n, y, Y, t, T] of [
    [8, 0.42, 0.47, 0.16, 0.2],
    [8, 0.24, 0.34, 0.24, 0.32],
    [7, 0.03, 0.16, 0.36, 0.46],
  ])
    for (let i = 0; i < n; i++) {
      // Groups with open ground between them.
      const c = [-0.33, 0.02, 0.35][i % 3] + 0.13 * (t * 3 - 1) * (i % 2 ? 1 : -1)
      people.push(person1((c + span(-0.11, 0.11)) * w, span(y, Y) * h, span(t, T) * h))
    }
  people.sort((a, b) => b.y - a.y)
  const trees = Array.from({ length: 9 }, (_, i) => ({
    x: ((i + 0.5) / 9 - 0.5) * w + span(-0.25, 0.25),
    base: h * span(0.38, 0.5),
    r: h * span(0.13, 0.24),
    top: h * span(0.72, 0.95),
    girth: span(0.03, 0.075),
    tone: pick([0x3a4632, 0x55603a, 0x7a5a30, 0xa56f35]),
  }))
  const timber = Array.from({ length: 13 }, () => {
    const x = span(-0.5, 0.5) * w,
      y = h * span(0.06, 0.4)
    return [
      x,
      y,
      x + span(-1.5, 1.5),
      y + h * span(0.12, 0.5),
      pick([0x8f4a2b, 0x5b3a2c, 0xb98a4e, 0x46403c]),
    ]
  })
  const heaps = Array.from({ length: 16 }, () => [
    span(-0.5, 0.5) * w,
    h * span(0.08, 0.42),
    span(0.18, 0.55),
    span(0.1, 0.24),
    pick([0x4e6a8f, 0x6f8b7a, 0xb06a3b, 0xd2c4a2, 0x3e4a5c, 0xc58a45]),
  ])
  const ground = (x: number, y: number) => {
    const s = stroke(x, y, 0.34),
      q = y / h
    if (theme === 'garden') {
      // Pool, lawn terraces and flower mounds under a line of dark trees.
      let c = mix(0xb7a25a, 0x7f8f4e, s)
      if (q > 0.43) c = s > 0.5 ? 0xc98d4c : 0xd9ab60
      if (q > 0.56) c = mix(0xc9c3a0, 0xe0c28a, s)
      if (Math.hypot((x + 0.7) / 1.5, (q - 0.36) / 0.07) < 1) c = s > 0.6 ? 0xa9b8bd : 0x7e95a0
      if (Math.abs(q - 0.46) < 0.012) c = 0xe9dfbd
      if (q < 0.2 + 0.05 * Math.sin(x * 3.1))
        c = [0x9a86ad, 0xcf9a92, 0x7a8f56, 0xd8c77a][Math.floor(s * 4)]
      return c
    }
    if (theme === 'harvest') {
      if (q > 0.5) return mix(0x8a7a5a, 0xd9b36a, 0.7 * s + 0.4 * (q - 0.5))
      return q > 0.4
        ? mix(0x4c4a34, 0x6d6238, s)
        : mix(0xc7a765, 0xe3cd96, s - 0.3 * Math.sin(x * 2 + q * 9))
    }
    if (theme === 'building') {
      if (q > 0.45) {
        let c = mix(0x5f86b0, 0xc9d3cd, clamp((0.98 - q) * 1.7 + 0.25 * (s - 0.5)))
        // A cathedral and a mill rise behind the scaffolds.
        for (const [a, half, top] of [
          [-1.4, 0.34, 0.96],
          [-0.75, 0.2, 0.86],
          [-0.35, 0.34, 0.98],
          [1.9, 0.6, 0.72],
        ])
          if (Math.abs(x - a) < half && q < top) {
            const lancet =
              Math.abs(((((x - a + half) / half) * 1.5) % 1) - 0.5) < 0.2 && (q * 7) % 1 < 0.62
            c = lancet ? 0x5b6475 : x > a ? 0xe0d6bd : 0xb4ad9d
          }
        return c
      }
      return [0x6b5a4c, 0x8f6b48, 0x59646c, 0x9c8a6a][Math.floor(s * 4)]
    }
    // Workshop: a lilac wall, an arched window, a shelf of tools and a bench.
    if (q < 0.2) return mix(0x9c7657, 0xb99572, s)
    let c = mix(0xa99aa6, 0xc4b0a8, s * 0.6 + 0.2)
    if (x > 1.9) c = mix(0x7b7396, 0x9288a4, s)
    const r = Math.hypot(x + 2.2, Math.max(0, y - 1.75) * 1)
    if (r < 0.86 && y > 0.8)
      c = r > 0.74 ? 0xe4dac4 : y < 1.6 && s > 0.45 ? 0x84906f : mix(0x8fa8ba, 0xd4cfb4, s)
    if (x > -0.6 && x < 1.75 && y > 1.8 && y < 2.75)
      c = x < -0.52 || x > 1.67 || y < 1.88 || y > 2.67 ? 0xe6dcc6 : s > 0.6 ? 0x6f6a5c : 0xb59a6e
    if (x > -0.3 && x < 0.95 && y > 0.5 && y < 1.55)
      c = (x + 0.3) % 0.62 < 0.05 ? 0x4c2f20 : s > 0.5 ? 0x8c5a33 : 0xa06b3e
    return c
  }
  const canvas = (x: number, y: number) => {
    const edge = Math.min(w / 2 - Math.abs(x), y, h - y)
    if (edge < 0.045) return 0x5a3324
    if (edge < 0.13) return stroke(x, y, 0.16, 1) > 0.5 ? 0x8c4d30 : 0xb0783f
    let c = ground(x, y)
    if (theme === 'garden' || theme === 'harvest')
      for (const t of trees) {
        const X = x - t.x - 0.05 * Math.sin(y * 3 + t.x)
        if (Math.abs(X) < t.girth && y > t.base && y < t.top)
          c =
            theme === 'harvest' && t.girth > 0.05
              ? cell(9, y * 11) > 0.7
                ? 0x4d463d
                : 0xddd6c2
              : 0x463529
        const a = Math.atan2(y - t.top, X)
        if (
          Math.hypot(X * 0.8, (y - t.top) * 1.3) <
          t.r * (1 + 0.16 * Math.sin(5 * a + t.x) + 0.1 * Math.sin(11 * a))
        )
          c = mix(t.tone, stroke(x, y, 0.13) > 0.62 ? 0xd9a552 : 0x27301f, 0.28 * stroke(y, x, 0.11))
      }
    if (theme === 'building' || theme === 'harvest')
      for (const [a, b, p, q, tone] of heaps) {
        if (theme === 'harvest' && b > h * 0.2) continue
        if (Math.abs(x - a) / p + Math.abs(y - b) / q < 1 + 0.2 * Math.sin(x * 13))
          c = mix(tone, x - a + (y - b) > 0 ? 0xf0dfba : 0x2c2c34, 0.24)
      }
    if (theme === 'building')
      for (const [a, b, p, q, tone] of timber) {
        const d = segment(x, y, a, b, p, q)
        if (d < 0.05) c = d < 0.022 ? mix(tone, 0xffdfae, 0.25) : tone
      }
    for (const f of people) {
      const tone = person(f, x, y)
      if (tone >= 0) c = tone
    }
    return mix(c, stroke(x, y, 0.085) > 0.5 ? 0xf4e2bd : 0x3b3230, 0.09)
  }
  return sheet(
    Math.round(w * 26),
    Math.round(h * 26),
    (u, v) => [(u - 0.5) * w, v * h, 0],
    (x, y) => {
      // Four samples a vertex keep the drawing from stepping.
      const e = 0.011
      return mix(
        mix(canvas(x - e, y - e / 2), canvas(x + e, y + e / 2), 0.5),
        mix(canvas(x + e / 2, y - e), canvas(x - e / 2, y + e), 0.5),
        0.5,
      )
    },
  )
}
// Straight prism with true arrises. Profile in [radius to the corner, y] pairs.
export function prism(profile: [number, number][], sides: number, paint: number, turn = 0) {
  const parts = []
  for (let k = 0; k < sides; k++) {
    const a = turn + (k / sides) * Math.PI * 2,
      b = turn + ((k + 1) / sides) * Math.PI * 2
    for (let i = 1; i < profile.length; i++) {
      const [r, y] = profile[i - 1],
        [R, Y] = profile[i]
      parts.push(
        sheet(
          1,
          1,
          (u, v) => {
            const q = r + (R - r) * v,
              c = u ? b : a
            return [q * Math.sin(c), y + (Y - y) * v, q * Math.cos(c)]
          },
          paint,
        ),
      )
    }
  }
  return fuse(...parts)
}

// Interlocking T pattern from the turret heads, 1 by 1, modelled in depth.
export function stagger() {
  return sheet(
    56,
    64,
    (u, v) => {
      const row = Math.floor(v * 6),
        a = (u * 4 + (row % 2) * 0.5) % 1,
        b = (v * 6) % 1
      const raised = b > 0.52 ? a > 0.08 && a < 0.9 : a > 0.36 && a < 0.7
      const rim = Math.min(u, 1 - u, v, 1 - v) < 0.04
      return [u - 0.5, v, rim ? 0.05 : raised ? 0.045 - 0.02 * b : 0]
    },
    (_x, _y, z) => (z < 0.01 ? 0xc9bea8 : z > 0.045 ? 0xfaf4e8 : 0xf6efe1),
  )
}
// A braided band below it, 1 wide and 1 high.
export function braid() {
  return sheet(
    72,
    12,
    (u, v) => {
      const a = Math.abs(((u * 6) % 1) - 0.5) * 2,
        b = Math.abs(v - 0.5) * 2
      return [u - 0.5, v, b > 0.92 ? 0 : 0.026 * (Math.abs(a - b) < 0.3 ? 1 : 0.25)]
    },
    (_x, y, z) => (z > 0.02 || Math.abs(y - 0.5) > 0.44 ? 0xfaf4e8 : 0xbfb39c),
  )
}
// Craftsmen at work, cut shallow into the wall between the turrets.
export function crafts(seed: number) {
  const f = frieze(3.94, 1.45, 6, seed)
  return sheet(
    128,
    52,
    (u, v) => {
      const x = (u - 0.5) * 3.94,
        y = v * 1.45,
        edge = Math.min(1.97 - Math.abs(x), y, 1.45 - y)
      return [x, y, edge < 0.03 ? 0.06 : 0.055 * f(x, y)]
    },
    (_x, _y, z) => mix(0xdbd1bd, 0xfffaf0, clamp(z / 0.03)),
  )
}
// Gilt relief for the court pylon: a striding figure with a lifted arm and
// wind-blown drapery. 0.64 by 1.5.
export function muse(pose: number) {
  const s = pose ? -1 : 1
  const body = blend(
    0.022,
    // Weight on one leg, the other trailing.
    limb([0.07 * s, 0.06, 0], [0.055 * s, 0.4, 0], 0.022, 0.044),
    limb([0.055 * s, 0.4, 0], [0.035 * s, 0.7, 0], 0.044, 0.078),
    limb([0.07 * s, 0.05, 0], [0.13 * s, 0.04, 0], 0.021, 0.014),
    limb([-0.07 * s, 0.06, 0], [-0.005 * s, 0.4, 0], 0.021, 0.041),
    limb([-0.005 * s, 0.4, 0], [-0.015 * s, 0.7, 0], 0.041, 0.074),
    limb([-0.07 * s, 0.05, 0], [-0.015 * s, 0.035, 0], 0.02, 0.013),
    limb([0.005 * s, 0.74, 0], [0.005 * s, 0.76, 0], 0.092),
    limb([0.005 * s, 0.82, 0], [0.015 * s, 0.92, 0], 0.064, 0.058),
    limb([-0.015 * s, 1.04, 0], [0.05 * s, 1.05, 0], 0.066),
    limb([-0.055 * s, 1.12, 0], [0.085 * s, 1.13, 0], 0.03),
    limb([0.025 * s, 1.14, 0], [0.04 * s, 1.24, 0], 0.024),
    ball([0.058 * s, 1.295, 0], 0.052, [0.86, 1.18, 1]),
    limb([0.1 * s, 1.13, 0], [0.225 * s, 1.21, 0], 0.029, 0.022),
    limb([0.225 * s, 1.21, 0], [0.17 * s, 1.4, 0], 0.022, 0.014),
    limb([-0.07 * s, 1.11, 0], [-0.135 * s, 0.91, 0], 0.027, 0.021),
    limb([-0.135 * s, 0.91, 0], [-0.2 * s, 0.74, 0], 0.021, 0.013),
    block([-0.215 * s, 0.69, 0], [0.045, 0.035, 0.03], 0.006),
    block([0.15 * s, 1.425, 0], [0.07, 0.014, 0.03], 0.004),
  )
  return sheet(
    60,
    128,
    (u, v) => {
      const x = (u - 0.5) * 0.64,
        y = v * 1.5,
        d = body(x, y, 0),
        t = -x * s
      const cloth = ease(-0.02, 0.05, t) * ease(0.3, 0.26, t) * ease(0.98, 0.8, y) * ease(0.04, 0.2, y)
      const fold = cloth * (0.008 + 0.007 * Math.sin(70 * x + 5 * Math.sin(y * 4)))
      // Hair streams back from the brow in long parallel locks.
      const H = y - 1.31 + 0.55 * (t + 0.05) ** 2 + 0.018 * Math.sin(t * 24),
        hair = ease(-0.09, -0.02, t) * ease(0.25, 0.12, t) * ease(0.085, 0.05, Math.abs(H + 0.03))
      const lock = hair * (0.014 + 0.008 * Math.sin(150 * (H + 0.25 * t)))
      return [x, y, Math.max(d < 0 ? 0.012 + 0.034 * ease(0, 0.05, -d) : 0, fold, d < 0 ? 0 : lock)]
    },
    (x, y, z) =>
      mix(
        0x9c8550,
        0xe8d49e,
        clamp(z / 0.034) * 0.86 + 0.07 * Math.sin(x * 91 + y * 37) * Math.sin(y * 83),
      ),
  )
}
export const bronzes = [
  () =>
    model(
      blend(
        0.05,
        figure(1.28, 0.1, [0.35, 0.9]),
        limb([0.27, 0.95, 0.2], [0.34, 0.08, 0.3], 0.02),
        block([0, -0.03, 0.02], [0.3, 0.05, 0.2]),
      ),
      [-0.5, -0.1, -0.3],
      [0.55, 1.4, 0.45],
      38,
      0xffffff,
    ),
  () =>
    model(
      blend(
        0.05,
        figure(1.22, -0.12, [0.8, 0.2], true),
        block([-0.1, 0.72, 0.25], [0.14, 0.1, 0.06], 0.02),
        block([0, -0.03, 0.02], [0.3, 0.05, 0.2]),
      ),
      [-0.5, -0.1, -0.3],
      [0.5, 1.35, 0.45],
      38,
      0xffffff,
    ),
]
// Pier face with a niche under a cut-cornered head: 1.9 wide, 4.5 high.
export function niche() {
  const p = new Shape()
  p.moveTo(-0.95, 0).lineTo(0.95, 0).lineTo(0.95, 4.5).lineTo(-0.95, 4.5).closePath()
  const q = new Path()
  q.moveTo(-0.42, 0.02)
    .lineTo(0.42, 0.02)
    .lineTo(0.42, 3.25)
    .lineTo(0.24, 3.5)
    .lineTo(-0.24, 3.5)
    .lineTo(-0.42, 3.25)
    .closePath()
  p.holes.push(q)
  const face = painted(new ExtrudeGeometry(p, { depth: 0.36, bevelEnabled: false }), 0xf0e9da)
  // Fine spiral ground around the head of the niche, kept to low relief.
  const lace = sheet(
    46,
    34,
    (u, v) => {
      const x = (u - 0.5) * 1.7,
        y = 2.1 + v * 2.3
      const hollow =
        Math.abs(x) < 0.5 && y < 3.42 && y > 0 ? 1 : Math.abs(x) + (y - 3.42) < 0.56 && y < 3.62 ? 1 : 0
      const r = Math.sin(x * 17) * Math.sin(y * 17)
      return [x, y, hollow ? 0.1 : 0.362 + 0.018 * (Math.abs(r) > 0.4 ? 1 : 0)]
    },
    0xe9e0cd,
  )
  return fuse(
    face,
    lace,
    slab(0, 0, 0.02, 0.9, 3.6, 0.04, 0xb9ad98),
    slab(0, 0, 0.4, 1.94, 0.5, 0.06, 0xb7aa96),
  )
}
// Bird bath and big stoneware jar beside the hedges.
export const jar = (tone: (y: number, a: number) => number) => {
  const g = sheet(
    72,
    44,
    (u, v) => {
      const r =
        v < 0.05
          ? 0.13
          : v > 0.93
            ? 0.17 + 0.6 * (v - 0.93)
            : 0.14 + 0.2 * Math.sin(Math.PI * Math.pow(v, 0.72)) ** 0.9
      return [r * Math.sin(u * 6.2832), v, r * Math.cos(u * 6.2832)]
    },
    (x, y, z) => tone(y, Math.atan2(x, z)),
  )
  g.name = 'glazed jar'
  return g
}
