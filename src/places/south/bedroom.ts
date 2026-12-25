// Bedroom of the Hôtel du Collectionneur, north-east corner, open to the passage from
// the avenue. Solved from plate 29 of Ruhlmann's album (camera to about 3 px, scale
// from the plan of 1926); plate 34 shows the window with the dressing table, plate 51
// the opening. La Construction moderne of 3 January 1926 names the stuffs: grey-blue
// panelling round ivory damask, a grey-blue ceiling, a pale pink carpet crossed in
// grey-blue, a fur over a bed of amboyna, the commode in Macassar ebony and ivory.
// x runs east from the wall with the commode, z south from the wall behind the bed,
// y up from the floor.
import * as T from 'three'
import { both, group } from '../../kit/kit.ts'
import { paintedForm, painting, paper } from '../../kit/paintings.ts'
import { clamp, ease, fuse, painted, sheet, slab, turned, type V3 } from '../../kit/southKit.ts'
import { named, put } from './grandSalon.ts'
import { hide } from './hide.ts'
import { bedroom } from './hotelSites.ts'
import { cloud, mix, shade } from './plumet.ts'
import { ebony, leg, pad, plank, polished } from './salonFurniture.ts'

const { w: W, d: D, high, frieze, dado, mouth, window: light } = bedroom
const ivory = 0xd9cfb6,
  silver = 0xb9b7ae,
  gilt = 0x8f7844,
  blue = 0x9aa3a8
type Paint = (x: number, y: number, z: number) => number
type Point = [number, number]
const indoors = (...parts: T.BufferGeometry[]) => named('indoors', fuse(...parts))
const wood: Paint = (x, y, z) => shade(blue, 0.96 + 0.05 * cloud((x + z) * 1.9, y * 1.9))
// Amboyna: a red-gold burr, all small eyes and swirls.
const amboyna: Paint = (x, y, z) =>
  mix(
    0x210e07,
    0x5a2f18,
    clamp(
      0.36 + 0.45 * cloud((x + z) * 11, y * 11 + (x - z) * 4) + 0.4 * cloud((x - z) * 48, (y + x) * 44),
    ),
  )

// ------------------------------------------------------------------- the walls
// A wall from p to q in plan, seen from the room with p on the left.
const wall = (p: Point, q: Point, y: number, Y: number, tone: Paint | number, off = 0) => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1])
  const [a, b] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]
  return sheet(
    Math.max(1, Math.round(l / 0.2)),
    Math.max(1, Math.round((Y - y) / 0.2)),
    (u, v) => [p[0] + a * l * u - b * off, y + (Y - y) * v, p[1] + b * l * u + a * off],
    tone,
  )
}
// A strip with a section drawn as [out, y], run along a wall.
const run = (p: Point, q: Point, section: Point[], tone: Paint | number) =>
  fuse(
    ...section.slice(1).map(([o, y], i) => {
      const [O, Y] = section[i]
      const l = Math.hypot(q[0] - p[0], q[1] - p[1])
      const [a, b] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]
      return sheet(
        Math.max(1, Math.round(l / 0.4)),
        1,
        (u, v) => {
          const off = O + (o - O) * v
          return [p[0] + a * l * u - b * off, Y + (y - Y) * v, p[1] + b * l * u + a * off]
        },
        tone,
      )
    }),
  )
