import { Vector3 } from 'three'
import type { Form, XYZ } from '../cours/form.ts'

// The living room of L'Esprit Nouveau behind its great window. Everything here
// was placed by rays through two photographs of the Fondation Le Corbusier,
// L2(13)40 and its pair from the other side, whose cameras were solved on the
// room itself. See research/atlas/outer.md. Same frame as the pavilion.
type P = [number, number]
const both = [-1, 1]
export const salon = { west: 7.92, east: 12.83, front: -0.28, back: -12.4, gallery: -6.3 }
const floor = 1.1

// A hanging cloth with soft folds. `left` and `right` give its two edges by
// height, so a gathered curtain can narrow to its tie and flare below it.
export function cloth(
  f: Form,
  left: (y: number) => number,
  right: (y: number) => number,
  [low, high]: P,
  z: number,
  folds: number,
  depth = 0.032,
  hem: (t: number) => number = () => 0,
) {
  const nx = folds * 8,
    ny = Math.max(2, Math.round((high - low) / 0.22))
  const shift = f.random() * 6
  const point = (i: number, j: number): Vector3 => {
    const t = i / nx,
      v = j / ny,
      y = low + hem(t) + (high - low - hem(t)) * v
    const [a, b] = [left(y), right(y)]
    // Folds stay pressed at the heading and wander on their way down.
    const lie = 1 - 0.55 * v,
      run =
        t * folds * 2 * Math.PI +
        1.5 * Math.sin(t * 9 + shift) +
        (0.5 + 0.4 * (1 - v)) * Math.sin(t * 23 + shift)
    // No two folds stand out alike.
    const full = 0.7 + 0.45 * Math.sin(t * 17 + 2 * shift)
    const wave = full * Math.sin(run) + 0.3 * Math.sin(2.3 * run + shift)
    return new Vector3(a + (b - a) * t + 0.2 * depth * Math.cos(run), y, z + depth * lie * wave)
  }
  const grid = Array.from({ length: ny + 1 }, (_, j) =>
    Array.from({ length: nx + 1 }, (_, i) => point(i, j)),
  )
  const facing = grid.map((row, j) =>
    row.map((_, i) => {
      const across = grid[j][Math.min(nx, i + 1)].clone().sub(grid[j][Math.max(0, i - 1)])
      const up = grid[Math.min(ny, j + 1)][i].clone().sub(grid[Math.max(0, j - 1)][i])
      return across.cross(up).normalize()
    }),
  )
  const at = (v: Vector3): XYZ => [v.x, v.y, v.z]
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const c = [
        [j, i],
        [j, i + 1],
        [j + 1, i + 1],
        [j + 1, i],
      ].map(([a, b]) => ({ p: at(grid[a][b]), n: facing[a][b] }))
      for (const [a, b, d] of [
        [0, 1, 2],
        [0, 2, 3],
      ]) {
        f.tri(c[a].p, c[b].p, c[d].p, [c[a].n, c[b].n, c[d].n])
        f.tri(
          c[d].p,
          c[b].p,
          c[a].p,
          [c[d].n, c[b].n, c[a].n].map((n) => n.clone().negate()),
        )
      }
    }
}

const leg = (f: Form, x: number, z: number, top: number, r = 0.014) =>
  f.tube(
    [
      [x, floor, z],
      [x, floor + top, z],
    ],
    r,
    8,
  )

