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

// Leather club chair after L2(13)42: flat upright sides with a corded edge, a
// back that leans out over the floor, a deep loose seat. The dark ones run on
// castors, the grey one stands on tapered feet.
export function club(f: Form, x: number, z: number, bearing: number, hide: number, castors = true) {
  f.at(x, floor, z, bearing, () => {
    const cord = (points: XYZ[]) => f.tube(points, 0.0085, 6)
    // Outline of a side, from the foot of the back round to its top.
    const side: P[] = [
      [-0.25, 0.09],
      [0.36, 0.09],
      [0.36, 0.55],
      [0.345, 0.575],
      [0.3, 0.585],
      [-0.35, 0.6],
    ]
    for (const s of both) {
      f.use('stone', hide, f.vary(0.04))
      const outer = s * 0.335
      f.at(outer - s * 0.055, 0, 0, 90, () => f.slab(side, -0.055, 0.11, [], true))
      for (const edge of [outer, outer - s * 0.11])
        cord([...side.slice(1), [-0.35, 0.6] as P].map(([a, y]): XYZ => [edge, y, a]))
      cord(
        [
          [-0.25, 0.1],
          [0.36, 0.1],
        ].map(([a, y]): XYZ => [outer, y, a]),
      )
    }
    f.use('stone', hide)
    // Front apron, then the seat, crowned in the middle.
    f.box(0, 0.09, 0.03, 0.45, 0.2, 0.62, 0.012)
    cord([
      [-0.225, 0.285, 0.342],
      [0.225, 0.285, 0.342],
    ])
    const pad = (w: number, d: number, h: number, crown: number) => {
      const n = 8
      const q = (i: number, j: number): XYZ => {
        const u = (i / n) * 2 - 1,
          v = (j / n) * 2 - 1
        const fall = (1 - u ** 4) * (1 - v ** 4)
        return [(u * w) / 2, h + crown * fall ** 0.6 - 0.012 * (1 - Math.min(1, fall * 3)), (v * d) / 2]
      }
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const c = [q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j)]
          const at = (a: number, b: number) => {
            const g = (k: number) => Math.max(0, Math.min(n, k))
            const e = new Vector3(...q(g(a + 1), b)).sub(new Vector3(...q(g(a - 1), b)))
            const t = new Vector3(...q(a, g(b + 1))).sub(new Vector3(...q(a, g(b - 1))))
            return t.cross(e).normalize()
          }
          const m = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]
          f.tri(c[0], c[1], c[2], [m[0], m[1], m[2]])
          f.tri(c[0], c[2], c[3], [m[0], m[2], m[3]])
        }
      // Boxed edge below the crown, with its cord.
      const y = h - 0.012
      for (const [ax, az, bx, bz] of [
        [-1, 1, 1, 1],
        [1, 1, 1, -1],
        [1, -1, -1, -1],
        [-1, -1, -1, 1],
      ]) {
        const [x0, z0, x1, z1] = [(ax * w) / 2, (az * d) / 2, (bx * w) / 2, (bz * d) / 2]
        f.quad([x0, y - 0.12, z0], [x1, y - 0.12, z1], [x1, y, z1], [x0, y, z0])
        cord([
          [x0, y, z0],
          [x1, y, z1],
        ])
      }
    }
    f.at(0, 0, 0.055, 0, () => pad(0.446, 0.57, 0.42, 0.035))
    // The back cushion rolls over at the top.
    f.at(
      0,
      0.3,
      -0.255,
      0,
      () => {
        f.box(0, 0, -0.03, 0.448, 0.45, 0.13, 0.03)
        f.tube(
          [
            [-0.222, 0.45, -0.03],
            [0.222, 0.45, -0.03],
          ],
          0.066,
          16,
        )
        for (const s of both) {
          const rim: XYZ[] = [[s * 0.223, 0.02, 0.036]]
          for (let k = 0; k <= 8; k++) {
            const a = (k / 8) * Math.PI
            rim.push([s * 0.223, 0.45 + 0.066 * Math.sin(a), -0.03 + 0.066 * Math.cos(a)])
          }
          rim.push([s * 0.223, 0.02, -0.096])
          cord(rim)
          // The rounded end of the roll.
          f.at(s * 0.222, 0, 0, 90, () =>
            f.slab(
              Array.from({ length: 13 }, (_, k): P => {
                const a = (k / 12) * Math.PI
                return [-0.03 + 0.066 * Math.cos(a), 0.45 + 0.066 * Math.sin(a)]
              }),
              -0.002,
              0.004,
              [],
              true,
            ),
          )
        }
      },
      -0.24,
    )
    if (castors) {
      f.use('metal', 0x4a4540)
      for (const s of both)
        for (const t of [-0.22, 0.32])
          f.lathe(
            s * 0.29,
            t,
            [
              [0, 0],
              [0.004, 0.02],
              [0.03, 0.032],
              [0.056, 0.02],
              [0.06, 0.012],
              [0.095, 0.012],
            ],
            12,
          )
    } else {
      f.use('wood', 0x2a1d14)
      for (const s of both)
        for (const t of [-0.2, 0.31]) f.bar([s * 0.28, 0, t], [s * 0.285, 0.1, t], 0.045, 0.05)
    }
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
  // Width of the first bay is open towards -x, as a black niche.
  niche = false,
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
    if (!niche || x > x0) f.box(x + t / 2, y, z, t, h, d)
    f.box(x + width - t / 2, y, z, t, h, d)
    const c = x + width / 2,
      inner = width - 2 * t
    if (kind === 'open') {
      f.use('wood', lacquer)
      f.box(c, y + t, z - d / 2 + 0.035, inner, h - 2 * t, 0.02)
      f.box(c, y + h * 0.48, z - 0.05, inner, 0.018, d - 0.14)
      for (const s of both)
        f.box(c + s * (inner / 2 - 0.003), y + t, z - 0.02, 0.006, h - 2 * t, d - 0.08)
      f.box(c, y + t, z - 0.02, inner, 0.006, d - 0.08)
      // A row of books, no two alike.
      const cloths = [0xd9d2bd, 0x7c2f24, 0xe5dfcd, 0x2f4752, 0xcabf9f, 0x59422c]
      let u = x + width * 0.42
      while (u < x + width - 0.13) {
        const thick = 0.014 + 0.026 * f.random()
        f.use('plaster', cloths[Math.floor(f.random() * 6)])
        f.box(
          u + thick / 2,
          y + h * 0.48 + 0.018,
          z + d / 2 - 0.2,
          thick,
          0.19 + 0.08 * f.random(),
          0.16,
        )
        u += thick + 0.001
      }
    } else {
      if (kind === 'door') f.use('metal', lacquer)
      else f.use('plaster', 0xdcdbd4)
      if (niche && x === x0) f.box(x0 + width / 2, y, face - t / 2, width, h, t)
      else f.box(c, y + t, face - 0.012, inner, h - 2 * t, 0.018, 0.003)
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
    // A short curtain drawn half across the hatch, on a dark rod.
    f.use('metal', 0x2b2824)
    f.tube(
      [
        [6.6, 2.93, 0.13],
        [9.2, 2.93, 0.13],
      ],
      0.009,
      6,
    )
    f.use('cloth', 0xe9e6dc)
    cloth(
      f,
      () => 6.68,
      (y) => 7.92 - 0.1 * (y - 1.95),
      [1.97, 2.925],
      0.13,
      8,
      0.03,
    )
    // It is a window on the hanging garden: the plate shows the curtain bright with
    // day and a pool of light under it. The sides run through to the outer wall.
    f.use('plaster', white)
    f.box(8.005, 1.98, -0.145, 2.17, 0.04, 0.25)
    f.box(8.005, 2.93, -0.145, 2.17, 0.04, 0.25)
    for (const u of [6.94, 9.07]) f.box(u, 1.98, -0.145, 0.04, 0.99, 0.25)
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
  // Pipes on the west side, the near pair in a rounded footing, and a low
  // barrier along the lane (L2(13)42). That plate shows no stair here, so where
  // the gallery was reached from is open.
  f.use('plaster', 0xd8d7d0)
  for (const [x, z, r0] of [
    [8.18, -8.87, 0.035],
    [8.05, -9.1, 0.04],
    [8.02, -10.1, 0.045],
  ])
    f.tube(
      [
        [x, floor, z],
        [x, soffit, z],
      ],
      r0,
      14,
    )
  const foot: P[] = Array.from({ length: 24 }, (_, k): P => {
    const a = (k / 24) * 2 * Math.PI
    return [0.1 * Math.cos(a), 0.17 * Math.sin(a) + Math.sign(Math.sin(a)) * 0.1]
  })
  const footing = (x: number, z: number, turn: number, plan: P[], h: number) =>
    f.at(x, floor, z, turn, () => {
      const n = plan.length
      for (let k = 0; k < n; k++) {
        const [ax, az] = plan[k],
          [bx, bz] = plan[(k + 1) % n]
        f.quad([bx, 0, bz], [ax, 0, az], [ax, h, az], [bx, h, bz])
        f.tri([0, h, 0], [bx, h, bz], [ax, h, az])
      }
    })
  f.use('stone', 0xb5b1a6)
  footing(8.12, -8.97, 29, foot, 0.075)
  footing(
    8.29,
    -11.05,
    0,
    foot.map(([x, z]): P => [x * 0.8, z * 0.7]),
    0.05,
  )
  f.use('metal', 0x4b4843)
  f.tube(
    [
      [8.29, floor, -11.05],
      [8.33, floor + 0.86, -11.05],
      [8.34, floor + 0.875, -11],
      [8.34, floor + 0.875, -4.4],
      [8.33, floor + 0.86, -4.35],
      [8.33, floor, -4.35],
    ],
    0.016,
    8,
  )
}

