// The Dutch front of the foreign gallery and the gate before it. A47175S shows
// it square on, A46154 from the side in colour. The front is drawn at its first
// fitted size, 1/0.931 of true, with x zero on the ridge and the wall at z = 0.
// Gate, seats and pots are in true metres.
import * as T from 'three'
import { both } from '../kit.ts'
import { dice, fuse, painted, sheet, slab, turned, type V3 } from '../southKit.ts'
import { cloud, mix, shade } from './plumet.ts'

const wall = 0xefe6d6,
  pale = 0xf8f2e5,
  stone = 0xd9cfbe
export const dutch = { half: 8.97, mural: 7.78, foot: 4.87, side: 8.81, peak: 11.06, door: 0.09 }
const { half, door } = dutch
// Doorway: 3.23 m wide between the jambs, its head and the bar under the lights.
const gap = 1.615,
  sill = 0.22,
  head = 5.32,
  bar = 2.94

// Thin rods between points, for the lead lines and the letters.
const rod = ([x, y]: number[], [X, Y]: number[], z: number, w: number, d: number, paint: number) => {
  const l = Math.hypot(X - x, Y - y)
  const g = new T.BoxGeometry(w, l, d).rotateZ(-Math.atan2(X - x, Y - y))
  return painted(g.translate((x + X) / 2, (y + Y) / 2, z), paint)
}

// Outlines of the pictures: the fresco, cut out round the door, and each panel.
export const fresco = (): [number, number][] => {
  const { mural, foot, side, peak } = dutch
  return [
    [-mural, foot],
    [door - 2, foot],
    [door - 2, 6.1],
    [door + 2, 6.1],
    [door + 2, foot],
    [mural, foot],
    [mural, side],
    [0, peak],
    [-mural, side],
  ]
}
export const panelAt = (i: number) => i * 5.4 - 0.02
export const panel: [number, number][] = [
  [-0.87, 1],
  [0.87, 1],
  [0.87, 4.27],
  [-0.87, 4.27],
]

export function dutchGable() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const q = new T.Shape()
  q.moveTo(-half, 0)
  for (const [x, y] of [
    [door - gap, 0],
    [door - gap, head],
    [door + gap, head],
    [door + gap, 0],
    [half, 0],
    [half, 9.92],
    [7.95, 9.92],
    [7.85, 10.06],
    [0, 12.45],
    [-7.85, 10.06],
    [-7.95, 9.92],
    [-half, 9.92],
  ])
    q.lineTo(x, y)
  q.closePath()
  add(
    painted(new T.ExtrudeGeometry(q, { depth: 0.34, bevelEnabled: false }).translate(0, 0, -0.34), pale),
  )
  const grit = (x: number, y: number) => mix(0xb9b0a0, 0xcfc6b5, cloud(x * 2.3, y * 3))
  for (const i of both) {
    // Two waved lines drawn down each shoulder, hardly raised.
    for (const x of [8.2, 8.4])
      add(
        sheet(
          2,
          26,
          (u, v): V3 => [
            i * x + (u - 0.5) * 0.05 + 0.022 * Math.sin(v * 21),
            8.75 + v * 1.1,
            0.004 + 0.012 * Math.sin(u * Math.PI),
          ],
          shade(pale, 0.9),
        ),
      )
    // Rough grey plinth, stopping either side of the carved panel's field.
    const X = panelAt(i)
    const field = 1.3
    const run = (a: number, b: number) => {
      const from = Math.min(a, b),
        to = Math.max(a, b)
      add(slab((from + to) / 2, 0, 0.03, to - from, 0.96, 0.06, grit))
    }
    run(door + i * 2.165, X - i * field)
    run(X + i * field, i * half)
    // The panel's carving is hung in front of this slab, between plain borders.
    add(slab(X, 0.98, 0.006, 1.74, 3.29, 0.01, 0xd0ae82))
    for (const e of both) add(slab(X + e * 1.085, 0.94, 0.03, 0.43, 3.33, 0.06, pale))
    add(slab(X, 0.94, 0.035, 1.78, 0.06, 0.06, 0xc9a97f), slab(X, 4.27, 0.07, 2.6, 0.045, 0.16, pale))
    add(...tilePanel(X, 0.42, 0.04, i < 0))
    // Door surround and its name plate, PAYS BAS in thin tall capitals.
    add(slab(door + i * 1.89, 0, 0.06, 0.55, head, 0.12, pale))
    add(slab(door + i * 1.89, 2.36, 0.13, 0.52, 0.26, 0.025, 0xeae3d5))
    add(...name(door + i * 1.89 - 0.21, 2.41, 0.146))
  }
  // Surround over the door, the slab of pale blocks and the course above it.
  add(slab(door, head, 0.06, 4.33, 0.72, 0.12, pale), slab(door, 6.04, 0.12, 4.5, 0.16, 0.24, wall))
  add(slab(door, 6.55, 0.08, 4.34, 0.44, 0.18, pale), slab(door, 6.2, 0.15, 5.4, 0.34, 0.3, 0xb3a996))
  for (let k = 0; k < 10; k++)
    add(
      slab(door + (k - 4.5) * 0.546, 6.2, 0.18, 0.538, 0.35, 0.36, (x, y, z) =>
        mix(0xddd3c2, 0xf9f4e9, cloud(x * 3 + k, y * 5 + z * 4)),
      ),
    )
  // Reveals, then three steps.
  for (const i of both) add(slab(door + i * (gap - 0.01), sill, -0.17, 0.02, head - sill, 0.34, pale))
  add(
    slab(door, 0, 0.55, 5.3, 0.11, 1.1, 0xcfc6b5),
    slab(door, 0.11, 0.36, 4.5, 0.11, 0.72, 0xdad1c0),
    slab(door, 0, -0.1, 3.2, sill, 0.5, 0xc4bba9),
  )
  return fuse(...parts)
}

