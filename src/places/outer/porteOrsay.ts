import { groundBox } from '../../kit/kit.ts'
import { Form, raised as sheetOf } from '../cours/form.ts'
import { poly } from '../../kit/signs/pen.ts'
import { roman } from '../../kit/signs/roman.ts'
import { painting } from '../../kit/paintings.ts'
import { cart, kerbNorth, stalls, wayside } from './plan.ts'

// The Porte d'Orsay by Louis-Hippolyte Boileau, across the Quai d'Orsay.
// Two tall piers carry a painted canvas by Voguet over a round canopy.
// Sizes from A45692S and A45693S (17 July 1925) and plate II-49 of the report.
// Local x runs north along the front, y up, z east towards the town.
export const orsay = {
  inner: 3.6,
  outer: 4.47,
  half: 1.6,
  foot: 1.17,
  spring: 2.75,
  top: 19,
  canopy: 4.05,
}
const { inner, outer, half, foot, spring, top, canopy } = orsay

const face = 0xa89a88,
  flank = 0x8d93a0,
  band = 0xb9b6b4,
  timber = 0x7d6a58,
  black = 0x24252a,
  iron = 0x2b2c30,
  brass = 0xb4935a,
  navy = 0x353a48,
  board = 0x8f8a80
const both = [-1, 1] as const

type P = [number, number]
// Side view of a pier, seen as [forward, up]. Its head is rounded.
function profile(depth: number, y0: number, y1: number, r: number): P[] {
  const arc: P[] = Array.from({ length: 9 }, (_, i) => {
    const a = (i * Math.PI) / 16
    return [depth - r + r * Math.cos(a), y1 - r + r * Math.sin(a)]
  })
  return [[-depth, y0], [depth, y0], ...arc, ...arc.map(([z, y]): P => [-z, y]).reverse()]
}
// Dark teeth down both edges of a face, points inwards.
function teeth(f: Form, l: number, r: number, y0: number, y1: number, z: number) {
  f.use('plaster', black)
  const pitch = 0.24
  for (let y = y0; y + pitch < y1; y += pitch)
    for (const [e, s] of [
      [l, 1],
      [r, -1],
    ]) {
      const a = [e, y + 0.03, z] as const,
        b = [e, y + pitch - 0.03, z] as const,
        c = [e + s * 0.085, y + pitch - 0.05, z] as const
      if (s > 0) f.tri(a, c, b)
      else f.tri(a, b, c)
    }
}

