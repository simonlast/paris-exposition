// The Dutch front of the foreign gallery and the gate before it. A47175S shows
// it square on, A46154 from the side in colour. The front is drawn at its first
// fitted size, 1/0.931 of true, with x zero on the ridge and the wall at z = 0.
// Gate, seats and pots are in true metres.
import * as T from 'three'
import { both } from '../kit.ts'
import { ease, fuse, painted, sheet, slab, turned, type V3 } from '../southKit.ts'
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

// Every sculpture court had such an end wall. Without the painting it is plain:
// a flat hood that stands well out, and panels of dark marble in stepped frames
// (A45557S for the first eastern court, A47965S and A47983 for the last).
export function dutchGable(plain = false) {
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
  // Rain has streaked the wall from its coping down to the painting (A47175S).
  const top = (x: number) => {
    const a = Math.abs(x)
    return a > 7.95 ? 9.92 : a > 7.85 ? 9.99 : 12.45 - (a / 7.85) * 2.39
  }
  const foot = (x: number) =>
    plain || Math.abs(x) > dutch.mural
      ? 6.6
      : dutch.peak + 0.02 - (Math.abs(x) / dutch.mural) * (dutch.peak - dutch.side)
  add(
    sheet(
      360,
      10,
      (u, v): V3 => {
        const x = (u - 0.5) * 2 * (half - 0.01)
        return [x, foot(x) + (top(x) - 0.01 - foot(x)) * v, 0.004]
      },
      (x, y) => {
        const down = top(x) - y
        const run = cloud(x * 7.3, y * 0.35) * cloud(x * 2.1 + 5, 3)
        const reach = Math.max(0, 1 - down / (0.5 + 2.6 * cloud(x * 4.7 + 9, 1)))
        return mix(pale, 0xa79c8b, Math.min(0.75, 1.7 * run * reach + (down < 0.12 ? 0.16 : 0)))
      },
    ),
  )
  // The painting lies a little behind the plaster, whose cut edge draws a line.
  const rim = plain ? [] : fresco()
  for (let i = 0; i < rim.length; i++) {
    const [a, b] = [rim[i], rim[(i + 1) % rim.length]]
    if (Math.abs(a[0] - door) <= 2 && Math.abs(b[0] - door) <= 2) continue
    add(rod(a, b, 0.018, 0.035, 0.036, pale), rod(a, b, 0.03, 0.012, 0.016, 0x978b79))
  }
  const grit = (x: number, y: number) => mix(0xb9b0a0, 0xcfc6b5, cloud(x * 2.3, y * 3))
  for (const i of both) {
    // Two waved lines drawn down each shoulder, hardly raised.
    for (const x of plain ? [] : [8.2, 8.4])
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
    if (plain)
      for (const e of both)
        add(
          slab(X + e * 0.66, 0.94, 0.02, 0.3, 3.33, 0.04, pale),
          slab(X + e * 0.98, 0.94, 0.045, 0.34, 3.33, 0.09, pale),
          slab(X + e * 1.225, 0.94, 0.07, 0.15, 3.33, 0.14, pale),
        )
    else {
      add(slab(X, 0.98, 0.006, 1.74, 3.29, 0.01, 0xd0ae82))
      for (const e of both) add(slab(X + e * 1.085, 0.94, 0.03, 0.43, 3.33, 0.06, pale))
    }
    add(slab(X, 0.94, 0.035, 1.78, 0.06, 0.06, 0xc9a97f), slab(X, 4.27, 0.07, 2.6, 0.045, 0.16, pale))
    if (!plain) add(...tilePanel(X, 0.42, 0.04, i < 0))
    // Door surround and its name plate, PAYS BAS in thin tall capitals.
    add(slab(door + i * 1.89, 0, 0.06, 0.55, head, 0.12, pale))
    if (plain) continue
    add(slab(door + i * 1.89, 2.36, 0.13, 0.52, 0.26, 0.025, 0xeae3d5))
    add(...name(door + i * 1.89 - 0.21, 2.41, 0.146))
  }
  // Surround over the door, the slab of pale blocks and the course above it.
  add(slab(door, head, 0.06, 4.33, 0.72, 0.12, pale), slab(door, 6.04, 0.12, 4.5, 0.16, 0.24, wall))
  add(slab(door, 6.55, 0.08, 4.34, 0.44, 0.18, pale), slab(door, 6.2, 0.15, 5.4, 0.34, 0.3, 0xb3a996))
  // Ten veined slabs form the hood. Each swells a little at the front, so that
  // its edge is scalloped against the sky and in its own shadow (A47175S).
  if (plain)
    add(
      slab(door, 6.2, 0.46, 5.4, 0.36, 0.92, (x, y, z) =>
        mix(0xcfc5b4, 0xf5efe2, cloud(x * 2 + z, y * 6 + z * 3)),
      ),
    )
  for (let k = 0; k < (plain ? 0 : 10); k++) {
    const x = door + (k - 4.5) * 0.546
    const marble = (X: number, y: number, z: number) => {
      const vein = Math.abs(cloud(X * 2.6 + k * 3.1 + y, y * 4 + z * 2.2 + 0.7 * X) - 0.5)
      const tone = mix(0xe6ddcd, 0xfaf5ea, cloud(X * 3 + k, y * 5 + z * 4))
      return vein < 0.035 ? mix(0xb5a995, tone, vein / 0.035) : tone
    }
    add(slab(x, 6.2, 0.16, 0.54, 0.34, 0.32, marble))
    add(
      sheet(
        12,
        9,
        (u, v): V3 => {
          const swell = 0.045 * (1 - Math.abs(2 * u - 1) ** 3)
          const a = Math.max(0, (v - 0.55) / 0.45) * (Math.PI / 2)
          const low = Math.min(1, v / 0.55)
          return [
            x + (u - 0.5) * 0.546,
            6.2 + 0.27 * low + 0.08 * Math.sin(a) + 0.4 * swell * Math.sin(a),
            0.26 + (0.06 + swell) * Math.cos(a) * (0.86 + 0.14 * Math.min(1, low * 4)),
          ]
        },
        marble,
      ),
    )
  }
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
// Arched niche in the marble of a plain front. A45557S shows a pale figure in it,
// a few grains wide. It is left out until a photograph shows what it was.
export function niche() {
  const parts: T.BufferGeometry[] = []
  const arch = (r: number, foot: number, top: number) => {
    const s = new T.Path()
    s.moveTo(-r, foot)
    s.lineTo(r, foot)
    s.lineTo(r, top)
    s.absarc(0, top, r, 0, Math.PI, false)
    s.lineTo(-r, foot)
    return s
  }
  const ring = new T.Shape(arch(0.4, 0.98, 2.88).getPoints(24))
  ring.holes.push(arch(0.33, 1.05, 2.88))
  parts.push(
    painted(
      new T.ExtrudeGeometry(ring, { depth: 0.05, bevelEnabled: false, curveSegments: 24 }).translate(
        0,
        0,
        0.01,
      ),
      0xc9bfae,
    ),
  )
  const hollow = new T.ShapeGeometry(new T.Shape(arch(0.34, 1.0, 2.88).getPoints(24)))
  parts.push(
    painted(hollow.translate(0, 0, 0.018), (x, y) =>
      mix(0x8a7a6c, 0xb9ab99, 0.5 + x + 0.2 * cloud(x * 6, y * 5)),
    ),
  )
  parts.push(slab(0, 0.98, 0.08, 0.9, 0.1, 0.16, pale))
  return fuse(...parts)
}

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

// A pierced iron band, w wide and h high from y = 0. One stem winds up it and
// curls to either side in turn; between them only small leaves of light are left
// open, about a quarter of the plate (A46154).
function vine(w: number, h: number, turns: number, paint: number) {
  const q = new T.Shape(),
    n = 2 * turns,
    s = h / n,
    u = w / 0.155
  q.moveTo(-w / 2, 0)
  q.lineTo(w / 2, 0)
  q.lineTo(w / 2, h)
  q.lineTo(-w / 2, h)
  q.closePath()
  const leaf = (x: number, y: number, a: number, b: number, turn: number) => {
    const p = new T.Path()
    for (let k = 0; k < 7; k++) {
      const t = (k / 7) * Math.PI * 2,
        X = a * Math.cos(t),
        Y = b * Math.sin(t) * (0.75 + 0.25 * Math.cos(t))
      const c = [
        x + X * Math.cos(turn) - Y * Math.sin(turn),
        y + X * Math.sin(turn) + Y * Math.cos(turn),
      ]
      if (k) p.lineTo(c[0], c[1])
      else p.moveTo(c[0], c[1])
    }
    p.closePath()
    q.holes.push(p)
  }
  for (let k = 0; k < n; k++) {
    const i = k % 2 ? 1 : -1,
      y = (k + 0.5) * s
    // The curl: a crescent of light round a solid eye.
    const p = new T.Path(),
      x = i * 0.026 * u,
      R = 0.45 * s
    for (let j = 0; j <= 6; j++) {
      const t = -2.1 + (4.2 * j) / 6
      const c = [x + i * R * Math.cos(t), y + R * Math.sin(t)]
      if (j) p.lineTo(c[0], c[1])
      else p.moveTo(c[0], c[1])
    }
    for (let j = 6; j >= 0; j--) {
      const t = -1.9 + (3.8 * j) / 6
      p.lineTo(x + i * (0.6 * R * Math.cos(t) - 0.1 * R), y + 0.62 * R * Math.sin(t))
    }
    p.closePath()
    q.holes.push(p)
    leaf(-i * 0.03 * u, y, 0.012 * u, 0.006 * u, i * 0.9)
    leaf(-i * 0.056 * u, y + 0.2 * s, 0.009 * u, 0.005 * u, -i * 0.7)
  }
  return painted(new T.ShapeGeometry(q), paint)
}

// Pierced bands of small scrolls frame three leaded lights. Below, a pale leaf
// stands shut on the left and a dark one a little open on the right.
// The lights over the door alone, or with the leaves and the room below them.
export const dutchGrille = () => dutchDoor(true)
export function dutchDoor(only = false) {
  const iron = 0x35332e,
    parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const band = 0.165,
    z = -0.16
  const y0 = bar + 0.06,
    y1 = head
  for (let k = -1; k <= 1; k++) {
    const x = door + k * 1.077,
      w = 1.05,
      tall = y1 - y0
    for (const i of both) {
      add(slab(x + i * (w / 2 - 0.008), y0, z, 0.016, tall, 0.045, iron))
      add(slab(x + i * (w / 2 - band), y0, z, 0.016, tall, 0.04, iron))
      add(vine(band - 0.01, tall, 17, iron).translate(x + i * (w / 2 - band / 2), y0, z + 0.012))
      // Lead lines: a funnel over a small pierced plate, and its mirror below.
      add(rod([x + i * 0.35, y1], [x + i * 0.1, 4.33], z, 0.018, 0.024, iron))
      add(rod([x + i * 0.1, 3.93], [x + i * 0.35, y0 + band], z, 0.018, 0.024, iron))
      add(slab(x + i * 0.1, 3.93, z, 0.018, 0.4, 0.034, iron))
      // Pale lines of the lower light, in the shape of a house upside down.
      const lines: [number, number][] = [
        [0.02, 0.7],
        [0.29, 0.5],
        [0.29, 0.3],
        [0.11, band + 0.02],
      ]
      for (let q = 1; q < lines.length; q++) {
        const [a, b] = [lines[q - 1], lines[q]]
        add(rod([x + i * a[0], y0 + a[1]], [x + i * b[0], y0 + b[1]], z - 0.012, 0.012, 0.012, 0xb4b1a4))
      }
    }
    for (const y of [y0, y0 + band]) add(slab(x, y, z, w, 0.018, 0.04, iron))
    const run = w - 2 * band
    add(
      vine(band - 0.01, run, 5, iron)
        .rotateZ(-Math.PI / 2)
        .translate(x - run / 2, y0 + band / 2 + 0.005, z + 0.012),
    )
    for (const y of [3.93, 4.32]) add(slab(x, y, z, 0.21, 0.018, 0.034, iron))
    add(vine(0.19, 0.39, 3, iron).translate(x, 3.935, z + 0.012))
    if (k < 1) add(slab(x + 0.5385, y0, z + 0.015, 0.026, tall, 0.08, 0xb9b6ab))
  }
  if (only) return fuse(...parts)
  add(slab(door, bar - 0.04, z + 0.03, 2 * gap, 0.1, 0.12, 0xb9b6ab))
  for (const i of both) add(slab(door + i * (gap - 0.03), sill, z, 0.06, bar - sill, 0.1, 0xb9b6ab))
  add(slab(door - 0.52, sill, z, 0.07, bar - sill, 0.1, 0xb9b6ab))
  add(...leaf(wood ? 0x9c7a55 : 0xc4c2b8, 1).map((g) => g.translate(door - 1.555, 0, z)))
  add(
    ...leaf(wood ? 0x7a5c3e : 0x3a352d, -1).map((g) =>
      g.rotateY(-0.42).translate(door + 1.555, 0, z + 0.03),
    ),
  )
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
// `plain` is the grille of class 7: only the three lights, and no lit wall in them.
export const plainLights = () => dutchGlass(true)
export function dutchGlass(plain = false) {
  const parts = [-1, 0, 1].map((k) =>
    // The plates show the lit wall of the room as a white band half-way up.
    sheet(
      6,
      40,
      (u, v): V3 => [door + k * 1.077 + (u - 0.5) * 1.04, bar + 0.06 + v * (head - bar - 0.06), -0.181],
      (x, y) => {
        const lit = ease(3.68, 3.74, y) * (1 - ease(4.18, 4.21, y)) + (y > 4.22 && y < 4.27 ? 0.7 : 0)
        const dull = mix(0x85877f, 0xa3a49a, cloud(x * 2.3 + k, y * 1.7))
        const low = mix(shade(dull, 0.88), dull, ease(3.4, 3.9, y))
        if (plain) return mix(0x9a9f9f, 0x7f8688, cloud(x * 1.9 + k, y * 1.3))
        return mix(shade(low, 1 - 0.35 * ease(4.9, 5.3, y)), 0xf1efe6, Math.min(1, lit))
      },
    ),
  )
  if (!plain)
    parts.push(
      slab(door - 1.055, 1.19, -0.17, 0.82, 1.6, 0.006, 0x3d4341),
      slab(-0.5, 1.19, 0, 0.82, 1.6, 0.006, 0x3d4341)
        .rotateY(-0.42)
        .translate(door + 1.555, 0, -0.13),
    )
  const g = fuse(...parts)
  g.name = 'glazed dutch door'
  return g
}

// Lobes of the carving, in shares of the panel: centre, reach and turn.
const lobes = [
  [0.12, 0.71, 0.11, 0.17],
  [0.29, 0.81, 0.08, 0.11],
  [0.46, 0.85, 0.09, 0.1],
  [0.77, 0.78, 0.13, 0.18],
  [0.7, 0.62, 0.17, 0.09],
  [0.94, 0.88, 0.08, 0.1],
  [0.94, 0.69, 0.08, 0.13],
  [0.93, 0.44, 0.09, 0.12],
  [0.08, 0.44, 0.08, 0.1],
  [0.12, 0.18, 0.12, 0.15],
  [0.3, 0.56, 0.13, 0.15],
  [0.74, 0.28, 0.25, 0.28],
  [0.35, 0.29, 0.1, 0.12],
  [0.28, 0.1, 0.13, 0.1],
  [0.94, 0.19, 0.08, 0.15],
  [0.46, 0.56, 0.1, 0.16],
  [0.58, 0.46, 0.07, 0.1],
  [0.48, 0.12, 0.1, 0.12],
  [0.6, 0.93, 0.08, 0.08],
]
// Height of the nearest lobe, and how far the point is from its edge.
function packed(u: number, v: number): [number, number] {
  let best = 0,
    next = 0
  for (const [i, [x, y, a, b]] of lobes.entries()) {
    const d = 1.25 - Math.hypot((u - x) / a, (v - y) / b) + 0.05 * Math.sin(i * 2.3)
    if (d > best) {
      next = best
      best = d
    } else if (d > next) next = d
  }
  const rim = Math.max(0, best - next)
  const folds = 0.16 * Math.sin(34 * (u * 0.8 + v) + 5 * u * v)
  return [Math.min(1, Math.sqrt(Math.min(1, rim * 2.2)) * 0.8 + 0.15 * best + folds * rim), rim]
}

// Gate pier, 0.44 m square and 2.4 m high: an open frame with a thin bar in each
// face, a carved block at the top and a domed jar with a zigzag belt.
const lattice = 0xf6f0e4
export function gatePier() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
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
  add(slab(0, 1.56, 0, 0.284, 0.34, 0.284, 0xbfb6a5), slab(0, 1.88, 0, 0.43, 0.06, 0.43, lattice))
  add(slab(0, 1.94, 0, 0.36, 0.03, 0.36, 0xd8cfbf))
  // Shallow carving packed edge to edge: round heads of leaves over long
  // folds, traced from the near pier of A47175S. Turned round for two faces.
  for (let f = 0; f < 4; f++)
    add(
      sheet(
        44,
        44,
        (u, v): V3 => {
          const e = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 16)
          return [(u - 0.5) * 0.28, 1.56 + 0.33 * v, 0.143 + 0.009 * e * packed(f % 2 ? 1 - u : u, v)[0]]
        },
        (x, y) => {
          const u = x / 0.28 + 0.5
          const [h, rim] = packed(f % 2 ? 1 - u : u, (y - 1.56) / 0.33)
          return mix(0xbcb2a1, mix(0xddd4c4, 0xf3ecdf, h), Math.min(1, rim * 4))
        },
      ).rotateY((f * Math.PI) / 2),
    )
  const cast = (x: number, y: number, z: number) =>
    mix(0xcdc4b4, 0xe4dccd, cloud(x * 14 + z * 11, y * 13))
  add(
    turned(
      [
        [0.1, 1.965],
        [0.1, 2.015],
      ],
      32,
      0x5b544a,
    ),
  )
  add(
    turned(
      [
        [0.09, 2.012],
        [0.156, 2.006],
        [0.158, 2.013],
        [0.148, 2.035],
        [0.144, 2.06],
        [0.1385, 2.064],
        [0.1385, 2.146],
        [0.144, 2.15],
        [0.145, 2.188],
        [0.15, 2.192],
        ...Array.from({ length: 17 }, (_, k): [number, number] => {
          const a = (k / 16) * (Math.PI / 2)
          return [0.151 * Math.cos(a) ** 0.85, 2.2 + 0.187 * Math.sin(a)]
        }),
      ],
      48,
      cast,
    ),
  )
  // Two raised zigzags cross into a row of ten diamonds.
  const n = 10,
    m = 5
  for (let k = 0; k < n * m; k++)
    for (const s of both) {
      const at = (j: number) => {
        const a = (j / (n * m)) * Math.PI * 2,
          t = (j / m) % 2,
          up = s * (Math.abs(t - 1) * 2 - 1) * 0.034
        return new T.Vector3(0.1405 * Math.sin(a), 2.105 + up, 0.1405 * Math.cos(a))
      }
      const p = at(k),
        q = at(k + 1)
      const g = new T.BoxGeometry(0.009, p.distanceTo(q) + 0.002, 0.009)
      g.applyQuaternion(
        new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), q.clone().sub(p).normalize()),
      )
      add(painted(g.translate(...p.add(q).multiplyScalar(0.5).toArray()), 0xf1eadd))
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
