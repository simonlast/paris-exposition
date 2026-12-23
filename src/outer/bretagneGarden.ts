import { Vector3 } from 'three'
import type { Form, XYZ } from '../cours/form.ts'
import { raised } from '../cours/form.ts'
import { grassPlot, sow } from '../gardens.ts'
import { card, teaCard } from '../signs/teaCard.ts'
import { globes } from '../albert/boulangerieRoof.ts'
import { chair } from './alsace.ts'
import { bretagne } from './plan.ts'

// The ground round Ti Breiz: kerb and turf of A45689S, the row of chairs of A47993, and
// the tea terrace of A45610S, A45611S and A45612S, whose camera was solved on the house.
// Same frame as the house.
type P = [number, number]
const white = [0xd2cec3, 0xd8d4ca, 0xccc7bb, 0xd4d0c5, 0xdad6cc]
const rust = 0x502821
const clay = 0x986349
const line = 16.88
const foot = 0.2
const piers = [-23.62, -25.55, -27.3, -29.05, -30.85]
const pots: [number, number, number, number][] = [
  // Along the beam, then on the steps of the low wall.
  [line, 2.32, -23.3, 0.17],
  [line, 2.32, -24.75, 0.18],
  [line, 2.33, -26.35, 0.18],
  [line, 2.34, -28.4, 0.2],
  [line, 2.36, -30.1, 0.2],
  [17.22, 0.52, -20.22, 0.2],
  [17.22, 0.52, -21.98, 0.14],
  [17.22, 0.36, -22.85, 0.09],
]
// The pot of white daisies between them, in full flower in A45440.
const daisies = { x: 17.22, y: 0.26, z: -21.1, r: 0.12 }