function pier(f: Form, s: number) {
  const w = outer - inner,
    x = (s * (inner + outer)) / 2
  // Seen from the side, forward is +x of the slab's own drawing.
  const slab = (cx: number, width: number, depth: number, y0: number, y1: number, r: number) =>
    f.at(cx + width / 2, 0, 0, 90, () => f.slab(profile(depth, y0, y1, r), 0, width, [], true))
  f.use('plaster', flank)
  slab(x, w, half, spring, top, 0.55)
  // Rounded fins against the outer flank.
  slab(s * (outer + 0.165), 0.33, 1.15, spring, 7, 0.3)
  for (const t of [1, -1])
    f.at(0, 0, 0, t > 0 ? 0 : 180, () => {
      const c = t * x
      f.use('plaster', face)
      f.quad(
        [c - w / 2, spring, half + 0.004],
        [c + w / 2, spring, half + 0.004],
        [c + w / 2, top - 0.55, half + 0.004],
        [c - w / 2, top - 0.55, half + 0.004],
      )
      const head = profile(half + 0.004, spring, top + 0.004, 0.554).slice(2, 11)
      for (let i = 1; i < head.length; i++) {
        const [z, y] = head[i - 1],
          [Z, Y] = head[i]
        f.quad([c - w / 2, y, z], [c + w / 2, y, z], [c + w / 2, Y, Z], [c - w / 2, Y, Z])
      }
      teeth(f, c - w / 2, c + w / 2, spring + 0.1, top - 0.5, half + 0.009)
      // Groove up the middle, between two thin fillets.
      f.use('plaster', 0x4c4038)
      f.quad(
        [c - 0.022, spring, half + 0.008],
        [c + 0.022, spring, half + 0.008],
        [c + 0.022, top - 0.55, half + 0.008],
        [c - 0.022, top - 0.55, half + 0.008],
      )
      f.use('plaster', face, 1.08)
      for (const e of both) f.box(c + e * 0.045, spring, half + 0.01, 0.03, top - 0.55 - spring, 0.02)
      // Pale rounded bands divide it into seven lengths.
      f.use('plaster', band)
      for (let y = spring + 2.38; y < top - 0.8; y += 2.38)
        f.bar([c - w / 2 - 0.02, y, half], [c + w / 2 + 0.02, y, half], 0.17, 0.09)
      const o = t * s * (outer + 0.165)
      f.use('plaster', face)
      f.quad(
        [o - 0.165, spring, 1.154],
        [o + 0.165, spring, 1.154],
        [o + 0.165, 6.7, 1.154],
        [o - 0.165, 6.7, 1.154],
      )
      teeth(f, o - 0.165, o + 0.165, spring + 0.1, 6.65, 1.158)
    })
  // Black fluted drum on a dark plinth.
  f.use('stone', 0x3b3d42)
  f.box(x + s * 0.1, 0, 0, 1.5, foot - 0.12, 2 * half + 0.62, 0.03)
  f.box(x + s * 0.1, foot - 0.12, 0, 1.38, 0.12, 2 * half + 0.48, 0.02)
  f.use('metal', black)
  const b = w / 2 + 0.12,
    d = half + 0.13
  f.box(x, foot, 0, 2 * b - 0.04, spring - foot, 2 * d - 0.04)
  const rows = 8
  for (const t of both)
    for (let i = 0; i < rows; i++) {
      const u = x - b + 0.02 + ((i + 0.5) * (2 * b - 0.04)) / rows
      f.tube(
        [
          [u, foot + 0.06, t * (d - 0.03)],
          [u, spring - 0.06, t * (d - 0.03)],
        ],
        0.062,
        8,
      )
    }
  for (const t of both)
    for (let i = 0; i < 26; i++) {
      const v = -d + 0.06 + ((i + 0.5) * (2 * d - 0.12)) / 26
      f.tube(
        [
          [x + t * (b - 0.03), foot + 0.06, v],
          [x + t * (b - 0.03), spring - 0.06, v],
        ],
        0.062,
        6,
      )
    }
  f.use('metal', brass)
  for (const y of [foot, spring - 0.05]) f.box(x, y, 0, 2 * b + 0.06, 0.05, 2 * d + 0.06, 0.012)
}

function hanging(f: Form) {
  // Square beam, darker below.
  f.use('wood', 0x8c8274)
  f.box(0, 17.74, 0, 2 * inner + 0.1, 0.59, 0.62, 0.02)
  f.use('wood', 0x3c3630)
  f.box(0, 17.7, 0, 2 * inner, 0.04, 0.6)
  // Boards down both sides hold the canvas straight.
  f.use('wood', timber)
  for (const s of both) f.box(s * 2.755, 5.97, 0, 0.29, 11.75, 0.11, 0.015)
  // The head of the canvas hangs in six swags from its straps.
  const swags: P[] = [[-2.615, 16.9]]
  swags.push([2.615, 16.9])
  for (let i = 5; i >= 0; i--)
    for (let k = 0; k < 8; k++) {
      const t = k / 8,
        x = -2.615 + ((i + 1 - t) * 5.23) / 6
      swags.push([x, 17.5 - 0.42 * Math.sqrt(1 - (2 * t - 1) ** 2)])
    }
  swags.push([-2.615, 17.5])
  f.use('weave', 0x837667)
  f.slab(swags, -0.02, 0.05, [], true)
  f.use('wood', 0x6b5c4d)
  for (let i = 1; i < 6; i++) f.box(-2.615 + (i * 5.23) / 6, 16.95, 0.035, 0.05, 0.8, 0.02)
  // Bare linen behind the picture.
  f.use('weave', 0xa89c86)
  f.at(0, 0, 0, 180, () => f.slab(outline, -0.02, 0.03))
}
const outline: P[] = [
  [-2.615, 5.9],
  [-1.45, 5.43],
  [0, 5.02],
  [1.45, 5.48],
  [2.615, 5.97],
  [2.615, 16.97],
  [-2.615, 16.97],
]

