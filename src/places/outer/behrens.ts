import type { Form, XYZ } from '../cours/form.ts'
import { glass } from './autrichePlan.ts'

// The glass house of the Austrian café, by Peter Behrens. One photograph from the west shows two
// of its sides (iba27.de, LI-18100). Its camera follows from the vanishing lines of the terrace wall and
// of the eaves, and puts every glazing bar in its place: the level bars come out level. A bar is
// from and to, as metres along the wall and up from the ground, and its weight.
// On the north side the first metre is the west corner. The far end stood behind the organ
// tower. That end is plain here, and the south side repeats the north.
type Bar = readonly [number, number, number, number, number]
export const northBars: Bar[] = [
  [11.52, 6.71, 10.89, 5.6, 2],
  [11.33, 6.4, 10.15, 6.37, 1],
  [10.84, 6.38, 10.84, 5.63, 1],
  [10.15, 6.72, 10.15, 5.61, 1],
  [9.63, 6.72, 9.63, 5.61, 1],
  [10.15, 6.37, 9.28, 6.4, 1],
  [9.28, 6.72, 9.28, 6.19, 1],
  [10.12, 6.17, 9.09, 6.17, 1],
  [9.95, 6.16, 9.95, 5.61, 1],
  [9.95, 5.94, 9.07, 5.94, 1],
  [9.07, 6.75, 9.07, 3, 3],
  [10.86, 5.53, 9.69, 3.57, 2],
  [11.62, 5.54, 10.77, 4.49, 1],
  [10.12, 4.26, 10.12, 3.46, 1],
  [10.3, 4.61, 9.28, 4.59, 1],
  [10.12, 4.27, 9.1, 4.27, 1],
  [9.63, 4.26, 9.63, 3.53, 1],
  [9.41, 4.24, 9.41, 3.74, 1],
  [9.63, 3.71, 8.78, 3.72, 1],
  [9.77, 5.52, 8.34, 2.98, 1],
  [9.37, 5.5, 7.84, 3, 1],
  [9.04, 5.25, 7.55, 2.98, 1],
  [8.6, 5.52, 8.6, 4.52, 2],
  [8.88, 4.72, 8.76, 4.76, 1],
  [8.48, 4, 8.36, 4.06, 1],
  [8.06, 3.28, 7.95, 3.33, 1],
  [8.4, 5.5, 7.01, 3.12, 1],
  [8.18, 5.14, 8.19, 4.16, 1],
  [8.18, 5.14, 7.38, 5.15, 1],
  [7.84, 4.55, 7.04, 4.55, 1],
  [7.55, 5.52, 6.2, 3.12, 1],
  [7.27, 4.55, 6.59, 3.07, 1],
  [7.1, 5.54, 6.15, 3.89, 2],
  [6.85, 5.54, 6.34, 4.65, 1],
  [6.2, 5.54, 4.69, 3, 2],
  [5.95, 4.26, 5.19, 3.01, 1],
  [6.24, 4.77, 5.95, 4.26, 1],
  [6.22, 5.54, 6.54, 5.01, 1],
  [6.1, 5.39, 6.47, 4.84, 1],
  [6.01, 5.19, 6.47, 4.41, 1],
  [5.88, 4.98, 6.31, 4.14, 1],
  [5.38, 5.54, 6.52, 3.64, 3],
  [5.38, 5.54, 4.55, 4.16, 1],
  [4.55, 5.56, 5.92, 3.16, 2],
  [6.31, 4.14, 7.01, 3, 2],
  [5.92, 4.21, 6.4, 3.47, 1],
  [4.55, 5.56, 4.13, 4.93, 1],
  [4.66, 5.32, 4.28, 4.66, 1],
  [3.78, 5.56, 4.96, 3.46, 2],
  [3.53, 5.57, 3.86, 4.9, 1],
  [3.93, 5.18, 3.74, 5.18, 1],
  [4.13, 4.9, 3.01, 4.91, 1],
  [4.55, 4.16, 3.01, 4.19, 2],
  [4.83, 3.63, 3.01, 3.64, 2],
  [3.33, 4.89, 4.4, 3, 1],
  [4.17, 4.16, 4.44, 3.65, 1],
  [4.27, 3.63, 4.62, 3, 1],
  [3.68, 3.61, 4, 3.02, 1],
  [3.81, 3.3, 3.5, 3.3, 1],
  [1.82, 6.73, 1.82, 4.75, 2],
  [2.25, 4.9, 1.82, 4.89, 1],
  [1.82, 6.55, 0.34, 6.52, 1],
  [1.09, 6.51, 1.09, 6.2, 1],
  [1.79, 6.2, 0.43, 6.19, 1],
  [0.34, 6.73, 0.34, 5.77, 1],
  [0.34, 6.33, 2.16, 3.19, 2],
  [-0, 6.19, 1.78, 3.19, 3],
  [1.3, 5.57, 2.28, 3.92, 2],
  [1.13, 5.57, 2.28, 3.58, 2],
  [0.97, 5.22, 0.69, 5.07, 1],
  [2.02, 4.26, 1.71, 4.09, 1],
  [1.4, 4.48, 1.11, 4.34, 1],
  [1.93, 3.54, 1.64, 3.39, 1],
  [0.69, 5, 0.69, 2.74, 1],
  [0.9, 4.56, 0.9, 2.79, 1],
  [0.9, 4.2, 0.69, 4.2, 1],
  [0.69, 4.86, -0, 4.84, 2],
  [0.01, 3.46, 0.49, 2.66, 1],
  [0.01, 3.05, 0.35, 2.55, 1],
]
export const westBars: Bar[] = [
  [0.5, 6.8, 0.5, 1.3, 2],
  [1.67, 6.78, 1.69, 1.29, 2],
  [0.18, 6.71, 1.64, 4.44, 2],
  [0.13, 6.33, 1.64, 3.89, 2],
  [0.39, 6.78, 1.58, 4.79, 2],
  [0.85, 6.26, 1.58, 6.29, 1],
  [1.37, 6.26, 1.37, 5.45, 1],
  [1.39, 5.94, 1.64, 5.98, 1],
  [0.91, 4.75, 0.56, 4.26, 1],
  [1.39, 3.92, 0.5, 2.34, 2],
  [1.55, 3.23, 0.97, 2.27, 1],
  [0.13, 3.91, 0.5, 3.95, 1],
  [0.13, 2.24, 1.64, 2.24, 1],
  [0.5, 2.02, 1.64, 2.02, 1],
  [0.13, 1.74, 1.64, 1.71, 1],
  [0.5, 1.58, 1.64, 1.55, 1],
  [2.28, 6.76, 2.34, 5.67, 3],
  [3.02, 6.8, 3.09, 5.66, 3],
  [3.78, 6.82, 3.88, 5.63, 3],
  [1.69, 5.61, 3.96, 5.63, 3],
  [1.69, 5.11, 3.81, 5.11, 1],
  [3.12, 5.61, 3.16, 1.34, 1],
  [2.56, 5.07, 2.56, 3.04, 2],
  [2.67, 4.84, 3.74, 4.83, 1],
  [4.72, 6.75, 1.82, 1.34, 2],
  [5.21, 6.08, 2.6, 1.33, 2],
  [4.19, 5.63, 3.81, 1.32, 2],
  [3.99, 4.33, 4.03, 2.14, 3],
  [5.04, 5.74, 5.04, 4.69, 1],
  [4.41, 4.62, 5.29, 4.66, 1],
  [3.96, 6.55, 4.65, 6.58, 1],
  [3.96, 6.23, 5.21, 6.22, 1],
  [3.96, 5.98, 5.12, 5.95, 1],
  [4.26, 3.58, 5.21, 3.58, 1],
  [4.97, 3.57, 4.97, 3.47, 1],
  [4.26, 3.46, 5.21, 3.49, 1],
  [4.56, 3.44, 4.56, 3.04, 1],
  [4.26, 3.02, 5.21, 3.04, 1],
  [1.69, 2.65, 2.48, 2.66, 1],
  [2.55, 2.34, 3.02, 2.14, 1],
  [3.16, 2.58, 5.21, 2.6, 1],
  [4.26, 2.14, 5.21, 2.14, 1],
  [4.19, 1.93, 5.21, 1.92, 1],
  [4.19, 1.69, 5.21, 1.68, 1],
]