// Damask on the wall from p to q, framed by a slim moulding. Every panel takes up the
// repeat where its own wall shows it in the plate.
const repeat = { w: 0.621, h: 1.076 }
function damask(p: Point, q: Point, y: number, Y: number, [s0, y0]: Point) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1])
  const [a, b] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]
  const off = 0.006
  const at = (s: number, h: number): V3 => [p[0] + a * s - b * off, h, p[1] + b * s + a * off]
  const uv = (s: number, h: number) => [(s - s0) / repeat.w, (h - y0) / repeat.h]
  const corners: Point[] = [
    [0, y],
    [l, y],
    [l, Y],
    [0, Y],
  ]
  paper(
    'house-damask',
    corners.flatMap(([s, h]) => at(s, h)),
    corners.flatMap(([s, h]) => uv(s, h)),
    [0, 1, 2, 0, 2, 3],
    { tone: 0xc8c1ae },
  )
}
function frame(p: Point, q: Point, y: number, Y: number) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1])
  const [a, b] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]
  const bead: Point[] = [
    [-0.022, 0],
    [-0.016, 0.014],
    [-0.004, 0.018],
    [0.004, 0.012],
    [0.01, 0.004],
    [0.022, 0],
  ]
  const at = (s: number, h: number, o: number): V3 => [p[0] + a * s - b * o, h, p[1] + b * s + a * o]
  const side = (from: Point, to: Point) => {
    const n = Math.hypot(to[0] - from[0], to[1] - from[1])
    const [c, d] = [(to[0] - from[0]) / n, (to[1] - from[1]) / n]
    return sheet(
      1,
      5,
      (u, v) => {
        const [w, o] = bead[Math.round(v * 5)]
        return at(from[0] + c * n * u - d * w, from[1] + d * n * u + c * w, o)
      },
      wood,
    )
  }
  return fuse(side([0, y], [l, y]), side([l, y], [l, Y]), side([l, Y], [0, Y]), side([0, Y], [0, y]))
}
const [m0, m1] = mouth.at
const [near, far] = [light.at - light.half, light.at + light.half]
// Runs of wall round the room, each with p on the left as seen from inside.
const runs: [Point, Point][] = [
  [
    [0, D],
    [0, 0],
  ],
  [
    [0, 0],
    [W, 0],
  ],
  [
    [W, 0],
    [W, near],
  ],
  [
    [W, far],
    [W, D],
  ],
  [
    [W, D],
    [m1, D],
  ],
  [
    [m0, D],
    [0, D],
  ],
]
// The damask on them: start and end along the run.
const panels: [number, number, number, Point][] = [
  [0, 0.1, D - 0.15, [D - 0.577 - 1.202 + 0.6 - repeat.w / 2, 1.424 + repeat.h / 2]],
  [1, 0.62, 3.61, [0.6, 1.424]],
  [2, 0.12, near - 0.1, [0.1, 1.424]],
  [3, 0.1, D - far - 0.12, [0.1, 1.424]],
  [4, 0.08, W - m1 - 0.12, [0.1, 1.424]],
  [5, 0.12, m0 - 0.08, [0.1, 1.424]],
]
function boards() {
  const parts: T.BufferGeometry[] = []
  const along = ([p, q]: [Point, Point], s: number): Point => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1])
    return [p[0] + ((q[0] - p[0]) / l) * s, p[1] + ((q[1] - p[1]) / l) * s]
  }
  for (const [p, q] of runs) {
    parts.push(
      wall(p, q, 0, high, wood),
      // Skirting and the dado's rail.
      run(
        p,
        q,
        [
          [0.034, 0],
          [0.034, 0.075],
          [0.022, 0.09],
          [0.012, 0.1],
          [0.012, dado - 0.05],
          [0.026, dado - 0.035],
          [0.03, dado - 0.012],
          [0.018, dado],
          [0, dado],
        ],
        wood,
      ),
    )
  }
  for (const [i, a, b] of panels)
    parts.push(frame(along(runs[i], a), along(runs[i], b), dado + 0.05, frieze - 0.06))
  // Cornice right round, above the window and the opening too.
  const round: Point[] = [
    [0, D],
    [0, 0],
    [W, 0],
    [W, D],
    [0, D],
  ]
  for (let i = 0; i < 4; i++) {
    const [p, q] = [round[i], round[i + 1]]
    parts.push(
      run(
        p,
        q,
        [
          [0.004, frieze],
          [0.03, frieze + 0.012],
          [0.03, frieze + 0.03],
          [0.05, frieze + 0.045],
          [0.06, frieze + 0.13],
          [0.09, frieze + 0.145],
          [0.13, high - 0.012],
          [0.15, high],
        ],
        wood,
      ),
    )
    // Small blocks set under it, a hand apart.
    const l = Math.hypot(q[0] - p[0], q[1] - p[1])
    const [a, b] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]
    const n = Math.round(l / 0.09)
    for (let k = 1; k < n; k++) {
      const s = (k * l) / n
      parts.push(
        slab(
          p[0] + a * s - b * 0.068,
          frieze + 0.06,
          p[1] + b * s + a * 0.068,
          Math.abs(a) > 0.5 ? 0.05 : 0.022,
          0.055,
          Math.abs(a) > 0.5 ? 0.022 : 0.05,
          shade(blue, 0.97),
        ),
      )
    }
  }
  // Round the window and over the opening.
  parts.push(
    wall([W, near], [W, far], 0, light.sill, wood),
    wall([W, near], [W, far], light.top, high, wood),
    wall([W, near], [W + 0.14, near], light.sill, light.top, wood),
    wall([W + 0.14, far], [W, far], light.sill, light.top, wood),
    wall([m1, D], [m0, D], mouth.high, high, wood),
    // Jambs and lintel of the opening, white like the passage.
    wall([m0, D + 0.24], [m0, D], 0, mouth.high, 0xe6e2d8),
    wall([m1, D], [m1, D + 0.24], 0, mouth.high, 0xe6e2d8),
    sheet(1, 1, (u, v) => [m0 + (m1 - m0) * u, mouth.high, D + 0.24 * v], 0xe6e2d8),
    ...both.map((s) =>
      slab(s > 0 ? m0 - 0.03 : m1 + 0.03, 0, D - 0.012, 0.06, mouth.high + 0.06, 0.024, 0xe6e2d8),
    ),
    slab((m0 + m1) / 2, mouth.high, D - 0.012, m1 - m0, 0.06, 0.024, 0xe6e2d8),
    sheet(
      12,
      14,
      (u, v) => [W * u, high, D * v],
      (x, _y, z) => shade(0xaab1b4, 0.97 + 0.04 * cloud(x, z)),
    ),
  )
  return indoors(...parts)
}
const floor = () =>
  indoors(
    sheet(
      70,
      80,
      (u, v) => [W * u, 0.001, (D + 0.26) * (1 - v)],
      (x, _y, z) => {
        const joint = Math.min(Math.abs(((x + 0.3) % 1) - 0.5), Math.abs(((z + 0.1) % 1) - 0.5))
        return shade(0xa79f90, (joint < 0.02 ? 0.9 : 0.97) + 0.06 * cloud(x * 3, z * 3))
      },
    ),
  )