function roof(f: Form) {
  f.use('plaster', navy)
  f.lathe(
    0,
    0,
    [
      [3.9, 0],
      [3.9, canopy - 0.03],
      [3.93, canopy],
      [3.93, canopy],
      [4.36, canopy],
      [4.36, canopy],
      [4.38, canopy + 0.05],
      [4.45, canopy + 0.05],
      [4.45, canopy + 0.05],
      [4.47, 0],
    ].map(([y, r]) => [y, r]),
    96,
  )
  // Two flood lamps lie on the rim and light the canvas.
  f.use('metal', black)
  for (const s of both) {
    f.box(s * 0.42, 4.46, 3.4, 0.56, 0.22, 0.4, 0.04)
    f.box(s * 0.42, 4.68, 3.38, 0.46, 0.07, 0.3, 0.03)
  }
  // Pale gilt letters follow the curve. Edges in metres from the middle (A45692S, A45693S):
  // wide capitals, one stroke broad and the rest thin.
  f.use('metal', 0xada998)
  for (const [c, l, r] of name) {
    const middle = Math.asin((l + r) / 2 / canopy),
      half = (r - l) / 2
    f.at(0, 0, 0, (-middle * 180) / Math.PI, () =>
      sheetOf(f, letter(c, half), canopy + 0.002, canopy + 0.022),
    )
  }
}
const name: [string, number, number][] = [
  ['P', -1.34, -1.17],
  ['O', -1.107, -0.898],
  ['R', -0.86, -0.67],
  ['T', -0.655, -0.462],
  ['E', -0.381, -0.2],
  ['D', -0.091, 0.118],
  ["'", 0.17, 0.212],
  ['O', 0.227, 0.436],
  ['R', 0.508, 0.735],
  ['S', 0.775, 0.93],
  ['A', 0.961, 1.145],
  ['Y', 1.179, 1.365],
]
const letter = (c: string, half: number) =>
  c === "'"
    ? [poly([-half, 4.24], [half, 4.24], [half * 0.2, 4.18], [-half * 0.4, 4.18])]
    : roman(c, -half, half, 4.07, 4.242, { broad: 0.056, thin: 0.014, left: true })

function gates(f: Form) {
  // Dark posts under the rim of the canopy.
  f.use('metal', navy)
  for (const s of both) f.box(s * 3.4, 0, 0, 0.24, 3.9, 1.1, 0.02)
  // Wrought iron: spears joined by pointed arches that overlap.
  f.use('metal', iron)
  const n = 44,
    l = -3.26,
    pitch = 6.52 / n
  for (let i = 0; i <= n; i++) {
    const x = l + i * pitch
    f.bar([x, 0.06, 0], [x, i % 2 ? 1.72 : 1.92, 0], 0.016)
    const y = i % 2 ? 1.72 : 1.92
    f.tri([x - 0.022, y, 0], [x + 0.022, y, 0], [x, y + 0.11, 0])
    f.tri([x + 0.022, y, 0], [x - 0.022, y, 0], [x, y + 0.11, 0])
    if (i + 4 > n) continue
    for (const y0 of [0.12, 0.86]) {
      const m = x + 2 * pitch
      let p = [x, y0, 0.012] as const
      for (let k = 1; k <= 6; k++) {
        const t = k / 6,
          q = [
            x + (m - x) * (1 - Math.cos((t * Math.PI) / 2)),
            y0 + 0.72 * Math.sin((t * Math.PI) / 2),
            0.012,
          ] as const
        f.bar(p, q, 0.012)
        f.bar([2 * m - p[0], p[1], -0.012], [2 * m - q[0], q[1], -0.012], 0.012)
        p = q
      }
    }
  }
  for (const y of [0.06, 0.84, 1.6]) f.box(0, y, 0, 6.56, 0.03, 0.035)
  // Four turnstiles before the grille.
  for (const x of [-3, -1.75, 1.75, 3]) {
    f.use('metal', iron)
    f.box(x, 0, 0.75, 0.1, 1.02, 0.1)
    f.box(x, 0, 0.75, 0.3, 0.05, 0.3)
    f.box(x, 0.94, 0.75, 0.34, 0.12, 0.34, 0.02)
    f.box(x + 0.32, 0, 0.75, 0.05, 1, 0.42)
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + 0.5
      f.bar([x, 0.86, 0.75], [x + 0.42 * Math.cos(a), 0.86, 0.75 + 0.42 * Math.sin(a)], 0.035)
    }
  }
  // The gatekeeper's booth stands in the middle.
  f.use('wood', 0x4b433c)
  f.box(0.08, 0.05, 0.75, 1.06, 2.2, 1, 0.012)
  f.box(0.08, 2.25, 0.75, 1.16, 0.08, 1.1, 0.015)
  f.use('wood', 0x3a332d)
  f.box(0.08, 0, 0.75, 1.12, 0.08, 1.06)
  for (const x of [-0.42, 0.08, 0.58]) f.box(x, 0.05, 1.26, 0.06, 2.2, 0.03)
  f.use('plaster', 0xe4e0d2)
  f.box(0.2, 1.45, 1.26, 0.24, 0.3, 0.012)
}

