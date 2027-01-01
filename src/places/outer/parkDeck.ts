import { Form, type XYZ } from '../cours/form.ts'
import { Color } from 'three'
import { noise } from '../../geometry/numbers.ts'
import { strokes } from './parkCarving.ts'
import { deck, landings, quay, stair } from './parkPlan.ts'

// The deck before the front, its rail, the iron under it, the stairs and the low quay. A48036S,
// A48037S and A73796X show them from the bridge, A-144_0048 the whole length.
const white = 0xddd5c4
const plank = 0x9c9484
const iron = 0x4b4640
const stone = 0xc9c1b0
// The stairs are painted a grey green in both photographs.
const green = 0x8d9384
const pickets = 0.49
const rubbleTones = [0xd8ccb6, 0xb6aa94, 0xe2d8c4, 0xc4b8a2, 0xd2c5ae, 0xafa38c, 0x8a806e]
export const every = 3.02
const edgeAt = (x: number) => (x < deck.step ? deck.near : deck.far)

export function parkDeck() {
  const f = new Form(69)
  boards(f)
  // The rail, open where the stairs go down.
  rail(f, deck.start, deck.step, deck.near, false)
  let from: number = deck.step
  for (const { l, r } of landings) {
    rail(f, from, l, deck.far, true)
    landing(f, l, r)
    from = r
  }
  rail(f, from, deck.end, deck.far, true)
  f.at(deck.step, 0, deck.near, 90, () => rail(f, 0, deck.far - deck.near, 0, true, true))
  f.at(deck.end, 0, 0, -90, () => rail(f, -deck.far, 0, 0, true))
  trestles(f)
  lowQuay(f)
  return f
}

function boards(f: Form) {
  const w = 0.24
  for (let x = deck.start; x < deck.end; x += w) {
    f.use('wood', plank, f.vary(0.09))
    const z = edgeAt(x + w / 2)
    f.quad(
      [x + 0.004, 0, z + 0.06],
      [x + w - 0.004, 0, z + 0.06],
      [x + w - 0.004, 0, -0.3],
      [x + 0.004, 0, -0.3],
    )
  }
  // Its underside never saw paint, and smoke of the trains blackened it.
  f.use('wood', 0x3b352d)
  for (const [l, r, z] of [
    [deck.start, deck.step, deck.near],
    [deck.step, deck.end, deck.far],
  ]) {
    f.box((l + r) / 2, -0.24, z - 0.02, r - l, 0.225, 0.14)
    f.quad([l, -0.05, -0.3], [r, -0.05, -0.3], [r, -0.05, z], [l, -0.05, z])
  }
}

// Square posts, close together, under a broad hand rail. Before the first bays it is open to three dark rails,
// further on it is lined with boards.
function rail(f: Form, l: number, r: number, z: number, lined: boolean, turned = false) {
  const mid = (l + r) / 2
  f.use('wood', white)
  f.box(mid, deck.rail - 0.06, z + 0.03, r - l, 0.06, 0.2, 0.012)
  f.box(mid, 0.05, z, r - l, 0.07, 0.07)
  const n = Math.max(1, Math.round((r - l) / pickets))
  for (let i = 0; i <= n; i++) {
    f.use('wood', white, f.vary(0.05))
    f.box(l + ((r - l) * i) / n, -0.28, z + 0.045, 0.115, deck.rail + 0.22, 0.12, 0.008)
  }
  if (lined) {
    boarding(f, l, r, 0.1, deck.rail - 0.08, (x, y, o) => [x, y, z - 0.01 + o])
  } else if (!turned) {
    f.use('wood', 0x6b6458)
    for (const y of [0.3, 0.52, 0.74]) f.box(mid, y, z - 0.04, r - l, 0.045, 0.03)
    // A strip of wire mesh leans on it from inside.
    f.use('metal', 0x4d4a45)
    for (let x = l + 0.1; x < r; x += 0.17)
      f.quad(
        [x, 0.1, z - 0.07],
        [x + 0.008, 0.1, z - 0.07],
        [x + 0.008, 0.9, z - 0.07],
        [x, 0.9, z - 0.07],
      )
  }
}

