import { Vector3 } from 'three'
import type { Form, XYZ } from '../cours/form.ts'
import { raised } from '../cours/form.ts'
import { grassPlot } from '../../plants/gardens.ts'
import { card, teaCard } from '../../kit/signs/teaCard.ts'
import { globes } from '../albert/boulangerieRoof.ts'
import { folding } from '../albert/folding.ts'
import { brickwork } from '../albert/tisserand.ts'
import { deck } from '../albert/tousShell.ts'
import { chair } from './alsace.ts'
import { bretagne, outerSize } from './plan.ts'

// The ground round Ti Breiz: kerb and turf of A45689S, the row of chairs of A47993, and
// the tea terrace of A45610S, A45611S and A45612S, whose camera was solved on the house.
// Same frame as the house.
type P = [number, number]
const limewash = { bricks: [0xcbc7bd], joint: 0x6b665d, washed: 0.8 } as const
const rust = 0x502821
const clay = 0x86604f
// The pots on the low wall are old and stained, half as bright as those on the beam (A45440).
const aged = 0x65493b
const line = 16.88
// A45440 sees the shelf, the troughs and the ledges of the piers all .17 m higher than bricks on a low
// foot would be: the walk lies lower there, against a tarred base.
// Only half of that base is dark (A45611S), so the bricks reach down over the rest.
const foot = 0.4
const tarred = 0.22
const { terrace } = bretagne
const piers = [-23.62, -25.55, -27.3, -29.05, -30.85]
const pots: [number, number, number, number][] = [
  // Along the beam, then on the steps of the low wall.
  [line, 2.32, -23.3, 0.17],
  [line, 2.32, -24.75, 0.18],
  [line, 2.33, -26.35, 0.18],
  [line, 2.34, -28.4, 0.2],
  [line, 2.36, -30.1, 0.2],
  [17.18, 0.63, -20.12, 0.175],
  [17.18, 0.65, -21.66, 0.155],
]
// The pot of white daisies between them, in full flower in A45440.
const daisies = { x: 17.18, y: 0.39, z: -20.92, r: 0.11 }