// Plank gates and fences close the footways on both sides. Plate II-49.
function sides(f: Form) {
  const leaf = (x0: number, x1: number, h: number, away = false) => {
    const n = Math.round((x1 - x0) / 0.15),
      w = (x1 - x0) / n
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + 0.5) * w,
        y = h + 0.06 * f.vary(1) - 0.06
      f.use('wood', board, f.vary(0.09))
      f.standing(() =>
        f.slab(
          [
            [x - w / 2 + 0.002, 0.06],
            [x + w / 2 - 0.002, 0.06],
            [x + w / 2 - 0.002, y],
            [x, y + 0.09],
            [x - w / 2 + 0.002, y],
          ],
          -0.012,
          0.024,
          [],
          true,
        ),
      )
    }
    // Three rails and a brace in each half, on the side towards the town (A45693S).
    f.use('wood', board, 1.22)
    const low = 0.12,
      mid = 1.24,
      high = h - 0.16
    for (const y of [low, mid, high]) f.box((x0 + x1) / 2, y, 0.036, x1 - x0, 0.1, 0.048, 0.004)
    const [near, far] = Math.abs(x0) < Math.abs(x1) === !away ? [x0, x1] : [x1, x0]
    for (const [y0, y1] of [
      [low + 0.1, mid],
      [mid + 0.1, high],
    ])
      f.bar([near, y0 + 0.02, 0.034], [far, y1 - 0.02, 0.034], 0.085, 0.036)
  }
  const post = (x: number) => {
    f.use('wood', board, 0.8)
    f.box(x, 0, 0, 0.16, 2.6, 0.16, 0.01)
  }
  for (const s of both) {
    const a = 5.2,
      b = 6.95,
      c = 8.7
    for (const x of [a - 0.1, c + 0.1]) post(s * x)
    // Carts went through on the north side. One leaf stands open there.
    if (s > 0) f.at(b, 0, 0, 82, () => leaf(-1.73, -0.02, 2.3))
    else leaf(-b + 0.02, -a - 0.02, 2.3)
    leaf(Math.min(s * c, s * b) + 0.02, Math.max(s * c, s * b) - 0.02, 2.3, true)
    // The fence runs on to the river wall and to the houses.
    leaf(Math.min(s * (c + 0.2), s * 12.4), Math.max(s * (c + 0.2), s * 12.4), 2)
    post(s * 12.5)
  }
}

// Two tram tracks with a slot for the current between the rails. They run up
// to the gate from the town.
// The town's own ground lies 3 cm higher than the bank, from 43 m out.
const townEnd = { from: 42.6, to: 62, half: 7.35, top: 0.045 }
function tracks(f: Form) {
  const { from, to, top } = townEnd
  // One strip of rail, eased up onto the town's ground.
  const rail = (x: number, width: number, high: number) => {
    const run = [
      [3.6, high],
      [from - 7, high],
      [from - 0.1, top + high],
      [to, top + high],
    ]
    for (let i = 0; i < 3; i++) {
      const [z0, y0] = run[i],
        [z1, y1] = run[i + 1]
      f.quad(
        [x - width / 2, y0, z0],
        [x - width / 2, y1, z1],
        [x + width / 2, y1, z1],
        [x + width / 2, y0, z0],
      )
    }
  }
  for (const middle of [-0.93, 1.42]) {
    // Worn bright on top, with the dark groove inside. The slot lies between.
    for (const s of both) {
      f.use('metal', 0xa39f96)
      rail(middle + s * 0.72, 0.06, 0.012)
      f.use('metal', 0x2a2a2c)
      rail(middle + s * 0.665, 0.04, 0.01)
    }
    f.use('metal', 0x8d8a83)
    for (const s of both) rail(middle + s * 0.045, 0.05, 0.011)
  }
}