// ------------------------------------------------------------------ the window
// Two nets that cross at the top and are held to either side.
const nets = () =>
  named(
    'lit high net',
    fuse(
      ...both.map((s) =>
        sheet(
          70,
          40,
          (u, v) => {
            const y = 0.03 + (light.top + 0.12) * v
            // The hem runs from the far top corner to this side at the sill of the table.
            const cross = s * light.half * (1.02 - 1.9 * ease(0.9, light.top + 0.2, y))
            const x = s * light.half * 1.06 * (1 - u) + cross * u
            return [
              x,
              y,
              0.02 * s +
                0.02 * cloud(u * 9, y * 0.7) +
                0.005 * Math.sin(u * 40 + 6 * cloud(u * 5, y * 0.6)),
            ]
          },
          (_x, y, z) =>
            shade(
              0xaaa69b,
              (0.62 + 0.3 * ease(light.sill - 0.4, light.sill + 0.1, y)) * (0.86 + 5 * (z - 0.02 * s)),
            ),
          s > 0,
        ),
      ),
      sheet(
        20,
        12,
        (u, v) => [light.half * 1.06 * (2 * u - 1), 0.03 + (light.top + 0.12) * v, -0.04],
        (x, y) =>
          shade(
            0xaaa69b,
            (0.55 + 0.35 * ease(light.sill - 0.4, light.sill + 0.1, y)) *
              (0.96 + 0.05 * cloud(x * 9, y)),
          ),
      ),
    ),
  )
// Dark curtains, tied low, on a rod with silver ends.
function drapes() {
  const top = light.top + 0.2
  return indoors(
    ...both.map((s) =>
      sheet(
        90,
        44,
        (u, v) => {
          const y = 0.01 + (top - 0.02) * v
          const inner = light.half * (0.96 - 0.1 * ease(0.75, 0.2, y) * ease(0, 0.2, y))
          const x = inner + (light.half + 0.42 - inner) * u
          const fold = Math.sin(u * 6 * Math.PI * 2 + 1.4 * cloud(u * 6, y * 0.5))
          return [s * x, y, 0.075 + 0.028 * fold]
        },
        (x, y, z) => shade(0x4b525c, 0.62 + 5 * (z - 0.04) + 0.2 * cloud(x * 30, y * 3)),
        s < 0,
      ),
    ),
    slab(0, top, 0.08, 2 * light.half + 1, 0.022, 0.022, 0x3a3a3c),
  )
}

// ------------------------------------------------------------------- furniture
// Bed: a low bowed block on a plinth, its foot rolled over, before a long panel
// that carries the round night tables.
const bed = { x: 2.12, w: 1.62, z: 1.9 }
function bedForm() {
  const h = 0.62
  const { w, z } = bed
  const parts = [
    plank(0, 0, z / 2 + 0.06, w + 0.3, 0.1, z - 0.02, amboyna, true),
    // The panel behind, its middle forward of the wings.
    plank(0, 0.1, 0.12, 1.79, 1.05, 0.14, amboyna, true),
    ...both.map((s) => plank(s * 1.165, 0.1, 0.06, 0.545, 1.03, 0.06, amboyna, true)),
    ...both.map((s) => plank(s * (w / 2 - 0.02), 0.1, z / 2, 0.04, 0.42, z - 0.3, amboyna, true)),
  ]
  // Foot: a board that swells outward and rolls back at the top.
  const section: Point[] = []
  for (let i = 0; i <= 26; i++) {
    const t = i / 26
    section.push([z - 0.1 + 0.07 * Math.sin(t * Math.PI * 0.9), 0.1 + (h - 0.15) * t])
  }
  const [zt, yt] = section.at(-1)!
  for (let i = 1; i <= 20; i++) {
    const g = (i / 20) * Math.PI * 1.25
    section.push([zt - 0.05 + 0.05 * Math.cos(g), yt + 0.05 * Math.sin(g)])
  }
  parts.push(
    sheet(
      90,
      section.length - 1,
      (u, v) => {
        const [q, y] = section[Math.round(v * (section.length - 1))]
        const t = 2 * u - 1
        return [(t * w) / 2, y, q - 0.05 * Math.abs(t) ** 5]
      },
      amboyna,
    ),
    sheet(2, 2, (u, v) => [(u - 0.5) * w, 0.1 + (h - 0.15) * v, z - 0.14], amboyna, true),
  )
  return polished(...parts)
}
// The fur: long dark hair in drifts, over the mattress and down both sides.
function fur() {
  const { w, z } = bed
  const [nu, nv] = [150, 130]
  const half = w / 2 + 0.035
  const girth = 2 * half + 0.6
  // The hair, and the lining one sees where it hangs past the mattress.
  const layer = (lining: boolean) =>
    sheet(
      nu,
      nv,
      (u, v) => {
        const s = (u - 0.5) * girth
        const q = 0.22 + (z - 0.36) * v
        const over = Math.max(0, Math.abs(s) - half)
        const soft = 0.05
        const drop = over > 0 ? Math.min(over, 0.3) : 0
        const x = Math.sign(s) * Math.min(Math.abs(s), half + soft * (1 - Math.exp(-over / soft)))
        const tuft = 0.012 * cloud(s * 26, q * 9) + 0.006 * cloud(s * 90, q * 30)
        const crown = 0.05 * Math.cos((clamp(Math.abs(s) / half) * Math.PI) / 2) ** 0.6
        const under = lining ? 0.006 : 0
        return [x + (over ? Math.sign(s) * (tuft - under) : 0), 0.63 + crown - drop + tuft - under, q]
      },
      (x, y, zz) =>
        lining
          ? 0x2a211a
          : mix(
              0x1b1410,
              0x5a4635,
              clamp(0.2 + 0.5 * cloud(x * 70 + 3 * y, zz * 13) + 0.35 * cloud(x * 14, zz * 5 + y * 9)),
            ),
      !lining,
    )
  return indoors(layer(false), layer(true))
}
const night = () =>
  polished(
    turned(
      [
        [0.235, 0.08],
        [0.235, 0.12],
        [0.225, 0.125],
        [0.225, 0.42],
        [0.232, 0.425],
        [0.232, 0.44],
        [0.225, 0.445],
        [0.225, 0.8],
        [0.24, 0.805],
        [0.24, 0.825],
        [0, 0.825],
      ],
      48,
      amboyna,
    ),
  )
