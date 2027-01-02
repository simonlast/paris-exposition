import { Vector3 } from 'three'
import { Form, type XYZ } from '../cours/form.ts'
import { basket, bunch, dark, drop, ivory, lace, shade, strokes } from './parkCarving.ts'
import { noise } from '../../geometry/numbers.ts'
import { rain, wear } from './wear.ts'
import {
  awnings,
  bay,
  bays,
  deckLevel,
  gate,
  stage,
  stages,
  highUntil,
  isTower,
  pitch,
  post,
  tower,
} from './parkPlan.ts'

// The plaster front of the amusement park, one bay at a time, in the frame of parkPlan.ts. Each
// form stands on the deck with its middle on x 0, and src/places/cours/index.ts sets its copies in a row.
const wall = 0xf0eadc
const board = 0x9a9384
type P = [number, number]
const ring = (x: number, y: number, rx: number, ry: number, n: number, from = 0, to = 2 * Math.PI) =>
  Array.from({ length: n + 1 }, (_, i): P => [
    x + rx * Math.cos(from + ((to - from) * i) / n),
    y + ry * Math.sin(from + ((to - from) * i) / n),
  ])

// The bowed cornice, open below, that ends in a flat scroll at each side.
function crown(f: Form, half: number, spring: number, top: number, n = 16) {
  const rise = top - spring
  const r = (half * half + rise * rise) / (2 * rise)
  const a = Math.asin(half / r)
  const p = (t: number, d = 0): P => {
    const q = a * (2 * t - 1)
    return [(r + d) * Math.sin(q), top - r + (r + d) * Math.cos(q)]
  }
  const [back, front] = [-0.35, 0.55]
  for (let i = 0; i < n; i++) {
    const [b, c] = [i / n, (i + 1) / n]
    const [u, v, l, m] = [p(b), p(c), p(b, -0.12), p(c, -0.12)]
    const normal = (t: number) => p(t, 1).map((q, k) => q - p(t)[k])
    f.use('plaster', ivory)
    f.quad([...u, front], [...v, front], [...v, back], [...u, back])
    // A lip along the edge, and the soffit behind it.
    f.quad([...l, front], [...m, front], [...v, front], [...u, front])
    const [e, g] = [normal(b), normal(c)].map(([x, y]) => [x * -0.06, y * -0.06])
    f.quad(
      [l[0] + e[0], l[1] + e[1], front - 0.09],
      [m[0] + g[0], m[1] + g[1], front - 0.09],
      [...m, front],
      [...l, front],
    )
    f.use('plaster', shade)
    f.quad(
      [l[0] + e[0], l[1] + e[1], 0],
      [m[0] + g[0], m[1] + g[1], 0],
      [m[0] + g[0], m[1] + g[1], front - 0.09],
      [l[0] + e[0], l[1] + e[1], front - 0.09],
    )
    f.quad([...m, back], [...l, back], [...u, back], [...v, back])
  }
}
function scroll(f: Form, x: number, y: number, side: number) {
  f.at(x, y, 0, 0, () => {
    f.use('plaster', ivory)
    const eye = ring(-0.02 * side, 0, 0.2, 0.065, 14)
    f.slab(ring(0, 0, 0.47, 0.19, 22).slice(1), 0.05, 0.47, [eye.slice(1)])
    strokes(f, ring(0, 0, 0.41, 0.145, 22), 0.525, 0.05, 0.03)
    f.use('plaster', dark)
    const p = eye.slice(1).map(([a, b]): XYZ => [a, b, 0.36])
    for (let i = 1; i < p.length - 1; i++) f.tri(p[0], p[i], p[i + 1])
  })
}
function pilaster(
  f: Form,
  x: number,
  foot: number,
  cap: number,
  marks: [number, number, number] | undefined,
  reach = cap + 0.4,
) {
  f.use('plaster', ivory)
  f.box(x, foot, -0.07, bay.wide, cap - foot, 0.46, 0.012)
  f.box(x, cap, 0.02, bay.wide + 0.25, 0.07, 0.62, 0.012)
  f.box(x, cap + 0.07, 0, bay.wide + 0.12, reach - cap - 0.07, 0.54, 0.012)
  f.use('plaster', shade)
  for (const s of [-1, 1])
    f.box(x + s * (bay.wide / 2 - 0.07), foot, 0.16, 0.02, cap - foot - 0.1, 0.012)
  if (!marks) return
  f.use('plaster', dark)
  const [from, step, count] = marks
  for (let i = 0; i < count; i++)
    f.quad(
      [x - 0.022, from + i * step, 0.168],
      [x + 0.022, from + i * step, 0.168],
      [x + 0.022, from + i * step + 0.36, 0.168],
      [x - 0.022, from + i * step + 0.36, 0.168],
    )
}
// The arched field of the pierced panel in a wall whose top follows the crown.
const field = (foot: number, edge: number, top: number): P[] => [
  [-1.34, foot],
  [1.34, foot],
  ...ring(0, edge, 1.34, top - edge, 14, 0, Math.PI),
]
function slots(f: Form, lift: number) {
  f.use('plaster', dark)
  for (const [x, y, lean] of [
    [-1.13, 6.9, 0.17],
    [-0.59, 6.985, 0.06],
    [-0.02, 7.01, 0],
    [0.55, 6.985, -0.06],
    [1.1, 6.91, -0.15],
  ]) {
    const p = (u: number, v: number): XYZ => [x + u - v * lean, y + lift + v + u * lean, 0.006]
    f.quad(p(-0.17, -0.036), p(0.17, -0.036), p(0.17, 0.036), p(-0.17, 0.036))
  }
}
function comb(f: Form, half: number, y: number) {
  f.use('plaster', shade)
  for (let x = -half + 0.05; x < half; x += 0.075) f.box(x, y, 0.012, 0.035, 0.12, 0.024)
}
// Black inside, a hand's breadth behind the plaster.
function night(f: Form, line: P[], z: number, tone = 0x5d5449) {
  f.use('plaster', tone)
  f.slab(line, z, 0)
}
const under = (half: number, spring: number, top: number, x: number) => {
  const rise = top - spring
  const r = (half * half + rise * rise) / (2 * rise)
  return top - r + Math.sqrt(r * r - x * x)
}