// Letters as strokes on a grid one wide and two high.
const strokes: Record<string, number[][][]> = {
  P: [
    [
      [0, 0],
      [0, 2],
      [0.75, 2],
      [0.75, 0.9],
      [0, 0.9],
    ],
  ],
  A: [
    [
      [0, 0],
      [0.4, 2],
      [0.8, 0],
    ],
    [
      [0.12, 0.6],
      [0.68, 0.6],
    ],
  ],
  Y: [
    [
      [0, 2],
      [0.4, 1],
      [0.8, 2],
    ],
    [
      [0.4, 1],
      [0.4, 0],
    ],
  ],
  S: [
    [
      [0, 0],
      [0.7, 0],
      [0.7, 0.9],
      [0, 1.2],
      [0, 2],
      [0.7, 2],
    ],
  ],
  B: [
    [
      [0, 0],
      [0, 2],
      [0.65, 2],
      [0.65, 1.1],
      [0, 1.1],
    ],
    [
      [0.65, 1.1],
      [0.75, 1],
      [0.75, 0],
      [0, 0],
    ],
  ],
}
function name(x: number, y: number, z: number) {
  const parts: T.BufferGeometry[] = [],
    k = 0.055
  for (const c of 'PAYS BAS') {
    for (const path of strokes[c] ?? [])
      for (let i = 1; i < path.length; i++) {
        const at = ([u, v]: number[]) => [x + u * k, y + v * 0.08]
        parts.push(rod(at(path[i - 1]), at(path[i]), z, 0.0085, 0.006, 0x8d6f45))
      }
    x += c === ' ' ? k * 0.35 : k * 1.05
  }
  return parts
}

// The glazed tile set in the wall under each carved panel (A46154): yellow
// scrolls on the west, blue and white on the east, between two dark lines.
function tilePanel(x: number, y: number, z: number, west: boolean) {
  const ink = 0x33405f,
    ground = west ? 0xe3d6a0 : 0xdfe0dc,
    tint = west ? 0xb39a3c : 0x5d77a8
  const parts = [slab(x, y, z / 2, 0.72, 0.3, z, ground)]
  for (const v of [0.012, 0.27]) parts.push(slab(x, y + v, z + 0.001, 0.7, 0.018, 0.004, ink))
  const ring = (u: number, v: number, r: number, t: number, from: number, arc: number, paint: number) =>
    parts.push(
      painted(
        new T.RingGeometry(r - t, r, 16, 1, from, arc).translate(x + u, y + 0.15 + v, z + 0.003),
        paint,
      ),
    )
  for (const i of both)
    for (const j of both) {
      ring(i * 0.24, j * 0.05, 0.05, 0.014, i * 0.8 + (j > 0 ? 0 : 3), 4.6, tint)
      ring(i * 0.14, j * 0.052, 0.04, 0.012, i * 0.8 + (j > 0 ? 3 : 0), 4.4, tint)
      ring(i * 0.31, j * 0.07, 0.022, 0.022, 0, Math.PI * 2, 0x6e5a34)
    }
  ring(0, 0, 0.062, 0.02, 0, Math.PI * 2, ink)
  ring(0, 0, 0.03, 0.03, 0, Math.PI * 2, west ? 0xc8a13a : 0x5d77a8)
  return parts
}