const nightTrim = () =>
  named(
    'cast silver',
    fuse(
      turned(
        [
          [0.241, 0.812],
          [0.2425, 0.815],
          [0.241, 0.818],
        ],
        48,
        silver,
      ),
      ...[0.62, 0.3].map((y) =>
        painted(new T.SphereGeometry(0.012, 12, 8).translate(0, y, 0.234), silver),
      ),
    ),
  )
// Half a shallow alabaster dish, softly ribbed and lit from its root, on a dark bracket.
const fan = () =>
  named(
    'lit alabaster',
    sheet(
      110,
      22,
      (u, v) => {
        const g = (u - 0.5) * Math.PI * 0.97
        const rib = Math.abs(Math.sin(u * 9 * Math.PI))
        const t = 0.2 + 0.8 * v
        const out = 0.03 + 0.1 * Math.sin(Math.PI * (0.12 + 0.74 * v)) + 0.006 * rib * v
        return [0.337 * t * Math.sin(g), (0.318 + 0.005 * rib) * t * Math.cos(g), out]
      },
      (x, y) => {
        const t = Math.hypot(x / 0.337, y / 0.32),
          g = Math.atan2(x / 0.337, y / 0.32) / Math.PI / 0.97 + 0.5
        // The bulb shows through half way out; ribs and the root stay darker.
        return shade(
          0xc4b590,
          0.5 +
            0.42 * Math.exp(-(((t - 0.58) / 0.27) ** 2)) +
            0.07 * Math.abs(Math.sin(g * 9 * Math.PI)) * t +
            0.12 * (cloud(x * 9, y * 9) - 0.5),
        )
      },
    ),
  )
const fanBase = () =>
  named(
    'cast bronze',
    fuse(
      painted(new T.CylinderGeometry(0.055, 0.07, 0.12, 24).translate(0, 0, 0.06), 0x3f3423),
      slab(0, -0.12, 0.03, 0.1, 0.07, 0.05, gilt),
    ),
  )