export function parkBay(seed = 0, fine = true) {
  const f = new Form(61)
  const inner = bay.pilaster - bay.wide / 2
  const head = Array.from({ length: 15 }, (_, i): P => {
    const x = 2.45 - (i / 14) * 4.9
    return [x, under(bay.half, bay.spring, bay.crown, x) - 0.1]
  })
  f.use('plaster', wall)
  f.slab(
    [
      [-inner - 0.1, bay.shop],
      [inner + 0.1, bay.shop],
      [inner + 0.1, 6.6],
      [2.45, 6.6],
      ...head,
      [-2.45, 6.6],
      [-inner - 0.1, 6.6],
    ],
    -0.2,
    0.2,
    [field(5.25, 6.76, 6.87)],
    true,
  )
  night(f, field(5.2, 6.8, 6.9), -0.19)
  slots(f, 0)
  comb(f, inner, bay.shop + 0.02)
  for (const s of [-1, 1]) {
    pilaster(f, s * bay.pilaster, -0.02, bay.cap, [3.68, 0.53, 5])
    scroll(f, s * 2.05, 6.97, s)
  }
  crown(f, bay.half, bay.spring, bay.crown)
  wear(f, 'plaster', fine ? 0.34 : 1, rain(seed, [6.75, 5.1, bay.shop]))
  return f
}
export function parkCarving(fine: boolean) {
  const f = new Form(62)
  f.at(0, 5.25, 0, 0, () => basket(f, fine))
  f.at(0, 5.19, 0, 0, () => drop(f, fine))
  return f
}

// The low bay between two tall ones, with its blind niche. Its middle is on x 0.
const gap = pitch / 2 - bay.pilaster - bay.wide / 2 + 0.03
export function parkNiche(high: boolean, seed = 0, fine = true) {
  const f = new Form(63)
  const y = 4.62
  f.use('plaster', wall)
  const top: P[] = high
    ? [
        [gap, 6.95],
        [-gap, 6.95],
      ]
    : [[gap, y + 0.1], ...ring(0, y + 0.1, gap, 1.16, 18, 0, Math.PI), [-gap, y + 0.1]]
  f.slab([[-gap, bay.door], [gap, bay.door], ...top], -0.24, 0.2, [], true)
  if (high) {
    f.use('plaster', ivory)
    f.box(0, 6.95, -0.14, 2 * gap, 0.05, 0.28, 0.01)
  } else {
    f.use('plaster', ivory)
    strokes(f, ring(0, y + 0.1, gap - 0.06, 1.12, 18, 0.12, Math.PI - 0.12), -0.01, 0.1, 0.1)
  }
  // The smooth field of the niche stands a little proud.
  const arch: P[] = [
    [-0.58, 3.5],
    [0.58, 3.5],
    [0.58, 4.72],
    ...ring(0, 4.72, 0.58, 0.6, 14, 0, Math.PI),
    [-0.58, 4.72],
  ]
  f.use('plaster', ivory)
  f.slab(arch, -0.05, 0.04)
  f.use('plaster', dark)
  const mark = (a: P, b: P, w: number) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
    const l = Math.hypot(dx, dy)
    const [u, v] = [(-dy / l) * w * 0.5, (dx / l) * w * 0.5]
    f.quad(
      [a[0] - u, a[1] - v, 0.002],
      [b[0] - u, b[1] - v, 0.002],
      [b[0] + u, b[1] + v, 0.002],
      [a[0] + u, a[1] + v, 0.002],
    )
  }
  const arcMark = (r: number, ry: number, base: number, from: number, to: number, w: number) => {
    const p = ring(0, base, r, ry, 3, from, to)
    for (let i = 1; i < p.length; i++) mark(p[i - 1], p[i], w)
  }
  for (let i = 0; i < 5; i++)
    arcMark(1.08, 1.05, y, Math.PI * (0.13 + i * 0.163), Math.PI * (0.13 + i * 0.163 + 0.09), 0.055)
  for (let i = 0; i < 3; i++)
    arcMark(0.6, 0.62, 4.72, Math.PI * (0.18 + i * 0.255), Math.PI * (0.18 + i * 0.255 + 0.13), 0.045)
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) mark([s * 0.6, 3.58 + i * 0.3], [s * 0.6, 3.78 + i * 0.3], 0.04)
  f.at(0, 3.42, -0.03, 0, () => bunch(f, fine))
  wear(f, 'plaster', fine ? 0.3 : 1, rain(seed + 5, [high ? 6.95 : 5.7, 3.4]))
  return f
}

