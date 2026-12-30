import type { Form, XYZ } from '../cours/form.ts'
import { paper } from '../../kit/paintings.ts'
import sheet from './algeriaSheet.json' with { type: 'json' }
import { hall, maghreb } from './maghrebPlan.ts'

// The hall of Algeria, from A47660 and plate XI. The camera was solved on the four
// corners of the west wall and on the piers, so everything below in front of it is
// measured. Pictures come from tools/algerie_hall.py.
// Seen: the west wall, eight metres of the front wall, three piers with their arches,
// the lantern, the floor and the furniture. Inferred: the north and east walls and the
// rest of the front, which carry on the same dark cloth, ledge and white frieze with
// tiles; the skylights, from the light on the beams; and the right half of the jar
// painting, which an arch hides and which is mirrored here.
type P2 = readonly [number, number]
type Name = keyof typeof sheet
const lime = 0xead9ba
const both = [-1, 1]
const { x0, x1, z0, z1, floor, low, piers, rim, platform } = hall
const ceiling = { aisle: 7.4, middle: 7.62, beam: 7.0, lid: 7.74 }
const ledge = 4.6
const eastWest = piers.x[1] - piers.x[0]
const northSouth = piers.z[1] - piers.z[0]
const middle = [(piers.x[0] + piers.x[1]) / 2, (piers.z[0] + piers.z[1]) / 2] as const
export const skylights = [
  [77.4, 81.2, -7.1, -3.6],
  [95.2, 98.6, -7.1, -3.6],
] as const

// White wall of one side of the middle, with a horseshoe arch from pier to pier.
// `long` is the distance between the piers, the arch stands over x = 0.
const horseshoe = { half: 2.04, centre: 4.1, up: 2.64, down: 2, tip: 3.39 }
function archWall(f: Form, long: number) {
  const { half, centre, up, down, tip } = horseshoe
  const open: number[][] = []
  const from = -Math.asin((centre - tip) / down),
    n = 44
  for (let i = 0; i <= n; i++) {
    const a = from + ((Math.PI - 2 * from) * i) / n
    open.push([half * (long / 6.04) * Math.cos(a), centre + Math.sin(a) * (Math.sin(a) > 0 ? up : down)])
  }
  const end = long / 2 + 0.25
  f.use('limewash', lime)
  f.slab(
    [
      [end, tip],
      [end, ceiling.middle + 0.05],
      [-end, ceiling.middle + 0.05],
      [-end, tip],
      ...open.slice().reverse(),
    ],
    -0.25,
    0.5,
    [],
    true,
  )
  // Its foot draws in to the capital in one hollow curve.
  for (const s of both) {
    const [tipX] = s > 0 ? open[0] : open[n]
    const pier = (s * long) / 2,
      reach = Math.abs(tipX - pier),
      inner = piers.column + 0.165,
      [head, foot] = [tip - 0.06, 3.02]
    const line: number[][] = [
      [0, tip + 0.02],
      [reach, tip + 0.02],
      [reach, head],
    ]
    for (let k = 1; k <= 14; k++) {
      const t = (k / 14) * (Math.PI / 2)
      line.push([inner + (reach - inner) * (1 - Math.sin(t)), head - (head - foot) * (1 - Math.cos(t))])
    }
    line.push([0, foot])
    f.slab(
      line.map(([d, y]) => [pier - s * d, y]),
      -0.25,
      0.5,
      [],
      true,
    )
  }
}

// One leaf of a capital, which rises from the bell and curls over at its tip.
function acanthus(
  f: Form,
  x: number,
  z: number,
  turn: number,
  foot: number,
  tall: number,
  r: number,
  wide: number,
) {
  const [s, c] = [Math.sin(turn), Math.cos(turn)]
  const at = (out: number, side: number, y: number): XYZ => [
    x + s * out + c * side,
    y,
    z + c * out - s * side,
  ]
  const rib: P2[] = [
    [0, 0],
    [0.012, 0.3],
    [0.018, 0.6],
    [0.035, 0.85],
    [0.062, 1],
    [0.082, 0.95],
    [0.085, 0.84],
  ]
  const width = [0.75, 0.9, 1, 0.86, 0.62, 0.4, 0.12]
  for (let i = 1; i < rib.length; i++) {
    const [a, b] = [rib[i - 1], rib[i]]
    const p = ([o, y]: P2, w: number, e: number) =>
      at(r + o - 0.016 * Math.abs(e), (e * w * wide) / 2, foot + y * tall)
    for (const e of both) {
      const q: XYZ[] = [
        p(a, width[i - 1], 0),
        p(a, width[i - 1], e),
        p(b, width[i], e),
        p(b, width[i], 0),
      ]
      e > 0 ? f.quad(q[0], q[1], q[2], q[3]) : f.quad(q[3], q[2], q[1], q[0])
      // The tip shows its back as well.
      if (i > 3) e > 0 ? f.quad(q[3], q[2], q[1], q[0]) : f.quad(q[0], q[1], q[2], q[3])
      // Lobes stand out along the edge.
      if (i < 5) f.tube([p(a, width[i - 1] * 0.94, e), p(b, width[i] * 1.04, e)], 0.01, 6)
    }
    f.tube([p(a, 0, 0), p(b, 0, 0)], 0.009, 6)
  }
  // The tip rolls over as a thick lip.
  const lip = (e: number) =>
    at(r + 0.07 - 0.012 * e * e, (e * wide) / 3.2, foot + tall * (0.97 - 0.05 * e * e))
  f.tube([-1, -0.5, 0, 0.5, 1].map(lip), (t) => 0.017 * (1 - 0.6 * (2 * t - 1) ** 2), 7)
}
// Marble column with a leafy capital and a volute at each corner.
function column(f: Form, x: number, z: number) {
  f.use('limewash', lime)
  // Its block goes down past both steps.
  f.box(x, low, z, 0.42, floor - low + 0.012, 0.42, 0.008)
  f.use('stone', 0xeadcc2, f.vary(0.015))
  const y = floor + 0.012
  f.box(x, y, z, 0.36, 0.075, 0.36, 0.008)
  f.lathe(
    x,
    z,
    [
      [y + 0.075, 0.165],
      [y + 0.09, 0.178],
      [y + 0.115, 0.178],
      [y + 0.13, 0.163],
      [y + 0.14, 0.148],
      [y + 0.165, 0.14],
      [y + 0.18, 0.15],
      [y + 0.195, 0.154],
      [y + 0.21, 0.146],
      [y + 0.22, 0.13],
      [y + 0.25, 0.123],
      [1.5, 0.121],
      [2.56, 0.113],
      [2.58, 0.113],
      [2.585, 0.133],
      [2.605, 0.137],
      [2.625, 0.132],
      [2.63, 0.113],
      [2.66, 0.122],
      [2.75, 0.122],
      [2.86, 0.128],
      [2.95, 0.15],
    ],
    36,
  )
  for (let k = 0; k < 8; k++) {
    acanthus(f, x, z, (k * Math.PI) / 4, 2.635, 0.115, 0.116, 0.094)
    acanthus(f, x, z, ((k + 0.5) * Math.PI) / 4, 2.64, 0.17, 0.11, 0.08)
  }
  // Volutes, wound out from under the slab at the corners.
  for (let k = 0; k < 4; k++) {
    const a = ((k + 0.5) * Math.PI) / 2,
      [s, c] = [Math.sin(a), Math.cos(a)]
    for (const e of both) {
      const line: XYZ[] = []
      for (let i = 0; i <= 26; i++) {
        const t = i / 26,
          w = 1.5 * Math.PI - 4.6 * Math.PI * t,
          r = 0.062 * (1 - 0.86 * t)
        const out = 0.182 + r * Math.cos(w) * 0.8,
          up = 2.892 + r * Math.sin(w) + (i === 0 ? -0.012 : 0),
          side = e * (0.017 + 0.012 * t)
        line.push([x + s * out + c * side, up, z + c * out - s * side])
      }
      f.tube(line, (t) => 0.018 - 0.006 * t, 8)
    }
    // The band that leads from the leaves up to each volute, and the bud between two.
    f.tube(
      [
        [x + s * 0.12, 2.8, z + c * 0.12],
        [x + s * 0.15, 2.87, z + c * 0.15],
        [x + s * 0.19, 2.95, z + c * 0.19],
      ],
      0.03,
      8,
    )
    const [bx, bz] = [Math.sin((k * Math.PI) / 2), Math.cos((k * Math.PI) / 2)]
    f.lathe(
      x + bx * 0.165,
      z + bz * 0.165,
      [
        [2.93, 0.001],
        [2.945, 0.022],
        [2.97, 0.03],
        [2.995, 0.02],
        [3.0, 0.001],
      ],
      9,
    )
  }
  f.box(x, 2.958, z, 0.33, 0.03, 0.33, 0.006)
  f.box(x, 2.988, z, 0.36, 0.034, 0.36, 0.006)
}