// Commode in Macassar ebony, crossed by a net of ivory threads.
const chest = { z: 3.255, l: 1.73, d: 0.42, foot: 0.42, high: 1.03 }
function commode() {
  const { l, d, foot, high: h } = chest
  const bow = (t: number) => d - 0.03 + 0.03 * (1 - Math.abs(t) ** 4)
  const parts = [
    sheet(
      160,
      10,
      (u, v) => [(u - 0.5) * (l - 0.09), foot + (h - 0.035 - foot) * v, bow(2 * u - 1)],
      ebony,
    ),
    sheet(60, 1, (u, v) => [(0.5 - u) * l, foot, v * bow(1 - 2 * u)], ebony, true),
    ...both.map((s) => plank(s * (l / 2 - 0.045), foot, d / 2, 0.03, h - 0.035 - foot, d - 0.02, ebony)),
    plank(0, h - 0.035, d / 2, l + 0.02, 0.035, d + 0.03, ebony),
  ]
  // Spindle legs run up the corners; two shorter ones stand behind the middle.
  for (const s of both)
    parts.push(...leg(s * (l / 2 - 0.03), d - 0.045, 0.96, 0.075, 0.03, ebony, [0, 0], 0, 0, 0.6))
  for (const s of both) parts.push(...leg(s * (l / 2 - 0.05), 0.06, 0.45, 0.08, 0.035, ebony, [0, 0], 0))
  return polished(...parts)
}
function commodeIvory() {
  const { l, d, foot, high: h } = chest
  const bow = (x: number) => d - 0.03 + 0.03 * (1 - Math.abs((2 * x) / (l - 0.09)) ** 4) + 0.0012
  const [y, Y] = [foot + 0.055, h - 0.075]
  const parts: T.BufferGeometry[] = []
  const thread = (x: number, h0: number, X: number, h1: number) => {
    const n = Math.max(2, Math.round(Math.hypot(X - x, h1 - h0) / 0.06))
    const long = Math.hypot(X - x, h1 - h0)
    const [c, s] = [(X - x) / long, (h1 - h0) / long]
    parts.push(
      sheet(
        n,
        1,
        (u, v) => {
          const px = x + (X - x) * u - s * (v - 0.5) * 0.0024
          return [px, h0 + (h1 - h0) * u + c * (v - 0.5) * 0.0024, bow(px)]
        },
        ivory,
        X < x,
      ),
    )
  }
  // Fields: a narrow one at either end and the broad pair of doors, each with its net.
  const cell = 0.105,
    tall = (Y - y) / 2
  for (const [a, b] of [
    [-l / 2 + 0.09, -l / 2 + 0.3],
    [-l / 2 + 0.35, l / 2 - 0.35],
    [l / 2 - 0.3, l / 2 - 0.09],
  ]) {
    const n = Math.round((b - a) / cell),
      w = (b - a) / n
    thread(a, y, b, y)
    thread(a, Y, b, Y)
    thread(a, y, a, Y)
    thread(b, y, b, Y)
    for (let i = -4; i <= n; i++)
      for (const up of [true, false]) {
        // A line climbs one half of the height for each cell it crosses.
        const s0 = Math.max(0, i),
          s1 = Math.min(n, i + 2)
        if (s1 <= s0) continue
        const at = (k: number) => (up ? y + (k - i) * tall : Y - (k - i) * tall)
        thread(a + s0 * w, at(s0), a + s1 * w, at(s1))
      }
  }
  // Rings of the drawers, ivory knobs, the line under the top and along the legs.
  for (const s of both)
    for (const x of [l / 2 - 0.195, l / 2 - 0.47])
      for (const q of [Y - 0.13, y + 0.13])
        for (const [r, o] of [
          [1, 0.004],
          [0.72, 0.007],
        ]) {
          const g = new T.TorusGeometry(0.034 * r, 0.0042, 8, 32)
            .scale(0.62, 1.25, 1)
            .translate(s * x, q, bow(x) + o)
          parts.push(painted(g, 0xc9c2ae))
        }
  for (const q of [Y - 0.13, y + 0.13])
    parts.push(painted(new T.SphereGeometry(0.008, 10, 8).translate(0, q, bow(0) + 0.003), ivory))
  parts.push(
    slab(0, h - 0.043, d / 2 + 0.002, l + 0.008, 0.007, d + 0.016, ivory),
    ...both.map((s) =>
      sheet(
        4,
        12,
        (u, v) => {
          const t = v
          const wide = 0.011 * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, 0.25 + t)))
          return [
            s * (l / 2 - 0.03) + (u - 0.5) * wide,
            0.015 + 0.78 * t,
            d - 0.045 + (0.015 + 0.0225 * t ** 0.6) * 1.12 + 0.004,
          ]
        },
        ivory,
      ),
    ),
  )
  return indoors(...parts)
}
// Oval glass in a dark frame, hung from the cornice by two cords that end in tassels.
const oval = { ry: 0.49, rx: 0.335 }
const mirrorFrame = () => {
  const ring = new T.TorusGeometry(1, 0.045, 10, 90).scale(oval.rx, oval.ry, 0.4).translate(0, 0, 0.02)
  ring.deleteAttribute('uv')
  return polished(painted(ring, ebony))
}
const mirrorGlass = () =>
  named(
    'glazed lacquer',
    painted(new T.CircleGeometry(1, 64).scale(oval.rx, oval.ry, 1).translate(0, 0, 0.018), 0x2e3234),
  )
const mirrorCords = () =>
  indoors(
    ...both.flatMap((s) => [
      painted(
        new T.CylinderGeometry(0.006, 0.006, frieze - 1.35, 8).translate(
          s * 0.33,
          (frieze - 1.35) / 2 - 0.4,
          0.045,
        ),
        0x2f3238,
      ),
      turned(
        [
          [0.03, 0],
          [0.026, 0.14],
          [0.014, 0.17],
          [0.024, 0.2],
          [0.02, 0.23],
          [0.005, 0.25],
        ],
        18,
        (x, y, z) => shade(0x2f3238, 0.8 + 0.4 * Math.abs(Math.sin(Math.atan2(x, z) * 9 + y))),
      ).translate(s * 0.33, -0.63, 0.045),
    ]),
  )
// Wall light: two little pleated shades on one gilt bracket.
const sconce = () =>
  named(
    'lit pleats',
    fuse(
      ...both.map((s) =>
        sheet(
          72,
          2,
          (u, v) => {
            const g = u * Math.PI * 2,
              r = 0.052 + 0.0025 * Math.cos(g * 24)
            return [s * 0.052 + r * Math.sin(g), 0.1 * v, 0.085 + r * Math.cos(g)]
          },
          (x, y, z) =>
            shade(
              0xb3a078,
              0.9 + 0.08 * Math.cos(Math.atan2(x - s * 0.052, z - 0.085) * 24) + 0.4 * (y - 0.05),
            ),
        ),
      ),
    ),
  )
const sconceArm = () =>
  named(
    'cast gilt',
    fuse(
      ...both.flatMap((s) => [
        painted(
          new T.CylinderGeometry(0.057, 0.057, 0.014, 28).translate(s * 0.052, -0.006, 0.085),
          0x3f3423,
        ),
        painted(
          new T.CylinderGeometry(0.012, 0.006, 0.09, 12).translate(s * 0.045, -0.055, 0.085),
          gilt,
        ),
        slab(s * 0.03, -0.11, 0.06, 0.035, 0.012, 0.05, gilt),
      ]),
      painted(new T.SphereGeometry(0.03, 18, 12).scale(0.8, 2.1, 0.8).translate(0, -0.14, 0.022), gilt),
    ),
  )

