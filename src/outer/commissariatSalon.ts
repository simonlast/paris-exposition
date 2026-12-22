import { Form, type XYZ } from '../cours/form.ts'
import { parquet } from '../joinery.ts'
import type { P } from './alsace.ts'
import { facing } from '../albert/tousShell.ts'
import { gap, skin, type Gap } from '../albert/mairieSkin.ts'
import { column, floor, inside, salon, vestibule } from './commissariatPlan.ts'
import { friezeOf } from './commissariatFrieze.ts'
import { furnish } from './commissariatFurniture.ts'

// The grand salon of the Commissariat général, by Fressinet: eight marble columns under an openwork
// frieze, a glass ceiling, dark panelling below pale stuff and tall windows in the corners. From
// notices 00159176, 00159574, 00159575 and 00159576, with the camera of the first solved on the
// plan. They are black and white, so every colour is inferred from its tone. Gaulet's painting over
// the door is known only from a picture we may not show, so its wall is left plain.
export const walnut = 0x4a3222
const stuff = 0x9a9079
const white = 0xc3bcab
export const velvet = 0x4b3530
const dado = 2.54
const { ceiling } = salon
const glass = { x: 3.565, z: 1.78, y: 6.5, pane: 0.891 }

export function commissariatSalon() {
  const f = new Form(76)
  f.at(0, floor, 0, 0, () => {
    walls(f)
    greatDoor(f)
    windows(f)
    columns(f)
    beam(f)
    overhead(f)
    ground(f)
    furnish(f)
  })
  return f
}
// Milky glass, a form of its own because the day shines through it. Its painted swallows
// (notice 00159576) are left out.
export function commissariatGlass() {
  const f = new Form(76)
  const { x, z } = glass
  const y = floor + glass.y + 0.03
  f.use('plaster', 0xd6d2c4)
  f.quad([-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z])
  return f
}
const flute = 0.137
function walls(f: Form) {
  inside.forEach((_, i) => {
    // Seen from within, left and right change places.
    const [a, b] = [inside[(i + 1) % 8], inside[i]]
    facing(f, a, b, (w) => {
      const open: Gap[] =
        i === 0
          ? [gap(w / 2 - 3.05, w / 2 + 3.05, 0, vestibule.ceiling - floor)]
          : i === 4
            ? [gap(w / 2 - 1.29, w / 2 + 1.29, 0, 3.4)]
            : i % 2
              ? [gap(w / 2 - 0.72, w / 2 + 0.72, 0.1, 5.43)]
              : []
      dress(f, w, open)
      if (i === 2 || i === 6) sideDoor(f, w / 2)
      // Dark hangings on both sides of the great door, up to the height of its frame.
      if (i === 4)
        for (const e of [-1, 1]) {
          drape(f, w / 2 + e * 3.5, 0.95, 4.5, 0.12)
          f.use('oak', walnut, 0.8)
          f.board([1, 0, 0], () => f.box(w / 2 + e * 3.5, 4.42, 0.11, 1.1, 0.12, 0.22, 0.01))
        }
      if (i === 0) {
        // The way in from the lobby has a plain wooden lining.
        f.use('oak', walnut)
        f.board([0, 1, 0], () => {
          for (const s of [-1, 1]) f.box(w / 2 + s * 3.05, 0, -0.12, 0.12, 3.72, 0.34, 0.01)
        })
        f.board([1, 0, 0], () => f.box(w / 2, 3.66, -0.12, 6.22, 0.14, 0.34, 0.01))
      }
    })
  })
}
// Dark panels to the height of the door, stretched stuff in breadths above, a fluted band on top.
function dress(f: Form, w: number, open: readonly Gap[]) {
  const face = { f, curve: () => 0, tone: () => 1 }
  const free = (y: number, Y: number): P[] => {
    let runs: P[] = [[0, w]]
    for (const g of open) {
      if (g.head(0) <= y + 0.01 || g.foot(0) >= Y) continue
      runs = runs.flatMap(([a, b]): P[] => [
        [a, Math.min(b, g.from)],
        [Math.max(a, g.to), b],
      ])
    }
    return runs.filter(([a, b]) => b - a > 0.03)
  }
  skin(face, 'plaster', stuff, gap(0, w, dado, ceiling), open)
  for (const [a, b] of free(0, dado)) {
    // A dark ground, so that the joints between the panels stay dark.
    f.use('plaster', 0x1d140e)
    f.quad([a, 0, 0.004], [b, 0, 0.004], [b, dado, 0.004], [a, dado, 0.004])
    const n = Math.max(1, Math.round((b - a) / 0.86))
    for (let k = 0; k < n; k++) {
      const [l, r] = [a + ((b - a) * k) / n, a + ((b - a) * (k + 1)) / n]
      f.use('oak', walnut, f.vary(0.07))
      f.board([0, 1, 0], () => f.box((l + r) / 2, 0.36, 0.008, r - l - 0.006, dado - 0.42, 0.024, 0.003))
    }
    f.use('oak', walnut, 0.82)
    f.board([1, 0, 0], () => {
      f.box((a + b) / 2, 0, 0.02, b - a, 0.35, 0.05, 0.008)
      f.box((a + b) / 2, dado - 0.06, 0.018, b - a, 0.06, 0.05, 0.01)
    })
  }
  // Seams of the stuff, where one breadth meets the next.
  for (const [a, b] of free(dado, 5.4)) {
    const n = Math.max(1, Math.round((b - a) / 0.87))
    f.use('plaster', stuff, 0.82)
    for (let k = 1; k < n; k++) {
      const x = a + ((b - a) * k) / n
      f.quad(
        [x - 0.005, dado, 0.003],
        [x + 0.005, dado, 0.003],
        [x + 0.005, 5.58, 0.003],
        [x - 0.005, 5.58, 0.003],
      )
    }
  }
  for (const [a, b] of free(5.56, 5.9)) {
    const n = Math.max(1, Math.round((b - a) / flute))
    f.use('plaster', white)
    for (let k = 0; k < n; k++) {
      const [l, r] = [a + ((b - a) * k) / n, a + ((b - a) * (k + 1)) / n]
      hollow(f, l, r, 5.58, 5.9, 0.03)
    }
    f.box((a + b) / 2, 5.9, 0.02, b - a, 0.05, 0.05, 0.01)
  }
}
// One concave flute with a sharp edge on each side.
function hollow(f: Form, l: number, r: number, y0: number, y1: number, z: number) {
  const n = 5
  const at = (i: number): P => [l + ((r - l) * i) / n, z - 0.02 * Math.sin((Math.PI * i) / n)]
  for (let i = 0; i < n; i++) {
    const [[a, p], [b, q]] = [at(i), at(i + 1)]
    f.quad([a, y0, p], [b, y0, q], [b, y1, q], [a, y1, p])
  }
}
// The great double door in the north-west wall, set deep in a plain broad frame.
function greatDoor(f: Form) {
  const z = -salon.z
  const [half, head, out, top] = [1.29, 3.4, 1.89, 4.11]
  const frame = 0xa59c8a
  f.at(0, 0, z, 0, () => {
    f.use('plaster', frame)
    for (const s of [-1, 1]) {
      const [l, r] = s < 0 ? [-out, -half] : [half, out]
      const n = 4
      for (let k = 0; k < n; k++)
        hollow(f, l + ((r - l) * k) / n, l + ((r - l) * (k + 1)) / n, 0.43, head, 0.085)
      f.quad(
        [s * out, 0, s < 0 ? 0 : 0.085],
        [s * out, 0, s < 0 ? 0.085 : 0],
        [s * out, top, s < 0 ? 0.085 : 0],
        [s * out, top, s < 0 ? 0 : 0.085],
      )
      f.use('oak', walnut)
      f.board([1, 0, 0], () => f.box((l + r) / 2, 0, 0.05, r - l, 0.43, 0.09, 0.008))
      lamp(f, s * 1.62)
      f.use('plaster', frame)
    }
    f.slab(
      [
        [-out, head],
        [out, head],
        [out, top],
        [-out, top],
      ],
      0,
      0.085,
    )
    // The deep reveal, veneered like the leaves.
    const deep = 0.46
    f.use('oak', walnut, 0.9)
    f.board([0, 1, 0], () => {
      for (const s of [-1, 1]) f.box(s * (half + 0.02), 0, 0.08 - deep / 2, 0.05, head, deep, 0.006)
    })
    f.board([1, 0, 0], () => f.box(0, head - 0.03, 0.08 - deep / 2, 2 * half + 0.08, 0.06, deep, 0.006))
    const back = 0.08 - deep
    f.board([1, 0, 0], () => f.box(0, 2.86, back, 2 * half, 0.54, 0.05, 0.004))
    f.board([0, 1, 0], () => {
      for (const s of [-1, 1]) f.box(s * (half - 0.2), 0, back, 0.4, 2.86, 0.06, 0.006)
    })
    for (const s of [-1, 1]) veneer(f, s, 0.888, 2.86, back + 0.02)
  })
}
// A leaf of figured veneer: one bright panel, and a diamond laid in rays at its foot.
function veneer(f: Form, s: number, w: number, h: number, z: number) {
  const x = (t: number) => s * t
  f.use('oak', 0x5c3d27)
  f.board([0, 1, 0], () => f.box(x(w / 2), 0.02, z, w - 0.006, h - 0.02, 0.045, 0.004))
  const [l, r, y0, y1] = [0.12, w - 0.12, 0.16, h - 0.24]
  f.use('oak', walnut, 0.7)
  for (const y of [y0, 0.78, y1])
    f.board([1, 0, 0], () => f.box(x((l + r) / 2), y, z + 0.023, r - l, 0.012, 0.004))
  for (const t of [l, r]) f.board([0, 1, 0], () => f.box(x(t), y0, z + 0.023, 0.012, y1 - y0, 0.004))
  f.use('oak', 0x74502f)
  f.board([0, 1, 0], () => f.box(x((l + r) / 2), 0.8, z + 0.023, r - l - 0.03, y1 - 0.82, 0.004))
  // The rays all meet on the line between the leaves.
  const rays = 7
  for (let k = 0; k < rays; k++) {
    const point = (t: number): P => {
      const a = (Math.PI / 2) * t
      return [l + 0.02 + (r - l - 0.04) * Math.sin(a), 0.19 + 0.55 * Math.cos(a)]
    }
    const [p, q] = [point(k / rays), point((k + 1) / rays)]
    f.use('oak', k % 2 ? 0x74502f : 0x573a25)
    f.board([p[0] - l, p[1] - 0.19, 0], () => {
      const face: XYZ[] = [
        [x(l + 0.02), 0.19, z + 0.026],
        [x(q[0]), q[1], z + 0.026],
        [x(p[0]), p[1], z + 0.026],
      ]
      if (s < 0) face.reverse()
      f.tri(face[0], face[1], face[2])
    })
  }
  f.use('metal', 0xb8b2a4)
  f.box(x(0.07), 0.95, z + 0.05, 0.03, 0.72, 0.03, 0.008)
}
// An egg of white glass on a half post of dark wood, one at either side of the door.
function lamp(f: Form, x: number) {
  f.use('oak', walnut, 0.8)
  f.board([0, 1, 0], () => {
    f.lathe(
      x,
      0.09,
      [
        [0, 0.115],
        [1.28, 0.115],
        [1.28, 0.125],
        [1.31, 0.125],
        [1.31, 0],
      ],
      18,
    )
  })
  f.use('plaster', 0xd8d3c6)
  const egg = Array.from({ length: 13 }, (_, i) => {
    const a = -Math.PI / 2 + (Math.PI * i) / 12
    return [1.54 + 0.2 * Math.sin(a), 0.115 * Math.cos(a) * (1 + 0.12 * Math.sin(a))]
  })
  f.lathe(x, 0.12, egg, 22)
  f.lathe(
    x,
    0.12,
    [
      [1.31, 0.05],
      [1.37, 0.05],
      [1.37, 0],
    ],
    14,
  )
}
// The door in each end wall: a dark case with a cornice. Its leaves are shut.
function sideDoor(f: Form, x: number) {
  f.use('oak', walnut, 0.72)
  f.board([0, 1, 0], () => {
    for (const s of [-1, 1]) f.box(x + s * 0.86, 0, 0.07, 0.2, 2.78, 0.16, 0.01)
    for (const s of [-1, 1]) f.box(x + s * 0.38, 0.02, 0.045, 0.75, 2.7, 0.05, 0.006)
  })
  f.board([1, 0, 0], () => {
    f.box(x, 2.72, 0.07, 1.92, 0.14, 0.18, 0.01)
    f.box(x, 2.86, 0.09, 2.08, 0.1, 0.24, 0.02)
  })
  f.use('oak', walnut, 1.05)
  f.board([0, 1, 0], () => {
    for (const s of [-1, 1]) f.box(x + s * 0.38, 0.16, 0.074, 0.58, 2.4, 0.012, 0.004)
  })
  f.use('metal', 0xa69f8e)
  f.box(x + 0.05, 1.05, 0.1, 0.02, 0.2, 0.03, 0.006)
}
const corners = [1, 3, 5, 7] as const
const corner = (f: Form, i: number, fn: (w: number) => void) =>
  facing(f, inside[(i + 1) % 8], inside[i], fn)