// A wide tower in the place of a bay. The frame of its boarding stands behind.
export function parkTower(fine = true) {
  const f = new Form(64)
  const { half, foot, waist, spring, crown: top, panel, ledge } = tower
  const flare = (s: number): P[] =>
    Array.from({ length: 9 }, (_, i): P => {
      const t = i / 8
      return [s * (half + (foot - half) * (1 - t) ** 2.1), 6.6 + (waist - 6.6) * t]
    })
  const inner = bay.pilaster - bay.wide / 2
  const head = Array.from({ length: 13 }, (_, i): P => {
    const x = half - (i / 12) * 2 * half
    return [x, under(half + 0.25, spring, top, x) - 0.1]
  })
  f.use('plaster', wall)
  const upper: P[] = [
    [-1.34, ledge + 0.06],
    [1.34, ledge + 0.06],
    ...ring(0, panel - 0.11, 1.34, 0.11, 14, 0, Math.PI),
  ]
  f.slab(
    [
      [-inner - 0.1, bay.shop],
      [inner + 0.1, bay.shop],
      [inner + 0.1, 5],
      [half, 5],
      ...flare(1),
      ...head,
      ...flare(-1).reverse(),
      [-half, 5],
      [-inner - 0.1, 5],
    ],
    -0.2,
    0.2,
    [upper],
    true,
  )
  night(f, upper, -0.19)
  slots(f, panel - 6.87)
  f.use('plaster', dark)
  for (let i = 0; i < 5; i++) f.box(-0.95 + i * 0.47, 5.86, 0, 0.27, 0.09, 0.012)
  for (const s of [-1, 1]) f.box(s * 0.72, 4.62, 0, 0.3, 0.08, 0.012)
  comb(f, inner, bay.shop + 0.02)
  for (const s of [-1, 1]) {
    pilaster(f, s * bay.pilaster, -0.02, spring - 0.45, undefined, spring - 0.02)
    scroll(f, s * (half - 0.35), spring - 0.02, s)
    // Its frame of timber, boarded at the top.
  }
  crown(f, half + 0.25, spring, top)
  frame(f, half - 0.15, 8.1, spring - 0.15, 2.2)
  wear(f, 'plaster', fine ? 0.34 : 1, rain(9, [spring, 5.86, bay.shop]))
  return f
}
export function parkTowerCarving(fine: boolean) {
  const f = new Form(65)
  f.at(0, panelFoot, 0, 0, () => basket(f, fine))
  // The foot of the taller field, a second fan below the first.
  f.at(0, tower.ledge + 0.06, 0, 0, () => {
    f.use('plaster', ivory)
    f.box(0, panelFoot - tower.ledge - 0.12, -0.06, 2.68, 0.07, 0.08)
    const h = panelFoot - tower.ledge - 0.12
    for (let i = 0; i < 15; i++) {
      const x = -1.26 + i * 0.18
      f.bar([x * 0.86, 0, -0.06], [x, h, -0.06], 0.05, 0.05)
    }
    for (const y of [0.3, 0.62])
      strokes(
        f,
        ring(0, -2.6, 2.95 + y, 2.6 + y, fine ? 18 : 8, 1.17, Math.PI - 1.17),
        -0.055,
        0.06,
        0.06,
      )
  })
  f.at(0, tower.ledge, 0, 0, () => drop(f, fine))
  return f
}
const panelFoot = tower.panel - 1.62