function middleOfHall(f: Form) {
  for (const z of piers.z) f.at(middle[0], 0, z, 0, () => archWall(f, eastWest))
  for (const x of piers.x) f.at(x, 0, middle[1], 90, () => archWall(f, northSouth))
  for (const [i, x] of piers.x.entries())
    for (const [j, z] of piers.z.entries()) {
      const [e, s] = [i ? -1 : 1, j ? -1 : 1]
      f.use('limewash', lime)
      f.box(x, low, z, 0.504, ceiling.aisle - low, 0.504, 0.004)
      // Above the capitals each corner is filled out, down to the same foot.
      f.box(x + e * 0.13, 3.02, z + s * 0.13, 0.62, ceiling.middle - 3, 0.62, 0.02)
      column(f, x + e * piers.column, z)
      column(f, x, z + s * piers.column)
    }
  f.use('limewash', lime)
  f.box(middle[0], ceiling.middle, middle[1], eastWest + 0.4, 0.05, northSouth + 0.4)
}

// Ceiling of the aisles with its beams, and an opening for the light in each end bay.
function ceilings(f: Form) {
  const y = ceiling.aisle
  f.use('limewash', lime)
  const [px, pz] = [piers.x, piers.z]
  const span = (a: number, b: number, c: number, d: number, h = y, t = 0.12) =>
    f.box((a + b) / 2, h, (c + d) / 2, b - a, t, d - c)
  for (const [k, [a, b]] of [
    [x0 - 0.1, px[0] - 0.2],
    [px[1] + 0.2, x1 + 0.1],
  ].entries()) {
    const [l, r, n, s] = skylights[k]
    span(a, l, z0 - 0.1, z1 + 0.1)
    span(r, b, z0 - 0.1, z1 + 0.1)
    span(l, r, z0 - 0.1, n)
    span(l, r, s, z1 + 0.1)
    // Reveal up to the glass and its bars.
    for (const u of [l - 0.05, r + 0.05])
      f.box(u, y, (n + s) / 2, 0.1, ceiling.lid - y + 0.16, s - n + 0.2)
    for (const v of [n - 0.05, s + 0.05]) f.box((l + r) / 2, y, v, r - l, ceiling.lid - y + 0.16, 0.1)
    f.use('metal', 0x6d6f6c)
    for (let i = 1; i < 6; i++)
      f.box(l + ((r - l) * i) / 6, ceiling.lid + 0.08, (n + s) / 2, 0.035, 0.05, s - n)
    f.box((l + r) / 2, ceiling.lid + 0.08, (n + s) / 2, r - l, 0.05, 0.04)
    // Ground glass, as over every other hall of the fair whose roof light we know: it keeps the sun off
    // and spreads the day. A47660 has even light and no patch of sun, though on a veiled day. Inferred.
    f.use('milk', 0xd8d8d0)
    const g = ceiling.lid + 0.14
    f.quad([l, g, s], [r, g, s], [r, g, n], [l, g, n])
    f.use('limewash', lime)
  }
  span(px[0] - 0.2, px[1] + 0.2, z0 - 0.1, pz[0] - 0.2)
  span(px[0] - 0.2, px[1] + 0.2, pz[1] + 0.2, z1 + 0.1)
  // Beams run on from the piers to every wall.
  const h = y - ceiling.beam + 0.02
  for (const z of pz)
    for (const [a, b] of [
      [x0, px[0] - 0.2],
      [px[1] + 0.2, x1],
    ])
      f.box((a + b) / 2, ceiling.beam, z, b - a, h, 0.46, 0.012)
  for (const x of px)
    for (const [a, b] of [
      [z0, pz[0] - 0.2],
      [pz[1] + 0.2, z1],
    ])
      f.box(x, ceiling.beam, (a + b) / 2, 0.46, h, b - a, 0.012)
  // The plaster rounds in to the ceiling along the walls.
  const cove = (a: XYZ, b: XYZ, inX: number, inZ: number) => {
    const r = 0.16,
      n = 6
    const at = (p: XYZ, t: number): XYZ => [
      p[0] + inX * r * (1 - Math.cos(t)),
      y - r + r * Math.sin(t),
      p[2] + inZ * r * (1 - Math.cos(t)),
    ]
    for (let i = 0; i < n; i++)
      f.quad(
        at(a, (i * Math.PI) / 2 / n),
        at(b, (i * Math.PI) / 2 / n),
        at(b, ((i + 1) * Math.PI) / 2 / n),
        at(a, ((i + 1) * Math.PI) / 2 / n),
      )
  }
  cove([x0, 0, z1], [x0, 0, z0], 1, 0)
  cove([x1, 0, z0], [x1, 0, z1], -1, 0)
  cove([x0, 0, z0], [x1, 0, z0], 0, 1)
  cove([x1, 0, z1], [x0, 0, z1], 0, -1)
}