// Upright boards side by side, a finger apart, each weathered in its own way and dark at the foot.
type Place = (along: number, y: number, out: number) => XYZ
function boarding(f: Form, l: number, r: number, foot: number, head: number, place: Place) {
  const base = new Color(white)
  const n = Math.max(1, Math.round((r - l) / 0.163))
  const w = (r - l) / n
  f.use('wood', white)
  for (let i = 0; i < n; i++) {
    const k = 0.68 + 0.28 * f.random()
    const stain = 0.5 + 0.3 * f.random()
    const tint = (q: number): XYZ => [base.r * q, base.g * q * 0.99, base.b * q * 0.96]
    const [a, b, y] = [l + i * w + 0.005, l + (i + 1) * w - 0.005, foot - 0.025 * f.random()]
    const mid = y + 0.12 + 0.2 * f.random()
    for (const [low, high, p, q] of [
      [y, mid, stain, k],
      [mid, head, k, k * 0.95],
    ])
      for (const s of [1, -1]) {
        const [c, d] = s > 0 ? [a, b] : [b, a]
        const at = [
          place(c, low, s * 0.012),
          place(d, low, s * 0.012),
          place(d, high, s * 0.012),
          place(c, high, s * 0.012),
        ]
        f.tri(at[0], at[1], at[2], undefined, undefined, [tint(p), tint(p), tint(q)])
        f.tri(at[0], at[2], at[3], undefined, undefined, [tint(p), tint(q), tint(q)])
      }
  }
}

// A platform outside the edge, with a flight down on either side of it.
function landing(f: Form, l: number, r: number) {
  const [a, b] = [deck.far, deck.far + stair.wide]
  const w = 0.24
  for (let x = l; x < r; x += w) {
    f.use('wood', plank, f.vary(0.09))
    f.quad([x + 0.004, 0, b], [x + w - 0.004, 0, b], [x + w - 0.004, 0, a], [x + 0.004, 0, a])
  }
  rail(f, l + 1.1, r - 1.1, b, true)
  f.use('wood', white, 0.92)
  f.box((l + r) / 2, -0.3, b, r - l, 0.24, 0.05)
  screen(f, l + 1.1, r - 1.1, b)
  // Timber legs and braces under it.
  f.use('wood', 0x6f675a)
  const legs = 5
  for (let i = 0; i < legs; i++) {
    const x = l + 0.6 + (i * (r - l - 1.2)) / (legs - 1)
    for (const z of [a + 0.15, b - 0.1]) f.box(x, quay.level, z, 0.16, -0.24 - quay.level, 0.16)
    if (i) {
      const o = l + 0.6 + ((i - 1) * (r - l - 1.2)) / (legs - 1)
      f.bar([o, quay.level + 0.4, b - 0.1], [x, -1.9, b - 0.1], 0.1, 0.05)
      f.bar([x, quay.level + 0.4, b - 0.05], [o, -1.9, b - 0.05], 0.1, 0.05)
    }
  }
  for (const s of [-1, 1]) flight(f, s < 0 ? l + 1.1 : r - 1.1, s, a, b)
}
// The timber under it, down to the quay (A73796X): a short skirt of boards, closed by a batten, and
// below it thin posts at uneven distances with short slats nailed across them.
function screen(f: Form, l: number, r: number, z: number) {
  const old = 0xa89d89
  boarding(f, l, r, -0.72, -0.28, (x, y, o) => [x, y, z + o])
  f.use('wood', old, 0.9)
  f.box((l + r) / 2, -0.78, z + 0.02, r - l, 0.1, 0.05)
  const posts = 8
  const gap = (r - l - 0.12) / (posts - 1)
  const at = Array.from(
    { length: posts },
    (_, i) => l + 0.06 + i * gap + (i % (posts - 1) ? 0.3 * gap * (f.random() - 0.5) : 0),
  )
  at.forEach((x, i) => {
    f.use('wood', old, 0.78 + 0.2 * f.random())
    f.box(x, quay.level, z - 0.07, i % (posts - 1) ? 0.075 : 0.115, -0.28 - quay.level, 0.08)
    if (i === posts - 1) return
    for (let y = -1.25 - 0.7 * f.random(); y > quay.level + 0.6; y -= 0.9 + 0.7 * f.random()) {
      f.use('wood', old, 0.92 + 0.2 * f.random())
      f.box((x + at[i + 1]) / 2, y, z + 0.0, at[i + 1] - x + 0.12, 0.13, 0.028)
    }
  })
}
function flight(f: Form, top: number, s: number, a: number, b: number) {
  const steps = 27
  const [run, rise] = [stair.run / steps, -quay.level / steps]
  for (let i = 0; i < steps; i++) {
    f.use('wood', plank, f.vary(0.08))
    f.box(
      top + s * (i + 0.5) * run,
      -(i + 1) * rise - 0.045,
      (a + b) / 2,
      run + 0.03,
      0.045,
      b - a - 0.12,
    )
  }
  const down = (t: number, up: number, z: number): XYZ => [
    top + s * t * stair.run,
    quay.level * t + up,
    z,
  ]
  for (const z of [a + 0.03, b - 0.03]) {
    f.use('wood', 0x7d766a)
    f.bar(down(0, -0.12, z), down(1, 0.03, z), 0.06, 0.3)
    f.use('wood', green)
    f.bar(down(0, 0.98, z), down(1, 0.98, z), 0.09, 0.06)
    f.use('wood', green, 0.88)
    f.bar(down(0, 0.52, z), down(1, 0.52, z), 0.03, 0.62)
    for (let i = 0; i <= 6; i++) {
      const p = down(i / 6, -0.1, z)
      f.box(p[0], p[1], z, 0.09, 1.1, 0.09, 0.008)
    }
  }
}