// Weathered boards round a frame of posts, behind a plaster head.
function frame(f: Form, half: number, foot: number, top: number, deep: number) {
  f.use('wood', board)
  for (const x of [-half, half]) for (const z of [-0.32, -deep]) f.box(x, 0, z, 0.16, top, 0.16)
  const n = Math.round((deep - 0.3) / 0.19)
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      f.use('wood', board, f.vary(0.13))
      f.box(
        s * (half + 0.09),
        foot,
        -0.36 - (i + 0.5) * ((deep - 0.3) / n),
        0.03,
        top - foot,
        (deep - 0.3) / n - 0.008,
      )
    }
  const m = Math.round((2 * half) / 0.19)
  for (let i = 0; i < m; i++) {
    f.use('wood', board, f.vary(0.13))
    f.box(
      -half + ((i + 0.5) * 2 * half) / m,
      foot,
      -deep - 0.1,
      (2 * half) / m - 0.008,
      top - foot,
      0.03,
    )
  }
  f.use('wood', board, 0.8)
  f.box(0, top, -deep / 2 - 0.2, 2 * half + 0.24, 0.05, deep + 0.05)
  for (const s of [-1, 1]) {
    f.bar([s * half, foot - 1.6, -0.35], [s * half, foot, -deep], 0.11)
    f.bar([s * half, 1, -deep], [s * half, foot - 0.4, -0.35], 0.11)
  }
  f.bar([-half, foot - 1.6, -deep], [half, foot, -deep], 0.11)
}

// A slender head over a low bay, with a round eye and rays below it.
export function parkPost() {
  const f = new Form(66)
  const { half, spring, crown: top, eye } = post
  const head = Array.from({ length: 11 }, (_, i): P => {
    const x = half - (i / 10) * 2 * half
    return [x, under(half + 0.3, spring, top, x) - 0.1]
  })
  f.use('plaster', wall)
  f.slab([[-half, 5.5], [half, 5.5], ...head], -0.3, 0.2, [ring(0, eye, 0.37, 0.4, 22).slice(1)], true)
  night(f, ring(0, eye, 0.4, 0.43, 16).slice(1), -0.29, dark)
  crown(f, half + 0.3, spring, top, 12)
  f.use('plaster', ivory)
  strokes(f, ring(0, eye, 0.41, 0.44, 22), -0.09, 0.06, 0.05)
  for (let i = 0; i < 17; i++) {
    const a = Math.PI * (1.08 + (i / 16) * 0.84)
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const far = i % 2 ? 1.22 : 1.36
    const q = Math.min(far, 0.98 / Math.max(0.001, Math.abs(c)))
    f.bar([0.52 * c, eye + 0.55 * s, -0.1], [q * c, eye + q * 1.05 * s, -0.1], 0.045, 0.05)
  }
  // Sprigs beside the eye and over it. The plates show their places, not their leaves.
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const y = eye - 0.1 + i * 0.27
      strokes(
        f,
        [
          [s * 0.56, y],
          [s * 0.72, y + 0.11],
          [s * 0.96, y + 0.13],
        ],
        -0.1,
        0.05,
      )
    }
  frame(f, half - 0.12, 6.9, spring - 0.15, 2)
  wear(f, 'plaster', 0.34, rain(12, [spring, eye - 0.4], 5.4))
  return f
}