// Along one wall: u runs from its left end as seen from inside. Dark cloth, then a
// moulded ledge with a course of small tiles, then the white frieze.
function wall(f: Form, long: number, doors: P2[] = []) {
  f.use('limewash', lime)
  f.box(long / 2, ledge, -0.02, long, ceiling.aisle + 0.1 - ledge, 0.05)
  const cloth = (a: number, b: number, y0: number) => {
    f.use('drugget', 0x2b2220)
    f.box((a + b) / 2, y0, -0.02, b - a, 4.14 - y0, 0.05)
  }
  let from = 0
  for (const [a, b] of doors) {
    cloth(from, a, floor - 0.03)
    cloth(a, b, 3.2)
    from = b
  }
  cloth(from, long, floor - 0.03)
  f.use('wood', 0x342a25)
  f.box(long / 2, 4.1, 0.03, long, 0.05, 0.07, 0.012)
  f.box(long / 2, 4.15, 0.02, long, 0.2, 0.05, 0.006)
  f.box(long / 2, 4.32, 0.05, long, 0.04, 0.11, 0.014)
  f.box(long / 2, 4.36, 0.07, long, 0.1, 0.14, 0.02)
  const n = Math.round(long / 0.152)
  for (let i = 0; i < n; i++) {
    f.use('tile', 0x4c4743, f.vary(0.22))
    f.box((long * (i + 0.5)) / n, 4.46, 0.055, long / n - 0.004, ledge - 4.46, 0.13, 0.005)
  }
}
function walls(f: Form) {
  const [w, d] = [x1 - x0, z1 - z0]
  f.at(x0, 0, z1, 90 + 180, () => wall(f, d))
  f.at(x1, 0, z0, 90, () => wall(f, d))
  f.at(x0, 0, z0, 0, () => wall(f, w))
  const { algeria } = maghreb
  f.at(x1, 0, z1, 180, () =>
    wall(
      f,
      w,
      [1, 0, -1].map(
        (k) =>
          [
            x1 - algeria - k * hall.doors.step - 0.89,
            x1 - algeria - k * hall.doors.step + 0.89,
          ] as const,
      ),
    ),
  )
  // Partitions to Tunisia and to the stairs.
  f.use('limewash', lime)
  for (const x of [x0 - 0.1, x1 + 0.1]) f.box(x, 0, (z0 + z1) / 2, 0.12, ceiling.lid, d)
  // Shadows are cast by the far face of a wall. Without a core that ends 10 cm
  // behind what the visitor sees, the sun creeps into every corner.
  for (const x of [x0 - 0.13, x1 + 0.13]) f.box(x, -0.3, (z0 + z1) / 2, 0.05, ceiling.lid + 0.2, d + 0.5)
  f.box((x0 + x1) / 2, -0.3, z0 - 0.2, w + 0.3, ceiling.lid + 0.2, 0.16)
  f.box((x0 + x1) / 2, 3.4, z1 + 0.2, w + 0.3, ceiling.lid - 3.5, 0.16)
  const [west, east] = skylights
  const cap = (a: number, b: number, c: number, e: number) =>
    f.box((a + b) / 2, ceiling.lid - 0.06, (c + e) / 2, b - a, 0.05, e - c)
  for (const [a, b] of [
    [x0 - 0.15, west[0] - 0.1],
    [west[1] + 0.1, east[0] - 0.1],
    [east[1] + 0.1, x1 + 0.15],
  ])
    cap(a, b, z0 - 0.25, z1 + 0.25)
  for (const [a, b, c, e] of skylights) {
    cap(a - 0.1, b + 0.1, z0 - 0.25, c - 0.1)
    cap(a - 0.1, b + 0.1, e + 0.1, z1 + 0.25)
  }
}

function floors(f: Form) {
  // Rows of grey tiles, and between them rows where every other tile is pale.
  f.use('tile', 0x6d665b)
  const y = floor
  const under = (a: number, b: number, c: number, d: number, h: number) =>
    f.quad([a, h, d], [b, h, d], [b, h, c], [a, h, c])
  const lap = 0.12 // under the walls
  under(platform.x - 0.1, rim.x0, z0 - lap, z1 + lap, y - 0.004)
  under(rim.x1, x1 + lap, z0 - lap, z1 + lap, y - 0.004)
  under(rim.x0, rim.x1, z0 - lap, rim.z0, y - 0.004)
  under(rim.x0, rim.x1, rim.z1, z1 + lap, y - 0.004)
  const [w, l] = [0.2035, 0.297]
  const cols = Math.round((z1 - z0) / w),
    rows = Math.round((x1 - platform.x) / l)
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const a = platform.x + ((x1 - platform.x) * j) / rows,
        b = platform.x + ((x1 - platform.x) * (j + 1)) / rows - 0.004,
        c = z0 + ((z1 - z0) * i) / cols,
        d = z0 + ((z1 - z0) * (i + 1)) / cols - 0.004
      const [p, q] = [(a + b) / 2, (c + d) / 2]
      if (p > rim.x0 && p < rim.x1 && q > rim.z0 && q < rim.z1) continue
      f.use('tile', i % 2 && (j + (i >> 1)) % 2 ? 0xc6bfaf : 0x8f897d, f.vary(0.07))
      f.quad([a, y, d], [b, y, d], [b, y, c], [a, y, c])
    }
  // Two steps down to the middle. A pale nosing hides the cut tiles.
  const { tread } = rim
  for (const [k, h] of [
    [0, floor],
    [1, (floor + low) / 2],
  ] as const) {
    const [a, b, c, d] = [rim.x0 + k * tread, rim.x1 - k * tread, rim.z0 + k * tread, rim.z1 - k * tread]
    const deep = 0.36
    f.use('stone', 0xbdb5a5, f.vary(0.02))
    const top = h + (k ? 0 : 0.004),
      tall = 0.05
    f.box((a + b) / 2, top - tall, c - deep / 2 + 0.03, b - a + 2 * deep, tall, deep, 0.01)
    f.box((a + b) / 2, top - tall, d + deep / 2 - 0.03, b - a + 2 * deep, tall, deep, 0.01)
    f.box(a - deep / 2 + 0.03, top - tall, (c + d) / 2, deep, tall, d - c - 0.06, 0.01)
    f.box(b + deep / 2 - 0.03, top - tall, (c + d) / 2, deep, tall, d - c - 0.06, 0.01)
    f.use('limewash', 0xcdbfae)
    const wallAt = (x: number, z: number, sx: number, sz: number) =>
      f.box(x, low - 0.05, z, sx, h - low, sz)
    wallAt((a + b) / 2, c - 0.05, b - a + 0.2, 0.1)
    wallAt((a + b) / 2, d + 0.05, b - a + 0.2, 0.1)
    wallAt(a - 0.05, (c + d) / 2, 0.1, d - c)
    wallAt(b + 0.05, (c + d) / 2, 0.1, d - c)
  }
  // The middle is laid with small broken pieces of pale marble.
  const [a, b, c, d] = [rim.x0 + tread, rim.x1 - tread, rim.z0 + tread, rim.z1 - tread]
  f.use('stone', 0x8a8274)
  under(a - 0.05, b + 0.05, c - 0.05, d + 0.05, low - 0.003)
  const [nx, nz] = [34, 46]
  const knot: P2[][] = []
  for (let i = 0; i <= nx; i++)
    knot.push(
      Array.from({ length: nz + 1 }, (_, j) => {
        const edge = i === 0 || i === nx || j === 0 || j === nz
        const loose = edge ? 0 : 0.55
        return [
          a + ((b - a) * (i + (j % 2 && !edge ? 0.35 : 0) + loose * (f.random() - 0.5))) / nx,
          c + ((d - c) * (j + loose * (f.random() - 0.5))) / nz,
        ] as const
      }),
    )
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const p = [knot[i][j + 1], knot[i + 1][j + 1], knot[i + 1][j], knot[i][j]]
      const [mx, mz] = [0, 1].map((k) => p.reduce((s, q) => s + q[k], 0) / 4)
      f.use('stone', [0xc4bcab, 0xb7ad9b, 0xcbc4b5, 0xaea595][Math.floor(f.random() * 4)], f.vary(0.05))
      const q = p.map(([u, v]): XYZ => [mx + (u - mx) * 0.95, low, mz + (v - mz) * 0.94])
      f.quad(q[0], q[1], q[2], q[3])
    }
  // The long platform before the west wall, edged with dark tiles.
  const z = (z0 + z1) / 2
  f.use('wood', 0x54463a)
  f.box((x0 + platform.x) / 2, floor, z, platform.x - x0 - 0.04, platform.y - floor, z1 - z0)
  for (let i = 0; i < 42; i++) {
    f.use('tile', 0x5d574f, f.vary(0.16))
    f.box(
      platform.x - 0.02,
      floor,
      z0 + ((z1 - z0) * (i + 0.5)) / 42,
      0.04,
      platform.y - floor + 0.004,
      (z1 - z0) / 42 - 0.004,
      0.004,
    )
  }
}