// Pierced bands of small scrolls frame three leaded lights. Below, a pale leaf
// stands shut on the left and a dark one a little open on the right.
export function dutchDoor() {
  const iron = 0x35332e,
    parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const band = 0.165,
    z = -0.16
  const y0 = bar + 0.06,
    y1 = head
  const scroll = (x: number, y: number, turn: number) => {
    for (const i of both)
      add(
        painted(
          new T.RingGeometry(0.02, 0.036, 9, 1, i > 0 ? 0.6 : 3.74, 4.5)
            .translate(i * 0.03, i * 0.031, 0)
            .rotateZ(turn)
            .translate(x, y, z + 0.012),
          0x4b4740,
        ),
      )
  }
  for (let k = -1; k <= 1; k++) {
    const x = door + k * 1.077,
      w = 1.05
    for (const i of both) {
      add(slab(x + i * (w / 2 - 0.01), y0, z, 0.02, y1 - y0, 0.04, iron))
      add(slab(x + i * (w / 2 - band), y0, z, 0.02, y1 - y0, 0.035, iron))
      for (let r = 0; r < 17; r++)
        scroll(x + i * (w / 2 - band / 2), y0 + 0.07 + r * ((y1 - y0 - 0.14) / 16), r % 2 ? 0.5 : -0.5)
      // Lead lines: a funnel over a small pierced plate, and its mirror below.
      add(rod([x + i * 0.32, y1 - band], [x + i * 0.095, 4.33], z, 0.016, 0.022, iron))
      add(rod([x + i * 0.095, 3.93], [x + i * 0.33, y0 + band], z, 0.016, 0.022, iron))
      add(slab(x + i * 0.095, 3.93, z, 0.018, 0.4, 0.03, iron))
    }
    for (const y of [y0, y0 + band, y1 - band, y1 - 0.02]) add(slab(x, y, z, w, 0.02, 0.035, iron))
    for (const y of [y0 + band / 2, y1 - band / 2])
      for (let r = 0; r < 5; r++) scroll(x + (r - 2) * 0.135, y, r % 2 ? 2 : 1.1)
    for (const y of [3.93, 4.32]) add(slab(x, y, z, 0.2, 0.018, 0.03, iron))
    for (const y of [4.03, 4.13, 4.23]) scroll(x, y, y * 9)
    if (k < 1) add(slab(x + 0.5385, y0, z + 0.01, 0.022, y1 - y0, 0.07, 0xa9a69b))
  }
  add(slab(door, bar - 0.04, z + 0.03, 2 * gap, 0.1, 0.12, 0xb9b6ab))
  for (const i of both) add(slab(door + i * (gap - 0.03), sill, z, 0.06, bar - sill, 0.1, 0xb9b6ab))
  add(slab(door - 0.52, sill, z, 0.07, bar - sill, 0.1, 0xb9b6ab))
  add(...leaf(0xc4c2b8, 1).map((g) => g.translate(door - 1.555, 0, z)))
  add(...leaf(0x3a352d, -1).map((g) => g.rotateY(-0.42).translate(door + 1.555, 0, z + 0.03)))
  // The room seen through the open bay: a pale wall over a dado, a mat.
  const deep = -2.7
  add(
    slab(door, sill, deep, 3.9, 1.35, 0.05, 0xb09a78),
    slab(door, sill + 1.35, deep, 3.9, 0.05, 0.08, 0x5c4a36),
  )
  add(slab(door, sill + 1.4, deep, 3.9, 3.7, 0.04, 0xd8d2c4))
  add(slab(door, sill - 0.02, -1.5, 3.9, 0.03, 2.4, 0x6f6455))
  return fuse(...parts)
}
// One leaf, hinged at x = 0 and running to side * 1.02: small panes round a
// large one, a brass rail before them and a panel below.
function leaf(tone: number, side: number) {
  const parts: T.BufferGeometry[] = [],
    w = 1.0,
    c = (side * w) / 2,
    h = bar - sill - 0.05
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  for (const i of both) add(slab(c + i * (w / 2 - 0.05), sill, 0, 0.1, h, 0.05, tone))
  add(slab(c, sill, 0, w, 0.12, 0.05, tone), slab(c, sill + h - 0.1, 0, w, 0.1, 0.05, tone))
  add(
    slab(c, sill, -0.008, w - 0.1, 0.92, 0.03, shade(tone, 0.94)),
    slab(c, 1.1, 0, w, 0.09, 0.05, tone),
  )
  for (const i of both) {
    const x = c + i * 0.21
    add(
      slab(x, 0.42, 0.01, 0.3, 0.6, 0.014, tone),
      slab(x, 0.48, 0.02, 0.2, 0.48, 0.01, shade(tone, 0.92)),
    )
  }
  const top = sill + h - 0.1,
    low = 1.19,
    row = (top - low) / 8
  for (const i of both) add(slab(c + i * 0.235, low, 0, 0.028, top - low, 0.03, tone))
  add(slab(c, top - row, 0, 0.8, 0.028, 0.03, tone), slab(c, top - row, 0, 0.028, row, 0.03, tone))
  for (let r = 2; r < 8; r++)
    for (const i of both) add(slab(c + i * 0.318, top - r * row, 0, 0.166, 0.028, 0.03, tone))
  add(slab(c, top - 5.4 * row, 0, 0.47, 0.024, 0.03, tone))
  const brass = 0xa98f5c
  for (let k = 0; k < 15; k++) add(slab(c + (k - 7) * 0.062, 1.13, 0.07, 0.014, 0.62, 0.014, brass))
  for (const y of [1.13, 1.74]) add(slab(c, y, 0.07, 0.94, 0.03, 0.03, brass))
  for (const i of both)
    for (const y of [1.14, 1.75]) add(slab(c + i * 0.45, y, 0.045, 0.02, 0.02, 0.06, brass))
  return parts
}
export function dutchGlass() {
  const parts = [-1, 0, 1].map((k) =>
    slab(door + k * 1.077, bar + 0.06, -0.185, 1.04, head - bar - 0.06, 0.008, (_x, y) =>
      mix(0x6e726d, 0xa2a49c, (y - 3) / 2.3),
    ),
  )
  parts.push(slab(door - 1.055, 1.19, -0.17, 0.82, 1.6, 0.006, 0x3d4341))
  parts.push(
    slab(-0.5, 1.19, 0, 0.82, 1.6, 0.006, 0x3d4341)
      .rotateY(-0.42)
      .translate(door + 1.555, 0, -0.13),
  )
  const g = fuse(...parts)
  g.name = 'glazed dutch door'
  return g
}