// Bentwood armchair by Kohn, painted grey. One steamed rod makes back and arms.
export function bentwood(f: Form, x: number, z: number, bearing: number) {
  f.at(x, floor, z, bearing, () => {
    f.use('wood', 0xb9bab4)
    f.lathe(
      0,
      0,
      [
        [0.43, 0.2],
        [0.445, 0.215],
        [0.465, 0.215],
        [0.475, 0.2],
        [0.475, 0.175],
      ],
      24,
    )
    f.use('weave', 0xc4b489)
    f.lathe(
      0,
      0,
      [
        [0.466, 0.176],
        [0.462, 0],
      ],
      20,
    )
    f.use('wood', 0xb9bab4)
    // The rod starts at the front legs, rises, sweeps round the back at 0.77.
    const sweep: XYZ[] = []
    for (let i = 0; i <= 60; i++) {
      const a = -1.05 + (i / 60) * (Math.PI + 2.1)
      const side = Math.cos(a),
        back = Math.sin(a)
      const drop = Math.max(0, -back)
      sweep.push([
        0.285 * side * (1 - 0.1 * drop),
        0.69 + 0.09 * Math.max(0, back) - 0.17 * drop ** 1.4,
        -0.27 * back,
      ])
    }
    f.tube(sweep, 0.0145, 10)
    for (const s of both) {
      // Back legs carry on up into the inner hoop.
      f.tube(
        [
          [s * 0.21, 0, -0.24],
          [s * 0.185, 0.22, -0.2],
          [s * 0.17, 0.45, -0.16],
          [s * 0.14, 0.62, -0.2],
          [s * 0.07, 0.75, -0.25],
          [0, 0.775, -0.262],
        ],
        0.0135,
        8,
      )
      f.tube(
        [
          [s * 0.2, 0, 0.21],
          [s * 0.175, 0.24, 0.175],
          [s * 0.165, 0.45, 0.14],
        ],
        (t) => 0.012 + 0.004 * t,
        8,
      )
    }
    f.tube(
      Array.from({ length: 21 }, (_, i): XYZ => {
        const a = (i * Math.PI) / 10
        return [0.165 * Math.cos(a), 0.25, 0.165 * Math.sin(a)]
      }),
      0.009,
      6,
    )
  })
}

// Leather club chair, upright and square, with a loose seat and brass nails.
export function club(f: Form, x: number, z: number, bearing: number, hide: number) {
  f.at(x, floor, z, bearing, () => {
    f.use('stone', hide)
    const arm: P[] = [
      [-0.36, 0.1],
      [0.36, 0.1],
      [0.37, 0.53],
      [0.33, 0.57],
      [-0.3, 0.6],
      [-0.37, 0.58],
    ]
    for (const s of both) {
      f.at(s * 0.32, 0, 0, 90, () => f.slab(arm, -0.065, 0.13, [], true))
      // Rolled edge along the arm.
      f.tube(
        [
          [s * 0.32, 0.1, 0.375],
          [s * 0.32, 0.5, 0.385],
          [s * 0.32, 0.575, 0.34],
          [s * 0.32, 0.6, -0.28],
        ],
        0.066,
        10,
      )
    }
    f.box(0, 0.1, 0.02, 0.54, 0.2, 0.68, 0.02)
    f.box(0, 0.29, 0.06, 0.505, 0.15, 0.6, 0.055)
    f.at(0, 0.32, -0.3, 0, () => f.box(0, 0, 0, 0.54, 0.54, 0.16, 0.06), -0.2)
    f.use('wood', 0x2a1d14)
    for (const s of both) for (const t of both) f.box(s * 0.3, 0, t * 0.31, 0.05, 0.1, 0.05)
  })
}

// Table with a dark top on a painted steel frame.
function table(f: Form, x: number, z: number, w: number, d: number, bearing = 0) {
  f.at(x, 0, z, bearing, () => {
    f.use('wood', 0x2f2620)
    f.box(0, floor + 0.7, 0, w, 0.05, d, 0.004)
    f.use('metal', 0x9aa09d)
    for (const s of both) for (const t of both) leg(f, s * (w / 2 - 0.12), t * (d / 2 - 0.1), 0.7, 0.016)
    for (const t of both)
      f.bar(
        [-(w / 2 - 0.12), floor + 0.66, t * (d / 2 - 0.1)],
        [w / 2 - 0.12, floor + 0.66, t * (d / 2 - 0.1)],
        0.022,
      )
  })
}
const papers = (f: Form, x: number, y: number, z: number, turn: number, w = 0.42, d = 0.3) =>
  f.at(x, y, z, turn, () => {
    f.use('plaster', 0xe9e6dc)
    for (const s of both)
      f.at(s * w * 0.25, 0.006, 0, 0, () => f.box(0, 0, 0, w * 0.49, 0.012, d, 0.003))
    f.use('wood', 0x39434a)
    f.box(0, 0, 0, w + 0.02, 0.006, d + 0.015)
  })