// The great lantern: an eight-sided band of pierced metal, and below it a star of
// folded points around a cluster of brass bells. Its 24 corners seen in A47660 were
// fitted through the solved camera, most within 5 px of 2000.
const lamp = { x: 88.165, z: -5.388, turn: 1.407, r: 1.549, top: 5.475, foot: 5.333 }
type Facet = { at: [XYZ, XYZ, XYZ]; from: Name }
function facets(): Facet[] {
  // Places run round in sixteenths. Even ones lie under the corners of the band.
  const spot = (k: number, r: number, y: number): XYZ => {
    const a = lamp.turn + (k * Math.PI) / 8
    return [lamp.x + r * Math.sin(a), y, lamp.z + r * Math.cos(a)]
  }
  const top = (k: number) => spot(k, lamp.r, lamp.foot),
    fold = (k: number) => (k % 2 ? spot(k, 1.252, 5.033) : spot(k, 1.326, 4.943)),
    point = (k: number) => spot(k + 0.5, 1.144, 4.754),
    hollow = (k: number) => spot(k + 0.5, 0.712, 4.856),
    low = (k: number) => spot(k, 0.727, 4.686),
    core = (k: number) => spot(k, 0.34, 4.82)
  const out: Facet[] = []
  const add = (from: Name, a: XYZ, b: XYZ, c: XYZ) => out.push({ from, at: [a, b, c] })
  for (let k = 0; k < 16; k += 2) {
    add('glass', top(k), top(k + 2), fold(k + 1))
    add('herring', top(k), fold(k + 1), fold(k))
    add('fret', fold(k + 1), top(k + 2), fold(k + 2))
  }
  for (let k = 0; k < 16; k++) {
    const odd = k % 2
    add(odd ? 'glow' : 'glass', fold(k), fold(k + 1), point(k))
    add('fret', fold(k), point(k), hollow(k))
    add('herring', point(k), fold(k + 1), hollow(k))
    add(odd ? 'fret' : 'glow', hollow(k - 1), hollow(k), fold(k))
    add('glow', hollow(k - 1), hollow(k), low(k))
    add('fret', hollow(k), core(k), low(k))
    add('herring', core(k), hollow(k - 1), low(k))
    add('fret', hollow(k), core(k + 1), core(k))
  }
  return out
}
function lantern(f: Form) {
  const brass = 0x8d7a56
  const seen = new Set<string>()
  f.use('metal', brass)
  for (const { at } of facets())
    for (let i = 0; i < 3; i++) {
      const [a, b] = [at[i], at[(i + 1) % 3]]
      const key = [a, b]
        .map((p) => p.map((v) => v.toFixed(3)).join())
        .sort()
        .join('|')
      if (seen.has(key)) continue
      seen.add(key)
      f.bar(a, b, 0.008, 0.008)
    }
  const rim = Array.from({ length: 8 }, (_, k) => {
    const a = lamp.turn + (k * Math.PI) / 4
    return [lamp.x + lamp.r * Math.sin(a), lamp.z + lamp.r * Math.cos(a)] as const
  })
  rim.forEach(([x, z], k) => {
    const [u, v] = rim[(k + 1) % 8]
    f.use('metal', brass)
    f.bar([x, lamp.foot, z], [x, lamp.top, z], 0.011, 0.011)
    f.bar([x, lamp.top, z], [u, lamp.top, v], 0.012, 0.012)
    // Cords from the corners meet in rings below the ceiling.
    f.use('drugget', 0x6b5a42)
    const [mx, mz] = [lamp.x + (x - lamp.x) * 0.45, lamp.z + (z - lamp.z) * 0.45]
    f.tube(
      [
        [x, lamp.top, z],
        [mx, 6.55, mz],
      ],
      0.007,
      5,
    )
    f.tube(
      [
        [mx, 6.55, mz],
        [lamp.x + (x - lamp.x) * 0.3, ceiling.middle + 0.04, lamp.z + (z - lamp.z) * 0.3],
      ],
      0.009,
      5,
    )
  })
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 + 0.2,
      r = k ? 0.105 : 0
    f.use('metal', 0xb08d4e)
    f.lathe(
      lamp.x - 0.03 + r * Math.sin(a),
      lamp.z + 0.04 + r * Math.cos(a),
      [
        [4.9, 0.024],
        [4.81, 0.032],
        [4.7, 0.042],
        [4.615, 0.057],
        [4.61, 0.053],
        [4.63, 0.045],
      ],
      14,
    )
    f.use('plaster', 0xffffff, 1.6)
    f.lathe(
      lamp.x - 0.03 + r * Math.sin(a),
      lamp.z + 0.04 + r * Math.cos(a),
      [
        [4.54, 0.001],
        [4.545, 0.034],
        [4.58, 0.044],
        [4.63, 0.043],
      ],
      12,
    )
  }
}

