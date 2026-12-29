import type { Form, XYZ } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { plate } from '../outer/espagneTile.ts'
import { weathered } from '../outer/masonry.ts'
import { floor, porch, rise } from './eglisePlan.ts'
import { lime } from './egliseShell.ts'

// The entrance: a hood of half-round tiles, a ceiling of glazed ware with three pale ovals,
// the gold panel with the verse, and the step. All from A47901SX and A47902S. The angels and
// the splayed walls are casts, and the letters are in src/kit/signs/eglise.ts.
const blue = 0x34457c
const gold = 0x6f6248
// The tiles of the hood had lime washed over them: paler and greyer than the roofs.
const bleached = [0xb3a698, 0xa89a8b, 0xbdb0a2, 0x9f9183]
export function entrance(f: Form) {
  hood(f)
  ceiling(f)
  lintel(f)
  // Outside the casts the glaze runs on over the corner of the wall, in a strip of the same tiles.
  for (const s of [-1, 1])
    for (let i = 0; i < 10; i++) {
      const [y, h] = [i * 0.299, 0.295]
      f.use('glaze', 0x2f4274, f.vary(0.14))
      f.box(s * 1.873, y, -0.02, 0.094, h, 0.05, 0.005)
      // The thrown waves of the tiles beside it run out here.
      f.use('glaze', 0x3d5488, f.vary(0.1))
      for (let k = 0; k < 5; k++) {
        const foot = y + 0.03 + k * 0.05
        f.tube(
          [0, 1, 2, 3].map((t): XYZ => [
            s * (1.834 + 0.025 * t),
            foot + 0.026 * Math.sin(t * 0.9 + i + 0.5 * k),
            0.0045,
          ]),
          0.0045,
          5,
        )
      }
    }
  // Worn threshold between the porch and the nave.
  f.use('stone', 0x6f665a, 0.8)
  f.box(0, 0, -1.72, 1.8, floor + 0.005, 0.44, 0.004)
  panelsBeside(f)
  step(f)
}
const lift = { foot: porch.head, head: porch.lip, out: 0.17 }
function hood(f: Form) {
  const { foot, head, out } = lift
  const half = 1.985
  // A board of grey render hangs from the hood across the whole opening.
  f.use('plaster', 0x6f7777)
  f.box(0, foot, out - 0.035, 2 * half - 0.1, head - foot, 0.05, 0.004)
  f.use('plaster', 0x7d827c, 0.8)
  f.quad(
    [-half, foot + 0.09, 0.0],
    [half, foot + 0.09, 0.0],
    [half, foot + 0.09, out - 0.06],
    [-half, foot + 0.09, out - 0.06],
  )
  // Bed of mortar under the tiles, smoothed up to the wall.
  f.use('spatter', lime, 0.98)
  f.quad(
    [-half - 0.02, head + 0.03, out + 0.02],
    [half + 0.02, head + 0.03, out + 0.02],
    [half + 0.02, head + 0.19, -0.01],
    [-half - 0.02, head + 0.19, -0.01],
  )
  for (const s of [-1, 1]) {
    f.use('spatter', lime, 0.9)
    const [a, b, c]: XYZ[] = [
      [s * half, foot, 0],
      [s * half, foot, out - 0.02],
      [s * half, head + 0.04, out - 0.02],
    ]
    const d: XYZ = [s * half, head + 0.17, 0]
    if (s > 0) f.quad(b, a, d, c)
    else f.quad(a, b, c, d)
  }
  // Fifteen hollows and sixteen humps, every one a little out of line.
  const n = 16,
    pitch = 0.25
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * pitch
    tile(f, x + 0.006 * (f.random() - 0.5), head - 0.035, 1, pitch)
    if (i < n - 1) tile(f, x + pitch / 2, head - 0.028, -1, pitch)
  }
}
// A half-round tile with a thick clay rim that lies down the short slope of the hood.
// `way` 1 is a hump and -1 a hollow.
function tile(f: Form, x: number, y: number, way: number, pitch: number) {
  const [r, thick] = way > 0 ? [pitch * 0.34, 0.019] : [pitch * 0.33, 0.02]
  const n = 12
  const long = lift.out + 0.075 + (way > 0 ? 0.012 : 0) + 0.02 * (f.random() - 0.5)
  const mid = way > 0 ? y + 0.045 : y + 0.075
  const at = (q: number, i: number, t: number): XYZ => {
    const a = (i * Math.PI) / n
    const wide = q * (1 - 0.1 * (1 - t) * way)
    return [x + wide * Math.cos(a), mid + way * q * Math.sin(a) + (1 - t) * 0.1, long * t - 0.01]
  }
  f.use('stone', bleached[Math.floor(f.random() * bleached.length)], f.vary(0.12))
  const face = (a: XYZ, b: XYZ, c: XYZ, d: XYZ) => (way > 0 ? f.quad(a, b, c, d) : f.quad(d, c, b, a))
  for (let i = 0; i < n; i++) {
    face(at(r, i, 1), at(r + thick, i, 1), at(r + thick, i + 1, 1), at(r, i + 1, 1))
    for (let k = 0; k < 3; k++) {
      const [t, u] = [k / 3, (k + 1) / 3]
      face(at(r + thick, i, u), at(r + thick, i, t), at(r + thick, i + 1, t), at(r + thick, i + 1, u))
      face(at(r, i, t), at(r, i, u), at(r, i + 1, u), at(r, i + 1, t))
    }
  }
}
// The plan of the splayed opening at the head of the walls.
const splay: P[] = [
  [-1.92, 0],
  [-1.56, 0],
  [-1.6, -0.34],
  [-1.2, -0.81],
  [-0.9, -0.83],
]
function ceiling(f: Form) {
  const y = 3.075
  const line = [...splay, ...[...splay].reverse().map(([x, z]): P => [-x, z])]
  // Drawn as a plate and laid over the porch, face down.
  const ovals = [-0.87, 0, 0.87].map((x) => ellipse(x, -0.45, 0.39, 0.3))
  const rims = [-0.87, 0, 0.87].map((x) => ellipse(x, -0.45, 0.425, 0.345))
  const under = (pts: P[], h: number, holes: P[][] = []) => lay(f, pts, h, holes)
  f.use('glaze', 0x5a4b3e, 0.7)
  under(
    [
      [-1.93, 0.12],
      [1.93, 0.12],
      [1.62, -0.36],
      [1.2, -0.84],
      [-1.2, -0.84],
      [-1.62, -0.36],
    ],
    y,
    rims,
  )
  for (const [i, o] of ovals.entries()) {
    f.use('glaze', blue, 0.95)
    under(rims[i], y - 0.028, [o])
    ring(f, rims[i], y - 0.028, y + 0.002, false)
    ring(f, o, y - 0.028, y + 0.05, true)
    f.use('plaster', 0xa9b2ac)
    under(o, y + 0.05)
  }
  // A blue band runs round under the ceiling.
  f.use('glaze', blue, 0.9)
  for (let i = 1; i < line.length; i++) {
    const [[a, b], [c, d]] = [line[i - 1], line[i]]
    const long = Math.hypot(c - a, d - b)
    f.at(a, 0, b, (Math.atan2(d - b, c - a) * 180) / Math.PI, () => {
      const n = Math.max(1, Math.round(long / 0.3))
      for (let k = 0; k < n; k++)
        f.box((long * (k + 0.5)) / n, 2.995, 0.008, long / n - 0.004, 0.034, 0.05, 0.008)
      f.box(long / 2, 3.03, 0, long, 0.05, 0.03, 0.004)
    })
  }
  // Small lamps in a row behind the board. The plate shows about ten.
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 0.35
    f.use('metal', 0x8a7a55)
    f.lathe(
      x,
      0.06,
      [
        [y, 0.02],
        [y - 0.02, 0.02],
        [y - 0.02, 0],
      ],
      10,
    )
    f.use('glaze', 0xe9e6da)
    f.lathe(
      x,
      0.06,
      Array.from({ length: 8 }, (_, k): [number, number] => [
        y - 0.018 - 0.027 * (1 + Math.cos((k * Math.PI) / 7)),
        0.027 * Math.sin((k * Math.PI) / 7),
      ]),
      12,
    )
  }
}
const ellipse = (x: number, z: number, a: number, b: number, n = 36): P[] =>
  Array.from({ length: n }, (_, i): P => {
    const t = (i * 2 * Math.PI) / n
    return [x + a * Math.cos(t), z + b * Math.sin(t)]
  })