function vase(f: Form, x: number, y: number, z: number, h: number, r: number, colour: number) {
  f.use('tile', colour)
  f.lathe(
    x,
    z,
    [
      [y, 0],
      [y, r * 0.62],
      [y + h * 0.12, r * 0.7],
      [y + h * 0.6, r * 0.94],
      [y + h, r],
      [y + h, r * 0.88],
      [y + h * 0.5, r * 0.8],
    ],
    18,
  )
}
function sprays(
  f: Form,
  x: number,
  y: number,
  z: number,
  h: number,
  n: number,
  bloom: number[],
  lean = 0.5,
) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + f.random(),
      q = lean * h * (0.4 + 0.6 * f.random())
    const at = (t: number): XYZ => [
      x + Math.cos(a) * q * t ** 1.4,
      y + h * t * (0.75 + 0.25 * f.random()),
      z + Math.sin(a) * q * t ** 1.4,
    ]
    const points = [at(0), at(0.35), at(0.7), at(1)]
    f.use('wood', 0x4a4531)
    f.tube(points, 0.003, 4)
    for (let k = 0; k < 16; k++) {
      const t = 0.3 + 0.7 * f.random(),
        c = points[Math.min(3, Math.round(t * 3))]
      f.leaf(
        [
          c[0] + 0.05 * (f.random() - 0.5),
          c[1] + 0.12 * (f.random() - 0.5),
          c[2] + 0.05 * (f.random() - 0.5),
        ],
        new Vector3(Math.cos(a), 0.5, Math.sin(a)),
        0.034,
        bloom,
      )
    }
  }
}

// Standard cases: a pale carcass, doors of dark lacquer, on steel legs.
const carcass = 0xd6d5cd,
  lacquer = 0x1d1815
function standard(
  f: Form,
  x0: number,
  y: number,
  z: number,
  h: number,
  d: number,
  bays: [width: number, kind: 'door' | 'blank' | 'open' | 'pale'][],
) {
  const w = bays.reduce((sum, b) => sum + b[0], 0),
    t = 0.022,
    face = z + d / 2
  f.use('plaster', carcass)
  f.box(x0 + w / 2, y, z, w, t, d)
  f.box(x0 + w / 2, y + h - t, z, w, t, d)
  f.box(x0 + w / 2, y, z - d / 2 + t / 2, w, h, t)
  let x = x0
  for (const [width, kind] of bays) {
    f.use('plaster', carcass)
    f.box(x + t / 2, y, z, t, h, d)
    f.box(x + width - t / 2, y, z, t, h, d)
    const c = x + width / 2,
      inner = width - 2 * t
    if (kind === 'open') {
      f.use('wood', lacquer)
      f.box(c, y + t, z - d / 2 + 0.035, inner, h - 2 * t, 0.02)
      f.box(c, y + h * 0.48, z - 0.05, inner, 0.018, d - 0.14)
      // A row of books, no two alike.
      const cloths = [0xd9d2bd, 0x7c2f24, 0xe5dfcd, 0x2f4752, 0xcabf9f, 0x59422c]
      let u = x + t + 0.03
      while (u < x + width - 0.24) {
        const thick = 0.014 + 0.026 * f.random()
        f.use('plaster', cloths[Math.floor(f.random() * 6)])
        f.box(u + thick / 2, y + h * 0.48 + 0.018, z - 0.06, thick, 0.19 + 0.08 * f.random(), 0.16)
        u += thick + 0.001
      }
    } else {
      if (kind === 'door') f.use('metal', lacquer)
      else f.use('plaster', 0xdcdbd4)
      f.box(c, y + t, face - 0.012, inner, h - 2 * t, 0.018, 0.003)
      if (kind === 'door') {
        f.use('metal', 0xb9bab5)
        f.lathe(
          x + width - 0.07,
          face + 0.012,
          [
            [y + h * 0.5, 0],
            [y + h * 0.5 + 0.012, 0.012],
            [y + h * 0.5 + 0.024, 0],
          ],
          10,
        )
      }
    }
    x += width
  }
}