function windows(f: Form) {
  for (const i of corners)
    corner(f, i, (w) => {
      const [l, r, y0, y1] = [w / 2 - 0.72, w / 2 + 0.72, 0.1, 5.43]
      f.use('plaster', white)
      for (const x of [l - 0.03, r + 0.03]) f.box(x, 0, -0.06, 0.07, y1 + 0.05, 0.22, 0.01)
      f.box(w / 2, y1, -0.06, r - l + 0.12, 0.06, 0.22, 0.01)
      f.box(w / 2, 0, -0.06, r - l, 0.1, 0.22, 0.01)
      sheet(f, l, r, y0, y1, -0.08)
      for (const s of [-1, 1]) drape(f, w / 2 + s * 1.16, 0.6, 5.3, 0.17)
      f.use('oak', walnut, 0.8)
      f.board([1, 0, 0], () => f.box(w / 2, 5.2, 0.17, 3.02, 0.2, 0.26, 0.01))
    })
}
// Leaded glass: a frame with a diamond cross above, and below it clouds of foliage in fine lead
// lines between two ferns. Measured on notice 00159575.
function sheet(f: Form, l: number, r: number, y0: number, y1: number, z: number) {
  f.use('pane', 0xaaa798)
  f.quad([l, y0, z], [r, y0, z], [r, y1, z], [l, y1, z])
  f.use('metal', 0x2a2825)
  const X = (t: number) => l + (r - l) * t
  const [mid, second] = [2.93, 2.49]
  const rod = (a: number, b: number, c: number, d: number, w: number) =>
    f.bar([X(a), b, z], [X(c), d, z], w, w * 1.3)
  for (const t of [0.01, 0.2, 0.8, 0.99]) rod(t, y0, t, y1, 0.026)
  for (const y of [y0 + 0.36, second, mid, y1 - 0.02]) rod(0, y, 1, y, 0.024)
  const [a, b] = [mid + 0.42, y1 - 0.36]
  const [cy, k] = [(a + b) / 2, 0.055]
  for (const y of [a, b]) rod(0.2, y, 0.8, y, 0.03)
  f.box(X(0.5), cy - 0.15, z, 0.13, 0.3, 0.03, 0.004)
  for (const s of [-1, 1])
    for (const [y, n] of [
      [a, cy - 0.15],
      [b, cy + 0.15],
    ])
      rod(0.5 + 0.3 * s, y, 0.5 + k * s, n, 0.014)
  // Clouds: arcs of [x, y, radius] in shares of the pane's width, with y from the lower bar.
  const w = r - l
  const at = (t: number, h: number): XYZ => [X(t), y0 + 0.36 + h * w, z]
  const arc = (t: number, h: number, q: number, from: number, to: number) => {
    const n = Math.max(6, Math.round(q * 60))
    f.tube(
      Array.from({ length: n + 1 }, (_, i) => {
        const e = ((from + ((to - from) * i) / n) * Math.PI) / 180
        return at(t + q * Math.cos(e), h + q * Math.sin(e))
      }).filter((p) => p[0] > l + 0.02 && p[0] < r - 0.02 && p[1] > y0 + 0.36 && p[1] < second),
      0.0035,
      4,
    )
  }
  for (const [t, h, q, from, to] of [
    [0.9, 0.75, 0.24, 40, 185],
    [0.93, 0.83, 0.17, 60, 200],
    [0.62, 0.6, 0.2, 20, 195],
    [0.66, 0.58, 0.13, 10, 200],
    [0.42, 0.42, 0.2, 30, 190],
    [0.5, 0.33, 0.17, 20, 215],
    [0.58, 0.31, 0.12, 0, 230],
    [0.72, 0.42, 0.13, -20, 180],
    [0.77, 0.62, 0.08, -60, 220],
    [0.08, 0.44, 0.12, 0, 150],
    [0.16, 0.38, 0.09, -10, 190],
    [0.24, 0.3, 0.1, -30, 170],
    [0.36, 0.24, 0.11, 20, 180],
    [0.65, 0.4, 0.05, -40, 250],
    [0.2, 0.47, 0.04, 0, 360],
  ])
    arc(t, h, q, from, to)
  // Two ferns lean outwards from the foot, and thin stems stand between them.
  for (const [t, h, T, H, s] of [
    [0.42, 0.02, 1, 0.82, 1],
    [0.16, 0.02, 0.02, 0.44, -1],
  ]) {
    f.tube([at(t, h), at(t + (T - t) * 0.55, h + (H - h) * 0.42), at(T, H)], 0.0045, 4)
    for (let i = 3; i < 13; i++) {
      const e = i / 13
      const [x, y] = [t + (T - t) * e, h + (H - h) * e * (0.8 + 0.2 * e)]
      f.tube([at(x, y), at(x - 0.02 * s, y + 0.13 * (1.1 - e))], 0.003, 3)
      if (x + 0.1 * s < 0.98 && x + 0.1 * s > 0.02)
        f.tube([at(x, y), at(x + 0.09 * s, y + 0.06 * (1.1 - e))], 0.003, 3)
    }
  }
  for (let i = 0; i < 9; i++) {
    const t = 0.3 + 0.045 * i
    f.tube([at(t, 0), at(t, 0.1 + 0.18 * f.random())], 0.003, 3)
  }
}
// A heavy curtain gathered beside a window. It hangs from a rod under the frieze to the floor.
export function drape(f: Form, x: number, wide: number, high: number, z: number) {
  const n = 80,
    rows = 14
  f.use('drugget', velvet)
  const shift = 7 * f.random()
  const at = (i: number, j: number): XYZ => {
    const t = i / n,
      h = j / rows
    // It is taken in a little at waist height and falls heavily below.
    const sag = 1 - 0.2 * Math.exp(-(((h - 0.42) / 0.2) ** 2)) + 0.05 * (1 - h)
    // Broad folds at the foot split into narrower ones towards the rod.
    const a = 2 * Math.PI * (5.2 * t + 0.35 * Math.sin(6 * t + shift)) + 0.5 * Math.sin(3 * h + 5 * t)
    const b = 2 * Math.PI * (11 * t + 0.3 * Math.sin(9 * t + 2 * shift))
    const depth = 0.075 * (1.1 - 0.5 * h) * Math.sin(a) + 0.028 * (0.35 + 0.65 * h) * Math.sin(b)
    return [x + (t - 0.5) * wide * sag + 0.012 * Math.sin(a + 1.3), high * h, z + depth]
  }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
      f.quad(a, b, c, d)
      f.quad(b, a, d, c)
    }
}
const posts: P[] = [-1, 1].flatMap((s) =>
  [-1, 1].flatMap((t): P[] => [
    [s * column.x, t * column.z],
    [s * column.X, t * column.Z],
  ]),
)
// Columns of veined marble with plain white caps.
function columns(f: Form) {
  for (const [x, z] of posts) {
    const r = 0.165
    f.use('stone', 0xb9b2a4)
    f.lathe(
      x,
      z,
      [
        [0, r + 0.05],
        [0.07, r + 0.05],
        [0.09, r + 0.02],
        [0.12, r],
      ],
      28,
    )
    const rows = 90,
      sides = 36
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < sides; i++) {
        const [y, Y] = [0.12 + (4.75 * j) / rows, 0.12 + (4.75 * (j + 1)) / rows]
        const [a, b] = [(2 * Math.PI * i) / sides, (2 * Math.PI * (i + 1)) / sides]
        const p = (e: number, h: number): XYZ => [x + r * Math.sin(e), h, z + r * Math.cos(e)]
        const c = (e: number, h: number) => clouded(x * 3 + r * Math.sin(e), h, z * 3 + r * Math.cos(e))
        const [A, B, C, D] = [p(a, y), p(b, y), p(b, Y), p(a, Y)]
        const [ta, tb, tc, td] = [c(a, y), c(b, y), c(b, Y), c(a, Y)]
        f.use('stone', 0xffffff)
        f.tri(A, B, C, undefined, undefined, [ta, tb, tc])
        f.tri(A, C, D, undefined, undefined, [ta, tc, td])
      }
    f.use('plaster', white)
    f.at(x, 0, z, 45, () => {
      f.lathe(
        0,
        0,
        [
          [4.84, r + 0.004],
          [4.86, r + 0.03],
          [4.89, r + 0.03],
          [4.91, r + 0.01],
        ],
        28,
      )
      f.box(0, 4.9, 0, 0.42, 0.15, 0.42, 0.014)
      f.box(0, 5.05, 0, 0.47, 0.09, 0.47, 0.012)
    })
  }
}
// Pale marble with drifting darker clouds and a few thin veins.
function clouded(x: number, y: number, z: number): XYZ {
  const wave =
    Math.sin(5.1 * y + 6 * x + 2 * Math.sin(3.3 * z + 1.9 * y)) +
    0.6 * Math.sin(13 * y - 9 * z + 2 * Math.sin(7 * x)) +
    0.4 * Math.sin(29 * y + 17 * x + 11 * z)
  const vein = Math.max(
    0,
    1 - Math.abs(Math.sin(4.3 * y + 7 * z - 5 * x + 1.4 * Math.sin(9 * y + 4 * x))) / 0.09,
  )
  const grain = Math.sin(61 * y + 40 * x) * Math.sin(53 * z - 47 * y + 3 * x)
  const t = 0.34 + 0.03 * wave - 0.07 * vein + 0.03 * grain
  return [t * 1.02, t * 0.9, t * 0.74]
}
// The eight-sided beam on the columns carries the frieze on its inner face.
const ring = (k: number): P[] => {
  const t = k * (Math.SQRT2 - 1)
  const [x, z, X, Z] = [column.x, column.z, column.X, column.Z]
  return [
    [-x - t, z + k],
    [x + t, z + k],
    [X + k, Z + t],
    [X + k, -Z - t],
    [x + t, -z - k],
    [-x - t, -z - k],
    [-X - k, -Z - t],
    [-X - k, Z + t],
  ]
}
function beam(f: Form) {
  const [near, far] = [ring(-0.19), ring(0.19)]
  const [low, high] = [column.top, ceiling]
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    facing(f, near[j], near[i], (w) => friezeOf(f, w, low, high))
    f.use('plaster', white, 0.94)
    facing(f, far[i], far[j], (w) => f.quad([0, low, 0], [w, low, 0], [w, high, 0], [0, high, 0]))
    f.quad(
      [near[i][0], low, near[i][1]],
      [near[j][0], low, near[j][1]],
      [far[j][0], low, far[j][1]],
      [far[i][0], low, far[i][1]],
    )
    // A fluted post over each column.
    f.use('plaster', white)
    const [px, pz] = near[i]
    const turn = Math.atan2(-pz, -px) - Math.PI / 2
    f.at(px, 0, pz, (turn * 180) / Math.PI, () => {
      f.box(0, low, 0, 0.3, high - low, 0.09, 0.01)
      for (const s of [-1, 0, 1])
        f.box(s * 0.085, low + 0.03, 0.05, 0.05, high - low - 0.06, 0.03, 0.012)
    })
  }
}
// White ceiling, a row of dentils, two steps up, and the light of 8 by 4 panes.
function overhead(f: Form) {
  const rim = [3.95, 2.2] as const
  const rect = (x: number, z: number) => [
    [-x, -z],
    [x, -z],
    [x, z],
    [-x, z],
  ]
  f.use('plaster', 0xc6c1b4)
  f.at(
    0,
    ceiling,
    0,
    0,
    () =>
      f.slab(
        inside.map(([x, z]) => [x, z]),
        0,
        0,
        [rect(rim[0], rim[1])],
      ),
    Math.PI / 2,
  )
  const drop = (x: number, z: number, y0: number, y1: number) => {
    for (const s of [-1, 1]) {
      const [a, b]: [XYZ, XYZ] = [
        [-x * s, y0, z * s],
        [x * s, y0, z * s],
      ]
      f.quad(b, a, [a[0], y1, a[2]], [b[0], y1, b[2]])
      const [c, d]: [XYZ, XYZ] = [
        [x * s, y0, z * s],
        [x * s, y0, -z * s],
      ]
      f.quad(d, c, [c[0], y1, c[2]], [d[0], y1, d[2]])
    }
  }
  const shelf = (x: number, z: number, X: number, Z: number, y: number) =>
    f.at(0, y, 0, 0, () => f.slab(rect(x, z), 0, 0, [rect(X, Z)]), Math.PI / 2)
  drop(rim[0], rim[1], ceiling, ceiling + 0.14)
  shelf(rim[0], rim[1], 3.76, 1.98, ceiling + 0.14)
  drop(3.76, 1.98, ceiling + 0.14, glass.y - 0.02)
  shelf(3.76, 1.98, glass.x, glass.z, glass.y - 0.02)
  drop(glass.x, glass.z, glass.y - 0.02, glass.y + 0.05)
  // Dentils round the rim.
  f.use('plaster', 0xcfcabd)
  const teeth = (n: number, from: P, to: P) => {
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n
      f.box(
        from[0] + (to[0] - from[0]) * t,
        ceiling - 0.035,
        from[1] + (to[1] - from[1]) * t,
        0.045,
        0.036,
        0.045,
      )
    }
  }
  const [x, z] = [rim[0] + 0.05, rim[1] + 0.05]
  for (const s of [-1, 1]) {
    teeth(84, [-x, s * z], [x, s * z])
    teeth(46, [s * x, -z], [s * x, z])
  }
  const y = glass.y + 0.03
  f.use('metal', 0x3a3733)
  for (let i = 0; i <= 8; i++) f.box(-glass.x + i * glass.pane, y - 0.03, 0, 0.035, 0.05, 2 * glass.z)
  for (let i = 0; i <= 4; i++) f.box(0, y - 0.03, -glass.z + i * glass.pane, 2 * glass.x, 0.05, 0.035)
}
// Parquet: a field of narrow strips, and along the walls a border of chevrons between pale lines.
function ground(f: Form) {
  const y = 0.004
  const border = 1.02
  const [x, z] = [salon.x, salon.z]
  const sum = x + z - salon.cut
  const octagon = (k: number): P[] => {
    const [X, Z, S] = [x - k, z - k, sum - k * Math.SQRT2]
    return [
      [S - Z, Z],
      [X, S - X],
      [X, X - S],
      [S - Z, -Z],
      [Z - S, -Z],
      [-X, X - S],
      [-X, S - X],
      [Z - S, Z],
    ]
  }
  const field = octagon(border)
  parquet(f, y, [field], { colour: 0x6f5238, turn: 45, width: 0.09, length: 0.62 })
  const edge = octagon(-0.02)
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    const strip = [edge[i], edge[j], field[j], field[i]]
    const way = (Math.atan2(edge[j][1] - edge[i][1], edge[j][0] - edge[i][0]) * 180) / Math.PI
    parquet(f, y, [strip], { colour: 0x5a4230, turn: way + 45, width: 0.075, length: 0.5 })
    // The pale line runs in a shallow zigzag, 3.2 m from point to point.
    const [a, b] = [edge[i], edge[j]]
    const w = Math.hypot(b[0] - a[0], b[1] - a[1])
    const n = Math.max(1, Math.round(w / 3.2)) * 2
    const [ux, uz] = [(b[0] - a[0]) / w, (b[1] - a[1]) / w]
    const inwards = Math.sign(-uz * -a[0] + ux * -a[1]) || 1
    const at = (t: number, d: number): XYZ => [
      a[0] + ux * w * t - uz * d * inwards,
      y + 0.004,
      a[1] + uz * w * t + ux * d * inwards,
    ]
    f.use('oak', 0xa39271)
    for (let k = 0; k < n; k++) {
      const [d0, d1] = k % 2 ? [0.42, 0.86] : [0.86, 0.42]
      const [p, q] = [at(k / n, d0), at((k + 1) / n, d1)]
      f.board([q[0] - p[0], 0, q[2] - p[2]], () => f.bar(p, q, 0.055, 0.008))
    }
  }
  // Under the opening to the lobby.
  parquet(
    f,
    y,
    [
      [
        [-3.05, z - 0.02],
        [3.05, z - 0.02],
        [3.05, z + 0.34],
        [-3.05, z + 0.34],
      ],
    ],
    {
      colour: 0x5a4230,
      turn: 0,
      width: 0.09,
      length: 0.8,
    },
  )
}