// Brick under many coats of limewash, in the same bond as the bakery's chimney (A45440).
function brick(f: Form, x: number, z: number, w: number, d: number, from: number, to: number) {
  f.use('stone', limewash.bricks[0], 0.9)
  f.box(x, from, z, w - 0.016, to - from, d - 0.016)
  for (let k = 0; k < 4; k++) {
    const [long, out] = k % 2 ? [d / 2, w / 2] : [w / 2, d / 2]
    f.at(x, 0, z, k * 90, () =>
      f.at(0, 0, out, 0, () => brickwork(f, -long, long, from, to, [], 1, limewash)),
    )
  }
}
// The last course of the low wall, bricks laid across it and washed over: worn round, and no two
// at one height. The pots stand on them in A45440.
function capped(f: Form, x: number, a: number, b: number, h: number) {
  const n = Math.max(2, Math.round((a - b) / 0.118)),
    w = (a - b) / n
  for (let i = 0; i < n; i++) {
    const long = 0.302 + 0.008 * f.random()
    f.use('stucco', limewash.bricks[0], 0.95 * f.vary(0.035))
    f.at(x + 0.006 * (f.random() - 0.5), 0, b + (i + 0.5) * w, 1.2 * (f.random() - 0.5), () =>
      f.box(0, h - 0.022, 0, long, 0.024 + 0.006 * f.random(), w - 0.006 - 0.007 * f.random(), 0.011),
    )
  }
}
export function pot(f: Form, x: number, y: number, z: number, r: number, paint = clay) {
  f.use('tile', paint, f.vary(0.08))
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
// The climbers were thin and pale, a wall seen through them (A45440).
const pales = [0x7e8c5c, 0x8a9868, 0x72814f, 0x93a06c]
const greens = [0x4e6138, 0x5a6c40, 0x455931, 0x667546, 0x556835]
const green = (f: Form) => f.use('leaf', greens[Math.floor(f.random() * greens.length)], f.vary(0.12))
// A pelargonium drawn up by the shade: a few bare stems, leaves near their ends and
// one or two heads of flower (A45611S).
function pelargonium(f: Form, x: number, y: number, z: number, r: number) {
  const stems = 7 + Math.floor(4 * f.random())
  for (let i = 0; i < stems; i++) {
    const a = (i * 2 * Math.PI) / stems + f.random(),
      tall = r * (0.75 + 1.2 * f.random()),
      out = r * (0.45 + 0.75 * f.random())
    const at = (t: number): XYZ => [
      x + Math.cos(a) * out * t ** 1.4 + 0.3 * r * Math.cos(a) * (1 - t) * 0.6,
      y + tall * t,
      z + Math.sin(a) * out * t ** 1.4 + 0.3 * r * Math.sin(a) * (1 - t) * 0.6,
    ]
    f.use('leaf', 0x6e7048)
    f.tube([0, 0.3, 0.6, 1].map(at), 0.0045, 5)
    for (let k = 0; k < 19; k++) {
      const [p, b] = [at(0.25 + 0.75 * Math.sqrt(k / 19)), f.random() * 6.3]
      const reach = 0.025 + 0.045 * f.random()
      const tip: XYZ = [p[0] + reach * Math.cos(b), p[1] + 0.015, p[2] + reach * Math.sin(b)]
      green(f)
      f.tube([p, tip], 0.0016, 3)
      // Leaves of five to seven centimetres, against pots of thirty-five (A45440).
      if (f.random() < 0.08) f.use('leaf', 0x8a9148, f.vary(0.1))
      blade(f, tip, 0.019 + 0.017 * f.random(), new Vector3(0.6 * Math.cos(b), 1, 0.6 * Math.sin(b)), b)
    }
    if (i % 3 === 0) {
      const [p, head] = [at(0.85), at(1.18)]
      f.use('leaf', 0x74804e)
      f.tube([p, head], 0.0025, 4)
      for (let k = 0; k < 22; k++) {
        const [b, c] = [k * 2.4, Math.acos(1 - (1.5 * (k + 0.5)) / 22)]
        const d = new Vector3(Math.sin(c) * Math.cos(b), Math.cos(c), Math.sin(c) * Math.sin(b))
        f.use('leaf', [0xb84a30, 0xc45a3e, 0xa83c2a][k % 3], f.vary(0.1))
        blade(f, [head[0] + 0.022 * d.x, head[1] + 0.018 * d.y, head[2] + 0.022 * d.z], 0.0095, d, b)
      }
    }
  }
}
// Nasturtium on the wires: single stems with loose round leaves and a few orange and yellow flowers.
function runner(f: Form, x: number, y: number, z: number, top: number, lean: number) {
  const phase = 6 * f.random()
  const at = (t: number): XYZ => [
    x + 0.03 * Math.sin(9 * t + phase),
    y + (top - y) * t,
    z + lean * t + 0.07 * Math.sin(5 * t + phase),
  ]
  f.use('leaf', 0x5d5338)
  f.tube(
    Array.from({ length: 14 }, (_, i) => at(i / 13)),
    0.0035,
    5,
  )
  const n = Math.round((top - y) * 34)
  for (let i = 0; i < n; i++) {
    // Thick low down, and thinner towards the tip.
    const t = f.random() ** 1.25
    const p = at(t),
      b = 6.3 * f.random(),
      reach = 0.03 + 0.08 * f.random()
    const tip: XYZ = [
      p[0] + 0.7 * reach * Math.cos(b),
      p[1] - 0.02 * f.random(),
      p[2] + reach * Math.sin(b),
    ]
    // Many had yellowed or dried on the wire.
    if (f.random() < 0.35) f.use('leaf', f.random() < 0.6 ? 0x8f8a4e : 0x7a6340, f.vary(0.15))
    else f.use('leaf', pales[Math.floor(4 * f.random())], f.vary(0.12))
    f.tube([p, tip], 0.0014, 3)
    blade(
      f,
      tip,
      0.011 + 0.015 * f.random() ** 1.3,
      new Vector3(1, 0.5 * f.random(), 1.4 * Math.sin(b)),
      b,
    )
    // Small yellow and orange flowers all over it (A45440).
    if (f.random() < 0.27) {
      f.use('leaf', [0xe0b13a, 0xd98a34, 0xc9642e, 0xe6c65a][Math.floor(4 * f.random())], f.vary(0.1))
      const q: XYZ = [tip[0] + 0.02 * Math.cos(b), tip[1] + 0.03, tip[2] + 0.02 * Math.sin(b)]
      for (let k = 0; k < 3; k++)
        blade(f, q, 0.013 + 0.007 * f.random(), new Vector3(1, 0.7 * (k - 1), 0.8 * Math.cos(2 * k)), k)
    }
  }
}
// Round tea table on three thin legs, painted like the chairs.
function table(f: Form, x: number, z: number) {
  f.use('metal', 0x77493f)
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

// White marguerites on bare stems that fork: thin grey-green leaves, and a flat dome of small flowers.
// The tall narrow one against the first pier is of the same kind (A45440).
function marguerites(f: Form) {
  const bush = (x: number, y: number, z: number, wide: number, tall: number, stems: number) => {
    for (let i = 0; i < stems; i++) {
      const a = i * 2.4,
        out = wide * Math.sqrt((i + 0.5) / stems)
      const top = tall * (1 - 0.3 * (out / wide) ** 2) * f.vary(0.13)
      const at = (t: number): XYZ => [
        x + Math.cos(a) * (0.02 + out * t ** 1.3),
        y + top * t,
        z + Math.sin(a) * (0.02 + out * t ** 1.3),
      ]
      f.use('leaf', 0x5c5238)
      f.tube([0, 0.35, 0.7, 1].map(at), 0.0028, 4)
      for (let k = 0; k < 84; k++) {
        const p = at(0.3 + 0.66 * f.random())
        const [b, long] = [6.3 * f.random(), 0.03 + 0.035 * f.random()]
        const tip: XYZ = [p[0] + long * Math.cos(b), p[1] + 0.6 * long, p[2] + long * Math.sin(b)]
        const [u, v] = [-0.0065 * Math.sin(b), 0.0065 * Math.cos(b)]
        const mid: XYZ = [(p[0] + tip[0]) / 2, (p[1] + tip[1]) / 2 + 0.004, (p[2] + tip[2]) / 2]
        f.use('leaf', [0x5f6d4c, 0x6c7a58, 0x52603f][k % 3], f.vary(0.14))
        f.tri(p, [mid[0] + u, mid[1], mid[2] + v], tip)
        f.tri(p, tip, [mid[0] - u, mid[1], mid[2] - v])
      }
      // Single small flowers with green between them, each stem ending where it likes.
      for (let k = 0; k < 4; k++) {
        const p = at(0.84)
        const [b, reach] = [6.3 * f.random(), 0.085 * f.random()]
        const head: XYZ = [
          p[0] + reach * Math.cos(b),
          y + top * (1 + 0.06 * f.random()) - 0.25 * k * reach,
          p[2] + reach * Math.sin(b),
        ]
        f.use('leaf', 0x6c7350)
        f.tube([p, head], 0.0013, 3)
        flower(
          f,
          head,
          0.017 + 0.007 * f.random(),
          0.9 * Math.cos(a) * (out / wide) + 0.7 * (f.random() - 0.5),
          0.9 * Math.sin(a) * (out / wide) + 0.7 * (f.random() - 0.5),
        )
      }
    }
  }
  bush(daisies.x, daisies.y + 0.17, daisies.z, 0.3, 0.56, 52)
  pot(f, 17.18, 0.4, -22.64, 0.085, aged)
  bush(17.18, 0.53, -22.64, 0.12, 0.5, 14)
}
// Ten narrow petals round a yellow eye, leaning by tx and tz.
function flower(f: Form, [x, y, z]: XYZ, r: number, tx: number, tz: number) {
  const at = (a: number, k: number, up = 0): XYZ => {
    const [c, s] = [r * k * Math.cos(a), r * k * Math.sin(a)]
    return [x + c, y + up - tx * c - tz * s, z + s]
  }
  f.use('leaf', 0xd9d8d2, f.vary(0.05))
  for (let i = 0; i < 10; i++) {
    const a = i * 0.628
    f.tri(at(a, 0.15), at(a + 0.2, 0.92), at(a - 0.2, 0.92))
    f.tri(at(a - 0.2, 0.92), at(a + 0.2, 0.92), at(a, 1.06))
  }
  f.use('leaf', 0xc79a35)
  for (let i = 0; i < 5; i++)
    f.tri(at(i * 1.257, 0.26, 0.002), at(0, 0, 0.005), at((i + 1) * 1.257, 0.26, 0.002))
}

function bricks(f: Form) {
  // Low stepped wall from the grass to the first pier, on a tarred foot.
  const sunk = tarred - foot
  const low: [number, number, number][] = [
    [-20, -20.4, 0.6],
    [-20.4, -21.4, 0.38],
    [-21.4, -21.97, 0.62],
    [-21.97, -23.38, 0.4],
  ]
  for (const [a, b, h] of low) {
    brick(f, 17.2, (a + b) / 2, 0.3, a - b, sunk, h)
    capped(f, 17.2, a, b, h)
  }
  brick(f, 17.27, -21.3, 0.17, 0.17, 0.38, 0.63)
  piers.forEach((z) => {
    brick(f, line, z, 0.38, 0.38, 0.42, 2.14)
    brick(f, line, z, 0.5, 0.5, sunk, 0.42)
  })
  for (const [i, j] of [
    [1, 2],
    [2, 3],
  ]) {
    const [a, b] = [piers[i] - 0.25, piers[j] + 0.25]
    brick(f, line, (a + b) / 2, 0.34, a - b, sunk, 0.3)
    // Painted trough between the piers, full of earth.
    f.use('plaster', rust)
    f.box(line + 0.12, 0.3, (a + b) / 2, 0.03, 0.25, a - b - 0.02, 0.006)
    f.box(line - 0.16, 0.3, (a + b) / 2, 0.03, 0.25, a - b - 0.02, 0.006)
    f.use('stone', 0x3d3024)
    f.box(line - 0.02, 0.3, (a + b) / 2, 0.25, 0.2, a - b - 0.02)
    // Both bays stand full in A45440, open enough to see the terrace through them. In the second
    // the plants have reached the beam, in the first only a few have.
    for (let k = 0; k < 20; k++) {
      const share = (k + 0.2 + 0.6 * f.random()) / 20
      const high = f.random() < (i === 2 ? 0.7 : 0.4)
      runner(
        f,
        line - 0.08 + 0.14 * f.random(),
        0.5,
        a + (b - a) * share,
        high ? 1.85 + 0.28 * f.random() : 0.95 + 0.75 * f.random(),
        0.3 * (f.random() - 0.5),
      )
    }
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
  // Only its front board runs on past the first pier.
  f.box(line, 2.14, -27.18, 0.34, 0.14, 7.54, 0.008)
  f.box(line + 0.16, 2.12, -26.7, 0.065, 0.18, 8.5, 0.005)
  // Clear round bulbs along its edge: bright against the shade in A45440, dark rings in A45611S against the sun.
  globes(f, [line + 0.215, 2.27, -22.55], [line + 0.215, 2.27, -30.9], 0.034, 0.2, 'pane')
  pot(f, daisies.x, daisies.y - 0.01, daisies.z, daisies.r, aged)
  marguerites(f)
  for (const [x, y, z, r] of pots) {
    pot(f, x, y - 0.03, z, r, x === line ? clay : aged)
    pelargonium(f, x, y + r * 1.5, z, r)
  }
  // Card on the first pier.
  f.at(line + 0.202, 0, piers[0], -90, () => {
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
    for (let k = i > 1 ? 1 : 0; k <= n; k++)
      spots.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n])
    const at = (d: number, y: number): XYZ => [
      ax + ((bx - ax) * d) / long,
      y,
      az + ((bz - az) * d) / long,
    ]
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
  // Walls and piers stand on a tarred foot.
  f.use('stone', 0x363636)
  f.box(17.2, 0, -21.7, 0.36, tarred, 3.4, 0.012)
  f.box(line, 0, piers[0], 0.58, tarred, 0.58, 0.012)
  f.box(line + 0.03, 0, -28.2, 0.6, tarred, 5.9, 0.012)
  // The floor lies level with the top of the base: chair backs, table tops and seats in A45440 agree
  // on it. One slab leads up between the first two piers (A45611S).
  f.use('roughcast', 0x8f897d)
  deck(f, terrace.floor, -0.05, terrace.high)
  f.use('stone', 0x9a958a)
  const { l, r, out } = terrace.step
  f.box((terrace.edge + out) / 2, 0, (l + r) / 2, out - terrace.edge, terrace.high / 2, r - l, 0.012)
  f.at(0, foot, 0, 0, () => bricks(f))
  // Granite kerb of the little lawn, with an upright stone at its end.
  f.use('stone', 0xa7a298, f.vary(0.06))
  f.box(17.52, 0, -21.3, 0.3, 0.37, 0.2, 0.015)
  f.box(17.95, 0, -21.4, 0.56, 0.6, 0.46, 0.02)

  // Chairs and tables of the tea room, turned about as the guests left them.
  const seats: [number, number, number][] = [
    // Along the wall of the oven, where A45440 shows their backs.
    [13.1, -24.4, 120],
    [13.55, -24.4, 200],
    [13.45, -25.5, 95],
    [13.4, -26.5, 80],
    [13.5, -27, 100],
    [13.2, -28.4, 75],
    [13.3, -29.6, 110],
    [14.25, -24.9, 290],
    [13.7, -23.4, 20],
    [14.9, -23.5, 255],
    [14.3, -22.5, 185],
    [14.75, -26.1, 280],
    [14.1, -25.5, 170],
    [14, -26.9, 10],
    [16.35, -21.5, 265],
    [15, -21.5, 80],
    [15.95, -22.6, 280],
    [15.9, -24, 285],
    [15.3, -25, 175],
    [16, -26.7, 275],
    [15.2, -27.7, 15],
    [14.4, -29.8, 30],
    [15.6, -29.1, 340],
    [15.9, -28.2, 250],
    [15.6, -30.4, 20],
    [12.3, -23.7, 95],
    [11.1, -23.4, 310],
  ]
  // The house is drawn a little smaller than life, its furniture is not.
  const life = 1 / outerSize.Bretagne!
  for (const [x, z, turn] of seats)
    f.at(
      x,
      terrace.high,
      z,
      0,
      () => chair(f, 0, 0, turn, f.random() < 0.5 ? 0x6f3c31 : 0x5f362d, 0x4b332b),
      0,
      life,
    )
  for (const [x, z] of [
    [13.65, -24.95],
    [12.3, -23],
    [15.2, -29.7],
  ])
    f.at(x, terrace.high, z, 0, () => table(f, 0, 0), 0, life)
  for (const [x, z, turn] of [
    [14.3, -23.15, 8],
    [14.1, -26.2, 95],
    [15.15, -22.3, 4],
    [15.2, -24.3, 80],
    [15.3, -26.9, 12],
    [14.7, -28.7, 100],
  ])
    f.at(x, terrace.high, z, turn, () => folding(f, 0x6f4435), 0, life)
  // The ladder against the east wall.
  f.use('wood', 0x5b4a39)
  const rail = (s: number, t: number): XYZ => [10.1 + s, terrace.high + 4 * t, -22.75 + 0.98 * t]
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