// Raking iron posts on stone feet, and a second row behind them, crossed.
function trestles(f: Form) {
  const y = quay.level
  for (const [l, r, head] of [
    [deck.start, deck.step, 3.05],
    [deck.step, deck.end, 5.6],
  ]) {
    f.use('metal', iron)
    f.box((l + r) / 2, -0.62, head - 0.1, r - l, 0.18, 0.1)
  }
  for (let x: number = deck.start + 1; x < deck.end; x += every)
    footing(f, x - (x < deck.step ? 0.35 : 0), y, x < deck.step ? 2.55 : 4.7)
  // The low fence of three rails before the first posts.
  f.use('wood', 0x6b655a)
  for (const h of [0.3, 0.62, 0.95])
    f.box((deck.start + quay.from) / 2, y + h, 2.2, quay.from - deck.start, 0.09, 0.045)
  for (let x = deck.start; x < quay.from; x += 1.6) f.box(x, y, 2.24, 0.1, 1.08, 0.1)
}
// One of them, on x 0. src/places/outer/park.ts sets one every 3.02 m. Under the wide deck two angle irons
// spread like a V from one foot, laced with crossed bars. A73796X shows the first ten of them.
export function parkStrut(near: boolean, fine: boolean) {
  const f = new Form(71)
  const under = -0.3
  const y = quay.level
  f.use('metal', iron)
  f.bar([0, under - 0.1, 2.15], [0, under - 0.1, near ? 3.05 : 5.6], 0.12, 0.2)
  if (near) {
    const post = fine ? lattice : (g: Form, a: XYZ, b: XYZ) => g.bar(a, b, 0.13, 0.07)
    post(f, [-0.35, y + 0.28, 2.55], [0, under, 3.05])
    // Crossed braces between one post and the next, against the bank.
    f.bar([-0.35, y + 0.4, 2.4], [every - 0.05, -0.7, 2.75], 0.06, 0.06)
    f.bar([0, -0.7, 2.7], [every - 0.35, y + 0.4, 2.45], 0.06, 0.06)
    return f
  }
  const legs = [
    [4.5, 2.75],
    [4.86, 5.5],
  ] as const
  const at = (side: 0 | 1, t: number): XYZ => [
    0,
    y + 0.25 + (under - y - 0.25) * t,
    legs[side][0] + (legs[side][1] - legs[side][0]) * t,
  ]
  // The outer leg was painted and catches the light.
  f.use('metal', 0x8b867a)
  f.bar(at(1, 0), at(1, 1), 0.11, 0.09)
  f.use('metal', 0x6d685f)
  f.bar(at(0, 0), at(0, 1), 0.1, 0.09)
  f.use('metal', iron)
  const stops = [0.16, 0.36, 0.62, 0.97]
  for (let i = 0; i < stops.length; i++) {
    f.bar(at(0, stops[i]), at(1, stops[i]), 0.05, 0.05)
    if (!i) continue
    f.bar(at(0, stops[i - 1]), at(1, stops[i]), 0.05, 0.04)
    f.bar(at(1, stops[i - 1]), at(0, stops[i]), 0.05, 0.04)
  }
  // A plate closes the foot. A long bar ties each to the next at half height.
  f.box(0, y + 0.02, 4.68, 0.12, 0.6, 0.4)
  f.bar([0, -2.4, at(1, 0.55)[2] + 0.06], [every, -2.4, at(1, 0.55)[2] + 0.06], 0.07, 0.05)
  if (fine) f.bar([0, under - 0.2, 5.5], [every, -2.4, at(1, 0.55)[2] + 0.06], 0.05, 0.04)
  return f
}
function lattice(f: Form, a: XYZ, b: XYZ) {
  for (const s of [-1, 1])
    f.bar([a[0] + s * 0.07, a[1], a[2]], [b[0] + s * 0.07, b[1], b[2]], 0.035, 0.07)
  const n = 14
  for (let i = 0; i < n; i++) {
    const p = (t: number, s: number): XYZ => [
      a[0] + (b[0] - a[0]) * t + s * 0.07,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
    ]
    f.bar(p(i / n, i % 2 ? 1 : -1), p((i + 1) / n, i % 2 ? -1 : 1), 0.02, 0.03)
  }
}