// Ropes on iron posts keep the visitors to the aisles.
function ropes(f: Form) {
  const runs: P2[][] = [
    [
      [94.9, -4.1],
      [93.45, -4.75],
      [91.5, -6.33],
      [90.9, -8.64],
      [89.56, -9.05],
    ],
    [
      [87.95, -9.05],
      [85.9, -8.87],
      [83.4, -8.95],
      [80.7, -8.95],
    ],
    [
      [79.1, -7],
      [79.1, -4.2],
      [79.1, -1.4],
      [79.1, 0.2],
    ],
    [
      [86.14, -1.35],
      [83.9, -1.35],
      [81.4, -0.5],
    ],
  ]
  for (const run of runs) {
    run.forEach(([x, z], i) => {
      f.use('metal', 0x2f2b28)
      f.lathe(
        x,
        z,
        [
          [floor, 0.001],
          [floor + 0.004, 0.075],
          [floor + 0.012, 0.075],
          [floor + 0.03, 0.02],
        ],
        14,
      )
      // Square iron, twisted along its length.
      const line = (e: number): XYZ[] =>
        Array.from({ length: 22 }, (_, k) => {
          const t = k / 21,
            a = e + 11 * t
          return [x + 0.0085 * Math.cos(a), floor + 0.02 + 0.66 * t, z + 0.0085 * Math.sin(a)] as const
        })
      f.tube(line(0), 0.0085, 5)
      f.tube(line(Math.PI), 0.0085, 5)
      f.lathe(
        x,
        z,
        [
          [floor + 0.67, 0.012],
          [floor + 0.685, 0.022],
          [floor + 0.705, 0.022],
          [floor + 0.72, 0.001],
        ],
        10,
      )
      if (!i) return
      const [u, v] = run[i - 1],
        sag = 0.045 * Math.hypot(x - u, z - v) + 0.03
      // Two strands show the lay of the rope.
      f.use('drugget', 0xa08d6d)
      const n = 36
      for (const e of [0, Math.PI])
        f.tube(
          Array.from({ length: n + 1 }, (_, k) => {
            const t = k / n,
              a = e + 40 * t
            return [
              u + (x - u) * t + 0.006 * Math.cos(a),
              floor + 0.685 - sag * 4 * t * (1 - t) + 0.006 * Math.sin(a),
              v + (z - v) * t,
            ] as XYZ
          }),
          0.0095,
          5,
        )
    })
  }
}