// Whitewashed brick: every course laid stone by stone, none quite true.
function brick(f: Form, x: number, z: number, w: number, d: number, from: number, to: number) {
  const rows = Math.round((to - from) / 0.072),
    h = (to - from) / rows
  // Whitewash has run into the joints, so they are shallow and hardly darker.
  f.use('stone', 0xc3beb2)
  f.box(x, from, z, w - 0.008, to - from, d - 0.008)
  if (Math.abs(w - d) < 0.01) {
    // A pier: four corners laid pinwheel fashion, turned about in the next course.
    const t = 0.11
    for (let j = 0; j < rows; j++)
      for (let k = 0; k < 4; k++)
        f.at(x, from + j * h, z, k * 90, () => {
          const s = j % 2 ? 1 : -1
          for (const e of [0, 1]) {
            const l = (w - t) / 2
            f.use('stone', white[Math.floor(f.random() * white.length)], f.vary(0.025))
            f.box(
              s * (-w / 2 + l * (e + 0.5)),
              0,
              w / 2 - t / 2 + 0.011 * (f.random() - 0.5),
              l - 0.002 - 0.004 * f.random(),
              h - 0.003 - 0.005 * f.random() ** 2,
              t,
              0.004 + 0.006 * f.random(),
            )
          }
        })
    return
  }
  for (let j = 0; j < rows; j++) {
    const long = Math.max(w, d),
      n = Math.max(1, Math.round(long / 0.23))
    const shift = j % 2 ? 0.5 : 0
    for (let i = 0; i < n + (shift ? 1 : 0); i++) {
      const [a, b] = [Math.max(0, i - shift) / n, Math.min(n, i + 1 - shift) / n]
      if (b - a < 0.02) continue
      const [m, l] = [(-0.5 + (a + b) / 2) * long, (b - a) * long - 0.003]
      f.use('stone', white[Math.floor(f.random() * white.length)], f.vary(0.025))
      const out = 0.012 * (f.random() - 0.3)
      if (w >= d) f.box(x + m, from + j * h, z, l, h - 0.004, d + out, 0.006)
      else f.box(x, from + j * h, z + m, w + out, h - 0.004, l, 0.006)
    }
  }
}
export function pot(f: Form, x: number, y: number, z: number, r: number) {
  f.use('tile', clay, f.vary(0.08))
  const h = r * 1.75
  f.lathe(
    x,
    z,
    [
      [y, 0],
      [y, r * 0.66],
      [y + h * 0.76, r * 0.93],
      [y + h * 0.76, r * 0.93],
      [y + h * 0.77, r * 1.04],
      [y + h, r * 1.06],
      [y + h, r * 0.95],
      [y + h * 0.88, r * 0.9],
    ],
    22,
  )
  f.use('stone', 0x3d3024)
  f.lathe(
    x,
    z,
    [
      [y + h * 0.89, r * 0.91],
      [y + h * 0.9, 0],
    ],
    14,
  )
}
// A round leaf on the current frame, folded a little along its middle.
function blade(f: Form, [x, y, z]: XYZ, r: number, facing: Vector3, spin: number) {
  const n = facing.clone().normalize()
  const u = new Vector3(Math.sin(spin), 0.3, Math.cos(spin)).cross(n).normalize(),
    v = n.clone().cross(u)
  const at = (a: number, k: number): XYZ => {
    const [c, s] = [Math.cos(a) * r * k, Math.sin(a) * r * k]
    const lift = 0.35 * Math.abs(c) - 0.1 * r
    return [
      x + u.x * c + v.x * s + n.x * lift,
      y + u.y * c + v.y * s + n.y * lift,
      z + u.z * c + v.z * s + n.z * lift,
    ]
  }
  const rim = Array.from({ length: 9 }, (_, i) =>
    at((i * 2 * Math.PI) / 9, 0.92 + 0.12 * Math.sin(i * 4)),
  )
  for (let i = 0; i < 9; i++) f.tri(at(0, 0), rim[i], rim[(i + 1) % 9])
}
const greens = [0x5e7440, 0x6b8049, 0x526a3a, 0x788a50, 0x657a3c]
const green = (f: Form) => f.use('leaf', greens[Math.floor(f.random() * greens.length)], f.vary(0.12))
// A pelargonium drawn up by the shade: a few bare stems, leaves near their ends and
// one or two heads of flower (A45611S).
function pelargonium(f: Form, x: number, y: number, z: number, r: number) {
  const stems = 8 + Math.floor(3 * f.random())
  for (let i = 0; i < stems; i++) {
    const a = (i * 2 * Math.PI) / stems + f.random(),
      tall = r * (0.9 + 1.5 * f.random()),
      out = r * (0.45 + 0.75 * f.random())
    const at = (t: number): XYZ => [
      x + Math.cos(a) * out * t ** 1.4 + 0.3 * r * Math.cos(a) * (1 - t) * 0.6,
      y + tall * t,
      z + Math.sin(a) * out * t ** 1.4 + 0.3 * r * Math.sin(a) * (1 - t) * 0.6,
    ]
    f.use('leaf', 0x6e7048)
    f.tube([0, 0.3, 0.6, 1].map(at), 0.0045, 5)
    for (let k = 0; k < 13; k++) {
      const [p, b] = [at(0.25 + 0.75 * Math.sqrt(k / 13)), f.random() * 6.3]
      const reach = 0.025 + 0.045 * f.random()
      const tip: XYZ = [p[0] + reach * Math.cos(b), p[1] + 0.015, p[2] + reach * Math.sin(b)]
      green(f)
      f.tube([p, tip], 0.0016, 3)
      blade(f, tip, 0.024 + 0.02 * f.random(), new Vector3(0.6 * Math.cos(b), 1, 0.6 * Math.sin(b)), b)
    }
    if (i % 3 === 0) {
      const [p, head] = [at(0.85), at(1.18)]
      f.use('leaf', 0x74804e)
      f.tube([p, head], 0.0025, 4)
      for (let k = 0; k < 22; k++) {
        const [b, c] = [k * 2.4, Math.acos(1 - (1.5 * (k + 0.5)) / 22)]
        const d = new Vector3(Math.sin(c) * Math.cos(b), Math.cos(c), Math.sin(c) * Math.sin(b))
        f.use('leaf', [0xb8322a, 0xc4443a, 0xa52a26][k % 3], f.vary(0.1))
        blade(f, [head[0] + 0.022 * d.x, head[1] + 0.018 * d.y, head[2] + 0.022 * d.z], 0.0095, d, b)
      }
    }
  }
}
// Thin climber on the wires: single stems that reach the beam, with loose round leaves.
function runner(f: Form, x: number, y: number, z: number, top: number, lean: number) {
  const phase = 6 * f.random()
  const at = (t: number): XYZ => [
    x + 0.03 * Math.sin(9 * t + phase),
    y + (top - y) * t,
    z + lean * t + 0.045 * Math.sin(7 * t + phase),
  ]
  f.use('leaf', 0x5d5338)
  f.tube(
    Array.from({ length: 14 }, (_, i) => at(i / 13)),
    0.0035,
    5,
  )
  const n = Math.round((top - y) * 34)
  for (let i = 0; i < n; i++) {
    // Thick low down, thin in the middle, with a tuft under the beam.
    const t = f.random()
    if (f.random() < 0.55 * Math.sin(Math.PI * t)) continue
    const p = at(t),
      b = 6.3 * f.random(),
      reach = 0.03 + 0.08 * f.random()
    const tip: XYZ = [
      p[0] + 0.7 * reach * Math.cos(b),
      p[1] - 0.02 * f.random(),
      p[2] + reach * Math.sin(b),
    ]
    green(f)
    f.tube([p, tip], 0.0014, 3)
    blade(f, tip, 0.02 + 0.018 * f.random(), new Vector3(1, 0.5 * f.random(), 1.4 * Math.sin(b)), b)
  }
}
// Round tea table on three thin legs, painted like the chairs.
function table(f: Form, x: number, z: number) {
  f.use('metal', 0x7d3b31)
  f.lathe(
    x,
    z,
    [
      [0.7, 0],
      [0.7, 0.3],
      [0.722, 0.305],
      [0.728, 0.29],
      [0.728, 0],
    ],
    28,
  )
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3 + x
    f.tube(
      [
        [x + 0.1 * Math.cos(a), 0.7, z + 0.1 * Math.sin(a)],
        [x + 0.05 * Math.cos(a), 0.4, z + 0.05 * Math.sin(a)],
        [x + 0.25 * Math.cos(a), 0, z + 0.25 * Math.sin(a)],
      ],
      0.01,
      6,
    )
  }
}