// Rough concrete poured round the foot of a post, wider below and never square.
function footing(f: Form, x: number, y: number, z: number) {
  f.use('roughcast', 0xbab1a0, f.vary(0.1))
  const ring = (r: number, h: number) =>
    Array.from({ length: 8 }, (_, i): XYZ => {
      const a = ((i + 0.5) / 8) * 2 * Math.PI
      const k = (r * (0.88 + 0.24 * f.random())) / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))
      return [x + k * Math.cos(a), y + h * (0.9 + 0.2 * f.random()), z - k * Math.sin(a)]
    })
  const [low, mid, top] = [ring(0.36, -0.02), ring(0.27, 0.16), ring(0.15, 0.33)]
  for (const [a, b] of [
    [low, mid],
    [mid, top],
  ])
    for (let i = 0; i < 8; i++) f.quad(a[i], a[(i + 1) % 8], b[(i + 1) % 8], b[i])
  for (let i = 1; i < 7; i++) f.tri(top[0], top[i], top[i + 1])
}

// Old squared stone in low courses, worn and stained: no two blocks alike, soot under the coping,
// long runs from it and a dark foot where the river wets it.
const aged = (tone: number, low: number, high: number, dirt: number, brown = 0) => {
  const base = new Color(tone)
  return ([x, y, z]: XYZ, k: number): XYZ => {
    const u = x + z * 0.8
    const patch = noise(u * 0.5 + 3, y * 0.7) * 0.6 + noise(u * 1.7, y * 1.9 + 8) * 0.4
    const runs = noise(u * 2.6 + 5, y * 0.15) ** 2 * Math.exp((y - high) / 1.6)
    const wet = Math.max(0, 1 - (y - low) / 1.1)
    const q = k * (1.12 - dirt * (0.36 * patch + 0.42 * runs) - 0.5 * wet ** 1.5)
    // Brown where rust and soot have run, in small ragged spots, most of all under the edge.
    const spot = Math.max(
      0,
      noise(u * 1.3 + 21, y * 2.1) * 0.6 + noise(u * 4.1, y * 3.7 + 2) * 0.4 - 0.56,
    )
    const rust = brown * Math.min(1, spot * 6) * (0.45 + 0.55 * Math.exp((y - high) / 0.8))
    return [
      base.r * q ** 0.96 * (1 - 0.34 * rust),
      base.g * q * (1 - 0.46 * rust),
      base.b * q ** 1.07 * (1 - 0.6 * rust),
    ]
  }
}
type Stone = {
  tone: number
  row?: number
  turn?: number
  dirt?: number
  // Half the width of a joint, and how light its bed is beside the stones.
  joint?: number
  bed?: number
  // How far brown runs and spots show on it.
  brown?: number
  // Where a stone is left out for a mooring.
  recess?: (x: number, y: number, z: number) => boolean
}
export function courses(
  f: Form,
  [a, b]: [number, number],
  [c, d]: [number, number],
  low: number,
  high: number,
  { tone, row = 0.34, turn = -1, dirt = 1, joint = 0.004, bed = 0.62, brown = 0, recess }: Stone,
) {
  const long = Math.hypot(c - a, d - b)
  const rows = Math.max(1, Math.round((high - low) / row))
  const h = (high - low) / rows
  const p = (t: number, y: number, o: number): XYZ => {
    const s = Math.min(1, Math.max(0, t / long))
    return [a + (c - a) * s - ((d - b) / long) * o, y, b + (d - b) * s + ((c - a) / long) * o]
  }
  const tint = aged(tone, low, high, dirt, brown)
  f.use('stone', tone, bed)
  f.quad(p(0, low, 0), p(long, low, 0), p(long, high, 0), p(0, high, 0))
  f.use('stone', tone)
  const bent = turn >= 0
  for (let j = 0; j < rows; j++) {
    const y = low + j * h
    // Round the corner a block takes two facets, and the joints shift from course to course.
    const cuts = [0]
    if (bent) cuts.push(long)
    else
      for (let t = 0.3 + 0.6 * f.random(); t < long - 0.25; t += 0.55 + 0.75 * f.random()) cuts.push(t)
    if (!bent) cuts.push(long)
    for (let i = 1; i < cuts.length; i++) {
      const shut = (side: number) => bent && (turn + j + side) % 2 > 0
      const l = cuts[i - 1] + (shut(0) ? 0 : joint)
      const r = cuts[i] - (shut(1) ? 0 : joint)
      const k = 0.92 + 0.14 * (bent ? ((Math.floor((turn + j) / 2) * 7 + j * 3) % 5) / 5 : f.random())
      const out = bent ? 0.015 : 0.01 + 0.014 * f.random()
      const [foot, head] = [y + joint, y + h - joint]
      const n = Math.max(1, Math.round((r - l) / 0.4))
      for (let g = 0; g < n; g++) {
        const [u, v] = [l + ((r - l) * g) / n, l + ((r - l) * (g + 1)) / n]
        const mid = p((u + v) / 2, (foot + head) / 2, 0)
        if (recess?.(...mid)) continue
        const q = [p(u, foot, out), p(v, foot, out), p(v, head, out), p(u, head, out)]
        const t = q.map((at) => tint(at, k))
        f.tri(q[0], q[1], q[2], undefined, undefined, [t[0], t[1], t[2]])
        f.tri(q[0], q[2], q[3], undefined, undefined, [t[0], t[2], t[3]])
      }
    }
  }
}