// Two market booths with their gables to the kerb, on the right of A45693S.
// Both solve to the same size: 4.3 m across the eaves, 2.7 m to them and 3.8 m
// to the ridge. Inferred: the depth, the back and the far side. The lettering
// under the eaves and the pictures cannot be read, so both are left plain.
// Drawn with the gable towards +z and the town at +x.
const booth = { eave: 2.13, low: 2.68, ridge: 3.78, wall: 1.85, deep: 1.15, over: 0.34 }
function stall(f: Form) {
  const { eave, low, ridge, wall, deep, over } = booth
  const tar = 0x4a4744,
    red = 0x6b4a38,
    slope = (ridge - low) / eave
  // Boards stand on end and shrink apart.
  const boards = (from: number, to: number, y: number, top: (x: number) => number, z: number) => {
    const n = Math.round((to - from) / 0.17),
      w = (to - from) / n
    for (let i = 0; i < n; i++) {
      const x0 = from + i * w + 0.004,
        x1 = x0 + w - 0.008
      f.use('wood', tar, 0.8 * f.vary(0.16))
      f.standing(() =>
        f.slab(
          [
            [x0, y],
            [x1, y],
            [x1, top(x1)],
            [x0, top(x0)],
          ],
          z,
          0.024,
          [],
          true,
        ),
      )
    }
  }
  const under = (x: number) => ridge - 0.06 - Math.abs(x) * slope
  boards(-wall, wall, low - 0.34, under, deep - 0.024)
  boards(-wall, wall, 0.12, under, -deep)
  f.at(-wall, 0, 0, 90, () => boards(-deep, deep, 0.12, () => low, 0))
  // Posts, sill, floor and the counter round the two open sides.
  f.use('wood', tar, 0.7)
  for (const s of both)
    for (const z of [deep - 0.05, -deep + 0.05]) f.box(s * (wall - 0.05), 0, z, 0.1, low, 0.1, 0.008)
  f.box(0, 0.1, 0, 2 * wall, 0.04, 2 * deep)
  f.use('wood', red, 0.75)
  f.box(0, 0.98, deep - 0.12, 2 * wall + 0.06, 0.045, 0.52, 0.008)
  f.box(wall - 0.12, 0.98, -0.13, 0.52, 0.045, 2 * deep - 0.26, 0.008)
  boards(-wall, wall, 0.12, () => 0.98, deep - 0.1)
  f.at(wall - 0.1, 0, 0, -90, () => boards(-deep, deep, 0.12, () => 0.98, -0.024))
  // Long plain name boards below the eaves, and a rail with pictures over it.
  const front = (half: number, out: number, count: number) => {
    f.use('plaster', 0x4c4b4a, 0.85)
    f.box(0, low - 0.3, out, 2 * half, 0.24, 0.03, 0.006)
    f.use('wood', red, 1.05)
    f.box(0, 1.76, out, 2 * half, 0.08, 0.09, 0.008)
    for (let i = 0; i < count; i++) {
      const x = -half + ((i + 0.5) * 2 * half) / count,
        w = 0.42 * f.vary(0.14),
        h = 0.36 * f.vary(0.12)
      f.use('wood', 0x25211f, 0.9)
      f.box(x, 1.86, out - 0.01, w, h, 0.025, 0.004)
      f.use('plaster', [0x837d70, 0x6b6d6c, 0x8f846c][i % 3], 0.8)
      f.box(x, 1.9, out + 0.004, w - 0.08, h - 0.08, 0.004)
    }
  }
  front(wall - 0.1, deep + 0.03, 5)
  f.at(wall + 0.03, 0, 0, -90, () => front(deep - 0.12, 0, 4))
  // A sheet of paper hangs at the corner.
  f.use('plaster', 0xc2beb0)
  f.box(wall + 0.09, 1.4, deep - 0.28, 0.006, 0.36, 0.27)
  // Pale boards laid along the slope overlap, with red verges at the ends.
  const reach = deep + over
  for (const s of both)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * (eave + 0.02),
        b = ((i + 1) / 9) * (eave + 0.02) + 0.03,
        y = (x: number, up: number) => ridge - x * slope + up
      f.use('wood', 0xb4b3ae, 1.02 * f.vary(0.07))
      const c = [
        [a, y(a, 0)],
        [b, y(b, 0.014)],
        [b, y(b, 0.034)],
        [a, y(a, 0.02)],
      ].map(([x, h]) => [s * x, h])
      f.slab(s > 0 ? c : c.reverse(), -reach, 2 * reach, [], true)
    }
  f.use('wood', 0x9d9b95, 0.9)
  f.box(0, ridge + 0.005, 0, 0.16, 0.035, 2 * reach, 0.006)
  f.use('wood', red, 0.9)
  for (const z of [reach + 0.012, -reach - 0.012])
    for (const s of both) f.bar([s * 0.03, ridge - 0.05, z], [s * eave, low - 0.05, z], 0.024, 0.13)
}
// A tall case in a red frame on two runners, at the corner of the nearer booth.
// Its lower panel had a pale pattern that the plate does not resolve.
function showCase(f: Form) {
  const frame = 0x7f583f
  f.use('wood', frame, 0.7)
  for (const s of both) f.box(s * 0.28, 0, 0, 0.09, 0.09, 0.52, 0.006)
  const half = (y: number) => 0.37 + 0.045 * (y / 1.72)
  for (const s of both) f.bar([s * half(0.09), 0.09, 0], [s * half(1.74), 1.74, 0], 0.075, 0.4)
  for (const y of [0.13, 0.82, 1.7]) f.box(0, y - 0.04, 0, 2 * half(y) - 0.07, 0.085, 0.4, 0.006)
  f.use('plaster', 0xa7a79c, 0.95)
  f.box(0, 0.86, 0, 2 * half(0.86) - 0.07, 0.8, 0.33)
  f.use('plaster', 0xa89f84, 0.9)
  f.box(0, 0.17, 0, 2 * half(0.2) - 0.07, 0.62, 0.33)
}