// Gate pier, 0.44 m square and 2.4 m high: an open frame with a thin bar in each
// face, a carved block at the top and a domed jar with a zigzag belt.
const lattice = 0xf6f0e4
export function gatePier() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const roll = dice(31)
  for (const x of both)
    for (const z of both) add(slab(x * 0.175, 0, z * 0.175, 0.08, 1.9, 0.08, lattice))
  const face = (y: number, h: number, t: number) => {
    for (const i of both)
      add(slab(0, y, i * 0.175, 0.28, h, t, lattice), slab(i * 0.175, y, 0, t, h, 0.28, lattice))
  }
  face(0.08, 0.07, 0.07)
  face(0.43, 0.08, 0.075)
  for (const y of [0.74, 0.99, 1.24]) face(y, 0.022, 0.022)
  face(1.49, 0.08, 0.08)
  for (const i of both)
    add(
      slab(0, 0.12, i * 0.175, 0.045, 1.4, 0.03, lattice),
      slab(i * 0.175, 0.12, 0, 0.03, 1.4, 0.045, lattice),
    )
  add(slab(0, 1.56, 0, 0.33, 0.34, 0.33, 0xbfb6a5), slab(0, 1.88, 0, 0.43, 0.06, 0.43, lattice))
  add(slab(0, 1.94, 0, 0.36, 0.03, 0.36, 0xd8cfbf))
  // Crowded shells and leaves on the four carved faces.
  for (let f = 0; f < 4; f++)
    for (let k = 0; k < 34; k++) {
      const r = 0.018 + 0.022 * roll()
      const g = new T.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2)
        .rotateX(Math.PI / 2)
        .scale(r * (0.7 + 0.8 * roll()), r, 0.014)
        .rotateZ(6.3 * roll())
      add(
        painted(
          g.translate((roll() - 0.5) * 0.24, 1.6 + 0.26 * roll(), 0.164).rotateY((f * Math.PI) / 2),
          (_x, _y, z) => mix(0xcfc6b5, 0xf1eadd, z * 3 + 0.4 * roll()),
        ),
      )
    }
  const cast = (x: number, y: number, z: number) =>
    mix(0xcdc4b4, 0xe4dccd, cloud(x * 14 + z * 11, y * 13))
  add(
    turned(
      [
        [0.1, 1.97],
        [0.1, 2.01],
      ],
      20,
      0x5b544a,
    ),
  )
  add(
    turned(
      [
        [0.1, 2.005],
        [0.14, 2.015],
        [0.147, 2.04],
        [0.147, 2.075],
        [0.141, 2.08],
        [0.141, 2.17],
        [0.147, 2.175],
        [0.147, 2.2],
        ...Array.from({ length: 9 }, (_, k): [number, number] => {
          const a = (k / 8) * (Math.PI / 2)
          return [0.15 * Math.cos(a), 2.215 + 0.195 * Math.sin(a)]
        }),
      ],
      28,
      cast,
    ),
  )
  // Two zigzags cross into a row of diamonds.
  const n = 20
  for (let k = 0; k < n; k++)
    for (const s of both) {
      const a = (k / n) * Math.PI * 2,
        b = ((k + 1) / n) * Math.PI * 2,
        up = (k % 2 ? 1 : -1) * s * 0.036
      const p = new T.Vector3(0.143 * Math.sin(a), 2.125 - up, 0.143 * Math.cos(a)),
        q = new T.Vector3(0.143 * Math.sin(b), 2.125 + up, 0.143 * Math.cos(b))
      const g = new T.BoxGeometry(0.011, p.distanceTo(q), 0.011)
      g.applyQuaternion(
        new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), q.clone().sub(p).normalize()),
      )
      add(painted(g.translate(...p.add(q).multiplyScalar(0.5).toArray()), 0xe9e1d3))
    }
  return fuse(...parts)
}
// One 1.68 m length of the fence along x: thin squares of 25 by 21 cm, every
// other upright stout and standing above the rail, with dark boards at the foot.
export const fenceLength = 1.68
export function fence() {
  const parts: T.BufferGeometry[] = [],
    l = fenceLength
  for (let k = 0; k < 8; k++) {
    const stout = k % 2 === 0
    const x = (k - 3.5) * 0.21
    parts.push(
      slab(
        x,
        0.07,
        stout ? 0.006 : 0,
        stout ? 0.05 : 0.026,
        stout ? 1.61 : 1.43,
        stout ? 0.05 : 0.026,
        lattice,
      ),
    )
  }
  for (const y of [0.74, 0.99, 1.24]) parts.push(slab(0, y, 0, l, 0.022, 0.022, lattice))
  parts.push(slab(0, 1.49, 0, l, 0.075, 0.065, lattice), slab(0, 0.43, 0, l, 0.075, 0.065, lattice))
  parts.push(slab(0, 0.07, 0, l, 0.075, 0.065, lattice), slab(0, 0.12, -0.03, l, 0.33, 0.02, 0x6f6a60))
  return fuse(...parts)
}