// Old rubble masonry by the bridge: stones of every size, split flat and nearly flush with a wide
// pale mortar, under a broad lip of concrete that is worn down towards the water (A48037S).
function rubbleBank(f: Form, l: number, r: number) {
  const { level, rough, water } = quay
  const lip = (x: number) => level - 0.34 - 0.1 * noise(x * 0.5, 3) - 0.07 * noise(x * 1.9, 8)
  const face = (x: number, y: number) =>
    rough + 0.05 * noise(x * 0.8, y * 1.1) + 0.03 * noise(x * 3.1, y * 3.3) - (0.03 * (y - water)) / 3
  const mortar = aged(0xc9bfab, water, level, 1.05)
  const size = 0.15
  // Pale where the mortar was made good, dark where it has washed out between the stones.
  const pitted = (x: number, y: number) =>
    1.02 +
    0.55 * noise(x * 1.1 + 7, y * 1.6) +
    0.42 * (noise(x * 5.3, y * 6.1 + 3) - 0.5) -
    0.16 * hollow(x, y)
  f.use('roughcast', 0x94897a)
  const put = (q: XYZ[]) => {
    const c = q.map((at) => mortar(at, pitted(at[0], at[1])))
    f.tri(q[0], q[1], q[2], undefined, undefined, [c[0], c[1], c[2]])
    f.tri(q[0], q[2], q[3], undefined, undefined, [c[0], c[2], c[3]])
  }
  const n = Math.round((r - l) / size)
  const m = Math.round((level - 0.4 - water) / size)
  const at = (i: number, j: number): XYZ => {
    const x = l + ((r - l) * i) / n
    const y = water + ((lip(x) - water) * j) / m
    return [x, y, face(x, y)]
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) put([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)])
    // The lip leans back from the edge in three uneven strips.
    const edge = (k: number, s: number): XYZ => {
      const x = l + ((r - l) * k) / n
      const t = s / 3
      const y =
        lip(x) +
        (level + 0.012 - lip(x)) * Math.sin((t * Math.PI) / 2) ** 0.55 +
        (s % 3 ? 0.07 * noise(x * 2.1, s * 5) - 0.05 : 0)
      return [x, y, face(x, lip(x)) - 0.95 * t + (s ? 0 : 0.03)]
    }
    for (let s = 0; s < 3; s++) put([edge(i, s), edge(i + 1, s), edge(i + 1, s + 1), edge(i, s + 1)])
  }
  // Stones in loose rows, each a crooked block of five to seven corners.
  for (let y = water + 0.05; y < level - 0.45;) {
    const row = 0.18 + 0.15 * f.random()
    for (let x = l + 0.2 * f.random(); x < r - 0.3;) {
      const w = 0.12 + 0.3 * f.random() ** 1.4
      const h = Math.min(row * (0.75 + 0.5 * f.random()), 0.34)
      const up = y + 0.09 * (f.random() - 0.4)
      if (f.random() < 0.6 + 0.6 * noise(x * 0.7 + 4, y * 1.3) && up + h < lip(x + w / 2) - 0.03)
        flint(f, x + w / 2, up + h / 2, w / 2, h / 2, face)
      x += w + 0.015 + 0.06 * f.random()
    }
    y += row + 0.03
  }
}
// Stretches where stones have fallen out of the bank and left dark holes, in rows.
const hollow = (x: number, y: number) =>
  Math.min(1, Math.max(0, noise(x * 0.55 + 9, y * 1.4 + 2) * 3.2 - 1.55))