// Long granite stones laid end to end along a line, their face on the line and
// their backs to the left of it.
function kerb(f: Form, line: readonly (readonly [number, number])[], top: (along: number) => number) {
  let along = 0
  for (let i = 1; i < line.length; i++) {
    const [x0, z0] = line[i - 1],
      [x1, z1] = line[i],
      long = Math.hypot(x1 - x0, z1 - z0),
      n = Math.max(1, Math.round(long / 1.05)),
      w = long / n
    // Bearing that carries the stones' own x along the line.
    const turn = (Math.atan2(z1 - z0, x1 - x0) * 180) / Math.PI
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n,
        high = top(along + t * long)
      f.use('stone', [0x9d9c98, 0xa9a7a0, 0x93938f][Math.floor(3 * f.random())], f.vary(0.05))
      f.at(x0 + t * (x1 - x0), 0, z0 + t * (z1 - z0), turn, () =>
        f.box(
          0,
          -0.1,
          -0.15,
          w - 0.012 + (long < 1.2 ? 0.03 : 0),
          0.1 + high + 0.008 * f.random(),
          0.3,
          0.018,
        ),
      )
    }
    along += long
  }
}

// The posts of the tram stops: white with a blue foot on the south side, on dark
// pedestals to the north. The lettering cannot be read, so the plates are plain.
function stops(f: Form) {
  const white = 0xc9ccce,
    blue = 0x2f4167
  const [first, second, third] = wayside
  f.at(first[0], 0, first[1], 0, () => {
    f.use('wood', blue)
    f.box(0, 0, 0, 0.15, 0.55, 0.12, 0.006)
    f.use('wood', white)
    f.box(0, 0.55, 0, 0.15, 3, 0.12, 0.006)
    f.use('plaster', white, 1.08)
    f.box(0.1, 2.17, 0.075, 0.27, 1.34, 0.025, 0.004)
  })
  f.at(second[0], 0, second[1], 0, () => {
    f.use('wood', blue)
    f.box(0, 0, 0, 0.17, 0.56, 0.13, 0.006)
    f.use('wood', white)
    f.box(0, 0.56, 0, 0.17, 4.4, 0.13, 0.006)
    // One small enamel plate for each line that stopped here.
    for (let i = 0; i < 13; i++) {
      const y = 2.42 + i * 0.196
      f.use('plaster', 0x65707f)
      f.box(0.12, y, 0.08, 0.3, 0.186, 0.012, 0.003)
      f.use('plaster', white, f.vary(0.04))
      f.box(0.12, y + 0.014, 0.087, 0.272, 0.158, 0.008)
    }
  })
  f.at(third[0], 0, third[1], 0, () => {
    f.use('metal', 0x2d3036)
    f.lathe(
      0,
      0,
      [
        [0, 0.17],
        [0.24, 0.17],
        [0.27, 0.14],
        [0.3, 0.13],
        [1.18, 0.12],
        [1.22, 0.15],
        [1.3, 0.13],
        [1.36, 0.06],
      ],
      8,
    )
    f.use('metal', white)
    f.lathe(
      0,
      0,
      [
        [1.36, 0.05],
        [3.08, 0.04],
        [3.1, 0.06],
        [3.14, 0.03],
      ],
      12,
    )
    f.lathe(
      0,
      0,
      [
        [3.12, 0.02],
        [3.15, 0.07],
        [3.22, 0.09],
        [3.29, 0.07],
        [3.32, 0],
      ],
      14,
    )
    f.use('plaster', white, 1.1)
    f.box(-0.02, 1.98, 0.075, 0.42, 0.76, 0.03, 0.006)
    f.use('plaster', 0x4b5566)
    f.box(-0.02, 2.74, 0.075, 0.46, 0.05, 0.04, 0.006)
  })
}