function bricks(f: Form) {
  // Low stepped wall from the grass to the first pier, on a tarred foot.
  const low: [number, number, number][] = [
    [-19.55, -20.7, 0.52],
    [-20.7, -21.75, 0.26],
    [-21.75, -22.4, 0.52],
    [-22.4, -23.38, 0.36],
  ]
  for (const [a, b, h] of low) brick(f, 17.2, (a + b) / 2, 0.3, a - b, 0.02, h)
  brick(f, 17.27, -21.62, 0.17, 0.17, 0.26, 0.5)
  piers.forEach((z) => {
    brick(f, line, z, 0.44, 0.44, 0.42, 2.14)
    brick(f, line, z, 0.56, 0.56, 0, 0.42)
  })
  for (const [i, j] of [
    [1, 2],
    [2, 3],
  ]) {
    const [a, b] = [piers[i] - 0.28, piers[j] + 0.28]
    brick(f, line, (a + b) / 2, 0.34, a - b, 0, 0.3)
    // Painted trough between the piers, full of earth.
    f.use('plaster', rust)
    f.box(line + 0.12, 0.3, (a + b) / 2, 0.03, 0.25, a - b - 0.02, 0.006)
    f.box(line - 0.16, 0.3, (a + b) / 2, 0.03, 0.25, a - b - 0.02, 0.006)
    f.use('stone', 0x3d3024)
    f.box(line - 0.02, 0.3, (a + b) / 2, 0.25, 0.2, a - b - 0.02)
    for (let k = 0; k < 9; k++)
      runner(
        f,
        line - 0.02 + 0.05 * f.random(),
        0.5,
        a + (b - a) * (0.1 + 0.1 * k),
        k % 3 ? 0.85 + 0.6 * f.random() : 2.1,
        0.12 * (f.random() - 0.5),
      )
    // Wires for the climbers.
    f.use('metal', 0x8d8c86)
    for (let k = 1; k < 4; k++) {
      const z = a + ((b - a) * k) / 4
      f.tube(
        [
          [line, 0.5, z],
          [line, 2.14, z],
        ],
        0.003,
        4,
      )
    }
  }
  // Beam of painted boards with a row of round tile ends.
  f.use('plaster', rust)
  f.box(line, 2.14, -26.7, 0.34, 0.14, 8.5, 0.008)
  f.box(line + 0.18, 2.12, -26.7, 0.025, 0.18, 8.5, 0.005)
  // Clear round bulbs along its edge: bright against the shade in A45440, dark rings in A45611S.
  globes(f, [line + 0.215, 2.27, -22.55], [line + 0.215, 2.27, -30.9], 0.038, 0.2, 'pane')
  pot(f, daisies.x, daisies.y - 0.01, daisies.z, daisies.r)
  for (const [x, y, z, r] of pots) {
    pot(f, x, y - 0.03, z, r)
    pelargonium(f, x, y + r * 1.5, z, r)
  }
  // Card on the first pier.
  f.at(line + 0.232, 0, piers[0], -90, () => {
    f.use('plaster', 0xe9e5d8)
    // Torn card on a cord, hanging a finger off the bricks.
    const { width: w, height: h } = card
    const edge: P[] = []
    const side = (from: P, to: P) => {
      for (let i = 0; i < 9; i++) {
        const t = (i + 0.5 * f.random()) / 9
        const out = 0.007 * (f.random() - 0.5)
        const across = from[0] === to[0]
        edge.push([
          from[0] + (to[0] - from[0]) * t + (across ? out : 0),
          from[1] + (to[1] - from[1]) * t + (across ? 0 : out),
        ])
      }
    }
    side([-w / 2, 0], [w / 2, 0])
    side([w / 2, 0], [w / 2, h])
    side([w / 2, h], [-w / 2, h])
    side([-w / 2, h], [-w / 2, 0])
    f.at(0, 1.36, 0.014, 0, () => {
      f.slab(edge, 0, 0.006)
      f.use('plaster', 0x2a2826)
      raised(f, teaCard(), 0.004, 0.0072)
      f.use('plaster', 0x4a4238)
      f.tube(
        [
          [0, 0.4, 0],
          [0, 0.5, -0.006],
        ],
        0.004,
        5,
      )
      for (const x of [-0.085, 0.08])
        f.tube(
          [
            [0, 0.405, 0],
            [x, 0.345, 0.007],
          ],
          0.0025,
          4,
        )
    })
  })
}
// Netting on thin posts, as A47993 shows it before the turf in September and A48000 on the
// village street: diamonds as wide as a finger is long, a stouter wire along the top.
function netting(f: Form, path: readonly (readonly [number, number])[]) {
  const [low, high, mesh] = [0.03, 0.33, 0.062]
  const spots: P[] = []
  for (let i = 1; i < path.length; i++) {
    const [[ax, az], [bx, bz]] = [path[i - 1], path[i]]
    const long = Math.hypot(bx - ax, bz - az)
    const n = Math.max(1, Math.round(long / 1.45))
    for (let k = i > 1 ? 1 : 0; k <= n; k++) spots.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n])
    const at = (d: number, y: number): XYZ => [ax + ((bx - ax) * d) / long, y, az + ((bz - az) * d) / long]
    f.use('metal', 0xa3a8aa)
    const rise = high - low
    // Each wire runs up at 45 degrees, cut where the side ends.
    for (let d = -rise + mesh / 2; d < long; d += mesh)
      for (const way of [1, -1]) {
        const [from, to] = [Math.max(0, d), Math.min(long, d + rise)]
        if (to - from < 0.01) continue
        const y = (e: number) => (way > 0 ? low + e - d : high - e + d)
        f.tube([at(from, y(from)), at(to, y(to))], 0.0014, 3)
      }
    f.use('metal', 0x4b4d4d)
    for (const y of [low, high]) f.tube([at(0, y), at(long, y)], y > low ? 0.0028 : 0.0016, 4)
  }
  for (const [x, z] of spots) {
    const [lean, tip] = [0.012 * (f.random() - 0.5), 0.37 + 0.03 * f.random()]
    f.use('wood', 0x57514c, f.vary(0.06))
    f.bar([x, -0.05, z], [x + lean, tip, z - lean], 0.026, 0.026)
  }
}