// Low table of carved cedar with ringed legs and a pointed apron.
function table(
  f: Form,
  a: number,
  b: number,
  c: number,
  d: number,
  top: number,
  colour: number,
  glass: boolean,
) {
  const [x, z, w, l] = [(a + b) / 2, (c + d) / 2, b - a, d - c]
  const tone = () => f.use('wood', colour, f.vary(0.06))
  tone()
  f.box(x, top - 0.045, z, w + 0.04, 0.045, l + 0.04, 0.008)
  if (glass) {
    // A raised frame round the dull lining of the case. The pane itself is left
    // out: it would mirror the open sky.
    f.use('drugget', 0x4b463c)
    f.box(x, top - 0.02, z, w - 0.1, 0.022, l - 0.1)
    tone()
    for (const e of [-1, 1]) {
      f.box(x + e * (w / 2 - 0.03), top - 0.01, z, 0.07, 0.045, l + 0.02, 0.008)
      f.box(x, top - 0.01, z + e * (l / 2 - 0.03), w - 0.08, 0.045, 0.07, 0.008)
    }
  }
  const h = 0.17
  for (const [px, pz, long, turn] of [
    [x, c, w, 180],
    [x, d, w, 0],
    [a, z, l, 90],
    [b, z, l, 270],
  ] as const)
    f.at(px, 0, pz, turn, () => {
      tone()
      const y = top - 0.045
      f.slab(
        [
          [-long / 2, y],
          [-long / 2, y - h - 0.16],
          [-long / 2 + 0.09, y - h - 0.15],
          [-long / 2 + 0.3, y - h],
          [long / 2 - 0.3, y - h],
          [long / 2 - 0.09, y - h - 0.15],
          [long / 2, y - h - 0.16],
          [long / 2, y],
        ],
        -0.03,
        0.03,
        [],
        true,
      )
      f.box(0, y - 0.06, 0.004, long, 0.012, 0.012, 0.003)
      // A row of small notched teeth.
      for (let u = -long / 2 + 0.05; u < long / 2 - 0.03; u += 0.052)
        f.slab(
          [
            [u, y - 0.082],
            [u + 0.036, y - 0.082],
            [u + 0.018, y - 0.115],
          ],
          0,
          0.009,
        )
      f.box(0, y - 0.135, 0.004, long, 0.01, 0.01, 0.003)
    })
  for (const px of [a + 0.055, b - 0.055])
    for (const pz of [c + 0.055, d - 0.055]) {
      tone()
      f.box(px, floor, pz, 0.1, top - floor - 0.1, 0.1, 0.008)
      for (let k = 0; k < 4; k++) f.box(px, floor + 0.06 + 0.045 * k, pz, 0.122, 0.022, 0.122, 0.01)
    }
}
// Ladder-back chair with a seat of rush.
function chair(f: Form, x: number, z: number, turn: number, colour = 0x2e241e) {
  f.at(x, floor, z, turn, () => {
    f.use('wood', colour, f.vary(0.06))
    for (const e of both) {
      f.box(e * 0.2, 0, 0.18, 0.036, 0.43, 0.036, 0.006)
      f.at(e * 0.18, 0, -0.18, 0, () => f.box(0, 0, 0, 0.036, 0.92, 0.036, 0.006), -0.06)
      f.box(e * 0.19, 0.16, 0, 0.022, 0.026, 0.36, 0.005)
      f.box(e * 0.19, 0.29, 0, 0.022, 0.026, 0.36, 0.005)
    }
    f.box(0, 0.2, 0.18, 0.38, 0.026, 0.022, 0.005)
    f.box(0, 0.24, -0.19, 0.36, 0.026, 0.022, 0.005)
    for (const y of [0.56, 0.68, 0.8]) f.box(0, y, -0.182 - 0.06 * y, 0.34, 0.06, 0.016, 0.005)
    // Rush, wound from the four sides to the middle.
    for (let k = 0; k < 9; k++) {
      const r = 0.2 - k * 0.0215
      f.use('weave', 0xb7a37a, f.vary(0.1))
      const y = 0.445 - 0.0012 * k
      f.tube(
        [
          [-r, y, -r],
          [r, y, -r],
          [r, y, r],
          [-r, y, r],
          [-r, y, -r],
        ],
        0.0125,
        5,
      )
    }
  })
}
function furniture(f: Form) {
  table(f, 92.35, 93.15, -6.95, -5.15, 1.03, 0x4a3024, true)
  table(f, 83.95, 84.75, -5.5, -4.25, 0.96, 0x836950, false)
  chair(f, 85.22, -4.52, 100)
  chair(f, 88.25, -10.95, 60)
  chair(f, 87.0, -11.1, 20)
  chair(f, 76.75, 0.42, 200, 0x7a6248)
  chair(f, 83.1, 0.55, 185)
  // Glass chest with raw wool in it.
  const chest = { a: 88.35, b: 90.56, c: -10.62, d: -9.7 }
  f.use('wood', 0x2c211b)
  const [cx, cz, cw, cd] = [
    (chest.a + chest.b) / 2,
    (chest.c + chest.d) / 2,
    chest.b - chest.a,
    chest.d - chest.c,
  ]
  f.box(cx, floor, cz, cw, 0.3, cd, 0.01)
  for (const x of [chest.a + 0.025, chest.b - 0.025]) f.box(x, 0.6, cz, 0.05, 0.16, cd, 0.006)
  for (const z of [chest.c + 0.025, chest.d - 0.025]) f.box(cx, 0.6, z, cw, 0.16, 0.05, 0.006)
  f.use('drugget', 0x1c1714)
  f.box(cx, 0.61, cz, cw - 0.09, 0.012, cd - 0.09)
  for (let i = 0; i < 150; i++) {
    f.use('drugget', 0x6e675a, f.vary(0.25))
    const r = 0.03 + 0.05 * f.random()
    const [u, v] = [f.random() - 0.5, f.random() - 0.5]
    const [x, z] = [cx + 0.12 + (cw - 0.6) * u, cz + (cd - 0.3) * v]
    const y = 0.6 + 0.09 * (1 - 4 * u * u) * (1 - 4 * v * v)
    f.at(
      x,
      y,
      z,
      360 * f.random(),
      () =>
        f.lathe(
          0,
          0,
          [
            [0, r],
            [0.4 * r, 0.9 * r],
            [0.75 * r, 0.6 * r],
            [0.95 * r, 0.001],
          ],
          7,
        ),
      0.5 * (f.random() - 0.5),
    )
  }
  // Chest on legs with its lid up, at the far end of the north aisle.
  f.use('wood', 0x231b17)
  f.box(79.5, 0.72, -10.52, 1.1, 0.36, 0.78, 0.01)
  for (const x of [79.02, 79.98])
    for (const z of [-10.85, -10.2]) f.box(x, floor, z, 0.07, 0.42, 0.07, 0.006)
  f.bar([79.95, 1.08, -10.15], [79.95, 1.52, -10.7], 0.02, 0.02)
  f.use('metal', 0xa89a72)
  f.box(80.056, 0.95, -10.24, 0.006, 0.05, 0.035, 0.002)
  // Trays of beaten brass lean against the west wall.
  const tray = (z: number, y: number, r: number, sides: number, tilt: number) =>
    f.at(
      x0 + 0.17,
      y,
      z,
      270,
      () => {
        const line = (k: number, s: number): XYZ => [
          s * r * Math.cos(((k + 0.5) * 2 * Math.PI) / sides),
          s * r * Math.sin(((k + 0.5) * 2 * Math.PI) / sides),
          s > 0.85 ? 0.02 : 0,
        ]
        for (let k = 0; k < sides; k++)
          for (const [i, s] of [1, 0.9, 0.62, 0.58, 0.3].entries()) {
            const next = [0.9, 0.62, 0.58, 0.3, 0.001][i]
            f.use('metal', [0xb09a62, 0xa18a55, 0x7a6840, 0xaa945c, 0x927d4c][i], f.vary(0.04))
            f.quad(line(k, s), line(k + 1, s), line(k + 1, next), line(k, next))
          }
      },
      tilt,
    )
  tray(-7.72, 0.84, 0.36, 6, -0.18)
  tray(-10.12, 0.86, 0.31, 28, -0.2)
  // Stand of glazed tiles in steps, with a sloping desk and a dark slab at its back.
  f.use('tile', 0x5f5a4a)
  for (const [a, b, y] of [
    [-8.62, -8.52, 0.49],
    [-8.72, -8.62, 0.62],
    [-8.97, -8.72, 0.88],
  ])
    f.box((88.15 + 89.42) / 2, floor, (a + b) / 2, 1.27, y - floor, b - a, 0.004)
  f.use('stone', 0x4a4038)
  f.box(88.78, floor, -8.73, 1.32, 0.02, 0.56, 0.004)
  f.use('tile', 0x6f5a48)
  f.at(88.35, 0, -8.8, 90, () =>
    f.slab(
      [
        [-0.17, 0.88],
        [0.17, 0.88],
        [0.15, 1.0],
        [-0.15, 1.0],
      ],
      -0.5,
      0.7,
      [],
      true,
    ),
  )
  f.use('stone', 0x2d2723)
  f.box(88.2, 1.0, -8.83, 0.34, 0.075, 0.38, 0.008)
  // Long showcase on the platform, with cloths inside.
  const box = { a: 77.05, b: 78.1, c: -6.75, d: -3.75, y0: platform.y, y1: 2.92 }
  f.use('wood', 0x3a2a20)
  f.box((box.a + box.b) / 2, box.y0, (box.c + box.d) / 2, box.b - box.a, 0.36, box.d - box.c, 0.008)
  f.box(
    (box.a + box.b) / 2,
    box.y1 - 0.06,
    (box.c + box.d) / 2,
    box.b - box.a,
    0.06,
    box.d - box.c,
    0.008,
  )
  for (const x of [box.a + 0.02, box.b - 0.02])
    for (const z of [box.c + 0.02, (box.c + box.d) / 2 - 0.75, (box.c + box.d) / 2 + 0.75, box.d - 0.02])
      f.box(x, box.y0 + 0.36, z, 0.04, box.y1 - box.y0 - 0.4, 0.04, 0.005)
  f.use('pane', 0xffffff)
  f.quad([box.b, 0.87, box.d], [box.b, 0.87, box.c], [box.b, 2.86, box.c], [box.b, 2.86, box.d])
  for (const [z, s] of [
    [box.c, 1],
    [box.d, -1],
  ] as const)
    s > 0
      ? f.quad([box.b, 0.87, z], [box.a, 0.87, z], [box.a, 2.86, z], [box.b, 2.86, z])
      : f.quad([box.a, 0.87, z], [box.b, 0.87, z], [box.b, 2.86, z], [box.a, 2.86, z])
  // Brown woven lengths hang behind the glass in loose folds.
  for (const [from, to, c] of [
    [-5.05, -5.95, 0x4a3426],
    [-6.0, -6.62, 0x55402f],
  ] as const) {
    const n = 40
    const at = (i: number, y: number): XYZ => [
      77.45 + 0.035 * Math.sin(i * 1.35) + 0.015 * Math.sin(i * 3.1),
      y,
      from + ((to - from) * i) / n,
    ]
    for (let i = 0; i < n; i++) {
      f.use('drugget', c, f.vary(0.08))
      f.quad(at(i, 1.0), at(i + 1, 1.0), at(i + 1, 2.84), at(i, 2.84))
    }
  }
  // Rods for the curtain of stars, which hangs before the door to Tunisia.
  f.use('metal', 0x7d6a48)
  f.bar([x0 + 0.13, 4.15, 0.16], [x0 + 0.13, 4.15, -1.6], 0.022, 0.022)
  // Rugs roll thick over the ends of the poles that carry them.
  f.use('wood', 0x4d3b2d)
  for (const [a, b] of [
    [-6.7, -8.62],
    [-8.95, -10.9],
    [-4.2, -5.85],
  ])
    f.bar([x0 + 0.06, 4.09, a], [x0 + 0.06, 4.09, b], 0.03, 0.03)
}