// A small delivery cart at the kerb. A45693S shows one front wheel, a pale
// shaft and part of the horse at the damaged edge of the plate. The horse is
// left out, and the body and its load of crates are inferred. The cart faces -z.
function wagon(f: Form) {
  const red = 0x553a30,
    green = 0x46493c,
    pale = 0xa8a294
  const wheel = (s: number, z: number, r: number) =>
    f.at(s * 0.5, r, z, 90, () => {
      const rim = (radius: number, thick: number, finish: 'wood' | 'metal', tone: number) => {
        f.use(finish, tone)
        f.tube(
          Array.from({ length: 33 }, (_, i) => {
            const a = (i / 32) * 2 * Math.PI
            return [radius * Math.cos(a), radius * Math.sin(a), 0] as [number, number, number]
          }),
          thick,
          8,
        )
      }
      rim(r - 0.035, 0.03, 'wood', red)
      rim(r - 0.012, 0.012, 'metal', 0x55524e)
      f.use('wood', red, 0.95)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 2 * Math.PI
        f.bar(
          [0.05 * Math.cos(a), 0.05 * Math.sin(a), 0],
          [(r - 0.05) * Math.cos(a), (r - 0.05) * Math.sin(a), 0],
          0.03,
          0.03,
        )
      }
      f.use('wood', red, 0.8)
      f.tube(
        [
          [0, 0, -0.1],
          [0, 0, 0.1],
        ],
        0.065,
        12,
      )
      f.use('metal', 0x3a3a3a)
      f.tube(
        [
          [0, 0, -0.13],
          [0, 0, 0.13],
        ],
        0.034,
        10,
      )
    })
  for (const s of both) {
    wheel(s, 0, 0.37)
    wheel(s, 1.55, 0.47)
  }
  f.use('metal', 0x3a3a3a)
  f.bar([-0.5, 0.37, 0], [0.5, 0.37, 0], 0.045, 0.045)
  f.bar([-0.5, 0.47, 1.55], [0.5, 0.47, 1.55], 0.045, 0.045)
  // Leaf springs under the floor.
  for (const s of both)
    for (const [z, y] of [
      [0, 0.41],
      [1.55, 0.51],
    ])
      for (let k = 0; k < 3; k++)
        f.tube(
          [-1, -0.5, 0, 0.5, 1].map((t) => [
            s * 0.36,
            y + k * 0.016 + (0.17 - k * 0.012) * t * t,
            z + t * (0.36 - 0.08 * k),
          ]),
          0.009,
          6,
        )
  const floor = 0.68
  f.use('wood', green, 0.8)
  for (const s of both) f.box(s * 0.36, floor - 0.08, 0.8, 0.07, 0.08, 2.5, 0.006)
  for (let i = 0; i < 6; i++) {
    f.use('wood', green, f.vary(0.1))
    f.box(-0.5 + (i + 0.5) / 6, floor, 0.8, 0.16, 0.03, 2.5, 0.003)
  }
  // Slatted sides between stakes, flared outwards.
  for (const s of both) {
    f.use('wood', green, 0.85)
    for (const z of [-0.38, 0.4, 1.2, 1.98])
      f.bar([s * 0.5, floor, z], [s * 0.6, floor + 0.5, z], 0.05, 0.04)
    for (let k = 0; k < 3; k++) {
      f.use('wood', green, 1.05 * f.vary(0.08))
      f.at(s * (0.535 + 0.035 * k), 0, 0.8, 0, () =>
        f.box(0, floor + 0.05 + 0.165 * k, 0, 0.022, 0.12, 2.48, 0.004),
      )
    }
  }
  for (const z of [-0.45, 2.05])
    for (let k = 0; k < 3; k++) {
      f.use('wood', green, f.vary(0.08))
      f.box(0, floor + 0.05 + 0.165 * k, z, 1.05 + 0.07 * k, 0.12, 0.022, 0.004)
    }
  // Board for the driver, and the crates.
  f.use('wood', green, 0.75)
  f.box(0, floor + 0.56, -0.3, 1.24, 0.035, 0.3, 0.006)
  for (const [x, y, z, turn] of [
    [-0.22, 0, 0.45, 3],
    [0.24, 0, 0.5, -4],
    [-0.2, 0, 1.15, -2],
    [0.25, 0, 1.2, 5],
    [-0.16, 0.31, 0.8, 11],
    [0.02, 0, 1.72, 88],
  ])
    f.at(x, floor + 0.03 + y, z, turn, () => {
      for (let k = 0; k < 3; k++)
        for (const s of both) {
          f.use('wood', 0x9a8468, f.vary(0.12))
          f.box(s * 0.2, 0.01 + k * 0.1, 0, 0.012, 0.08, 0.56)
          f.box(0, 0.01 + k * 0.1, s * 0.28, 0.4, 0.08, 0.012)
        }
      f.use('wood', 0x8a765c)
      f.box(0, 0.01, 0, 0.4, 0.012, 0.56)
      for (const s of both) for (const t of both) f.box(s * 0.18, 0, t * 0.26, 0.03, 0.3, 0.03)
    })
  // The shafts rest on the road.
  for (const s of both) {
    f.use('wood', pale)
    f.tube(
      [
        [s * 0.3, 0.5, -0.3],
        [s * 0.33, 0.44, -0.8],
        [s * 0.34, 0.27, -1.5],
        [s * 0.31, 0.1, -2.1],
        [s * 0.33, 0.035, -2.4],
      ],
      0.028,
      10,
    )
    f.use('metal', 0x3a3a3a)
    f.tube(
      [
        [s * 0.31, 0.12, -2.03],
        [s * 0.31, 0.09, -2.11],
      ],
      0.034,
      10,
    )
  }
  f.use('wood', pale, 0.9)
  f.bar([-0.42, 0.5, -0.36], [0.42, 0.5, -0.36], 0.06, 0.05)
}