export function teaTerrace(f: Form) {
  netting(f, bretagne.fences.road)
  netting(f, bretagne.fences.street)
  // Walls and piers stand on a tarred foot. A45440 and A45610S both put the bricks this far
  // above the walk.
  f.use('stone', 0x363636)
  f.box(17.2, 0, -21.6, 0.38, foot, 3.5, 0.012)
  f.box(line, 0, piers[0], 0.64, foot, 0.64, 0.012)
  f.box(line + 0.03, 0, -28.2, 0.74, foot, 6.1, 0.012)
  f.at(0, foot, 0, 0, () => bricks(f))
  // Granite kerb of the little lawn, with an upright stone at its end.
  for (const [x, w] of [
    [17.62, 0.5],
    [18.12, 0.5],
  ]) {
    f.use('stone', 0xa7a298, f.vary(0.06))
    f.box(x, 0, -21.3, w - 0.01, 0.37, 0.2, 0.015)
  }
  f.box(18.58, 0, -21.4, 0.4, 0.68, 0.42, 0.02)

  // Chairs and tables of the tea room, turned about as the guests left them.
  const seats: [number, number, number][] = [
    [14.6, -23.6, 20],
    [15.6, -24.1, 260],
    [14.3, -24.9, 170],
    [12.2, -23.7, 95],
    [15.2, -26.3, 15],
    [15.9, -27, 285],
    [14.3, -27.3, 120],
    [14.1, -26.2, 40],
    [14.3, -28.6, 160],
    [13.9, -29.7, 30],
    [15.5, -29.1, 340],
    [14.5, -30.1, 200],
    [11.1, -23.4, 310],
    [14, -25.4, 190],
    [15.7, -25.2, 60],
    [15.9, -28.2, 250],
    [15.6, -30.3, 115],
    [15.3, -23.3, 340],
  ]
  for (const [x, z, turn] of seats) chair(f, x, z, turn, 0x7e3a30)
  for (const [x, z] of [
    [14.8, -24.3],
    [15.1, -26.95],
    [14.4, -28.1],
    [14.2, -29.3],
    [12.3, -23],
  ])
    table(f, x, z)
  // The ladder against the east wall.
  f.use('wood', 0x5b4a39)
  const rail = (s: number, t: number): XYZ => [10.1 + s, 0.02 + 4.3 * t, -22.75 + 0.98 * t]
  for (const s of [-0.2, 0.2]) f.bar(rail(s, 0), rail(s, 1), 0.05, 0.07)
  for (let k = 1; k < 14; k++) f.bar(rail(-0.2, k / 14.2), rail(0.2, k / 14.2), 0.03, 0.03)

  // Before the house: a kerb of long granite stones along the road, and the chairs.
  for (let x = -8; x < 18.4;) {
    const w = 0.7 + 0.7 * f.random()
    f.use('stone', [0xaaa598, 0xb3aea1, 0xa09b8f][Math.floor(3 * f.random())], f.vary(0.06))
    f.box(x + w / 2, -0.06, 4.24 + 0.025 * f.random(), w - 0.015, 0.16 + 0.012 * f.random(), 0.26, 0.022)
    x += w
  }
  ;[
    [10.55, 3.05, 60],
    [11.3, 3.15, 25],
    [12.0, 3.1, 8],
    [13.2, 3.05, 5],
    [14.5, 2.97, 354],
    [15.2, 2.97, 8],
    [15.75, 2.95, 2],
    [16.95, 3.2, 350],
    [17.5, 3.0, 340],
    [18.0, 2.6, 330],
    [18.4, 2.1, 322],
    [18.7, 1.5, 310],
    [-1.4, 1.95, 200],
    [-0.7, 1.75, 150],
  ].forEach(([x, z, turn]) => chair(f, x, z, turn, 0x9d8b7e))
}