export function algeriaHall(f: Form) {
  walls(f)
  ceilings(f)
  middleOfHall(f)
  floors(f)
  lantern(f)
  ropes(f)
  furniture(f)
}

// Everything that has a picture on it.
export function algeriaPictures() {
  let p: number[] = [],
    uv: number[] = [],
    index: number[] = []
  const place = (name: Name, u: number, v: number) => {
    const [x, y, w, h] = sheet[name]
    return [(x + w * u) / 2048, 1 - (y + h * v) / 2048]
  }
  // Corners from the lower left, anticlockwise. `cut` trims the picture: left, right, top, foot.
  const quad = (name: Name, at: readonly XYZ[], [l, r, t, b]: readonly number[] = [0, 0, 0, 0]) => {
    const k = p.length / 3
    p.push(...at.flat())
    for (const [u, v] of [
      [l, 1 - b],
      [1 - r, 1 - b],
      [1 - r, t],
      [l, t],
    ])
      uv.push(...place(name, u, v))
    index.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  // A picture flat on one of the walls: u to the right as you face it.
  type Side = 'west' | 'south' | 'north' | 'east'
  const spot = (side: Side, u: number, y: number, out: number): XYZ =>
    side === 'west'
      ? [x0 + out, y, u]
      : side === 'east'
        ? [x1 - out, y, u]
        : side === 'south'
          ? [u, y, z1 - out]
          : [u, y, z0 + out]
  const hang = (
    side: Side,
    name: Name,
    a: number,
    b: number,
    y0: number,
    y1: number,
    out = 0.012,
    cut?: readonly number[],
  ) =>
    quad(
      name,
      [spot(side, a, y0, out), spot(side, b, y0, out), spot(side, b, y1, out), spot(side, a, y1, out)],
      cut,
    )
  // Woollen things hang a little uneven, and their lower edge stands off the wall.
  const drape = (
    side: Side,
    name: Name,
    a: number,
    b: number,
    y0: number,
    y1: number,
    cut: readonly number[] = [0, 0, 0, 0],
    wave = 0.012,
  ) => {
    const [n, m] = [16, 10]
    const [l, r, t, s] = cut
    const k = p.length / 3
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const [u, v] = [i / n, j / m]
        const out =
          0.045 +
          wave *
            (1.2 + Math.sin(9.5 * u + a * 3) + 0.6 * Math.sin(21 * u + 2 * v + a)) *
            (0.35 + 0.65 * v)
        p.push(...spot(side, a + (b - a) * u, y1 + (y0 - y1) * v - 0.008 * Math.sin(5 * u + a) * v, out))
        uv.push(...place(name, l + (1 - l - r) * u, t + (1 - t - s) * v))
      }
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const q = k + j * (n + 1) + i
        index.push(q, q + n + 1, q + n + 2, q, q + n + 2, q + 1)
      }
  }
  // West wall: a vase at each end, tiles beside them, and the figures of the middle.
  const centre = -5.43
  for (const [a, b] of [
    [0.57, -0.98],
    [-9.88, -11.44],
  ])
    hang('west', 'vase', a, b, 4.62, 6.94, 0.012, [0.004, 0.012, 0, 0])
  hang('west', 'fellah', -7.113, -8.42, 4.62, 6.94)
  hang('west', 'robe', -4.72, -5.173, 4.62, 6.733, 0.012, [0.09, 0.02, 0.05, 0.01])
  for (const [a, b] of [
    [-8.753, -9.54],
    [2 * centre + 9.54, 2 * centre + 8.753],
  ])
    hang('west', 'tiles', a, b, 4.627, 6.333, 0.012, [0, 0.03, 0, 0])
  for (const c of [-8.585, -9.715, -11.6, 2 * centre + 8.585, 2 * centre + 9.715, 0.76])
    hang('west', 'check', c + 0.14, c - 0.14, 6.35, 6.95, 0.013)
  // Front wall, whose left end the visitor sees over the first aisle.
  hang('south', 'jar', 83.11, 80.99, 4.62, 6.85, 0.012, [0, 0.012, 0, 0])
  hang('south', 'jar', 78.87, 80.99, 4.62, 6.85, 0.012, [0, 0.012, 0, 0])
  const side: Record<'south' | 'north' | 'east', number[]> = {
    south: [76.25, 83.97, 91.8, 97.5],
    north: [77.6, 81.4, 88.14, 94.9, 98.4],
    east: [-10.2, -5.38, -0.6],
  }
  for (const [wall, places] of Object.entries(side) as ['south' | 'north' | 'east', number[]][])
    for (const c of places) {
      // Face the wall: right is east on the north side, west on the front, south on the east.
      const s = wall === 'south' ? -1 : 1
      hang(wall, 'tiles', c - s * 0.39, c + s * 0.39, 4.627, 6.333, 0.012, [0, 0.03, 0, 0])
      for (const e of both)
        if (Math.abs(c + e * 0.55 - x0) > 0.3)
          hang(wall, 'check', c + e * 0.55 - s * 0.14, c + e * 0.55 + s * 0.14, 6.35, 6.95, 0.013)
    }
  // Rugs and hangings below the ledge.
  drape('west', 'rug-arrows', -6.75, -8.57, 1.17, 4.1, [0.012, 0.012, 0.01, 0.012])
  drape('west', 'rug-peaks', -9.02, -10.84, 1.38, 4.1, [0.02, 0.02, 0.02, 0.02])
  drape('west', 'cloth-stars', 0.08, -1.45, 0.64, 4.12, [0.035, 0.12, 0.02, 0.02], 0.028)
  drape('west', 'cloth-stripes', 0.46, 0.09, 0.68, 3.4, [0.03, 0.03, 0.03, 0.02])
  drape('west', 'rug-blue', -4.24, -5.81, 2.9, 4.0)
  drape('south', 'rug-white', 82.78, 82.04, 2.56, 4.08, [0.05, 0.15, 0.02, 0.01])
  drape('south', 'rug-bands', 81.62, 80.66, 2.6, 4.08, [0.08, 0.01, 0.01, 0.01])
  drape('south', 'cloth-pale', 82.82, 81.8, 0.78, 2.29, [0.08, 0.08, 0.03, 0.03], 0.02)
  // The same weaves along the walls that no photograph shows from in front. In the
  // plate the north wall is hung with cloths from end to end, seen from the side.
  for (const [x, name, w, y0, y1] of [
    [80.4, 'rug-peaks', 1.8, 1.4, 4.08],
    [83, 'rug-white', 0.8, 2.2, 4.08],
    [85.6, 'rug-arrows', 1.8, 1.17, 4.08],
    [90.4, 'rug-bands', 1.6, 1.6, 4.08],
    [93.2, 'cloth-pale', 1.4, 1.7, 3.9],
    [96.6, 'rug-arrows', 1.8, 1.17, 4.08],
  ] as const)
    drape('north', name, x - w / 2, x + w / 2, y0, y1, [0.06, 0.06, 0.02, 0.02])
  for (const [z, name, w, y0, y1] of [
    [-9.4, 'rug-peaks', 1.8, 1.4, 4.08],
    [-5.4, 'rug-arrows', 1.8, 1.17, 4.08],
    [-1.6, 'rug-bands', 1.6, 1.6, 4.08],
  ] as const)
    drape('east', name, z - w / 2, z + w / 2, y0, y1, [0.06, 0.06, 0.02, 0.02])
  for (const [x, name, w, y0, y1] of [
    [84.2, 'rug-peaks', 1.6, 1.7, 4.08],
    [93.4, 'rug-white', 0.8, 2.2, 4.08],
    [95.6, 'cloth-pale', 1.4, 1.7, 3.9],
    [98.2, 'rug-bands', 1.6, 1.6, 4.08],
  ] as const)
    drape('south', name, x + w / 2, x - w / 2, y0, y1, [0.06, 0.06, 0.02, 0.02])
  // The orange cloth in the showcase.
  quad(
    'cloth-orange',
    [
      [77.6, 1.3, -4.2],
      [77.6, 1.3, -4.95],
      [77.6, 2.84, -4.95],
      [77.6, 2.84, -4.2],
    ],
    [0, 0.03, 0.01, 0.01],
  )
  // Rugs that lie along the platform.
  for (const [a, b, name] of [
    [-7.3, -9.0, 'rug-bands'],
    [-9.2, -11.1, 'rug-white'],
    [-1.7, -3.4, 'rug-bands'],
  ] as const)
    quad(
      name,
      [
        [78.2, platform.y + 0.012, a],
        [78.2, platform.y + 0.012, b],
        [77.2, platform.y + 0.012, b],
        [77.2, platform.y + 0.012, a],
      ],
      [0.1, 0.1, 0.03, 0.03],
    )
  // Carpets tied round the two piers beside the north aisle: a fall to the floor
  // and a thick fold over it.
  for (const [i, x] of piers.x.entries()) {
    const z = piers.z[0]
    const shell = (
      name: Name,
      y0: number,
      y1: number,
      grow: (v: number) => number,
      cut: readonly number[],
    ) => {
      for (let s = 0; s < 4; s++) {
        const a = (s * Math.PI) / 2,
          [m, n] = [8, 8]
        const k = p.length / 3
        for (let j = 0; j <= m; j++)
          for (let q = 0; q <= n; q++) {
            const [u, v] = [q / n, j / m]
            // A square with rounded corners, the same from both of its sides.
            const r = piers.half + grow(v),
              side = (2 * u - 1) * r,
              core = r - 0.06
            const [dx, dy] = [Math.sign(side) * Math.max(0, Math.abs(side) - core), 0.06]
            const far = Math.hypot(dx, dy)
            const [along, out] = [
              Math.max(-core, Math.min(core, side)) + (0.06 * dx) / far,
              core + (0.06 * dy) / far,
            ]
            p.push(
              x + Math.cos(a) * out + Math.sin(a) * along,
              y1 + (y0 - y1) * v,
              z + Math.sin(a) * out - Math.cos(a) * along,
            )
            uv.push(
              ...place(name, cut[0] + (1 - cut[0] - cut[1]) * u, cut[2] + (1 - cut[2] - cut[3]) * v),
            )
          }
        for (let j = 0; j < m; j++)
          for (let q = 0; q < n; q++) {
            const c = k + j * (n + 1) + q
            index.push(c, c + n + 1, c + n + 2, c, c + n + 2, c + 1)
          }
      }
    }
    shell(
      'wrap',
      floor + 0.01,
      1.74,
      (v) => 0.03 + 0.012 * Math.sin(3 * v + i),
      [0.02, 0.02, 0.01, 0.01],
    )
    shell(
      'wrap-fold',
      1.68,
      2.02,
      (v) => 0.03 + 0.05 * Math.sin(Math.PI * Math.min(1, 0.12 + 0.95 * v)) ** 0.7,
      [0.02, 0.18, 0.02, 0.04],
    )
  }
  // The stepped stand: whole tiles on its face to the visitor.
  const face = 89.424,
    tile = 0.2
  for (const [a, b, y] of [
    [-8.52, -8.62, 0.49],
    [-8.62, -8.72, 0.62],
    [-8.72, -8.97, 0.88],
  ])
    for (let y0 = floor + 0.02; y0 < y - 0.001; y0 += tile)
      for (let z = -8.52; z > -8.97; z -= tile) {
        const [l, r] = [Math.min(a, z), Math.max(b, z - tile)],
          top = Math.min(y, y0 + tile)
        if (l - r < 0.004) continue
        quad(
          'stand',
          [
            [face, y0, l],
            [face, y0, r],
            [face, top, r],
            [face, top, l],
          ],
          [(z - l) / tile, 1 - (z - r) / tile, 1 - (top - y0) / tile, 0],
        )
      }
  // The lantern, seen from below and through its open top. Lamps stand inside it.
  paper('algerie-hall', p, uv, index, { tone: 0x6a5c4c })
  p = []
  uv = []
  index = []
  const tri = ({ at, from }: Facet) => {
    const corners = [
      [4 / 320, 4 / 280],
      [316 / 320, 4 / 280],
      [160 / 320, 276 / 280],
    ]
    for (const back of [false, true]) {
      const k = p.length / 3
      p.push(...at.flat())
      for (const [u, v] of corners) uv.push(...place(from, u, v))
      back ? index.push(k, k + 1, k + 2) : index.push(k, k + 2, k + 1)
    }
  }
  facets().forEach(tri)
  for (let k = 0; k < 8; k++) {
    const at = (i: number, y: number): XYZ => [
      lamp.x + lamp.r * Math.sin(lamp.turn + (i * Math.PI) / 4),
      y,
      lamp.z + lamp.r * Math.cos(lamp.turn + (i * Math.PI) / 4),
    ]
    quad(
      'band',
      [at(k, lamp.foot), at(k + 1, lamp.foot), at(k + 1, lamp.top), at(k, lamp.top)],
      [0, 0, 0.02, 0.05],
    )
    quad(
      'band',
      [at(k + 1, lamp.foot), at(k, lamp.foot), at(k, lamp.top), at(k + 1, lamp.top)],
      [0, 0, 0.02, 0.05],
    )
  }
  paper('algerie-hall', p, uv, index, { tone: 0x9a8c7c, lit: 0.11 })
}