export function livingRoom(f: Form) {
  shell(f)
  const { east: r } = salon
  // The standard cases that part the room, 70 cm clear of the floor and 80 cm
  // deep. The end is open: a black niche with a stoneware jug and tall blossom.
  const mid = -5.935
  standard(
    f,
    10.22,
    floor + 0.7,
    mid,
    0.78,
    0.81,
    [
      [0.32, 'blank'],
      [0.68, 'door'],
      [0.68, 'open'],
      [0.64, 'door'],
    ],
    true,
  )
  f.use('metal', lacquer)
  const low = floor + 0.722
  f.box(10.51, low, mid, 0.012, 0.736, 0.766)
  f.box(10.37, low, mid, 0.28, 0.006, 0.766)
  f.box(10.37, low + 0.73, mid, 0.28, 0.006, 0.766)
  for (const s of both) f.box(10.37, low, mid + s * 0.38, 0.28, 0.736, 0.006)
  f.use('metal', 0xc8c9c4)
  for (const x of [10.3, 11.3, 12.45]) for (const z of [-5.6, -6.27]) leg(f, x, z, 0.7, 0.017)
  for (const z of [-5.6, -6.27]) f.bar([10.3, floor + 0.62, z], [12.45, floor + 0.62, z], 0.014)
  for (const x of [10.3, 12.45]) f.bar([x, floor + 0.62, -5.6], [x, floor + 0.62, -6.27], 0.014)
  // Ribbed jug with two small ears.
  const jug: number[][] = [
    [low, 0],
    [low, 0.06],
  ]
  for (let k = 0; k <= 16; k++) {
    const t = k / 16
    jug.push([
      low + 0.01 + 0.165 * t,
      0.062 + 0.017 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.8) + (k % 4 === 0 ? -0.002 : 0),
    ])
  }
  jug.push([low + 0.195, 0.045], [low + 0.215, 0.03], [low + 0.235, 0.032], [low + 0.24, 0.026])
  f.use('tile', 0x7d705c)
  f.lathe(10.37, -6.2, jug, 24)
  for (const s of both)
    f.tube(
      Array.from({ length: 9 }, (_, k): XYZ => {
        const a = (k / 8) * Math.PI - Math.PI / 2
        return [10.37, low + 0.165 + 0.028 * Math.sin(a), -6.2 + s * (0.062 + 0.026 * Math.cos(a))]
      }),
      0.007,
      6,
    )
  // Dark tapering glass with five sprays, white buds crowded at the tips.
  f.use('tile', 0x3d403e)
  f.lathe(
    10.38,
    -5.87,
    [
      [low, 0],
      [low, 0.026],
      [low + 0.02, 0.024],
      [low + 0.25, 0.05],
      [low + 0.25, 0.045],
      [low + 0.05, 0.02],
    ],
    20,
  )
  for (const [z, y, out, thick] of [
    [-6.29, 0.69, 0.06, 1.3],
    [-6.02, 0.7, 0.1, 1.2],
    [-5.86, 0.71, 0.04, 1],
    [-5.6, 0.47, 0.08, 0.7],
    [-6.3, 0.36, 0.05, 0.8],
  ]) {
    const at = (t: number): XYZ => [
      10.38 - out * t + 0.012 * Math.sin(t * 7 + z * 9),
      low + 0.12 + (y - 0.12) * t ** 0.92,
      -5.87 + (z + 5.87) * t ** 1.25 + 0.01 * Math.sin(t * 11 + y * 20),
    ]
    f.use('wood', 0x4a3f33)
    f.tube(
      Array.from({ length: 11 }, (_, k) => at(k / 10)),
      (t) => 0.0034 - 0.002 * t,
      5,
    )
    const n = Math.round(46 * thick)
    for (let k = 0; k < n; k++) {
      const t = 1 - 0.55 * f.random() ** 1.5,
        c = at(t),
        r = 0.028 * (1.25 - t * 0.5)
      f.leaf(
        [
          c[0] + r * (f.random() - 0.5) * 2,
          c[1] + r * (f.random() - 0.5) * 2,
          c[2] + r * (f.random() - 0.5) * 2,
        ],
        new Vector3(f.random() - 0.8, f.random() * 0.6, f.random() - 0.5).normalize(),
        0.016,
        [0xf1ece0, 0xe6dfcf, 0xf5f2ea, 0xd9cfba],
      )
    }
  }
  // The flap let down for writing, with its papers.
  f.use('wood', 0x231b17)
  f.box(11.75, floor + 0.72, -5.22, 1.3, 0.03, 0.62, 0.004)
  f.use('metal', 0xc8c9c4)
  for (const x of [11.2, 12.3]) leg(f, x, -4.98, 0.72, 0.012)
  papers(f, 11.6, floor + 0.75, -5.2, 12)
  papers(f, 12.1, floor + 0.75, -5.25, -20, 0.34, 0.26)
  vase(f, 10.42, floor + 1.48, -5.8, 0.27, 0.085, 0xe6e2d6)
  // A small carved slab leans there. Its low blocks follow the light and dark
  // of the plate; what they show cannot be read.
  f.at(
    11.76,
    floor + 1.485,
    -5.8,
    8,
    () => {
      f.use('stone', 0x8b8272)
      f.box(0, 0, 0, 0.3, 0.25, 0.045, 0.006)
      f.use('stone', 0x9d9482)
      for (const [x, y, w, h] of [
        [-0.08, 0.17, 0.09, 0.045],
        [0.05, 0.19, 0.11, 0.028],
        [-0.02, 0.125, 0.06, 0.055],
        [0.08, 0.11, 0.06, 0.05],
        [-0.095, 0.075, 0.05, 0.07],
        [0.02, 0.06, 0.12, 0.035],
        [-0.03, 0.022, 0.1, 0.028],
        [0.095, 0.03, 0.045, 0.055],
      ])
        f.box(x, y, 0.026, w, h, 0.018, 0.005)
    },
    -0.2,
  )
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
  // White wall ends beside it, and a black strip runs up to the ceiling.
  f.use('metal', 0x1d1a18)
  f.box(10.02, floor, -12.385, 0.52, 2.87, 0.03)
  // A low chest in the gap, with a framed head propped on top.
  f.use('plaster', 0xdad8cf)
  f.box(9.42, floor, -10.55, 0.3, 0.92, 0.75, 0.004)
  f.use('plaster', 0xe4e1d6)
  f.at(9.45, floor + 0.92, -10.3, -14, () => f.box(0, 0, 0, 0.26, 0.42, 0.02, 0.003), -0.12)
  // Low wall cases under the far window.
  standard(f, 10.75, floor + 0.72, -12.18, 0.62, 0.36, [
    [0.78, 'open'],
    [0.8, 'door'],
  ])
  vase(f, 10.95, floor + 1.34, -12.15, 0.16, 0.06, 0x8c8a80)
  sprays(f, 10.95, floor + 1.5, -12.15, 0.28, 5, [0x55613b, 0x77804f])
  // Dining table with the globe, chairs drawn up.
  table(f, 11.75, -8.35, 1.7, 0.85)
  // Terrestrial globe in its brass horizon on four short legs. The map is too
  // pale in the plate to copy, so only its net of lines is drawn.
  const hub: XYZ = [11.45, floor + 0.975, -8.3],
    ball = 0.2
  const circle = (r: number, y: number, tube: number, turn?: number) =>
    f.tube(
      Array.from({ length: 41 }, (_, i): XYZ => {
        const a = (i * Math.PI) / 20
        return turn === undefined
          ? [hub[0] + r * Math.cos(a), hub[1] + y, hub[2] + r * Math.sin(a)]
          : [
              hub[0] + r * Math.cos(a) * Math.cos(turn),
              hub[1] + r * Math.sin(a),
              hub[2] + r * Math.cos(a) * Math.sin(turn),
            ]
      }),
      tube,
      5,
    )
  f.use('tile', 0xcfc6a6)
  f.lathe(
    hub[0],
    hub[2],
    Array.from({ length: 25 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 24
      return [hub[1] + ball * Math.sin(a), ball * Math.cos(a)]
    }),
    40,
  )
  f.use('metal', 0x8f8467)
  for (let k = 0; k < 6; k++) circle(ball + 0.0002, 0, 0.0011, (k * Math.PI) / 6)
  for (const y of [-0.115, 0, 0.115]) circle(Math.sqrt(ball ** 2 - y ** 2) + 0.0002, y, 0.0011)
  f.use('metal', 0x5c4a2e)
  for (const y of [-0.012, 0.012]) circle(ball + 0.018, y, 0.0075)
  circle(ball + 0.012, 0, 0.007, 0.5)
  circle(0.1, -0.215, 0.008)
  for (let k = 0; k < 4; k++) {
    const a = 0.8 + (k * Math.PI) / 2
    f.tube(
      Array.from({ length: 9 }, (_, i): XYZ => {
        const t = -0.05 - (i / 8) * 1.05,
          r = ball + 0.018
        return [
          hub[0] + r * Math.cos(t) * Math.cos(a),
          hub[1] + r * Math.sin(t),
          hub[2] + r * Math.cos(t) * Math.sin(a),
        ]
      }),
      0.006,
      6,
    )
  }
  papers(f, 12.1, floor + 0.75, -8.35, 100)
  bentwood(f, 10.72, -8.9, 80)
  bentwood(f, 11.3, -7.62, 185)
  bentwood(f, 12.1, -7.6, 172)
  bentwood(f, 10.35, -11.2, 20)
  club(f, 11.45, -11.2, 235, 0x5a5c5b, false)
  // Berber rugs: dark wool, a paler lattice of lozenges in rows, a border.
  const rug = (x: number, z: number, w: number, d: number, turn: number) =>
    f.at(x, floor, z, turn, () => {
      f.use('weave', 0x35271f)
      f.box(0, 0, 0, w, 0.014, d)
      const line = (ax: number, az: number, bx: number, bz: number, width: number) => {
        const l = Math.hypot(bx - ax, bz - az),
          nx = ((bz - az) / l) * width * 0.5,
          nz = (-(bx - ax) / l) * width * 0.5,
          y = 0.0155
        f.quad(
          [ax + nx, y, az + nz],
          [ax - nx, y, az - nz],
          [bx - nx, y, bz - nz],
          [bx + nx, y, bz + nz],
        )
      }
      const [W, D] = [w / 2 - 0.12, d / 2 - 0.12]
      for (const [k, tone] of [
        [0, 0x8d7657],
        [0.05, 0x6b4a35],
      ]) {
        f.use('weave', tone)
        for (const s of both) {
          line(-W + k, s * (D - k), W - k, s * (D - k), 0.02)
          line(s * (W - k), -D + k, s * (W - k), D - k, 0.02)
        }
      }
      const cols = Math.round((2 * W - 0.2) / 0.24),
        rows = Math.round((2 * D - 0.2) / 0.3),
        cw = (2 * W - 0.2) / cols,
        rh = (2 * D - 0.2) / rows
      for (let i = 0; i < cols; i++)
        for (let j = 0; j < rows; j++) {
          const cx = -W + 0.1 + (i + 0.5) * cw + 0.008 * (f.random() - 0.5),
            cz = -D + 0.1 + (j + 0.5) * rh + 0.008 * (f.random() - 0.5)
          f.use('weave', (i + j) % 3 ? 0x6f5b45 : 0x7d4a35, f.vary(0.12))
          for (const s of both)
            for (const t of both) line(cx, cz + (t * rh) / 2, cx + (s * cw) / 2, cz, 0.013)
          f.quad(
            [cx - 0.025, 0.0155, cz],
            [cx, 0.0155, cz + 0.035],
            [cx + 0.025, 0.0155, cz],
            [cx, 0.0155, cz - 0.035],
          )
        }
      // Knotted fringe at both ends.
      f.use('weave', 0x5a4636)
      for (let k = 0; k < 40; k++)
        for (const s of both) {
          const z0 = -d / 2 + ((k + 0.5) * d) / 40
          line(s * (w / 2), z0, s * (w / 2 + 0.05), z0 + 0.012 * (f.random() - 0.5), 0.008)
        }
    })
  rug(11.7, -2.2, 2, 1.45, 6)
  rug(11.85, -7.85, 2.1, 1.9, 0)
  // Club chairs, in the hides Le Corbusier ordered: dark blue, grey, red, brown.
  club(f, 9.75, -3.5, 140, 0x2a1c15)
  club(f, 11.55, -3.75, 195, 0x1f2833)
  club(f, 9.7, -6.8, 138, 0x211915)
  club(f, 9, -8.85, -43, 0x8c8d88, false)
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
  // Model of a high-wing monoplane, hung over the window with its nose up and
  // seen from above. Placed and sized through L2(13)42. Its type is not known.
  f.at(r - 0.075, 3.12, -10.9, -90, () => {
    const dark = 0x2a221c
    f.use('wood', dark)
    // Body, from the tail up to the cowling: [height, half width, half depth].
    const ribs = [
      [0.03, 0.012, 0.018],
      [0.12, 0.02, 0.028],
      [0.3, 0.036, 0.042],
      [0.46, 0.05, 0.05],
      [0.55, 0.052, 0.05],
      [0.58, 0.05, 0.048],
    ]
    const ring = ([y, w, d]: number[], k: number): XYZ => {
      const a = (k / 14) * 2 * Math.PI,
        c = Math.cos(a),
        q = Math.sin(a)
      return [w * Math.sign(c) * Math.abs(c) ** 0.7, y, d * Math.sign(q) * Math.abs(q) ** 0.7]
    }
    for (let i = 1; i < ribs.length; i++)
      for (let k = 0; k < 14; k++)
        f.quad(ring(ribs[i - 1], k + 1), ring(ribs[i - 1], k), ring(ribs[i], k), ring(ribs[i], k + 1))
    // Wing in two panels that rise a little to the tips, with ribs under cloth.
    for (const s of both)
      f.at(0, 0, 0, 0, () => {
        const plan: P[] = [
          [0, 0.345],
          [s * 0.5, 0.355],
          [s * 0.548, 0.375],
          [s * 0.555, 0.5],
          [s * 0.52, 0.525],
          [0, 0.53],
        ]
        f.slab(s > 0 ? plan : plan.slice().reverse(), 0.046, 0.018, [], true)
        for (let k = 1; k < 9; k++) f.box(s * 0.062 * k, 0.352, 0.066, 0.004, 0.172, 0.003)
        f.box(s * 0.33, 0.35, 0.066, 0.36, 0.003, 0.004)
        // Struts from the foot of the body to the wing.
        for (const y of [0.38, 0.49]) f.bar([s * 0.04, y, -0.03], [s * 0.3, y, 0.046], 0.008)
      })
    const tail: P[] = [
      [-0.125, 0.03],
      [-0.03, 0],
      [0.03, 0],
      [0.125, 0.03],
      [0.115, 0.085],
      [0.03, 0.115],
      [-0.03, 0.115],
      [-0.115, 0.085],
    ]
    f.slab(tail, 0.004, 0.009, [], true)
    f.box(0, 0, 0.05, 0.007, 0.1, 0.08, 0.002)
    // Radial engine and its screw.
    f.use('metal', 0x3b3733)
    f.lathe(
      0,
      0,
      [
        [0.575, 0],
        [0.575, 0.05],
        [0.6, 0.056],
        [0.622, 0.044],
        [0.622, 0.018],
        [0.65, 0.014],
        [0.655, 0],
      ],
      18,
    )
    for (let k = 0; k < 9; k++) {
      const a = (k * 2 * Math.PI) / 9
      f.bar(
        [0.045 * Math.cos(a), 0.6, 0.045 * Math.sin(a)],
        [0.078 * Math.cos(a), 0.6, 0.078 * Math.sin(a)],
        0.018,
      )
    }
    f.use('wood', 0x54402c)
    f.at(0, 0, 0, 35, () => f.box(0, 0.637, 0, 0.27, 0.007, 0.022, 0.003))
  })
  // Tube lamps on both sides of the window.
  for (const z of [-10.08, -11.62]) {
    f.use('metal', 0x8b8a84)
    f.box(r - 0.045, 2.4, z, 0.05, 0.41, 0.045, 0.004)
    f.use('plaster', 0xf4f1e6)
    f.tube(
      [
        [r - 0.085, 2.43, z],
        [r - 0.085, 2.78, z],
      ],
      0.014,
      10,
    )
  }
  // The plaster by Lipchitz stood on the corbel of the gallery. It is empty until
  // the figure can be modelled from its photographs.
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