// Pale velvet with a long nap, brushed this way and that.
const plush: Paint = (x, y, z) => {
  const [p, q] = [x + z, y + 0.35 * (x - z)]
  // Hands and brushes leave broad patches with finer strokes inside them.
  const patch = cloud(p * 8 + 2 * cloud(q * 5, p * 3), q * 9 + (x - z) * 4) - 0.5
  const stroke = cloud(p * 40, q * 11 + x * 9) - 0.5
  return mix(0x8a8478, 0xd2ccbd, clamp(0.55 + 1.7 * patch + 0.7 * stroke))
}
const stuffed = (at: V3, size: V3, r: number, puff: V3) =>
  painted(pad(at, size, r, puff, undefined, plush, size.map((l) => Math.ceil(l / 0.018)) as V3), plush)
// Armchair: a back that rolls over, sides cut like a plough, thin ebony posts.
// Local +z is forward.
function bergere() {
  put('bed bergere', () => {
    const W2 = 0.33
    // Sides cut like a plough: a grid between the curves of the arm and of the keel.
    const curve = (p: Point[], z: number) => {
      const i = Math.min(
        p.length - 1,
        Math.max(
          1,
          p.findIndex(([q]) => q >= z - 1e-6),
        ),
      )
      const [[a, h], [b, k]] = [p[i - 1], p[i]]
      return h + (k - h) * clamp((z - a) / (b - a))
    }
    const rail: Point[] = [
      [-0.42, 0.7],
      [-0.4, 0.78],
      [-0.1, 0.665],
      [0.36, 0.6],
    ]
    const keel: Point[] = [
      [-0.42, 0.6],
      [-0.4, 0.44],
      [-0.36, 0.33],
      [-0.29, 0.23],
      [-0.2, 0.145],
      [-0.08, 0.09],
      [0.36, 0.08],
    ]
    const sides = both.map((s) => {
      const face = (out: number) =>
        sheet(
          44,
          34,
          (u, v) => {
            const z = -0.42 + 0.78 * u
            const [y, Y] = [curve(keel, z), curve(rail, z)]
            const rim = Math.min(v, 1 - v, u) * 12
            return [s * W2 + out * 0.034 * Math.sqrt(1 - (1 - clamp(rim)) ** 2), y + (Y - y) * v, z]
          },
          plush,
          out > 0,
        )
      return fuse(face(1), face(-1))
    })
    // Back: a thick cushion whose head turns over behind.
    const line: Point[] = []
    for (let i = 0; i <= 16; i++) line.push([-0.16 - 0.17 * (i / 16) ** 1.2, 0.42 + 0.42 * (i / 16)])
    for (let i = 1; i <= 18; i++) {
      const g = (i / 18) * Math.PI * 1.1
      line.push([-0.4 + 0.075 * Math.cos(g), 0.85 + 0.075 * Math.sin(g)])
    }
    line.push([-0.45, 0.6], [-0.38, 0.35], [-0.28, 0.2])
    const back = sheet(
      36,
      line.length - 1,
      (u, v) => {
        const [z, y] = line[Math.round(v * (line.length - 1))]
        const t = 2 * u - 1
        return [t * 0.31, y, z + (v < 0.5 ? 0.03 * (1 - t ** 4) : 0)]
      },
      plush,
    )
    const caps = both.map((s) => {
      const g = new T.ShapeGeometry(new T.Shape(line.map(([z, y]) => new T.Vector2(z, y))))
        .rotateY(-Math.PI / 2)
        .translate(s * 0.31, 0, 0)
      g.deleteAttribute('uv')
      const twin = g.clone()
      const k = twin.index!
      for (let i = 0; i < k.count; i += 3) {
        const a = k.getX(i)
        k.setX(i, k.getX(i + 1))
        k.setX(i + 1, a)
      }
      twin.computeVertexNormals()
      return fuse(painted(g, plush), painted(twin, plush))
    })
    return indoors(
      ...sides,
      back,
      ...caps,
      stuffed([0, 0.33, 0.1], [0.59, 0.2, 0.62], 0.05, [0.004, 0.035, 0.012]),
      stuffed([0, 0.17, 0.1], [0.58, 0.16, 0.54], 0.02, [0, 0, 0.01]),
    )
  })
  put('bed bergere wood', () =>
    polished(
      ...both.flatMap((s) => [
        plank(s * 0.33, 0.07, 0.385, 0.07, 0.545, 0.022, ebony),
        plank(s * 0.33, 0.612, 0.14, 0.066, 0.014, 0.5, ebony),
      ]),
      plank(0, 0.075, 0.37, 0.6, 0.03, 0.02, ebony),
    ),
  )
  put('bed feet', () => feet(0.32, 0.34, -0.12))
}
const feet = (x: number, z: number, z1: number) =>
  named(
    'cast silver',
    fuse(
      ...both.flatMap((s) =>
        [z, z1].map((q) =>
          turned(
            [
              [0.006, 0],
              [0.019, 0.012],
              [0.02, 0.03],
              [0.011, 0.05],
              [0.012, 0.075],
            ],
            14,
            silver,
          ).translate(s * x, 0, q),
        ),
      ),
    ),
  )