// The gateway over the road from the bridge. The sides of its towers are boarded only at the top.
export function parkGate() {
  const f = new Form(72)
  const { half, spring, crown: top, eye, deep, sides, opening } = gate
  const ground = -deckLevel - 0.1
  const [start, end] = [gate.top[0][0], gate.towers[1] + half + 0.45]
  f.use('plaster', wall)
  // East of the station the wall ends in a slanting bracket.
  const over = gate.top.map(([x, y]): P => [x, y]).reverse()
  f.slab(
    [
      [start, 1.95],
      [start + 2, gate.foot],
      [opening.l, gate.foot],
      [opening.l, opening.y],
      [opening.r, opening.y],
      [opening.r, ground],
      [end, ground],
      [end, 8.15],
      ...over,
    ],
    -0.28,
    0.24,
    [],
    true,
  )
  f.use('plaster', ivory)
  for (let i = 1; i < gate.top.length; i++) {
    const [[a, b], [c, d]] = [gate.top[i - 1], gate.top[i]]
    f.bar([a, b + 0.03, -0.16], [c, d + 0.03, -0.16], 0.09, 0.34)
  }
  // Reveals of the opening, and the timber that carries the wall towards the station.
  for (const x of [opening.l, opening.r])
    f.box(x, x < -60 ? gate.foot : ground, -0.24, 0.2, opening.y - (x < -60 ? gate.foot : ground), 0.5)
  f.box((opening.l + opening.r) / 2, opening.y - 0.05, -0.24, opening.r - opening.l + 0.2, 0.2, 0.5)
  // The bracket at the end hangs free over the wall of the street.
  for (let x: number = opening.l; x >= start + 4; x -= pitch / 2) {
    f.use('wood', board, f.vary(0.08))
    f.box(x, ground, -0.22, 0.24, gate.foot - ground + 0.3, 0.24, 0.01)
    f.bar([x, 1.2, -0.3], [x, ground, -1.6], 0.12)
  }
  f.use('wood', board, 0.85)
  f.box((start + opening.l) / 2, gate.foot - 0.04, -0.22, opening.l - start, 0.2, 0.26)
  for (const x of gate.towers)
    f.at(x, 0, 0, 0, () => {
      const head = Array.from({ length: 13 }, (_, i): P => {
        const a = half - (i / 12) * 2 * half
        return [a, under(half + 0.32, spring, top, a) - 0.1]
      })
      f.use('plaster', wall)
      f.slab(
        [[-half, 7], [half, 7], ...head],
        -0.265,
        0.24,
        [ring(0, eye, 0.42, 0.46, 24).slice(1)],
        true,
      )
      night(f, ring(0, eye, 0.45, 0.49, 16).slice(1), -0.27, dark)
      crown(f, half + 0.32, spring, top, 16)
      f.use('plaster', ivory)
      strokes(f, ring(0, eye, 0.46, 0.5, 24), -0.02, 0.07, 0.05)
      f.use('plaster', wall)
      for (const s of [-1, 1])
        f.box(s * (half - 0.05), sides, -deep / 2 - 0.1, 0.1, spring - sides, deep, 0.01)
      f.box(0, sides, -deep - 0.05, 2 * half, spring - sides, 0.08)
      frame(f, half - 0.18, sides, spring - 0.15, deep)
    })
  weather(f, [start, end], ground)
  landingStages(f)
  return f
}
// The top of the wall of the gateway at `x`.
const wallTop = (x: number) => {
  const i = Math.max(
    1,
    gate.top.findIndex(([a]) => a >= x),
  )
  const [[a, b], [c, d]] = [gate.top[i - 1], gate.top[i]]
  return b + (d - b) * Math.min(1, Math.max(0, (x - a) / (c - a)))
}
// The gateway is of the same plaster as the hill behind it, skimmed on in sheets (A48037S). It turns
// its back to the sun all day, so only its hollows, seams and stains tell it from a cut-out. No
// photograph shows them here: they repeat what the hill and the bays show, and are inferred.
const sheet = { wide: 2.3, high: 2.05 }
function weather(f: Form, [start, end]: [number, number], ground: number) {
  const { half, spring, eye, opening } = gate
  const tower = (x: number) => gate.towers.find((t) => Math.abs(x - t) < half + 0.4)
  const wet = rain(21, [], ground)
  wear(f, 'plaster', 0.44, (x, y, z, up) => {
    const over = tower(x) !== undefined && y > 7
    const drop = (from: number, long: number) => (y < from + 0.03 ? Math.exp((y - from) / long) : 0)
    const under = Math.max(drop(over ? spring : wallTop(x), 1.7), over ? 0.8 * drop(eye - 0.45, 1.2) : 0)
    const runs = under * noise(x * 3.7 + z + 3, y * 0.14) ** 1.8
    const own = noise(
      Math.floor((x - start) / sheet.wide) * 5.3,
      Math.floor((y - ground) / sheet.high) * 7.1,
    )
    // Splashes and soot at the foot of the wall, and along the edge over the road.
    const low = y < ground + 1.3 ? 0.14 * (1 - (y - ground) / 1.3) * noise(x * 2.6, y) : 0
    return 0.07 + wet(x, y, z, up) - 0.34 * runs - 0.05 * own - low
  })
  // Hollows and swellings of a hand's breadth, as slopes only: the wall itself stays straight.
  const swell = (x: number, y: number) =>
    0.075 * (0.65 * noise(x * 1.5 + 2, y * 0.42) + 0.35 * noise(x * 3.4, y * 1.2 + 6))
  const part = f.parts.get('plaster')!
  for (let i = 0; i < part.count; i++) {
    const [x, y, z] = part.p.subarray(3 * i, 3 * i + 3)
    if (part.n[3 * i + 2] < 0.99 || Math.abs(z + 0.034) > 0.03) continue
    const n = new Vector3(
      (swell(x - 0.05, y) - swell(x + 0.05, y)) / 0.1,
      (swell(x, y - 0.05) - swell(x, y + 0.05)) / 0.1,
      1,
    ).normalize()
    part.n.set([n.x, n.y, n.z], 3 * i)
  }
  // Seams between the sheets, filled by hand and opened again by the weather.
  const wide = (x: number, y: number) => 0.004 + 0.014 * noise(x * 1.7, y * 1.3 + 8)
  const face = (x: number, y: number) => {
    const t = tower(x)
    if (y > wallTop(x) - 0.1)
      return (
        t !== undefined &&
        Math.abs(x - t) < half - 0.03 &&
        y < spring - 0.1 &&
        Math.hypot(x - t, y - eye) > 0.62
      )
    return (
      x > start + 2 &&
      x < end - 0.05 &&
      (x > opening.r + 0.15 || (y > gate.foot + 0.2 && (x < opening.l - 0.15 || y > opening.y + 0.2)))
    )
  }
  const seam = (at: (t: number) => P, long: number) => {
    const n = Math.ceil(long / 0.32)
    for (let i = 0; i < n; i++) {
      const [a, b] = [at((i / n) * long), at(((i + 1) / n) * long)]
      if (!face(...a) || !face(...b) || noise(a[0] * 0.9 + 4, a[1] * 0.9) < 0.3) continue
      const flat = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1])
      const [u, v] = [wide(...a), wide(...b)]
      f.use('plaster', wall, 0.66)
      if (flat)
        f.quad(
          [a[0], a[1] - u, seamAt(a[0])],
          [b[0], b[1] - v, seamAt(b[0])],
          [b[0], b[1] + v, seamAt(b[0])],
          [a[0], a[1] + u, seamAt(a[0])],
        )
      else
        f.quad(
          [a[0] - u, a[1], seamAt(a[0])],
          [a[0] + u, a[1], seamAt(a[0])],
          [b[0] + v, b[1], seamAt(b[0])],
          [b[0] - v, b[1], seamAt(b[0])],
        )
    }
  }
  // The towers stand 1.5 cm proud of the wall.
  const seamAt = (x: number) => (tower(x) === undefined ? -0.037 : -0.022)
  const shake = (t: number, k: number) => 0.03 * (noise(t * 1.1, k * 3.3) - 0.5)
  for (let x = start + sheet.wide, k = 1; x < end; x += sheet.wide, k++)
    seam((t) => [x + shake(t, k), ground + t], spring - ground)
  for (let y = ground + sheet.high, k = 40; y < spring; y += sheet.high, k++)
    seam((t) => [start + t, y + shake(t, k)], end - start)
}
// Flat roofs on thin posts over floating decks. The posts, their spacing and the rail are inferred.
function landingStages(f: Form) {
  const { water, deck: top, roof } = stage
  for (const { l, r, near, far, tone } of stages) {
    const [mid, long] = [(l + r) / 2, r - l]
    f.use('wood', 0x4a4540)
    f.box(mid, water - 0.5, (near + far) / 2, long + 0.7, top - water + 0.42, far - near + 0.7, 0.03)
    for (let x = l - 0.2; x < r + 0.2; x += 0.24) {
      f.use('wood', 0xa89c86, f.vary(0.12))
      f.box(x + 0.12, top - 0.08, (near + far) / 2, 0.225, 0.08, far - near + 0.7, 0.006)
    }
    const n = 5
    f.use('wood', 0xd6cfbf)
    for (let i = 0; i <= n; i++)
      for (const z of [near + 0.15, far - 0.15]) {
        const x = l + 0.15 + ((long - 0.3) * i) / n
        f.box(x, top, z, 0.13, roof - top, 0.13, 0.012)
        if (i < n) f.bar([x, roof - 0.55, z], [x + 0.55, roof - 0.05, z], 0.07)
        if (i) f.bar([x, roof - 0.55, z], [x - 0.55, roof - 0.05, z], 0.07)
      }
    f.box(mid, roof - 0.02, near + 0.15, long, 0.14, 0.1)
    f.box(mid, roof - 0.02, far - 0.15, long, 0.14, 0.1)
    for (let i = 0; i <= n; i++)
      f.box(l + 0.15 + ((long - 0.3) * i) / n, roof - 0.02, (near + far) / 2, 0.1, 0.12, far - near)
    // Boards under tarred cloth in sheets, whose seams show from above.
    f.use('wood', 0x9b907c)
    f.box(mid, roof + 0.1, (near + far) / 2, long + 0.5, 0.05, far - near + 0.5)
    f.use('roughcast', tone)
    f.box(mid, roof + 0.15, (near + far) / 2, long + 0.56, 0.05, far - near + 0.56, 0.01)
    f.use('roughcast', tone, 0.84)
    for (let i = 1; i < n; i++)
      f.box(l + (long * i) / n, roof + 0.2, (near + far) / 2, 0.09, 0.02, far - near + 0.5)
    // Rail on the side of the bank and at both ends.
    f.use('wood', 0xd6cfbf)
    for (const y of [0.5, 0.95]) {
      f.box(mid, top + y, near - 0.05, long, 0.06, 0.05)
      for (const x of [l, r]) f.box(x, top + y, (near + far) / 2 - 0.6, 0.05, 0.06, far - near - 1.4)
    }
  }
}