export const eaves = 6.86
const plinth = 2.97
const transom = 5.57
const iron = 0x7d8782
const weight = [0, 0.022, 0.034, 0.06]
const pylon = { l: 2.24, r: 2.97, top: 7.91 }

// Bars on a wall whose frame has x along it, seen from the front. `at` turns metres from the
// west corner into that x.
function lay(f: Form, bars: readonly Bar[], at: (s: number) => number) {
  for (const [x0, y0, x1, y1, w] of bars) f.bar([at(x0), y0, 0], [at(x1), y1, 0], weight[w], 0.045)
}
function pane(f: Form, l: number, r: number, b: number, t: number) {
  f.use('pane', 0xe6eeea)
  f.quad([l, b, 0], [r, b, 0], [r, t, 0], [l, t, 0])
}
export function behrensHouse(f: Form, wall: number, floor: number) {
  const { l, r, n, s } = glass
  const long = r - l
  const deep = s - n
  // The long sides: a low wall, then the zigzag of bars, then a row of casements.
  const side = (at: (s: number) => number, open: readonly number[]) => {
    const box = (a: number, b: number, y: number, h: number, z: number, d: number) =>
      f.box(at((a + b) / 2), y, z, Math.abs(b - a), h, d, 0.008)
    f.use('plaster', wall)
    box(pylon.r, long, floor, plinth - floor, -0.13, 0.26)
    box(pylon.r, long, plinth - 0.04, 0.07, -0.12, 0.34)
    const span = (a: number, b: number, y0: number, y1: number) =>
      pane(f, Math.min(at(a), at(b)), Math.max(at(a), at(b)), y0, y1)
    span(0, long, transom, eaves - 0.05)
    span(0, long, plinth, transom)
    span(0, pylon.l, floor + 0.8, plinth)
    f.use('plaster', wall)
    box(0, pylon.r, floor, 0.8, -0.13, 0.26)
    f.use('metal', iron)
    lay(f, northBars, at)
    box(0, long, transom - 0.035, 0.07, 0, 0.08)
    box(0, long, eaves - 0.1, 0.1, 0, 0.1)
    for (const x of [0.03, 11.7, long - 0.03])
      box(x - 0.03, x + 0.03, floor + 0.8, eaves - floor - 0.8, 0, 0.08)
    // Casements hung at the top. Most stand open.
    const step = 0.7
    for (let i = 0; i < 8; i++) {
      const x = 3.16 + i * step
      const out = open.includes(i) ? 0.17 : 0.01
      const [t, b] = [eaves - 0.12, transom + 0.07]
      const spot = (u: number, y: number): XYZ => [
        at(x + 0.02 + u * (step - 0.04)),
        y,
        0.04 + (out * (t - y)) / (t - b),
      ]
      const [p, q] = at(1) > at(0) ? [0, 1] : [1, 0]
      f.use('pane', 0xf0f6f2)
      f.quad(spot(p, b), spot(q, b), spot(q, t), spot(p, t))
      f.use('metal', iron)
      for (const u of [0, 1]) f.bar(spot(u, b), spot(u, t), 0.022, 0.03)
      for (const y of [b, t]) f.bar(spot(0, y), spot(1, y), 0.022, 0.03)
    }
  }
  // Seen from the north the west corner is on the right.
  f.at(r, 0, n, 180, () => side((x) => long - x, [0, 1, 3, 4, 6, 7]))
  f.at(l, 0, s, 0, () => side((x) => x, [1, 2, 5]))
  // The west end stands on the parapet, right over the path by the river.
  f.at(l, 0, n, 90, () => {
    pane(f, 0, deep, 1.33, eaves - 0.05)
    f.use('metal', iron)
    lay(f, westBars, (x) => x)
    for (const x of [0.03, deep - 0.03]) f.box(x, 1.33, 0, 0.06, eaves - 1.33, 0.08, 0.006)
    f.box(deep / 2, eaves - 0.1, 0, deep, 0.1, 0.1, 0.006)
    f.box(deep / 2, 1.33, 0, deep, 0.05, 0.08, 0.006)
  })
  // The great post before the north side and the lattice beam that hangs from it.
  f.use('metal', iron)
  const post = l + (pylon.l + pylon.r) / 2
  f.box(post, floor, n - 0.16, pylon.r - pylon.l, pylon.top - floor, 0.34, 0.012)
  f.use('metal', iron, 0.8)
  for (const k of [-1, 1]) f.box(post + k * 0.2, floor, n - 0.34, 0.1, pylon.top - floor, 0.03, 0.006)
  const beam = n + 0.6
  const start = l + pylon.r
  const top = (x: number) => 7.84 - 0.115 * (x - start)
  const foot = (x: number) => 7.24 - 0.018 * (x - start)
  f.use('metal', iron)
  f.bar([start - 0.3, top(start - 0.3), beam], [l + 10.4, top(l + 10.4), beam], 0.07, 0.07)
  f.bar([start - 0.3, foot(start - 0.3), beam], [r, foot(r), beam], 0.07, 0.08)
  const bay = 0.73
  for (let i = 0; i < 6; i++) {
    const x = start + 0.35 + i * bay
    f.bar([x, foot(x), beam], [x, top(x), beam], 0.045)
    f.bar([x, top(x), beam], [x + bay, foot(x + bay), beam], 0.045)
  }
  const end = start + 0.35 + 6 * bay
  f.slab(
    [
      [end, foot(end)],
      [l + 10.4, foot(l + 10.4)],
      [l + 10.4, top(l + 10.4)],
      [end, top(end)],
    ],
    beam - 0.012,
    0.024,
    [],
    true,
  )
  roof(f, beam, foot)
}
// Glass from the eaves up to the beam, and in one long slope down to the river side.
function roof(f: Form, beam: number, foot: (x: number) => number) {
  const { l, r, n, s } = glass
  const peak = (x: number): XYZ => [x, foot(x) - 0.03, beam]
  const hip = l + 2.4
  const glazed = (a: XYZ, b: XYZ, c: XYZ, d: XYZ, count: number) => {
    f.use('pane', 0xe6eeea)
    f.quad(a, b, c, d)
    f.use('metal', iron)
    const mix = (p: XYZ, q: XYZ, t: number): XYZ => [
      p[0] + (q[0] - p[0]) * t,
      p[1] + (q[1] - p[1]) * t + 0.012,
      p[2] + (q[2] - p[2]) * t,
    ]
    for (let i = 0; i <= count; i++) f.bar(mix(a, b, i / count), mix(d, c, i / count), 0.03, 0.045)
  }
  const [nw, ne, se, sw]: XYZ[] = [
    [l, eaves, n],
    [r, eaves, n],
    [r, eaves, s],
    [l, eaves, s],
  ]
  glazed(ne, [hip, eaves, n], peak(hip), peak(r), 18)
  glazed([hip, eaves, s], se, peak(r), peak(hip), 18)
  glazed([hip, eaves, n], nw, [l, eaves, beam], peak(hip), 3)
  glazed(sw, [hip, eaves, s], peak(hip), [l, eaves, beam], 3)
  f.use('metal', iron)
  for (const z of [2.2]) f.bar([hip, eaves + 0.14, n + z], [r, eaves + 0.14, n + z], 0.05)
}