function pouf() {
  put('bed pouf', () => {
    const g = stuffed([0, 0.255, 0], [0.52, 0.29, 0.52], 0.045, [0.012, 0.045, 0.012])
    return indoors(g)
  })
  put('bed pouf wood', () => polished(plank(0, 0.075, 0, 0.5, 0.045, 0.5, ebony)))
  put('bed pouf feet', () => feet(0.225, 0.225, -0.225))
}
// Its lamp: a round pale vase under a gathered shade that ends in a thick ruche.
const vase = () =>
  indoors(
    turned(
      [
        [0.06, 0],
        [0.062, 0.012],
        [0.095, 0.05],
        [0.105, 0.1],
        [0.1, 0.14],
        [0.07, 0.18],
        [0.03, 0.2],
        [0.012, 0.21],
        [0.012, 0.4],
      ],
      40,
      (x, y, z) => shade(0xb9ae98, 0.93 + 0.12 * cloud((x + z) * 14, y * 14)),
    ),
  )
const gathered = () => {
  const fold = (g: number) => Math.cos(g * 62 + 2.6 * cloud(Math.cos(g) * 4, Math.sin(g) * 4))
  return named(
    'lit pleats',
    fuse(
      sheet(
        372,
        4,
        (u, v) => {
          const g = u * Math.PI * 2,
            r = 0.2 - 0.037 * v ** 1.25 + 0.0032 * fold(g)
          return [r * Math.sin(g), 0.245 + 0.31 * v, r * Math.cos(g)]
        },
        (x, y, z) => shade(0xb9a67c, 0.86 + 0.13 * fold(Math.atan2(x, z)) + 0.1 * ease(0.56, 0.3, y)),
      ),
      sheet(
        300,
        12,
        (u, v) => {
          const g = u * Math.PI * 2
          const tuft = cloud(g * 26, v * 5) - 0.5
          const r = 0.203 + 0.022 * Math.sin(v * Math.PI) ** 0.6 + 0.014 * tuft
          return [r * Math.sin(g), 0.17 + 0.082 * v + 0.004 * tuft, r * Math.cos(g)]
        },
        (x, y, z) =>
          shade(
            0xa39169,
            0.62 +
              0.5 *
                cloud(((Math.atan2(x, z) + Math.PI * 2) % (Math.PI * 2)) * 26, ((y - 0.17) / 0.082) * 5),
          ),
      ),
    ),
  )
}
// Low corner table under the pleated lamp.
const corner = () =>
  polished(
    plank(0, 0.52, 0, 0.62, 0.03, 0.44, ebony),
    plank(0, 0.12, 0, 0.56, 0.4, 0.38, ebony),
    plank(0, 0, 0, 0.5, 0.12, 0.32, () => 0x120d0a),
  )

// Dressing table: a leaf of ivory between two banks of drawers, on spindle legs, with
// a round glass that tips between two arms. Local +z faces the room.
function dressing() {
  const [w, d, h] = [1.02, 0.5, 0.76]
  const arch = (x: number) => h - 0.17 - 0.05 * (Math.abs(x) / 0.27) ** 2.2
  put('dressing table', () =>
    polished(
      plank(0, h - 0.018, 0, w, 0.018, d, ebony),
      ...both.map((s) => plank(s * (w / 2 - 0.13), h - 0.27, 0, 0.23, 0.252, d - 0.04, ebony)),
      // The apron between them is cut in a shallow arch.
      ...both.map((s) =>
        sheet(
          24,
          3,
          (u, v) => {
            const x = (u - 0.5) * 0.54 * s
            return [x, arch(x) + (h - 0.018 - arch(x)) * v, s * (d / 2 - 0.02)]
          },
          ebony,
        ),
      ),
      sheet(
        24,
        2,
        (u, v) => [(0.5 - u) * 0.54, arch((0.5 - u) * 0.54), (v - 0.5) * (d - 0.04)],
        ebony,
        false,
      ),
      ...both.flatMap((s) =>
        both.flatMap((q) =>
          leg(
            s * (w / 2 - 0.018),
            q * (d / 2 - 0.03),
            h - 0.02,
            0.036,
            0.017,
            ebony,
            [0, 0],
            0.045,
            0,
            0.7,
          ),
        ),
      ),
      // Foot and arms of the glass.
      plank(0, h, -0.04, 0.16, 0.03, 0.12, ebony),
    ),
  )
  put('dressing ivory', () => {
    const arm = new T.TorusGeometry(0.205, 0.009, 10, 40, Math.PI)
      .rotateZ(Math.PI)
      .translate(0, h + 0.25, -0.04)
    const ring = new T.TorusGeometry(0.182, 0.011, 10, 60).rotateX(-0.12).translate(0, h + 0.25, -0.04)
    arm.deleteAttribute('uv')
    ring.deleteAttribute('uv')
    return indoors(
      slab(0, h - 0.105, d / 2 - 0.012, 0.52, 0.085, 0.01, ivory),
      slab(0, h, 0.13, 0.5, 0.003, 0.22, ivory),
      painted(arm, ivory),
      painted(ring, ivory),
      ...both.map((s) =>
        painted(new T.SphereGeometry(0.013, 12, 8).translate(s * 0.2, h + 0.25, -0.04), ivory),
      ),
      ...both.flatMap((s) =>
        [0.06, 0.135, 0.21].map((y) =>
          painted(
            new T.SphereGeometry(0.007, 10, 8).translate(s * (w / 2 - 0.13), h - y, d / 2 - 0.016),
            ivory,
          ),
        ),
      ),
      // Brushes and boxes of the toilet set, plate 34 has them in outline only.
      ...[
        [-0.36, 0.08, 0.1, 0.035],
        [-0.22, 0.12, 0.08, 0.03],
        [-0.11, 0.1, 0.07, 0.04],
        [0.3, 0.08, 0.14, 0.022],
      ].map(([x, z, l, t]) => slab(x, h + 0.003, z, l, t, 0.05, 0xcdc4ad)),
    )
  })
  put('dressing glass', () =>
    named(
      'glazed lacquer',
      fuse(
        painted(new T.CircleGeometry(0.178, 48).rotateX(-0.12).translate(0, h + 0.25, -0.036), 0x2e3234),
        painted(
          new T.CircleGeometry(0.178, 48)
            .rotateY(Math.PI)
            .rotateX(-0.12)
            .translate(0, h + 0.25, -0.046),
          0x2a1c14,
        ),
      ),
    ),
  )
}
// A skin on the floor under it, seen in plate 34.
const skin = () =>
  indoors(
    ...hide(
      Array.from({ length: 60 }, (_, i) => {
        const g = (i / 60) * Math.PI * 2
        const r = 0.82 + 0.13 * Math.cos(2 * g) + 0.1 * Math.cos(4 * g + 0.5) + 0.04 * Math.sin(7 * g)
        return [0.78 * r * Math.cos(g), 0.46 * r * Math.sin(g)] as const
      }),
      { lie: Math.PI / 2, dense: 11000, long: 0.05, dark: 0x3b2f25, light: 0x8b7760, seed: 34 },
    ),
  )