// Seat under each carved panel, 3.05 m long: cast stone with rounded ends and a
// band of tiles along its edge (A46154).
export function tiledSeat() {
  const grain = (x: number, y: number, z: number) =>
    shade(stone, 0.92 + 0.12 * cloud(x * 3 + z * 2, y * 4) + 0.04 * cloud(x * 23, z * 19 + y * 17))
  const plan = (w: number, d: number, r: number) => {
    const q = new T.Shape()
    q.moveTo(-w / 2, 0)
    q.lineTo(w / 2, 0)
    q.lineTo(w / 2, d - r)
    q.quadraticCurveTo(w / 2, d, w / 2 - r, d)
    q.lineTo(-w / 2 + r, d)
    q.quadraticCurveTo(-w / 2, d, -w / 2, d - r)
    q.closePath()
    return q
  }
  const block = (w: number, d: number, r: number, y: number, h: number, paint: typeof grain | number) =>
    painted(
      new T.ExtrudeGeometry(plan(w, d, r), { depth: h, curveSegments: 5, bevelEnabled: false })
        .rotateX(Math.PI / 2)
        .translate(0, y + h, 0),
      paint,
    )
  const parts = [
    block(3.0, 0.78, 0.05, 0, 0.27, grain),
    block(3.05, 0.81, 0.07, 0.27, 0.105, 0xd9cdae),
    block(3.05, 0.81, 0.07, 0.375, 0.05, grain),
  ]
  // Each tile carries a stepped red-brown key round a cream square.
  const tile = (g: (x: number, y: number, w: number, h: number, paint: number) => void) => {
    g(0, 0.283, 0.092, 0.08, 0xe6dab9)
    g(0, 0.283, 0.062, 0.05, 0x9a5b3a)
    g(0, 0.333, 0.026, 0.03, 0x9a5b3a)
    g(0, 0.293, 0.03, 0.028, 0xd9b978)
  }
  for (let k = 0; k < 28; k++) {
    let z = 0.811
    tile((x, y, w, h, paint) => {
      parts.push(slab((k - 13.5) * 0.103 + x, y, z, w, h, 0.004, paint))
      z += 0.0012
    })
  }
  for (const i of both)
    for (let k = 0; k < 6; k++) {
      let X = i * 1.526
      tile((x, y, w, h, paint) => {
        parts.push(slab(X, y, 0.1 + k * 0.103 + x, 0.004, h, w, paint))
        X += i * 0.0012
      })
    }
  for (const y of [0.268, 0.366]) parts.push(slab(0, y, 0.4055, 2.93, 0.012, 0.815, 0x4a3d33))
  return fuse(...parts)
}
// Clay pot with a rolled rim, filled to 0.36 m, on its low block.
export const potSoil = 0.62
export function clayPot() {
  const clay = (x: number, y: number, z: number) => mix(0xa9714c, 0xc98f66, cloud(x * 9 + z * 7, y * 6))
  return fuse(
    slab(0, 0, 0, 0.86, 0.12, 0.6, stone),
    slab(0, 0.12, -0.04, 0.72, 0.12, 0.5, shade(stone, 1.03)),
    turned(
      [
        [0.13, 0.24],
        [0.185, 0.56],
        [0.21, 0.56],
        [0.215, 0.65],
        [0.19, 0.655],
        [0.18, 0.62],
        [0, 0.62],
      ],
      24,
      clay,
    ),
  )
}
// Riveted iron tub, 0.82 m square and 0.84 m high, on four ball feet.
export function tub() {
  const iron = (x: number, y: number, z: number) => mix(0x4d5049, 0x6a6c62, cloud(x * 3 + z * 2, y * 5))
  const parts = [slab(0, 0.06, 0, 0.8, 0.78, 0.8, iron), slab(0, 0.8, 0, 0.72, 0.045, 0.72, 0x3b3025)]
  for (const y of [0.06, 0.78])
    for (const i of both)
      parts.push(
        slab(0, y, i * 0.4, 0.84, 0.06, 0.035, iron),
        slab(i * 0.4, y, 0, 0.035, 0.06, 0.84, iron),
      )
  for (const x of both)
    for (const z of both) {
      parts.push(
        painted(new T.SphereGeometry(0.04, 10, 6).translate(x * 0.34, 0.035, z * 0.34), 0x3d3f39),
      )
      parts.push(
        painted(new T.SphereGeometry(0.038, 10, 6).translate(x * 0.38, 0.86, z * 0.38), 0x5b5d54),
      )
    }
  return fuse(...parts)
}