function shell(f: Form) {
  const { west: l, east: r, front, back: b, gallery: g } = salon
  const top = 7.24,
    soffit = 3.97,
    deck = 4.25
  const white = 0xe8e6dd
  f.use('plaster', white)
  // East wall with the kitchen end window, which the outer wall frames too.
  f.at(r, 0, 0, 90, () =>
    f.slab(
      [
        [b, floor],
        [front, floor],
        [front, top],
        [b, top],
      ],
      -0.02,
      0.02,
      [
        [
          [-11.2, 1.95],
          [-10.1, 1.95],
          [-10.1, 2.9],
          [-11.2, 2.9],
        ],
      ],
    ),
  )
  // Back wall and its dark steel door by Ronéo.
  f.quad([l, floor, b], [r, floor, b], [r, soffit, b], [l, soffit, b])
  f.use('metal', 0x1f1b19)
  f.box(8.7, floor, b + 0.02, 1.25, 1.86, 0.04)
  f.use('metal', 0x8f8f89)
  f.box(8.7, floor, b + 0.045, 0.012, 1.86, 0.01)
  // West wall. Umber beside the terrace door, blue round the hatch.
  f.use('plaster', 0x4b2b22)
  f.quad([l, floor, front], [l, floor, -0.95], [l, top, -0.95], [l, top, front])
  f.quad([l, 3, -0.95], [l, 3, -1.75], [l, top, -1.75], [l, top, -0.95])
  f.quad([l, floor, -1.75], [l, floor, -2.7], [l, top, -2.7], [l, top, -1.75])
  f.use('plaster', white)
  f.quad([l, floor, -2.7], [l, floor, g], [l, top, g], [l, top, -2.7])
  f.at(l, 0, 0, -90, () => {
    f.use('plaster', 0x53748f)
    f.slab(
      [
        [-g, floor],
        [-b, floor],
        [-b, soffit],
        [-g, soffit],
      ],
      -0.03,
      0.03,
      [
        [
          [6.96, 2.02],
          [9.05, 2.02],
          [9.05, 2.93],
          [6.96, 2.93],
        ],
      ],
    )
    f.use('plaster', white)
    f.box(8, 2.96, 0.05, 3.3, 0.06, 0.12)
    f.box(8, 1.95, 0.05, 2.3, 0.05, 0.14)
    for (const u of [6.96, 8, 9.05]) f.box(u, 2.02, 0, 0.05, 0.91, 0.06)
    f.use('plaster', 0x2c2b28)
    f.quad([6.96, 2, -0.25], [9.05, 2, -0.25], [9.05, 2.95, -0.25], [6.96, 2.95, -0.25])
  })
  // Ceilings, and the deck of the gallery.
  f.use('plaster', 0xe4e2da)
  f.quad([l, top, b], [r, top, b], [r, top, front], [l, top, front])
  f.use('plaster', 0xbdbdb6)
  f.quad([l, soffit, b], [r, soffit, b], [r, soffit, g], [l, soffit, g])
  f.use('plaster', 0xa9a294)
  f.quad([l, deck, g], [r, deck, g], [r, deck, b], [l, deck, b])
  f.use('plaster', 0x8fa3ad)
  f.quad([l, deck, b + 0.4], [r, deck, b + 0.4], [r, top, b + 0.4], [l, top, b + 0.4])
  f.quad([l, deck, g], [l, deck, b], [l, top, b], [l, top, g])
  // Jointless floor, pale, with a darker lane along the west side.
  f.use('stone', 0xbdb5a5)
  f.quad([8.62, floor, front], [r, floor, front], [r, floor, b], [8.4, floor, b])
  f.use('stone', 0x857e72)
  f.quad([l, floor, front], [8.62, floor, front], [8.4, floor, b], [l, floor, b])
  // Parapet of the gallery: a solid breast, sliding sheets and a dark rail.
  f.use('plaster', white)
  f.box((9.72 + r) / 2, soffit, g - 0.05, r - 9.72, 1.13, 0.1)
  f.box((l + 9.72) / 2, soffit, g - 0.05, 9.72 - l, 0.98, 0.1)
  f.box((l + 9.72) / 2, 4.95, g - 0.02, 9.72 - l, 0.05, 0.2)
  f.box(9.98, 5.1, g + 0.04, 0.62, 0.2, 0.3, 0.004)
  f.use('wood', 0x2a231e)
  f.box((l + r) / 2, 6.08, g - 0.05, r - l, 0.11, 0.12)
  for (const [x0, x1, colour] of [
    [10.32, 10.75, 0x54514c],
    [10.75, 11.95, 0xdedcd3],
    [11.95, r, 0x8d8c86],
  ]) {
    f.use('plaster', colour)
    f.box((x0 + x1) / 2, 5.1, g - (colour === 0xdedcd3 ? 0.02 : 0.06), x1 - x0, 0.98, 0.02)
  }
  f.use('metal', 0xd4d3cc)
  f.tube(
    [
      [10.3, 5.1, g],
      [10.3, 6.08, g],
    ],
    0.017,
    8,
  )
  // Tubular stair against the west wall, up to the gallery.
  f.use('metal', 0xcfcec7)
  for (const z of [-8.62, -8.85, -9.85])
    f.tube(
      [
        [8.05, floor, z],
        [8.05, soffit, z],
      ],
      0.035,
      10,
    )
  f.use('metal', 0x2b2824)
  f.tube(
    [
      [8.35, floor + 0.05, -4.4],
      [8.35, floor + 0.88, -4.4],
      [8.35, floor + 0.88, -8.4],
      [8.35, floor + 1.7, -9.6],
      [8.35, soffit, -11.6],
    ],
    0.016,
    8,
  )
  for (let i = 0; i < 12; i++) {
    f.use('wood', 0x5b5148)
    f.box(8.14, floor + 0.22 * (i + 1), -8.95 - 0.23 * i, 0.4, 0.03, 0.22)
  }
}