export function bedroomRoom() {
  put('bedroom boards', boards)
  put('bedroom floor', floor)
  for (const [i, a, b, origin] of panels) {
    const [p, q] = runs[i]
    const l = Math.hypot(q[0] - p[0], q[1] - p[1])
    const at = (s: number): Point => [p[0] + ((q[0] - p[0]) / l) * s, p[1] + ((q[1] - p[1]) / l) * s]
    damask(at(a), at(b), dado + 0.05, frieze - 0.06, [origin[0] - a, origin[1]])
  }
  group(W - 0.05, 0, light.at, 90, () => {
    put('bedroom nets', nets)
    put('bedroom drapes', drapes)
  })
  const c = bedroom.carpet
  const rug = new T.BufferGeometry()
  rug.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [c.x, 0.012, c.z + c.d, c.x + c.w, 0.012, c.z + c.d, c.x + c.w, 0.012, c.z, c.x, 0.012, c.z],
      3,
    ),
  )
  rug.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
  rug.setIndex([0, 1, 2, 0, 2, 3])
  rug.computeVertexNormals()
  paintedForm('house-bed-carpet', rug, 0xb09f98, 0.97)
  group(bed.x, 0, 0, 0, () => {
    put('bed', bedForm)
    put('bed fur', fur)
    for (const s of both)
      group(s * 1.19, 0, 0.33, 0, () => {
        put('night table', night)
        put('night table trim', nightTrim)
      })
    group(0, 1.86, 0.004, 0, () => {
      put('bed fan', fan)
      put('bed fan base', fanBase)
    })
  })
  // On the wall with the commode, x to the viewer's right.
  group(0.004, 0, 0, -90, () => {
    group(-chest.z, 0, 0.02, 0, () => {
      put('commode', commode)
      put('commode ivory', commodeIvory)
    })
    group(-3.4, 1.75, 0, 0, () => {
      put('oval mirror', mirrorFrame)
      put('oval mirror glass', mirrorGlass)
      put('oval mirror cords', mirrorCords)
    })
    for (const z of [2.73, 4.07])
      group(-z, 1.76, 0, 0, () => {
        put('bed sconce', sconce)
        put('bed sconce arm', sconceArm)
      })
    group(-1.85, 1.315, 0, 0, () => {
      painting(
        'house-flowers',
        [
          [-0.41, -0.31],
          [0.41, -0.31],
          [0.41, 0.31],
          [-0.41, 0.31],
        ],
        0,
        0,
        0.024,
        { tone: 0xa89d86 },
      )
      put('bed picture frame', () =>
        polished(
          ...both.map((s) => plank(s * 0.422, -0.334, 0.02, 0.024, 0.668, 0.04, ebony)),
          ...both.map((s) => plank(0, s * 0.322 - 0.012, 0.02, 0.86, 0.024, 0.04, ebony)),
          ...both.map((s) => slab(s * 0.38, 0.33, 0.012, 0.004, frieze - 1.66, 0.004, 0x3a3a3c)),
        ),
      )
    })
  })
  group(0.36, 0, 1.0, 0, () => {
    put('corner table', corner)
    put('corner table edge', () => named('cast silver', slab(0, 0.533, 0, 0.624, 0.004, 0.444, silver)))
    group(0.05, 0.55, 0, 0, () => {
      put('corner vase', vase)
      put('corner shade', gathered)
    })
  })
  group(1.42, 0.012, 2.2, -57, bergere)
  group(2.11, 0.012, 2.65, -57, pouf)
  group(W - 0.42, 0, light.at, 90, dressing)
  group(W - 0.62, 0.002, light.at, 90, () => put('bedroom skin', skin))
}