// A flat sheet seen from below. The outline is given as x and z.
function lay(f: Form, line: P[], y: number, holes: P[][] = []) {
  f.at(
    0,
    y,
    0,
    0,
    () =>
      plate(
        f,
        line.map(([x, z]): P => [x, z]),
        0,
        0,
        holes.map((h) => h.map(([x, z]): P => [x, z])),
      ),
    Math.PI / 2,
  )
}
function ring(f: Form, line: P[], from: number, to: number, inward: boolean) {
  line.forEach((a, i) => {
    const b = line[(i + 1) % line.length]
    const q: XYZ[] = [
      [a[0], from, a[1]],
      [b[0], from, b[1]],
      [b[0], to, b[1]],
      [a[0], to, a[1]],
    ]
    if (inward) f.quad(q[0], q[1], q[2], q[3])
    else f.quad(q[3], q[2], q[1], q[0])
  })
}
function lintel(f: Form) {
  const face = -0.83,
    back = porch.back
  f.use('glaze', gold, 0.95)
  f.box(0, 2.66, (face + back) / 2, 1.8, 0.4, face - back, 0.004)
  // Two rings at each end close the panel.
  for (const s of [-1, 1])
    for (const y of [2.925, 2.762]) {
      const x = s * 0.873
      f.at(x, y, face, 0, () => {
        const turn = ([p, q]: P, z: number): XYZ => [p, q, z]
        const n = 28
        const at = (r: number, i: number): P => [
          r * Math.cos((i * 2 * Math.PI) / n),
          r * Math.sin((i * 2 * Math.PI) / n),
        ]
        const rings: [number, number, number, number][] = [
          [0.079, 0, blue, 0.8],
          [0.074, 0.013, blue, 0.92],
          [0.055, 0.016, blue, 1.1],
          [0.05, 0.009, blue, 0.8],
          [0.034, 0.011, blue, 1.05],
          [0.026, 0.015, 0x8f7a68, 1],
        ]
        for (let k = 0; k < rings.length; k++) {
          const [r, z, c, t] = rings[k]
          f.use('glaze', c, t)
          for (let i = 0; i < n; i++) {
            const [a, b] = [at(r, i), at(r, i + 1)]
            const next = rings[k + 1]
            if (next)
              f.quad(
                turn(a, z),
                turn(b, z),
                turn(at(next[0], i + 1), next[1]),
                turn(at(next[0], i), next[1]),
              )
            else f.tri(turn(a, z), turn(b, z), [0, 0, z + 0.003])
          }
        }
      })
    }
  // Dark band under the verse, then the blue head of the door.
  f.use('wood', 0x3a3228, 0.9)
  f.box(0, 2.628, face - 0.05, 1.8, 0.034, 0.1, 0.004)
  f.use('glaze', blue)
  f.box(0, 2.592, face - 0.02, 1.8, 0.036, 0.06, 0.008)
  // A pale fillet closes it below, and all behind is dark (A47901SX).
  f.use('plaster', 0xb9b3a4)
  f.box(0, 2.578, face - 0.022, 1.8, 0.014, 0.05, 0.003)
  f.use('wood', 0x2b251e, 0.9)
  f.box(0, 2.582, (face - 0.05 + back) / 2, 1.8, 0.05, face - 0.05 - back, 0.004)
  // Frame of the door.
  f.use('wood', 0x342b20)
  for (const s of [-1, 1]) f.box(s * 0.875, floor, back - 0.03, 0.05, 2.58 - floor, 0.09, 0.004)
  f.box(0, 2.53, back - 0.03, 1.8, 0.05, 0.09, 0.004)
}
function panelsBeside(f: Form) {
  // Smooth render for the names, with an uneven edge against the thrown lime.
  for (const [l, b, r, t, seed] of [
    [-2.77, 1.12, -2.115, 2.4, 3],
    [2.125, 1.16, 2.77, 2.45, 8],
  ] as const) {
    f.use('plaster', 0xefe6da, 1.05)
    const edge = (x: number, y: number): P => [
      x + 0.003 * Math.sin(17 * y + seed) + 0.002 * Math.sin(77 * y),
      y + 0.003 * Math.sin(19 * x + seed),
    ]
    const pts: P[] = []
    const n = 14
    for (let i = 0; i < n; i++) pts.push(edge(l + ((r - l) * i) / n, b))
    for (let i = 0; i < 2 * n; i++) pts.push(edge(r, b + ((t - b) * i) / (2 * n)))
    for (let i = 0; i < n; i++) pts.push(edge(r - ((r - l) * i) / n, t))
    for (let i = 0; i < 2 * n; i++) pts.push(edge(l, t - ((t - b) * i) / (2 * n)))
    f.slab(
      pts.map(([x, y]) => [x, y]),
      0.002,
      0.01,
    )
  }
}
// The share of light that is left on the cement: z is 0 at the wall, 0.7 at the lip and -1.5 at the
// door. A darker fan, trodden grey, spreads from the door over the right half of the step. Its left
// side frays out in streaks (A47901SX). It is dry.
function trodden(x: number, z: number) {
  const t = Math.min(1, Math.max(0, (z + 1.45) / 2.1))
  const [l, r] = [0.35 - 1.1 * Math.sqrt(t), 0.6 + 1.05 * t]
  const frayed = 0.07 * Math.sin(3.1 * x + 14 * z) + 0.05 * Math.sin(6.7 * x - 23 * z + 1)
  const streaks = 0.3 * Math.max(0, Math.sin(2.3 * x + 31 * z) * Math.sin(1.7 * x - 11 * z + 2))
  const inside = Math.min(x - l + streaks, r - x + 0.4 * frayed) + frayed
  const k = Math.min(1, Math.max(0, inside / 0.16 + 0.5))
  const wear = 0.04 * Math.sin(5.3 * x + 9.1 * z) + 0.03 * Math.sin(13.7 * x - 7.9 * z + 2)
  return (1 - 0.66 * k * k * (3 - 2 * k)) * (0.93 + 2 * wear)
}
function step(f: Form) {
  // One long step of cement with rounded ends, then the worn floor of the porch.
  const [w, d, h] = [1.92, 0.72, 0.004]
  const front: P[] = [[w - 0.12, 0]]
  for (let i = 0; i <= 6; i++) {
    const a = (i * Math.PI) / 12
    front.push([w - 0.12 + 0.12 * Math.sin(Math.PI / 2 - a), d - 0.12 + 0.12 * Math.sin(a)])
  }
  const line: P[] = [
    [w, 0],
    ...front.slice(1),
    ...[...front.slice(1)].reverse().map(([x, z]): P => [-x, z]),
    [-w, 0],
  ]
  f.use('plaster', 0x9c9281, 0.85)
  const arris = 0.022
  const shrink = (p: P, k: number): P => [p[0] - Math.sign(p[0]) * k, p[1] === 0 ? 0 : p[1] - k]
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]],
      [c, e] = [shrink(a, arris), shrink(b, arris)]
    if (a[1] !== b[1])
      f.quad([b[0], -rise, b[1]], [a[0], -rise, a[1]], [a[0], h - arris, a[1]], [b[0], h - arris, b[1]])
    f.quad([b[0], h - arris, b[1]], [a[0], h - arris, a[1]], [c[0], h, c[1]], [e[0], h, e[1]])
  }
  // Earth thrown up from the street clings to its foot in an uneven line.
  weathered(
    f,
    [0.12 - w, -rise, w - 0.12, h - arris],
    d,
    0x9c9281,
    [],
    (x, y) =>
      y > -0.03
        ? 0.95
        : y > -0.07
          ? 0.78 + 0.13 * Math.sin(2.9 * x + 1) * Math.sin(7.1 * x)
          : 0.5 + 0.08 * Math.sin(11 * x),
    0.045,
  )
  const top = line.map((p) => shrink(p, arris))
  // The worn top, with its rounded corners in one tone.
  const across = w - 0.12
  f.use('plaster', 0x9c9281, 0.95)
  f.at(
    0,
    h,
    0,
    0,
    () => {
      for (const s of [-1, 1]) {
        const end = top.filter(([x]) => s * x > across - 0.03).map(([x, z]): P => [x, -z])
        plate(f, [...end, [s * (across - 0.022), 0] as P].reverse(), 0, 0)
      }
      weathered(
        f,
        [0.022 - across, arris - d, across - 0.022, 0],
        0,
        0x9c9281,
        [],
        (x, y) => trodden(x, -y),
        0.05,
      )
    },
    -Math.PI / 2,
  )
  f.at(
    0,
    floor - 0.006,
    0,
    0,
    () => weathered(f, [-1.85, 0, 1.85, 1.6], 0, 0x968c7c, [], (x, y) => trodden(x, -y), 0.05),
    -Math.PI / 2,
  )
  f.quad(
    [-1.85, 0, 0.001],
    [1.85, 0, 0.001],
    [1.85, floor - 0.006, 0.001],
    [-1.85, floor - 0.006, 0.001],
  )
}