function flint(
  f: Form,
  x: number,
  y: number,
  w: number,
  h: number,
  face: (x: number, y: number) => number,
) {
  const n = 5 + Math.floor(f.random() * 3)
  const turn = f.random() * 6
  const ring = Array.from({ length: n }, (_, i): [number, number] => {
    const a = turn + ((i + 0.5 * (f.random() - 0.5)) / n) * 2 * Math.PI
    const k = (0.72 + 0.42 * f.random()) / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** 0.6
    return [x + w * k * Math.cos(a), y + h * k * Math.sin(a)]
  })
  const gone = f.random() < 0.36 * hollow(x, y)
  const out = gone ? 0.002 : 0.006 + 0.03 * f.random()
  // Split faces lean a little, each its own way.
  const [sx, sy] = [0.12 * (f.random() - 0.5), 0.12 * (f.random() - 0.5)]
  const base = face(x, y)
  const top = ([u, v]: [number, number], t: number): XYZ => [
    x + (u - x) * t,
    y + (v - y) * t,
    Math.max(base, face(u, v)) + out + sx * (u - x) + sy * (v - y),
  ]
  const tone = rubbleTones[Math.floor(f.random() * rubbleTones.length)]
  f.use('stone', gone ? 0x564e40 : tone, f.vary(0.16))
  for (let i = 0; i < n; i++) {
    const [a, b] = [ring[i], ring[(i + 1) % n]]
    f.quad([...a, base - 0.03], [...b, base - 0.03], top(b, 0.9), top(a, 0.9))
    f.tri(top(a, 0.9), top(b, 0.9), top([x, y], 0))
  }
}