export function parkLace(fine: boolean) {
  const f = new Form(67)
  f.at(0, -1.4, 0, 0, () => lace(f, fine))
  return f
}

// What stands in the openings, bay by bay, and the awnings of the first ones. From bay 9 on the
// plates only show which openings are dark and which are boarded; the rest continues in turn. All
// shops are shut.
type Shut = 'boards' | 'grey' | 'tan' | 'dark'
const upperShut: Record<number, Shut> = {
  1: 'grey',
  2: 'dark',
  3: 'dark',
  4: 'dark',
  5: 'boards',
  6: 'boards',
  7: 'grey',
  8: 'dark',
  9: 'grey',
  10: 'boards',
  11: 'dark',
  12: 'boards',
  13: 'grey',
  14: 'dark',
}
const lowerShut: Record<number, Shut> = {
  1: 'boards',
  2: 'tan',
  3: 'boards',
  4: 'boards',
  5: 'boards',
  6: 'boards',
  7: 'grey',
  8: 'boards',
  9: 'grey',
  10: 'boards',
  11: 'boards',
  12: 'dark',
  13: 'boards',
  14: 'boards',
}
const doorShut: Record<number, Shut> = {
  1: 'grey',
  2: 'boards',
  3: 'boards',
  4: 'tan',
  5: 'grey',
  6: 'grey',
  7: 'grey',
  8: 'dark',
  9: 'dark',
}
const tones: Record<Shut, number> = { boards: 0xd9d1bf, grey: 0x9d9789, tan: 0xa58a62, dark: 0x3f3831 }
function shut(f: Form, l: number, r: number, b: number, t: number, kind: Shut) {
  const n = Math.max(2, Math.round((r - l) / 0.2))
  const w = (r - l) / n
  for (let i = 0; i < n; i++) {
    f.use('wood', tones[kind], f.vary(0.07))
    f.box(l + (i + 0.5) * w, b, -0.27, w - 0.006, t - b, 0.04)
  }
  // Reveals close the gap to the plaster.
  f.use('plaster', shade)
  f.quad([l, t, -0.25], [r, t, -0.25], [r, t, 0], [l, t, 0])
}
export function parkShops() {
  const f = new Form(68)
  const inner = bay.pilaster - bay.wide / 2
  for (const k of bays) {
    const x = k * pitch
    const under = k <= 0
    const q = ((((k - 9) % 6) + 6) % 6) + 9
    const upper = upperShut[k] ?? upperShut[q]
    const lower = lowerShut[k] ?? lowerShut[q]
    if (under) house(f, x, inner)
    else {
      shut(f, x - inner, x + inner, 0, 2.34, lower)
      shut(f, x - inner, x + inner, 2.42, bay.shop, upper)
      f.use('plaster', ivory)
      f.box(x, 2.32, -0.17, 2 * inner, 0.12, 0.16, 0.01)
      if (k === 2 || k === 7 || k === 12) door(f, x - 0.3, tones[lower])
      if (k === 4) door(f, x - inner + 0.45, 0x6f4a34)
    }
    const y = x + pitch / 2
    const way = doorShut[k] ?? doorShut[(k % 9) + 1]
    f.use('plaster', ivory)
    for (const s of [-1, 1]) f.box(y + s * (gap - 0.12), 0, -0.13, 0.26, bay.door, 0.24, 0.01)
    if (k < 1) panes(f, y - gap + 0.24, y + gap - 0.24, 2)
    else shut(f, y - gap + 0.24, y + gap - 0.24, 0, bay.door, way)
    // Tall bays and towers carry a stone foot.
    if (isTower(k) && k > 0) zigzag(f, x, inner)
  }
  // Behind the first crowns a white wall closes the foot of the great hill, a step lower at its end.
  f.use('plaster', ivory)
  f.box(-32.2, 6.5, -0.36, 34, 1.65, 0.1)
  f.box(-13.1, 6.5, -0.36, 4.2, 1.3, 0.1)
  cloth(f)
  backs(f)
  return f
}
function door(f: Form, x: number, colour: number) {
  f.use('wood', colour, 0.82)
  for (const s of [-1, 1]) {
    f.box(x + s * 0.44, 0.03, -0.24, 0.84, 2.2, 0.05, 0.006)
    for (const [y, h] of [
      [0.15, 0.75],
      [1.05, 1.05],
    ])
      f.box(x + s * 0.44, y, -0.21, 0.6, h, 0.03, 0.01)
  }
}
// The pelmet cut in points on the front of a tower.
function zigzag(f: Form, x: number, inner: number) {
  f.use('leaf', 0xd8d0be)
  const n = 6
  const w = (2 * inner) / n
  for (let i = 0; i < n; i++) {
    const l = x - inner + i * w
    f.quad([l, 2.62, 0.02], [l + w, 2.62, 0.02], [l + w, bay.shop, 0.0], [l, bay.shop, 0.0])
    f.tri([l, 2.62, 0.02], [l + w / 2, 2.36, 0.02], [l + w, 2.62, 0.02])
  }
}
// Under the awnings: glazed doors between plain piers.
function house(f: Form, x: number, inner: number) {
  f.use('plaster', wall)
  f.box(x, 2.3, -0.2, 2 * inner, bay.shop - 2.3, 0.2)
  for (const s of [-1, 1]) f.box(x + s * (inner - 0.3), 0, -0.2, 0.62, 2.32, 0.2, 0.01)
  panes(f, x - inner + 0.6, x + inner - 0.6, 4)
}
// Glazed leaves over a panel, side by side.
function panes(f: Form, l: number, r: number, n: number) {
  const w = (r - l) / n
  for (let i = 0; i < n; i++) {
    const a = l + i * w
    f.use('wood', 0x43382e)
    f.box(a + w / 2, 0.02, -0.25, w - 0.01, 0.75, 0.05, 0.006)
    for (const e of [0.04, w - 0.04]) f.box(a + e, 0.77, -0.25, 0.07, 1.52, 0.05, 0.006)
    for (const y of [1.25, 1.75, 2.24]) f.box(a + w / 2, y, -0.25, w - 0.1, 0.05, 0.045)
    f.use('plaster', 0x1d1f20)
    f.quad([a, 0.75, -0.275], [a + w, 0.75, -0.275], [a + w, 2.3, -0.275], [a, 2.3, -0.275])
  }
}
// Striped awnings on their rods, one breadth beside the next.
function cloth(f: Form) {
  const w = (awnings.to - awnings.from) / awnings.count
  const n = 5
  for (let a = 0; a < awnings.count; a++) {
    const [l, r] = [awnings.from + a * w + 0.06, awnings.from + (a + 1) * w - 0.12]
    // The outer edge hangs a little to the west, as on the plates.
    const p = (x: number, t: number, drop = 0): XYZ => [
      x,
      3.55 - 1.45 * t - 0.12 * Math.sin(Math.PI * t) - drop,
      0.17 + 2.35 * t,
    ]
    const strips = Math.round((r - l) / 0.11)
    for (let i = 0; i < strips; i++) {
      f.use('weave', i % 2 ? 0xdcc497 : 0xb39b70)
      const [x, X] = [l + ((r - l) * i) / strips, l + ((r - l) * (i + 1)) / strips]
      for (let j = 0; j < n; j++) {
        f.quad(p(x, (j + 1) / n), p(X, (j + 1) / n), p(X, j / n), p(x, j / n))
        f.quad(
          p(X, (j + 1) / n, 0.008),
          p(x, (j + 1) / n, 0.008),
          p(x, j / n, 0.008),
          p(X, j / n, 0.008),
        )
      }
    }
    f.use('wood', 0x6d6254)
    f.bar(p(l - 0.04, 1), p(r + 0.04, 1), 0.045)
    for (const x of [l + 0.05, r - 0.05]) f.bar([x, 1.7, 0.05], p(x, 1), 0.03)
  }
}
// Behind the plaster: plain boards on a frame. Nobody photographed them, so this is inferred.
function backs(f: Form) {
  const from = gate.towers[1] + gate.half
  const to = bays[bays.length - 1] * pitch + pitch / 2
  const n = Math.round((to - from) / 0.24)
  for (let i = 0; i < n; i++) {
    f.use('wood', board, f.vary(0.1))
    const x = from + ((i + 0.5) * (to - from)) / n
    // Boards close the low bays as high as their plaster, and the tall ones up to the cornice.
    const u = (((x + pitch / 2) % pitch) + pitch) % pitch
    const low = Math.abs(u - pitch / 2) > 2.42 && x > highUntil * pitch + 4
    const [w, h] = [(to - from) / n - 0.006, low ? 4.7 : 6.85]
    f.quad(
      [x + w / 2, -0.4, -0.42],
      [x - w / 2, -0.4, -0.42],
      [x - w / 2, h, -0.42],
      [x + w / 2, h, -0.42],
    )
  }
  for (const k of bays)
    for (const s of [-1, 1]) {
      const x = k * pitch + s * 2.1
      f.use('wood', board, 0.85)
      f.box(x, -0.4, -0.5, 0.15, 7.3, 0.15)
      f.bar([x, 5.2, -0.55], [x, -0.4, -1.65], 0.12)
    }
  for (const y of [0.3, 2.4, 4.6]) {
    f.use('wood', board, 0.85)
    for (const k of bays) f.box(k * pitch, y, -0.47, pitch, 0.12, 0.09)
  }
}