export function porteOrsay() {
  const f = new Form(49)
  for (const s of both) pier(f, s)
  hanging(f)
  roof(f)
  gates(f)
  sides(f)
  tracks(f)
  for (const out of stalls.out) f.at(stalls.north, raised, out, 90, () => stall(f))
  f.at(6.66, raised, 24.75, 48, () => showCase(f))
  kerb(f, kerbNorth, () => raised)
  // Low stones before the gate, nearly flush where the trams passed.
  kerb(f, apron, (t) => 0.05 + 0.07 * Math.min(1, Math.max(0, Math.abs(t - 6.6) - 3) / 2))
  stops(f)
  f.at(cart.x, 0, cart.z, 0, () => wagon(f))
  return f
}
const raised = 0.15
const apron = [
  [-6.6, 2.1],
  [-5.2, 2.9],
  [-4, 3.8],
  [-2.9, 4.15],
  [2.9, 4.15],
  [4.1, 3.9],
  [5.1, 3],
  [5.35, 1.95],
] as const
// Hung in the frame of the building, see src/kit/paintings.ts.
export function orsayCanvas() {
  painting('voguet', outline, 0, 0, 0.03, { tone: 0x5f6273 })
  // Setts carry on over the town's ground to where the camera of A45693S stood.
  const { from, to, half, top } = townEnd
  groundBox(0, top - 0.5, (from + to) / 2, 2 * half, 0.5, to - from, 0xcdc8c1)
  // The pavement of the booths, in slices that follow its kerb.
  const back = 12.6
  for (let i = 1; i < kerbNorth.length; i++) {
    const [x0, z0] = kerbNorth[i - 1],
      [x1, z1] = kerbNorth[i],
      n = Math.max(1, Math.ceil(Math.abs(x1 - x0) / 0.12))
    for (let k = 0; k < n; k++) {
      const x = x0 + ((k + 0.5) / n) * (x1 - x0) + 0.15,
        a = z0 + (k / n) * (z1 - z0),
        b = z0 + ((k + 1) / n) * (z1 - z0)
      groundBox((x + back) / 2, -0.35, (a + b) / 2, back - x, 0.35 + raised, Math.abs(b - a), 0xcdc8c1)
    }
  }
  groundBox(0, -0.4, 2.9, 7.4, 0.45, 2.2, 0xcdc8c1)
}