// The turf inside the fences. In the report's plate the strip on the village street ends short
// of the steps and at the corner of the front, where a chair stands on the gravel.
const turfs: Record<'road' | 'street', P[]> = {
  road: [
    [8.5, 0.12],
    [11.86, 0.12],
    [14.2, -2.25],
    [16.62, -4.75],
    [16.62, -7.4],
    [19.1, -7.4],
    [19.15, -2],
    [18.2, 0.9],
    [16.4, 2.5],
    [13.8, 2.6],
    [10.8, 2.6],
    [8.5, 2.4],
  ],
  street: [
    [-0.12, -0.35],
    [-0.95, 0.12],
    [-1.5, 0.05],
    [-1.76, -0.5],
    [-1.74, -8],
    [-1.68, -14.5],
    [-0.12, -14.62],
  ],
}

export function bretonGarden() {
  const turf = () => 0.06
  const { x, y, z, r } = daisies
  sow(
    'daisy',
    Array.from({ length: 34 }, (_, i) => {
      const a = i * 2.4,
        out = 0.27 * Math.sqrt((i + 0.5) / 34)
      // A round bush: the stems at the rim are shorter.
      return [x + out * Math.cos(a), foot + y + r * 1.5, z + out * Math.sin(a), 1.25 - 1.2 * out]
    }),
  )
  // Uncut on both sides: in September it stands nearly as high as the netting (A47993).
  grassPlot('breiz-south', turfs.road, turf, { wild: true })
  grassPlot(
    'breiz-road',
    [
      [16.98, -13.9],
      [17.22, -19.9],
      [17.45, -20.75],
      [18.6, -21.1],
      [19, -18],
      [18.8, -14.2],
    ],
    turf,
  )
  grassPlot('breiz-north', turfs.street, turf, { wild: true })
}
