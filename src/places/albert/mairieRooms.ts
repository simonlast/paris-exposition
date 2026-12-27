import { Color } from 'three'
import type { Form, XYZ } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { worn } from '../outer/espagneTile.ts'
import { back, bow, door, entry, hall, rear, riser, rooms as R, windows as w } from './mairiePlan.ts'
import { gap, skin, type Gap, type Skin } from './mairieSkin.ts'
import { ink, knob, run, white } from './mairieShell.ts'

// Inside the town hall: entry, vestibule and stair from the plan with its dimensions, the
// wedding hall from three photographs of 1925 and one of its fitting out. Colours are
// inferred, since every picture of the rooms is grey. The paintings by René Ligeron and the
// vultures by Raymond Andrieux are left out until a picture shows them well enough to copy.
const both = [-1, 1]
const landing = entry + 4 * riser
const oak = 0x8f6a42
const cream = 0xc8bda4
const wallpaint = 0xbfb6a2
export const level = { landing, stair: { from: -2.65, to: -4.4 }, porch: { from: -0.7, to: -1.55 } }
export const ceiling = 5.75
export function insideOf(f: Form) {
  vestibule(f)
  passage(f)
  weddingHall(f)
  mayor(f)
}
// A flat wall seen from inside: `a` at the left, `b` at the right.
function wallOf(
  f: Form,
  a: P,
  b: P,
  foot: number,
  head: number,
  hex: number,
  gaps: Gap[] = [],
  finish: 'plaster' | 'oak' = 'plaster',
) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1])
  const turn = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
  f.at(a[0], 0, a[1], turn, () =>
    skin({ f, curve: () => 0, tone: worn(a[0] + b[1], foot) }, finish, hex, gap(0, l, foot, head), gaps),
  )
}
// Small square tiles, each a little different, in the grid of the plan.
function tiled(f: Form, x0: number, x1: number, z0: number, z1: number, y: number) {
  const s = 0.118
  f.use('plaster', 0x7d766a)
  f.quad([x0, y - 0.003, z1], [x1, y - 0.003, z1], [x1, y - 0.003, z0], [x0, y - 0.003, z0])
  for (let i = 0; x0 + i * s < x1 - 0.01; i++)
    for (let k = 0; z0 + k * s < z1 - 0.01; k++) {
      const [a, b] = [x0 + i * s + 0.002, Math.min(x1, x0 + (i + 1) * s - 0.002)]
      const [c, d] = [z0 + k * s + 0.002, Math.min(z1, z0 + (k + 1) * s - 0.002)]
      f.use('tile', (i + k) % 2 ? 0xa39783 : 0xb1a690, f.vary(0.06))
      f.quad([a, y, d], [b, y, d], [b, y, c], [a, y, c])
    }
}
function stairs(f: Form, half: number, from: number, to: number, y: number, n: number) {
  const deep = (from - to) / (n - 1)
  for (let i = 0; i < n; i++) {
    const z = from - i * deep
    f.use('stone', 0xb9b2a3, f.vary(0.03))
    f.box(0, y + i * riser, z - deep / 2 - 0.02, 2 * half, riser, deep + 0.06, 0.012)
  }
}
function vestibule(f: Form) {
  const v = R.vestibule
  const { porch, stair } = level
  tiled(f, -v, v, porch.from, -0.02, entry)
  // The inner face of the curved front, with its lights.
  const holes: Gap[] = [gap(-door.half - 0.02, door.half + 0.02, 0, 3.72)]
  for (const s of both) {
    for (const [i, j] of [
      [0, 1],
      [2, 3],
    ])
      holes.push(gap(s * w.row.at[i], s * w.row.at[j], w.row.sill, w.row.head))
    holes.push(gap(s * w.side.from, s * w.side.to, w.side.sill, w.side.head))
  }
  f.at(0, 0, 0, 180, () =>
    skin(
      { f, curve: (x) => -(bow(x) - 0.3), tone: worn(3, entry) },
      'plaster',
      cream,
      gap(-v, v, entry - 0.02, ceiling),
      holes,
    ),
  )
  // Side walls, with a panelled dado.
  for (const s of both) {
    const [a, b]: P[] =
      s < 0
        ? [
            [-v, 0.1],
            [-v, R.front],
          ]
        : [
            [v, R.front],
            [v, 0.1],
          ]
    wallOf(f, a, b, entry - 0.02, ceiling, cream)
    f.at(s * v, 0, 0, s < 0 ? -90 : 90, () => {
      const at = (z: number) => (s < 0 ? -z : z)
      // Fielded panels between z = -1.6 and the hall, standing on the landing.
      for (let i = 0; i < 3; i++) panel(f, at(-2.12 - i * 0.92), landing, 0.9, 1.9)
    })
  }
  stairs(f, v, porch.from, porch.to, entry, 4)
  tiled(f, -v, v, R.front, porch.to - 0.02, landing)
  stairs(f, R.stair, stair.from, stair.to, landing, 8)
  // The end of the hall floor above the landing.
  f.use('plaster', cream, 0.95)
  for (const s of both) {
    f.use('plaster', cream, 0.95)
    const [a, b] = s > 0 ? [R.stair, v] : [-v, -R.stair]
    f.quad([a, landing, stair.to], [b, landing, stair.to], [b, hall, stair.to], [a, hall, stair.to])
    // Strings that close the sides of the stair.
    const line = [
      [-stair.from, landing],
      [-stair.to, landing],
      [-stair.to, hall + 0.04],
      [-stair.from - 0.05, landing + riser + 0.06],
      [-stair.from - 0.05, landing],
    ]
    f.at(s * (R.stair + 0.03), 0, 0, s > 0 ? -90 : 90, () =>
      f.slab(
        line.map(([z, y]) => [s > 0 ? z : -z, y]),
        -0.05,
        0.05,
        [],
        true,
      ),
    )
    rail(f, s)
  }
  f.use('plaster', 0xcfc7b4)
  f.quad([-v, ceiling, R.passage[1]], [v, ceiling, R.passage[1]], [v, ceiling, 1.0], [-v, ceiling, 1.0])
  // A cove round the ceiling.
  for (const s of both)
    f.at(s * v, 0, 0, s < 0 ? -90 : 90, () => {
      const [a, b] = s < 0 ? [0, -R.front] : [R.front, 0]
      f.use('plaster', 0xcfc7b4)
      run(
        { f, curve: () => 0, tone: () => 1 },
        a,
        b,
        ceiling - 0.22,
        [
          [0, 0],
          [0.03, 0.02],
          [0.05, 0.09],
          [0.12, 0.17],
          [0.22, 0.219],
        ],
        2,
      )
    })
}
// One of the ELO boards made to Guimard's drawing, 0.96 by 1.90 m: a field under a sunk
// moulding between slim uprights.
export function panel(f: Form, x: number, y: number, wide: number, tall: number) {
  f.use('oak', oak)
  f.board([0, 1, 0], () => f.box(x, y, 0.012, wide, tall, 0.024))
  for (const s of both)
    f.board([0, 1, 0], () => f.box(x + s * (wide / 2 - 0.05), y, 0.03, 0.1, tall, 0.016, 0.005))
  for (const [v, h] of [
    [0, 0.24],
    [tall - 0.19, 0.19],
  ])
    f.board([1, 0, 0], () => f.box(x, y + v, 0.03, wide - 0.2, h, 0.016, 0.005))
  const [l, r, b, t] = [x - wide / 2 + 0.115, x + wide / 2 - 0.115, y + 0.255, y + tall - 0.205]
  f.use('oak', oak, 0.8)
  for (const [p, q] of [
    [l, b],
    [r, b],
  ])
    f.board([0, 1, 0], () => f.box(p, q, 0.028, 0.022, t - b, 0.022, 0.006))
  for (const q of [b, t])
    f.board([1, 0, 0], () => f.box(x, q - 0.011, 0.028, r - l, 0.022, 0.022, 0.006))
  // Two long leaves stand in the corners of the head.
  f.use('oak', oak, 1.12)
  for (const s of both)
    f.tube(
      [
        [x + s * (wide / 2 - 0.05), t - 0.35, 0.04],
        [x + s * (wide / 2 - 0.055), t - 0.1, 0.05],
        [x + s * (wide / 2 - 0.03), t + 0.1, 0.055],
      ],
      (k) => 0.007 + 0.016 * Math.sin(Math.PI * k),
      7,
    )
}
// Wrought rail of the stair: slim bars under an oak handrail, with one scroll in three.
function rail(f: Form, s: number) {
  const { stair } = level
  const x = s * (R.stair + 0.02)
  const slope = (z: number) =>
    landing + riser + ((hall - landing - riser) * (stair.from - z)) / (stair.from - stair.to)
  const path: XYZ[] = []
  path.push(
    [x, slope(stair.from) + 0.62, stair.from + 0.16],
    [x, slope(stair.from) + 0.84, stair.from + 0.04],
  )
  for (let i = 1; i <= 8; i++) {
    const z = stair.from + ((stair.to - stair.from) * i) / 8
    path.push([x, slope(z) + 0.88, z])
  }
  // It turns out along the edge of the hall.
  path.push(
    [x + s * 0.03, hall + 0.94, stair.to - 0.07],
    [x + s * 0.14, hall + 0.95, stair.to - 0.1],
    [s * R.vestibule, hall + 0.95, stair.to - 0.1],
  )
  f.use('wood', 0x6d4a2c)
  f.tube(path, 0.029, 9)
  f.use('metal', ink)
  f.tube(
    path.map(([a, b, c]): XYZ => [a, b - 0.1, c]),
    0.009,
    6,
  )
  f.tube(
    path.slice(1).map(([a, b, c]): XYZ => [a, b - 0.78, c]),
    0.009,
    6,
  )
  let k = 0
  const bar = (a: number, y: number, z: number) => {
    f.bar([a, y - 0.78, z], [a, y, z], 0.014)
    if (k++ % 3 === 1) {
      for (const t of both) {
        const curl = Array.from({ length: 14 }, (_, i): XYZ => {
          const g = -0.4 + (i / 13) * 4.6
          const q = 0.052 * (1 - 0.55 * (i / 13))
          return [a, y - 0.32 + t * 0.1 + q * Math.sin(g) * t, z + 0.02 + q * Math.cos(g)]
        })
        f.tube(curl, 0.0075, 5)
      }
      f.at(a, y - 0.32, z, 0, () => knob(f, 0.024))
    }
  }
  for (let z = stair.from - 0.02; z > stair.to; z -= 0.115) bar(x, slope(z) + 0.88, z)
  for (let a = R.stair + 0.16; a < R.vestibule; a += 0.115) bar(s * a, hall + 0.95, stair.to - 0.1)
  // The newel ends in a flat bud.
  f.lathe(
    x,
    stair.from + 0.1,
    [
      [landing, 0.06],
      [landing + 0.05, 0.05],
      [landing + 0.09, 0.026],
      [landing + 0.8, 0.022],
      [landing + 0.86, 0.05],
      [landing + 0.93, 0.055],
      [landing + 1.0, 0.03],
      [landing + 1.02, 0.002],
    ],
    14,
  )
}
// The passage that runs across the house at the head of the stair. Its doors are closed.
function passage(f: Form) {
  const [near, far] = R.passage
  const end = 3.86
  tiled(f, -end, end, far - 0.22, near + 0.32, hall)
  const top = ceiling
  for (const s of both) {
    const a: P = s < 0 ? [-end, near + 0.22] : [R.vestibule, near + 0.22]
    const b: P = s < 0 ? [-R.vestibule, near + 0.22] : [end, near + 0.22]
    // From the passage these walls run the other way.
    wallOf(f, b, a, hall, top, wallpaint)
    f.at((s * (end + R.vestibule)) / 2, hall, near + 0.22, 180, () => leaf(f, 0.84, 2.25))
    const [p, q]: P[] =
      s < 0
        ? [
            [-end, near + 0.22],
            [-end, far],
          ]
        : [
            [end, far],
            [end, near + 0.22],
          ]
    wallOf(f, p, q, hall, top, wallpaint)
    f.at(s * end, hall, (near + far) / 2 + 0.08, s < 0 ? -90 : 90, () => leaf(f, 0.9, 2.25))
    f.use('plaster', 0xcfc7b4)
    const [l, r] = s < 0 ? [-end, -R.vestibule] : [R.vestibule, end]
    f.quad([l, top, far], [r, top, far], [r, top, near + 0.22], [l, top, near + 0.22])
  }
  // Wall to the wedding hall with its wide opening.
  wallOf(f, [-end, far], [end, far], hall, top, wallpaint, [gap(end - 1.02, end + 1.02, 0, hall + 2.5)])
  f.use('oak', oak, 0.95)
  for (const s of both) {
    f.board([0, 1, 0], () => f.box(s * 1.05, hall, far + 0.02, 0.12, 2.56, 0.05, 0.012))
    f.board([0, 1, 0], () => f.box(s * 1.0, hall, (far + R.rear) / 2, 0.05, 2.5, far - R.rear + 0.04))
  }
  f.board([1, 0, 0], () => f.box(0, hall + 2.5, far + 0.02, 2.22, 0.12, 0.05, 0.012))
  f.board([1, 0, 0], () => f.box(0, hall + 2.47, (far + R.rear) / 2, 2.0, 0.05, far - R.rear + 0.04))
}
// An oak door of the house: fields that meet in a point, as on the folding doors of the hall.
function leaf(f: Form, wide: number, tall: number, frame = true) {
  f.use('oak', oak, f.vary(0.04))
  f.board([0, 1, 0], () => f.box(0, 0.01, 0.03, wide, tall, 0.04, 0.004))
  const [l, t] = [wide / 2, 0.018]
  for (const s of both)
    f.board([0, 1, 0], () => f.box(s * (l - 0.055), 0.01, 0.05 + t / 2, 0.11, tall, t, 0.005))
  for (const [y, h] of [
    [0.01, 0.2],
    [tall - 0.12, 0.12],
  ])
    f.board([1, 0, 0], () => f.box(0, y, 0.05 + t / 2, wide - 0.22, h, t, 0.005))
  // Slanting rails lead up to the meeting stile, one above the other.
  for (const y of [0.3, 0.56])
    f.board([1, 0.3, 0], () =>
      f.bar([-l + 0.1, y * tall, 0.05 + t / 2], [l - 0.1, (y + 0.09) * tall, 0.05 + t / 2], t, 0.07),
    )
  f.use('metal', 0x9a8450)
  f.at(l - 0.06, 1.02, 0.1, 0, () => knob(f, 0.027))
  f.box(l - 0.06, 0.92, 0.072, 0.04, 0.2, 0.008, 0.003)
  if (!frame) return
  f.use('oak', oak, 0.88)
  for (const s of both)
    f.board([0, 1, 0], () => f.box(s * (l + 0.05), 0, 0.045, 0.1, tall + 0.1, 0.09, 0.014))
  f.board([1, 0, 0], () => f.box(0, tall + 0.01, 0.045, wide + 0.2, 0.1, 0.09, 0.014))
}