export function livingRoom(f: Form) {
  shell(f)
  const { east: r } = salon
  // The standard cases that part the room, 70 cm clear of the floor.
  standard(f, 10.22, floor + 0.7, -5.83, 0.78, 0.6, [
    [0.32, 'blank'],
    [0.68, 'door'],
    [0.68, 'open'],
    [0.64, 'door'],
  ])
  f.use('metal', lacquer)
  f.box(10.212, floor + 0.73, -5.83, 0.012, 0.72, 0.52)
  f.use('metal', 0xc8c9c4)
  for (const x of [10.3, 11.3, 12.45]) for (const z of [-5.6, -6.06]) leg(f, x, z, 0.7)
  for (const z of [-5.6, -6.06]) f.bar([10.3, floor + 0.62, z], [12.45, floor + 0.62, z], 0.014)
  // The flap let down for writing, with its papers.
  f.use('wood', 0x231b17)
  f.box(11.75, floor + 0.72, -5.22, 1.3, 0.03, 0.62, 0.004)
  f.use('metal', 0xc8c9c4)
  for (const x of [11.2, 12.3]) leg(f, x, -4.98, 0.72, 0.012)
  papers(f, 11.6, floor + 0.75, -5.2, 12)
  papers(f, 12.1, floor + 0.75, -5.25, -20, 0.34, 0.26)
  vase(f, 10.42, floor + 1.48, -5.8, 0.27, 0.085, 0xe6e2d6)
  f.use('stone', 0x6d6557)
  f.at(11.7, floor + 1.48, -5.85, 8, () => f.box(0, 0, 0, 0.24, 0.2, 0.05, 0.004), -0.14)
  vase(f, 11.15, floor + 1.48, -5.9, 0.1, 0.09, 0x3b3f42)
  sprays(f, 12.35, floor + 1.48, -5.9, 0.42, 6, [0x3c4a2a, 0x51613a, 0x2d3a22])
  // Tall case by the kitchen end, with a lit niche.
  f.use('plaster', 0xe2e0d8)
  f.box(9.98, floor + 0.08, -9.75, 0.74, 2.15, 0.7, 0.004)
  f.use('wood', 0x3a332c)
  f.box(9.98, floor, -9.75, 0.7, 0.08, 0.64)
  f.use('metal', 0x191512)
  f.box(9.98, floor + 0.96, -9.395, 0.69, 0.62, 0.012)
  f.use('plaster', 0x9d9b94)
  for (const [y, h] of [
    [floor + 0.12, 0.8],
    [floor + 1.62, 0.57],
  ])
    f.box(9.98, y, -9.397, 0.008, h, 0.006)
  for (const [x, y] of [
    [9.88, 1.36],
    [9.95, 1.2],
    [9.99, 1.44],
  ])
    vase(f, x, floor + y - 0.12, -9.33, 0.1, 0.035, 0xe9e6da)
  // Low wall cases under the far window.
  standard(f, 10.75, floor + 0.72, -12.18, 0.62, 0.36, [
    [0.78, 'open'],
    [0.8, 'door'],
  ])
  vase(f, 10.95, floor + 1.34, -12.15, 0.16, 0.06, 0x8c8a80)
  sprays(f, 10.95, floor + 1.5, -12.15, 0.28, 5, [0x55613b, 0x77804f])
  // Dining table with the globe, chairs drawn up.
  table(f, 11.75, -8.35, 1.7, 0.85)
  f.use('metal', 0x5c4a2e)
  f.lathe(
    11.45,
    -8.3,
    [
      [floor + 0.75, 0.13],
      [floor + 0.77, 0.13],
      [floor + 0.79, 0.02],
      [floor + 0.86, 0.02],
    ],
    18,
  )
  f.tube(
    Array.from({ length: 25 }, (_, i): XYZ => {
      const a = (i * Math.PI) / 12
      return [11.45 + 0.21 * Math.cos(a), floor + 1.05, -8.3 + 0.21 * Math.sin(a)]
    }),
    0.008,
    6,
  )
  f.use('tile', 0xb9b08d)
  f.lathe(
    11.45,
    -8.3,
    Array.from({ length: 15 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 14
      return [floor + 1.05 + 0.185 * Math.sin(a), 0.185 * Math.cos(a)]
    }),
    24,
  )
  papers(f, 12.1, floor + 0.75, -8.35, 100)
  bentwood(f, 10.72, -8.9, 80)
  bentwood(f, 11.3, -7.62, 185)
  bentwood(f, 12.1, -7.6, 172)
  bentwood(f, 10.35, -11.2, 20)
  club(f, 11.45, -11.2, 235, 0x5a5c5b)
  // Berber rugs, dark wool with a pale lozenge border.
  const rug = (x: number, z: number, w: number, d: number, turn: number) =>
    f.at(x, floor, z, turn, () => {
      f.use('weave', 0x3a2a22)
      f.box(0, 0, 0, w, 0.014, d)
      f.use('weave', 0x9b8463)
      for (const s of both) {
        f.box(0, 0.001, s * (d / 2 - 0.09), w - 0.1, 0.015, 0.025)
        f.box(s * (w / 2 - 0.09), 0.001, 0, 0.025, 0.015, d - 0.18)
      }
      for (let i = 0; i < 7; i++)
        f.at((i / 6 - 0.5) * (w - 0.5), 0.002, 0, 45, () => f.box(0, 0, 0, 0.09, 0.0145, 0.09))
    })
  rug(11.7, -2.2, 2, 1.45, 6)
  rug(11.7, -8.2, 2.1, 1.7, 0)
  // Club chairs, in the hides Le Corbusier ordered: dark blue, grey, red, brown.
  club(f, 9.75, -3.5, 140, 0x2a1c15)
  club(f, 11.55, -3.75, 195, 0x1f2833)
  club(f, 8.95, -8.1, 65, 0x7b7c78)
  // Work table under the two paintings.
  table(f, 11.95, -1.85, 1.55, 0.8)
  papers(f, 11.8, floor + 0.75, -1.85, 8, 0.46, 0.32)
  papers(f, 12.3, floor + 0.75, -1.72, -30, 0.36, 0.26)
  vase(f, 11.65, floor + 0.75, -2.12, 0.1, 0.04, 0xe8e4da)
  sprays(f, 11.65, floor + 0.84, -2.12, 0.2, 5, [0x4e5b35, 0x8a4038, 0x6b7846])
  bentwood(f, 11.0, -2.35, 60)
  bentwood(f, 12.35, -2.72, 178)
  bentwood(f, 11.55, -1.05, 5)
  // Deep mouldings of the two frames. The pictures hang in them.
  const framed = (z0: number, z1: number, y0: number, y1: number, tone: number, rim: number) => {
    f.use('wood', tone)
    for (const [y, h] of [
      [y0, rim],
      [y1 - rim, rim],
    ])
      f.box(r - 0.055, y, (z0 + z1) / 2, 0.07, h, z1 - z0)
    for (const z of [z0 + rim / 2, z1 - rim / 2]) f.box(r - 0.055, y0, z, 0.07, y1 - y0, rim)
  }
  framed(-4.95, -3.7, 1.75, 3.36, 0x211a16, 0.05)
  framed(-2.84, -1.73, 1.8, 2.74, 0x8b8a84, 0.04)
  // Model aeroplane and the tube lamps by the far window.
  f.use('wood', 0x241d18)
  f.box(r - 0.1, 3.38, -9.35, 0.1, 0.05, 0.92)
  f.box(r - 0.1, 2.95, -9.35, 0.07, 0.62, 0.07)
  f.box(r - 0.1, 2.93, -9.35, 0.03, 0.1, 0.32)
  f.use('plaster', 0xf4f1e6)
  for (const z of [-9.85, -11.45]) f.box(r - 0.06, 2.15, z, 0.05, 0.62, 0.05, 0.01)
  // Plaster by Lipchitz on its corbel, reduced to its few planes.
  f.use('plaster', 0xdedacb)
  f.at(9.98, 5.3, salon.gallery + 0.05, 25, () => {
    f.box(0, 0, 0, 0.22, 0.09, 0.18, 0.02)
    f.at(0.02, 0.08, 0, 20, () => f.box(0, 0, 0, 0.15, 0.24, 0.13, 0.03), 0.15)
    f.at(-0.03, 0.28, 0.01, -15, () => f.box(0, 0, 0, 0.18, 0.17, 0.1, 0.03), -0.2)
    f.at(0.02, 0.42, 0, 30, () => f.box(0, 0, 0, 0.09, 0.13, 0.09, 0.03), 0.2)
  })
  // Glass globe lamp under the gallery.
  f.use('tile', 0xf3f0e6)
  f.lathe(
    11.35,
    -7.6,
    [
      ...Array.from({ length: 10 }, (_, i): [number, number] => {
        const a = (i / 9) * 2.75
        return [3.88 - 0.1 * Math.cos(a), 0.1 * Math.sin(a)]
      }),
      [3.99, 0.036],
    ],
    28,
  )
}