// Rough masonry by the bridge, then coursed stone behind a rounded corner, with a white balustrade.
function lowQuay(f: Form) {
  const { level, rough, edge, from, water } = quay
  const end = deck.end + 40
  const r = 3.4
  const inner = -0.2
  const line: [number, number][] = [[from, rough - 0.6]]
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * (Math.PI / 2)
    line.push([from + r - r * Math.cos(a), edge - r + r * Math.sin(a)])
  }
  for (let x = from + r + 12; x < end; x += 12) line.push([x, edge])
  line.push([end, edge])
  // Dark square holes for the moorings, read from A48037S.
  const between = (i: number) => [(line[i][0] + line[i + 1][0]) / 2, (line[i][1] + line[i + 1][1]) / 2]
  const moorings = [between(4), between(9), [from + r + 2.2, edge], [from + r + 15.4, edge]].map(
    ([x, z]) => [x, level - 0.85, z] as const,
  )
  f.use('roughcast', 0x99907f)
  // Top, in strips to the bank. Trodden and pale by the water, black with soot under the deck.
  const floor = new Color(0x99907f)
  const top = (a: number, b: number, c: number, d: number) => {
    const out = [1, 0.62, 0.28, 0.16]
    for (let k = 1; k < 4; k++) {
      const z = (e: number, t: number) => e + ((inner - e) * t) / 3
      const [p, q] = [out[k - 1], out[k]].map((v): XYZ => [floor.r * v, floor.g * v, floor.b * v])
      const at: XYZ[] = [
        [a, level, z(b, k - 1)],
        [c, level, z(d, k - 1)],
        [c, level, z(d, k)],
        [a, level, z(b, k)],
      ]
      f.tri(at[0], at[1], at[2], undefined, undefined, [p, p, q])
      f.tri(at[0], at[2], at[3], undefined, undefined, [p, q, q])
    }
  }
  top(deck.start - 8, rough - 0.9, from, rough - 0.9)
  for (let i = 1; i < line.length; i++) {
    const [[a, b], [c, d]] = [line[i - 1], line[i]]
    f.use('roughcast', 0x99907f)
    if (c - a > 1e-4) top(a, b, c, d)
    courses(f, [a, b], [c, d], water, level - 0.2, {
      tone: 0xeae2d0,
      turn: i <= 13 ? i : -1,
      dirt: 1.05,
      joint: 0.007,
      bed: 0.3,
      brown: 1,
      recess: (x, y, z) =>
        moorings.some(([a, h, b]) => Math.hypot(x - a, z - b) < 0.24 && Math.abs(y - h) < 0.17),
    })
    // The top course is flush with the wall and hardly shows (A48037S).
    f.use('stone', stone, 0.86)
    f.quad(
      [a, level - 0.2, b + 0.025],
      [c, level - 0.2, d + 0.025],
      [c, level + 0.02, d + 0.025],
      [a, level + 0.02, b + 0.025],
    )
    f.quad(
      [a, level + 0.02, b + 0.025],
      [c, level + 0.02, d + 0.025],
      [c, level + 0.02, d - 0.5],
      [a, level + 0.02, b - 0.5],
    )
  }
  // The bank under the deck: the old wall of the quay, black with soot and damp.
  courses(f, [deck.start - 8, 2.15], [deck.end, 2.15], level, -0.3, {
    tone: 0x37322b,
    row: 0.42,
    dirt: 1.1,
  })
  rubbleBank(f, deck.start - 8, from)
  // Damp from the river darkens the foot.
  f.use('roughcast', 0x6f6858)
  f.quad(
    [deck.start - 8, water, rough + 0.12],
    [from, water, rough + 0.12],
    [from, water + 0.3, rough + 0.02],
    [deck.start - 8, water + 0.3, rough + 0.02],
  )
  // Its balustrade: boards between flat posts, open at the foot.
  let left = 0
  for (let i = 1; i < line.length; i++) {
    const [[a, b], [c, d]] = [line[i - 1], line[i]]
    const long = Math.hypot(c - a, d - b)
    const [ux, uz] = [(c - a) / long, (d - b) / long]
    const p = (t: number, y: number, o: number): XYZ => [
      a + ux * t + uz * o,
      level + y,
      b + uz * t - ux * o,
    ]
    f.use('wood', white)
    f.bar(p(0, 1.02, 0.12), p(long, 1.02, 0.12), 0.13, 0.06)
    boarding(f, 0, long, 0.26, 0.98, (t, y, o) => p(t, y, 0.105 - o))
    f.use('wood', white)
    for (let t = left; t < long; t += 0.5) f.bar(p(t, 0, 0.09), p(t, 1, 0.09), 0.1, 0.05)
    left = (Math.ceil((long - left) / 0.5) * 0.5 + left - long + 1e-6) % 0.5
  }
  // Little steps down to the water, with their gate posts (A48037S).
  const x = 38
  f.use('wood', 0x7d766a)
  for (const o of [-0.8, 0.8]) f.box(x + o, level - 1.6, edge + 0.55, 0.14, 2.7, 0.14)
  for (let i = 0; i < 15; i++) f.box(x, level - 0.2 - i * 0.24, edge + 0.3 + 0.07 * i, 1.5, 0.05, 0.24)
  for (const o of [-0.78, 0.78])
    f.bar([x + o, level - 0.1, edge + 0.25], [x + o, quay.water + 0.1, edge + 1.35], 0.06, 0.24)
  strokes(
    f,
    [
      [x - 0.8, level + 1],
      [x + 0.8, level + 1],
    ],
    edge + 0.55,
    0.07,
  )
}