// The wedding hall. The ceiling is a wide flat arch with dark ribs and a sky of small stars.
const room = { near: R.rear, far: back + 0.28, half: R.mariages, dado: 1.78, open: 1.55, head: 2.92 }
const lintel = 2.62
const spring = 3.42
const crown = 4.92
// Outline of the ceiling from the wall over the doors to the windows, as distance and height.
const vault = (inset = 0): P[] => {
  const deep = room.near - room.far
  const o: P[] = []
  const r = 1.45
  const n = 12
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * (Math.PI / 2)
    o.push([r * (1 - Math.cos(a)) + inset, spring + (crown - spring) * Math.sin(a) - inset])
  }
  return [...o, ...o.map(([d, y]): P => [deep - d, y]).reverse()]
}
const veins = new Color()
export function marble(f: Form, x: number, y: number, wide: number, tall: number, seed: number) {
  // Pale slabs with sharp dark veins, as in the photographs. The course of the veins is free.
  const s = 0.028
  const [n, m] = [Math.ceil(wide / s), Math.ceil(tall / s)]
  const vein = (u: number, v: number) => {
    const p = u + seed * 3.7,
      q = v * 1.1
    const bend =
      0.32 * Math.sin(2.3 * q + seed) +
      0.14 * Math.sin(5.9 * q + 2 * p) +
      0.06 * Math.sin(13 * q - 3 * p)
    const a = Math.abs(Math.sin(2.4 * (p * 0.9 + q * 0.55) + 2.2 * bend))
    const b = Math.abs(Math.sin(4.7 * (p * 0.5 - q * 0.8) + 3.1 * bend + seed))
    const cloud = 0.04 * Math.sin(3.1 * p + 1.7 * q) + 0.03 * Math.sin(7 * p - 4 * q)
    return 0.95 + cloud - 0.5 * Math.exp(-a * 17) - 0.26 * Math.exp(-b * 24)
  }
  f.use('glaze', 0xffffff)
  const tint = (u: number, v: number): XYZ => {
    const k = vein(u, v)
    veins.set(0xcfc8b8).multiplyScalar(k)
    return [veins.r, veins.g * (0.97 + 0.03 * k), veins.b * (0.92 + 0.08 * k)]
  }
  for (let i = 0; i < n; i++)
    for (let k = 0; k < m; k++) {
      const [a, b] = [(wide * i) / n, (wide * (i + 1)) / n]
      const [c, d] = [(tall * k) / m, (tall * (k + 1)) / m]
      const at = (u: number, v: number): XYZ => [x - wide / 2 + u, y + v, 0.02]
      f.tri(at(a, c), at(b, c), at(b, d), undefined, undefined, [tint(a, c), tint(b, c), tint(b, d)])
      f.tri(at(a, c), at(b, d), at(a, d), undefined, undefined, [tint(a, c), tint(b, d), tint(a, d)])
    }
}
function weddingHall(f: Form) {
  const { near, far, half, dado, open, head } = room
  const deep = near - far
  // Narrow oak boards along the room.
  const wide = 0.09
  for (let i = 0; i * wide < deep; i++) {
    const z = near - (i + 0.5) * wide
    let x = -half - 1.6 * f.random()
    while (x < half) {
      const l = 1.3 + 1.1 * f.random()
      const [a, b] = [Math.max(-half - 0.2, x), Math.min(half + 0.2, x + l)]
      f.use('oak', 0x9a7448, f.vary(0.07))
      if (b - a > 0.02)
        f.board([1, 0, 0], () =>
          f.quad(
            [a, hall, z + wide / 2 - 0.0008],
            [b - 0.0012, hall, z + wide / 2 - 0.0008],
            [b - 0.0012, hall, z - wide / 2],
            [a, hall, z - wide / 2],
          ),
        )
      x += l
    }
  }
  f.use('wood', 0x2d2117)
  f.quad(
    [-half - 0.2, hall - 0.004, near],
    [half + 0.2, hall - 0.004, near],
    [half + 0.2, hall - 0.004, far],
    [-half - 0.2, hall - 0.004, far],
  )
  f.at(0, hall, 0, 0, () => {
    // Wall with the folding doors. In this frame x runs from the mayor's side.
    f.at(0, 0, near, 180, () => {
      for (const s of both) {
        marble(f, s * 1.8, 0.16, 1.36, lintel - 0.2, 3 + s)
        plinth(f, s * 1.8, 1.44)
        // Two leaves folded back against the marble.
        f.at(s * 1.12, 0.012, 0.03, 0, () =>
          f.at(s * 0.29, 0, 0.02, 0, () => leaf(f, 0.56, 2.44, false)),
        )
        f.at(s * 1.12, 0.012, 0.085, 0, () =>
          f.at(s * 0.29, 0, 0.03, 0, () => leaf(f, 0.56, 2.44, false)),
        )
      }
      // The long dark frieze over the doors. Andrieux's vultures belong here.
      f.use('oak', 0x5f4028)
      f.board([1, 0, 0], () => f.box(0, lintel, 0.03, 2 * half, spring - lintel, 0.06))
      moulding(f, -half, half, lintel, 0.06)
      moulding(f, -half, half, spring - 0.05, 0.06)
    })
    // Wall of the great windows, from inside.
    f.at(0, 0, far, 0, () => {
      const holes: Gap[] = []
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * rear.pitch
        holes.push(gap(x - 0.36, x + 0.36, rear.large.sill - hall, rear.large.transom[0] - hall))
        holes.push(gap(x - 0.36, x + 0.36, rear.large.transom[1] - hall, rear.large.head - hall))
      }
      skin({ f, curve: () => 0, tone: worn(8, 0) }, 'plaster', cream, gap(-half, half, 0, crown), holes)
      f.use('oak', oak, 0.9)
      for (let i = 0; i < 6; i++) {
        const x = (i - 2.5) * rear.pitch
        f.board([0, 1, 0], () => f.box(x, 0, 0.05, 0.13, 3.72, 0.1, 0.02))
        // A long bud on every post, as beside the door in the photograph of the opening.
        f.tube(
          [
            [x, 1.5, 0.1],
            [x, 1.66, 0.12],
            [x, 1.86, 0.125],
            [x, 2.02, 0.1],
          ],
          (t) => 0.012 + 0.042 * Math.sin(Math.PI * Math.min(1, t * 1.05)),
          9,
        )
      }
      f.board([1, 0, 0], () =>
        f.box(0, rear.large.sill - hall - 0.07, 0.07, 2 * half, 0.06, 0.14, 0.014),
      )
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * rear.pitch
        f.at(x, 0, 0, 0, () => panel(f, 0, 0.02, 0.8, 0.78))
      }
    })
    // The two ends: a wide opening between marble, and the painted field over it.
    for (const s of both)
      f.at(s * half, 0, (near + far) / 2, s < 0 ? -90 : 90, () => {
        const d = deep / 2
        const line = vault()
        const pts = line.map(([a, y]) => [a - d, y])
        const field = [[-d, dado], ...[[-d, spring]], ...pts, [d, dado]]
        f.use('plaster', s > 0 ? 0xa99c7c : 0x9d9a7f, 0.95)
        f.slab(field, 0, 0, [
          [
            [-open, dado],
            [open, dado],
            [open, head],
            [-open, head],
          ].map(([x, y]) => [x, y === dado ? dado + 1e-4 : y]),
        ])
        for (const t of both) {
          const m = (d - open) / 2 - 0.03
          marble(f, t * (open + 0.06 + m), 0.16, 2 * m, dado - 0.16, 9 + 2 * t + s)
          plinth(f, t * (open + 0.06 + m), 2 * m)
          f.use('oak', oak, 0.92)
          f.board([0, 1, 0], () => f.box(t * (open + 0.03), 0, 0.03, 0.12, head + 0.05, 0.12, 0.02))
          f.board([0, 1, 0], () => f.box(t * (open + 0.02), 0, -0.1, 0.04, head, 0.2))
        }
        f.board([1, 0, 0], () => f.box(0, head, 0.03, 2 * open + 0.2, 0.12, 0.12, 0.02))
        moulding(f, open + 0.09, d, dado, 0.02)
        moulding(f, -d, -open - 0.09, dado, 0.02)
        // The starry band that frames the field.
        arch(f, d, 0.02, 0.34)
      })
    ceilingOf(f, half, near)
  })
}
function plinth(f: Form, x: number, wide: number) {
  f.use('oak', oak, 0.7)
  f.board([1, 0, 0], () => f.box(x, 0, 0.025, wide, 0.16, 0.05, 0.012))
}
function moulding(f: Form, a: number, b: number, y: number, z: number) {
  f.use('oak', 0x5a3c24)
  f.board([1, 0, 0], () => {
    f.box((a + b) / 2, y - 0.02, z + 0.02, b - a, 0.06, 0.05, 0.012)
    f.box((a + b) / 2, y + 0.04, z + 0.012, b - a, 0.028, 0.03, 0.008)
  })
}
const sky = 0xb3a987
const star = 0xd9c891
function arch(f: Form, d: number, z: number, wide: number) {
  const line = vault().map(([a, y]): P => [a - d, y])
  const full: P[] = [[-d, dadoTop], ...line, [d, dadoTop]]
  const inner = shrink(full, wide)
  f.use('plaster', sky, 0.92)
  for (let i = 1; i < full.length; i++) {
    const [a, b, c, e] = [full[i - 1], full[i], inner[i], inner[i - 1]]
    f.quad(
      [e[0], e[1], z + 0.05],
      [c[0], c[1], z + 0.05],
      [b[0], b[1], z + 0.05],
      [a[0], a[1], z + 0.05],
    )
    f.quad(
      [e[0], e[1], z - 0.02],
      [c[0], c[1], z - 0.02],
      [c[0], c[1], z + 0.05],
      [e[0], e[1], z + 0.05],
    )
  }
  f.use('oak', 0x5a3c24)
  f.tube(
    inner.map(([x, y]): XYZ => [x, y, z + 0.055]),
    0.022,
    6,
  )
  dots(f, full, inner, z + 0.053)
}
const dadoTop = 1.86
const shrink = (line: readonly P[], by: number): P[] =>
  line.map(([x, y], i) => {
    const a = line[Math.max(0, i - 1)],
      b = line[Math.min(line.length - 1, i + 1)]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [x + ((b[1] - a[1]) / l) * by, y - ((b[0] - a[0]) / l) * by]
  })
// Little stars, scattered as if by hand.
function dots(f: Form, a: readonly P[], b: readonly P[], z: number) {
  f.use('plaster', star)
  for (let i = 1; i < a.length; i++) {
    const l = Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1])
    const n = Math.round(l * 34)
    for (let k = 0; k < n; k++) {
      const [t, u] = [f.random(), 0.1 + 0.8 * f.random()]
      const p = [0, 1].map((q) => a[i - 1][q] + (a[i][q] - a[i - 1][q]) * t)
      const q = [0, 1].map((e) => b[i - 1][e] + (b[i][e] - b[i - 1][e]) * t)
      const [x, y] = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]
      const s = 0.009 + 0.007 * f.random()
      f.quad([x - s, y, z], [x, y - s, z], [x + s, y, z], [x, y + s, z])
    }
  }
}
function ceilingOf(f: Form, half: number, near: number) {
  const line = vault()
  const xs = 24
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [nx, ny] = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]
    for (let k = 0; k < xs; k++) {
      const [x, X] = [-half + (2 * half * k) / xs, -half + (2 * half * (k + 1)) / xs]
      f.use('plaster', sky, f.vary(0.02))
      f.quad(
        [x, b[1], near - b[0]],
        [X, b[1], near - b[0]],
        [X, a[1], near - a[0]],
        [x, a[1], near - a[0]],
      )
    }
    f.use('plaster', star)
    const n = Math.round(l * 2 * half * 26)
    for (let k = 0; k < n; k++) {
      const [x, t, s] = [-half + 2 * half * f.random(), f.random(), 0.009 + 0.008 * f.random()]
      const at = (dx: number, dt: number): XYZ => {
        const q = t + dt / l
        return [
          x + dx,
          a[1] + (b[1] - a[1]) * q + ny * 0.004,
          near - (a[0] + (b[0] - a[0]) * q + nx * 0.004),
        ]
      }
      f.quad(at(0, s), at(s, 0), at(0, -s), at(-s, 0))
    }
  }
  // Four dark ribs, each of three rolls, and pale scrolls at the foot of every bay.
  for (let i = 0; i < 5; i++) {
    const x = -half + 0.06 + ((2 * half - 0.12) * i) / 4
    for (const [dx, r, d] of [
      [0, 0.045, 0.03],
      [-0.065, 0.022, 0.012],
      [0.065, 0.022, 0.012],
    ]) {
      f.use('oak', 0x5a3c24)
      const inner = shrink(line, d)
      f.tube(
        inner.map(([z, y]): XYZ => [x + dx, y, near - z]),
        r,
        7,
      )
    }
    if (i < 4)
      for (const e of both) {
        const m = x + (2 * half - 0.12) / 8
        scroll(f, m, near, e)
      }
  }
}
// Two mirrored curls of white plaster round a small lamp of frosted glass. The lamps were by
// Guimard for the Lustre Lumière. Shape simplified from the photograph.
function scroll(f: Form, x: number, near: number, end: number) {
  const depth = room.near - room.far
  const at = (u: number, y: number): XYZ => {
    const a = Math.asin(Math.min(1, Math.max(0, (y - spring) / (crown - spring))))
    const d = 1.45 * (1 - Math.cos(a)) + 0.045
    return [x + u, y - 0.03, near - (end < 0 ? d : depth - d)]
  }
  f.use('plaster', white, 1.02)
  for (const s of both) {
    const line: XYZ[] = [at(s * 0.02, spring + 0.1)]
    for (let i = 0; i <= 22; i++) {
      const g = -0.5 * Math.PI + (i / 22) * Math.PI * 2.2
      const q = 0.17 * (1 - 0.62 * (i / 22))
      line.push(at(s * (0.16 + q * Math.cos(g)), spring + 0.34 + q * Math.sin(g)))
    }
    f.tube(line, (t) => 0.026 * (1 - 0.45 * t), 7)
    f.tube(
      [at(s * 0.03, spring + 0.12), at(s * 0.09, spring + 0.5), at(s * 0.03, spring + 0.68)],
      (t) => 0.02 * (1 - 0.5 * t),
      6,
    )
  }
  f.use('glaze', 0xe6dfc8)
  const [a, b, c] = at(0, spring + 0.34)
  f.at(a, b, c, 0, () => knob(f, 0.055))
}
// Beyond the opening on the right, the mayor's room with the desk and the EAGLE chairs, from
// three photographs: the maker's own with chairs and carpet, one in La Construction moderne
// and notice 00159194 of the ministry. The room of the commissions on the left is on the plan
// only, so it repeats the panels and stands empty.
function mayor(f: Form) {
  const { near, far, half } = room
  const top = hall + 3.0
  for (const s of both) {
    const [x0, x1] = [s * (half + 0.16), s * R.side]
    const [l, r] = [Math.min(x0, x1), Math.max(x0, x1)]
    f.use('oak', 0x8d683f, 0.95)
    for (let z = near; z > far; z -= 0.12)
      f.board([1, 0, 0], () =>
        f.quad(
          [l, hall, z],
          [r, hall, z],
          [r, hall, Math.max(far, z - 0.119)],
          [l, hall, Math.max(far, z - 0.119)],
        ),
      )
    const walls: [P, P][] = [
      [
        [r, near],
        [l, near],
      ],
      s > 0
        ? [
            [r, far],
            [r, near],
          ]
        : [
            [l, near],
            [l, far],
          ],
    ]
    for (const [a, b] of walls) {
      wallOf(f, a, b, hall, top, 0x8f7f63)
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      f.at(a[0], hall, a[1], (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, () => {
        const n = Math.round(long / 0.94)
        for (let i = 0; i < n; i++) panel(f, ((i + 0.5) * long) / n, 0, long / n - 0.01, 1.62)
        moulding(f, 0, long, 1.64, 0.02)
      })
    }
    // The outer wall with the door to the balcony.
    const u = s * rear.door.x
    wallOf(f, [l, far], [r, far], hall, top, 0x8f7f63, [
      gap(u - l - rear.upper.half, u - l + rear.upper.half, 0, 6),
    ])
    // Beams across, with the starry field between them.
    f.use('plaster', sky)
    f.quad([l, top, far], [r, top, far], [r, top, near], [l, top, near])
    for (let i = 0; i <= 5; i++) {
      const z = near - 0.08 + ((far - near + 0.16) * i) / 5
      f.use('oak', 0x5a3c24)
      f.board([1, 0, 0], () => f.box((l + r) / 2, top - 0.11, z, r - l, 0.12, 0.11, 0.02))
    }
    // The strip of wall between the two rooms, seen from this side.
    f.use('plaster', 0x8f7f63)
    f.at(x0, 0, (near + far) / 2, s > 0 ? -90 : 90, () => {
      const d = (near - far) / 2
      f.slab(
        [
          [-d, hall],
          [d, hall],
          [d, top],
          [-d, top],
        ],
        0,
        0,
        [
          [
            [-room.open, hall + 1e-4],
            [room.open, hall + 1e-4],
            [room.open, hall + room.head],
            [-room.open, hall + room.head],
          ],
        ],
      )
    })
  }
  f.at(half + 1.0, hall, (near + far) / 2, -90, () => desk(f))
  // The chairs of the mayor and the two deputies, where the plan draws them.
  for (const z of [-0.72, 0, 0.72])
    f.at(half + 1.0 + (z ? 0.62 : 0.8), hall, (near + far) / 2 + z, -90, () => eagle(f))
  // Chairs in two groups before the desk, a carpet between them.
  f.use('drugget', 0x6b3a35)
  f.box(0.55, hall, (near + far) / 2, 4.0, 0.008, 1.3)
  for (const s of both)
    for (const [x, z] of [
      [0.7, 1.05],
      [0.62, 1.65],
      [-0.1, 1.05],
      [-0.18, 1.65],
    ])
      f.at(x, hall, (near + far) / 2 + s * z, 90 + 6 * (f.random() - 0.5), () => eagle(f))
}
// The mayor's desk: two heavy panelled pedestals on a step, a niche between them, and a
// stepped stand on top.
function desk(f: Form) {
  f.at(0, 0, 0, 180, () => {
    f.use('oak', oak, 0.95)
    f.board([1, 0, 0], () => f.box(0, 0, 0, 2.05, 0.12, 0.85, 0.012))
    for (const s of both) {
      f.board([0, 1, 0], () => f.box(s * 0.7, 0.12, 0, 0.5, 0.62, 0.66, 0.012))
      f.use('oak', oak, 0.8)
      for (const [x, y, w0, h] of [
        [0, 0.18, 0.38, 0.02],
        [0, 0.66, 0.38, 0.02],
      ])
        f.box(s * 0.7 + x, y, 0.335, w0, h, 0.014, 0.004)
      for (const t of both) f.box(s * 0.7 + t * 0.18, 0.18, 0.335, 0.02, 0.5, 0.014, 0.004)
      f.use('oak', oak, 0.95)
    }
    f.board([1, 0, 0], () => f.box(0, 0.12, -0.2, 0.92, 0.6, 0.03))
    f.board([1, 0, 0], () => f.box(0, 0.74, 0, 2.0, 0.055, 0.8, 0.014))
    f.board([1, 0, 0], () => f.box(0, 0.795, 0.05, 0.62, 0.1, 0.34, 0.012))
    f.board([1, 0, 0], () => f.box(0, 0.895, 0.02, 0.5, 0.12, 0.22, 0.012))
  })
}
// EAGLE chair: a tall back that narrows upwards, round a dark leather splat.
function eagle(f: Form) {
  f.use('oak', 0x54361f)
  for (const s of both) {
    f.board([0, 1, 0], () => f.bar([s * 0.18, 0, 0.18], [s * 0.19, 0.44, 0.18], 0.036))
    f.board([0, 1, 0], () =>
      f.tube(
        [
          [s * 0.19, 0, -0.24],
          [s * 0.18, 0.45, -0.18],
          [s * 0.15, 0.8, -0.21],
          [s * 0.11, 1.02, -0.26],
        ],
        0.018,
        7,
      ),
    )
  }
  f.board([1, 0, 0], () => f.box(0, 0.38, 0, 0.42, 0.06, 0.4, 0.01))
  f.board([1, 0, 0], () =>
    f.tube(
      [
        [-0.11, 1.02, -0.26],
        [-0.05, 1.05, -0.265],
        [0.05, 1.05, -0.265],
        [0.11, 1.02, -0.26],
      ],
      0.02,
      7,
    ),
  )
  f.board([1, 0, 0], () => f.box(0, 0.55, -0.195, 0.31, 0.035, 0.02, 0.004))
  f.use('wood', 0x33241c)
  f.box(0, 0.44, 0.0, 0.41, 0.045, 0.39, 0.02)
  for (const z of [0.012, -0.012]) {
    const line: XYZ[] = [
      [-0.075, 0.57, -0.2 + z],
      [0.075, 0.57, -0.2 + z],
      [0.05, 0.8, -0.215 + z],
      [0.075, 1.0, -0.255 + z],
      [-0.075, 1.0, -0.255 + z],
      [-0.05, 0.8, -0.215 + z],
    ]
    const [a, b, c, d, e, g] = line
    if (z > 0) {
      f.quad(a, b, c, g)
      f.quad(g, c, d, e)
    } else {
      f.quad(g, c, b, a)
      f.quad(e, d, c, g)
    }
  }
}
