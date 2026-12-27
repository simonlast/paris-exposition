import type { Form, XYZ } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { casement, dim, render, wood } from './bourgeois.ts'
import { behind as b, roof, wall } from './bourgeoisPlan.ts'
import { crest, downpipe, gutter, lining, main, plainTiles, plank, slates } from './bourgeoisRoof.ts'
import { gap } from './mairieSkin.ts'
import { bulb } from './pharmacieFront.ts'
import { deck, facing, straight } from './tousShell.ts'

// The river side of the bourgeois house, from the colour plates A45613S and A47989S. Both cameras
// were solved on the furnished plan. A low wing with a dado of pale blue tiles carries a terrace,
// and one upper room with two windows and a flower box looks out over a skirt of tiles.
const pale = [0xa6a59d, 0xaaa9a1, 0xa3a29b, 0xacaba4, 0xa5a5a0, 0xa9a7a0]
const ochre = 0x87683f
const u = (x: number) => x - wall.west
const A: P = [wall.west, wall.back]
const B: P = [wall.east, wall.back]
const { shutter, windows, door, upper, parapet, skirts, dado } = b
const holes = [shutter, ...windows, door]

export function river(f: Form) {
  straight(f, A, B, {
    low: -0.1,
    high: parapet - 0.1,
    gaps: holes.map((o) => gap(u(o.x[0]), u(o.x[1]), o.y[0], o.y[1])),
    colour: render,
    thick: 0.22,
    lining: false,
  })
  facing(f, A, B, (long) => {
    blocks(f, long)
    for (const o of windows) {
      const [l, r] = [u(o.x[0]), u(o.x[1])]
      light(f, l, r, o.y[0], o.y[1], -0.16, 1)
      dim(f, l, r, o.y[0], o.y[1])
    }
    shuttered(f)
    gate(f)
    coping(f)
  })
  terrace(f)
  room(f)
  for (const [l, r] of skirts) skirt(f, l, r)
  pipe(f)
  roofs(f)
}
// Tiles twice as wide as the blue ones of the street front, half a tile on in every course.
function blocks(f: Form, long: number) {
  const [w, rows] = [0.29, 8]
  const tall = dado / rows
  for (let j = 0; j < rows; j++) {
    const [y, Y] = [j * tall, (j + 1) * tall]
    // Courses that meet a sill or a head are cut there.
    const cuts = [y, ...holes.flatMap((o) => o.y).filter((t) => t > y + 0.01 && t < Y - 0.01), Y]
    for (let c = 1; c < cuts.length; c++) {
      const [p, q] = [cuts[c - 1], cuts[c]]
      let free: P[] = [[0, long]]
      for (const o of holes)
        if (q > o.y[0] + 0.012 && p < o.y[1] - 0.012)
          free = free.flatMap(([l, r]): P[] => [
            ...(l < u(o.x[0]) ? [[l, Math.min(r, u(o.x[0]))] as P] : []),
            ...(r > u(o.x[1]) ? [[Math.max(l, u(o.x[1])), r] as P] : []),
          ])
      for (const [l, r] of free) {
        f.use('stucco', 0xb0b0a8)
        f.quad([l, p, 0.0078], [r, p, 0.0078], [r, q, 0.0078], [l, q, 0.0078])
        const shift = (j % 2) * 0.5 * w
        for (let i = Math.floor((l - shift) / w); i * w + shift < r; i++) {
          const [x, X] = [Math.max(l, i * w + shift), Math.min(r, (i + 1) * w + shift)]
          if (X - x < 0.012) continue
          f.use('stucco', pale[Math.floor(f.random() * pale.length)], f.vary(0.03))
          const [k, z] = [0.001, 0.0085 + 0.0008 * f.random()]
          f.quad([x + k, p + k, z], [X - k, p + k, z], [X - k, q - k, z], [x + k, q - k, z])
        }
      }
    }
  }
  // The same tiles line the jambs of the openings up to the top of the dado.
  for (const o of holes)
    for (const s of [0, 1]) {
      const top = Math.min(dado, o.y[1])
      const deep = 0.1
      if (top - o.y[0] < 0.05) continue
      f.at(u(o.x[s]) + (s ? -0.006 : 0.006), 0, 0, s ? 90 : -90, () => {
        const n = Math.max(1, Math.round((top - o.y[0]) / tall))
        for (let j = 0; j < n; j++) {
          const [p, q] = [j, j + 1].map((t) => o.y[0] + ((top - o.y[0]) * t) / n)
          f.use('stucco', pale[Math.floor(f.random() * pale.length)], f.vary(0.03))
          const [l, r] = s ? [-deep, 0] : [0, deep]
          f.quad([l, p + 0.002, 0], [r, p + 0.002, 0], [r, q - 0.002, 0], [l, q - 0.002, 0])
        }
      })
    }
}
// A small oak casement in two leaves with one bar across.
function light(f: Form, l: number, r: number, y0: number, y1: number, z: number, bars: number) {
  const m = (l + r) / 2
  f.use('oak', wood)
  f.board([1, 0, 0], () => {
    f.box(m, y0, z, r - l, 0.05, 0.07, 0.005)
    f.box(m, y1 - 0.05, z, r - l, 0.05, 0.07, 0.005)
  })
  f.board([0, 1, 0], () => {
    for (const x of [l + 0.025, r - 0.025]) f.box(x, y0, z, 0.05, y1 - y0, 0.07, 0.005)
  })
  casement(f, l + 0.05, m, y0 + 0.05, y1 - 0.05, z, bars)
  casement(f, m, r - 0.05, y0 + 0.05, y1 - 0.05, z, bars)
}
function shuttered(f: Form) {
  const [l, r] = [u(shutter.x[0]), u(shutter.x[1])]
  const [y0, y1] = shutter.y
  const [m, z] = [(l + r) / 2, -0.17]
  light(f, l, r, y0, y1, z, 0)
  dim(f, l, r, y0, y1)
  // Two rows of small panes over one tall pane in each leaf.
  f.use('oak', wood, 1.08)
  const rows = [2.12, 2.48]
  for (const [a, c] of [
    [l + 0.08, m - 0.03],
    [m + 0.03, r - 0.08],
  ]) {
    f.board([1, 0, 0], () => {
      for (const y of rows) f.box((a + c) / 2, y, z + 0.006, c - a, 0.022, 0.03, 0.004)
    })
    f.board([0, 1, 0], () =>
      f.box((a + c) / 2, rows[0], z + 0.006, 0.022, y1 - 0.08 - rows[0], 0.03, 0.004),
    )
  }
  f.use('stucco', render, 1.05)
  f.box(m, y0 - 0.045, -0.02, r - l + 0.04, 0.05, 0.18, 0.012)
  // Shutters of light oak folded back on the wall, a small panel over a tall one.
  const w = 0.64
  for (const [a, c] of [
    [l - w - 0.01, l - 0.01],
    [r + 0.03, r + w + 0.03],
  ]) {
    f.at(0, 0, 0.045, 0, () => {
      f.use('oak', ochre, f.vary(0.03))
      f.board([0, 1, 0], () => {
        f.box((a + c) / 2, y0 + 0.04, 0, c - a - 0.1, y1 - y0 - 0.08, 0.018)
        for (const x of [a + 0.04, c - 0.04]) f.box(x, y0, 0, 0.08, y1 - y0, 0.036, 0.005)
      })
      f.board([1, 0, 0], () => {
        for (const y of [y0, 2.2, y1 - 0.08]) f.box((a + c) / 2, y, 0, c - a - 0.16, 0.08, 0.036, 0.005)
      })
    })
  }
}
// The stable door: its upper half stands open, the lower has bars over a gabled board. The line
// lettered on its rail is too small to read, so the rail is left plain.
function gate(f: Form) {
  const [l, r] = [u(door.x[0]), u(door.x[1])]
  const [y0, y1] = door.y
  const [m, z] = [(l + r) / 2, -0.1]
  dim(f, l, r, y0, y1, 0.5)
  f.use('stucco', 0xb3afa4)
  f.box(m, y0 - 0.16, -0.05, r - l, 0.16, 0.24, 0.012)
  f.use('oak', wood, 1.05)
  f.board([0, 1, 0], () => {
    for (const x of [l + 0.03, r - 0.03]) f.box(x, y0, z, 0.06, y1 - y0, 0.09, 0.006)
  })
  f.board([1, 0, 0], () => f.box(m, y1 - 0.06, z, r - l, 0.06, 0.09, 0.006))
  const [a, c, top] = [l + 0.065, r - 0.065, 1.5]
  f.use('oak', ochre, 0.95)
  f.board([0, 1, 0], () => {
    for (const x of [a + 0.04, c - 0.04]) f.box(x, y0 + 0.01, z, 0.08, top - y0 - 0.01, 0.045, 0.005)
    f.box(m, y0 + 0.4, z, 0.1, top - 0.6, 0.045, 0.005)
  })
  f.board([1, 0, 0], () => {
    f.box(m, top - 0.22, z + 0.002, c - a, 0.22, 0.046, 0.005)
    f.slab(
      [
        [a, y0 + 0.01],
        [c, y0 + 0.01],
        [c, y0 + 0.28],
        [m, y0 + 0.44],
        [a, y0 + 0.28],
      ],
      z - 0.018,
      0.042,
      [],
      true,
    )
  })
  f.use('oak', wood)
  for (const s of [-1, 1])
    for (const k of [0.13, 0.21])
      f.bar([m + s * k, y0 + 0.3, z - 0.005], [m + s * k, top - 0.2, z - 0.005], 0.022, 0.022)
  f.use('metal', 0x8d8674)
  f.tube(
    [
      [c - 0.04, 1.17, z + 0.02],
      [c - 0.04, 1.17, z + 0.07],
      [c - 0.15, 1.17, z + 0.07],
    ],
    0.009,
    7,
  )
}
const [first, last] = [u(upper.east), u(wall.east)]
function coping(f: Form) {
  const m = (first + last) / 2
  f.use('stucco', render, 1.08)
  f.box(m, parapet - 0.12, -0.07, last - first, 0.12, 0.27, 0.018)
  f.box(m, parapet - 0.165, 0.005, last - first, 0.05, 0.06, 0.014)
}
function terrace(f: Form) {
  const back = b.main.wall
  const [l, r] = [upper.east, wall.east]
  f.use('stucco', 0x8d857a)
  deck(
    f,
    [
      [l, back],
      [r, back],
      [r, wall.back - 0.2],
      [l, wall.back - 0.2],
    ],
    parapet - 0.42,
    parapet - 0.3,
  )
  // The inside of the parapet, and the wall of the house behind the terrace.
  f.use('roughcast', render, 0.97)
  f.at(0, 0, wall.back - 0.2, 180, () =>
    f.quad(
      [-r, parapet - 0.32, 0],
      [-l, parapet - 0.32, 0],
      [-l, parapet - 0.1, 0],
      [-r, parapet - 0.1, 0],
    ),
  )
  f.quad(
    [l, parapet - 0.32, back],
    [r, parapet - 0.32, back],
    [r, b.main.eave.y + 0.3, back],
    [l, b.main.eave.y + 0.3, back],
  )
}
const { eave, ridgeZ, windows: panes } = upper
const { hip, party } = b
// The slope beside the upper room runs on from the ridge to the gutter over the shutters.
const slope = (z: number) =>
  roof.ridge.y - ((roof.ridge.y - b.skirt.top) * (z - ridgeZ)) / (wall.back - 0.02 - ridgeZ)
const fall = (roof.ridge.y - b.main.eave.y) / (b.main.eave.z - ridgeZ)
const under = (z: number) => roof.ridge.y - fall * (z - ridgeZ)

// The upper room: its front over the wing, and its two sides up to the raised roof.
function room(f: Form) {
  const top = hip.eave - 0.04
  const from: P = [upper.west, wall.back]
  const to: P = [upper.east, wall.back]
  const v = (x: number) => x - upper.west
  straight(f, from, to, {
    low: parapet - 0.1,
    high: top,
    gaps: panes.map(([l, r]) => gap(v(l), v(r), upper.sill, upper.head)),
    colour: render,
    thick: 0.22,
    lining: false,
  })
  facing(f, from, to, () => {
    for (const [l, r] of panes) {
      light(f, v(l), v(r), upper.sill, upper.head, -0.16, 2)
      dim(f, v(l), v(r), upper.sill, upper.head)
    }
  })
  // The low wall goes on to the neighbour under the skirt.
  facing(f, A, from, (long) => {
    f.use('roughcast', render)
    f.quad([0, parapet - 0.1, 0], [long, parapet - 0.1, 0], [long, 3.95, 0], [0, 3.95, 0])
  })
  const start = 15.6
  for (const [x, turn] of [
    [upper.east, 1],
    [upper.west, -1],
  ]) {
    const foot = (z: number) => (z > b.main.wall ? parapet - 0.42 : under(z) - 0.15)
    const line: P[] = [
      [start, foot(start)],
      [b.main.wall, under(b.main.wall) - 0.15],
      [b.main.wall + 0.01, foot(17)],
      [wall.back, foot(17)],
      [wall.back, top],
      [start, top],
    ]
    f.use('roughcast', render, 0.98)
    // Seen from outside, z runs to the left on the east side and to the right on the west side.
    f.at(x, 0, 0, turn > 0 ? -90 : 90, () =>
      f.slab(
        line.map(([z, y]) => [turn > 0 ? -z : z, y]),
        -0.18,
        0.18,
        [],
        true,
      ),
    )
  }
  trough(f)
}
// A cement box for flowers on a wedge of boards.
function trough(f: Form) {
  const { from, to, y, deep } = b.trough
  const z = wall.back
  f.use('stucco', 0xaaa294)
  f.box((from + to) / 2, y[0], z + deep / 2, to - from, y[1] - y[0], deep, 0.015)
  f.use('oak', 0x6f5a43)
  const low = y[0] - 0.3
  const [p, q, r, s]: XYZ[] = [
    [from + 0.03, low, z + 0.01],
    [to - 0.03, low, z + 0.01],
    [to - 0.03, y[0], z + deep - 0.03],
    [from + 0.03, y[0], z + deep - 0.03],
  ]
  f.quad(p, q, r, s)
  f.tri(q, [to - 0.03, y[0], z], r)
  f.tri(p, s, [from + 0.03, y[0], z])
  f.use('mud', 0x3b2f24)
  f.box((from + to) / 2, y[1], z + deep / 2, to - from - 0.08, 0.006, deep - 0.08)
}
// Round electric bulbs that hung in a row under every eave.
function lamps(f: Form, l: number, r: number, y: number, z: number, n: number) {
  for (let i = 0; i < n; i++)
    bulb(f, l + ((i + 0.5) * (r - l)) / n, y, z, 0.12 * (f.random() - 0.5), 360 * f.random())
}
// A short roof of tiles over the ground floor, on each side of the upper room.
function skirt(f: Form, l: number, r: number) {
  const { y, z, top } = b.skirt
  const w = wall.back - 0.02
  const line: XYZ[] = [
    [l, y, z],
    [r, y, z],
    [r, top, w],
    [l, top, w],
  ]
  plainTiles(f, line)
  lining(f, line)
  for (const x of [l + 0.015, r - 0.015]) plank(f, [x, top, w], [x, y, z], 0.13, 0.03, 0x8c8377, 0.05)
  const s = (top - y) / (z - w)
  for (let x = l + 0.15; x < r; x += 0.3)
    plank(f, [x, y - 0.1 + s * 0.05, z - 0.05], [x, top - 0.12, w], 0.08, 0.055, 0x4a3b31)
  f.at(0, 0, 0, 180, () => gutter(f, [-r, y, -z], [-l, y, -z], 0.065, 0x4a4c4f))
  lamps(f, l + 0.05, r - 0.05, y - 0.09, z - 0.1, 4)
}
// From the end of the gutter back to the wall beside the door, and down.
function pipe(f: Form) {
  const { y, z } = b.skirt
  const x = skirts[1][1] - 0.1
  const w = wall.back + 0.06
  downpipe(
    f,
    [
      [x, y - 0.05, z + 0.05],
      [x, y - 0.16, z + 0.05],
      [x - 0.08, y - 0.26, z - 0.06],
      [b.pipe + 0.16, 2.82, w + 0.04],
      [b.pipe + 0.03, 2.72, w],
      [b.pipe, 2.5, w],
      [b.pipe, 0.02, w],
    ],
    0.038,
    0x7d766b,
  )
  f.use('metal', 0x7d766b)
  for (const t of [2.35, 0.66])
    f.tube(
      [
        [b.pipe, t, w],
        [b.pipe, t + 0.07, w],
      ] as XYZ[],
      0.046,
      14,
    )
}
function roofs(f: Form) {
  const { ridge } = roof
  const [E, W] = [wall.east, roof.end]
  const low = b.main.eave
  const plain: XYZ[] = [
    [E, ridge.y, ridge.z],
    [E, low.y, low.z],
    [upper.east, low.y, low.z],
    [upper.east, ridge.y, ridge.z],
  ]
  plainTiles(f, plain, slates)
  lining(f, plain, 0x5a4334)
  // The same slope between the gable and the upper room, and out of sight under its roof.
  const beside = (l: number, r: number, z: number): XYZ[] => [
    [r, ridge.y, ridge.z],
    [r, slope(z), z],
    [l, slope(z), z],
    [l, ridge.y, ridge.z],
  ]
  plainTiles(f, beside(party.x, upper.west + 0.1, wall.back - 0.02), slates)
  plainTiles(f, beside(upper.west + 0.1, upper.east, 15), slates)
  hipped(f)
  gable(f)
  crest(f, [E, ridge.y - 0.01, ridge.z], [W, ridge.y - 0.01, ridge.z])
  for (const [l, r, at] of [
    [upper.east, E, low],
    [hip.west, hip.east, eave],
  ] as [number, number, { y: number; z: number }][])
    f.at(0, 0, 0, 180, () => gutter(f, [-r, at.y, -at.z], [-l, at.y, -at.z], 0.065, 0x4a4c4f))
  // Rafters under the eave of the upper room.
  for (let x = hip.west + 0.22; x < hip.east; x += 0.42)
    plank(
      f,
      [x, hip.eave - 0.12, eave.z - 0.03],
      [x, hip.eave + 0.12, wall.back - 0.05],
      0.09,
      0.065,
      0x4a3b31,
    )
  lamps(f, upper.west - 0.1, upper.east, eave.y - 0.13, eave.z - 0.12, 11)
}
// The roof of the upper room stands across the main one, with a hip to the river, a sweep at the
// foot and an iron finial. A45440 shows it from the west. The small weathercock is left out.
// Its slates are a cooler, bluer grey than the tiles beside them (A45440).
const blue = [0x7b7f84, 0x83878b, 0x72767c, 0x898c8f, 0x777b81, 0x80848a]
function hipped(f: Form) {
  const { west: W, east: E, ridge, end, waist } = hip
  const m = (W + E) / 2
  const back = ridgeZ + 0.1
  const foot = eave.z
  const z = end + (foot - end) * waist.in
  const half = ((E - W) / 2) * waist.in
  for (const s of [-1, 1]) {
    const edge = s < 0 ? W : E
    const high: XYZ[] = [
      [m, ridge, back],
      [m, ridge, end],
      [m + s * half, waist.y, z],
      [m + s * half, waist.y, back],
    ]
    const low: XYZ[] = [
      [m + s * half, waist.y, back],
      [m + s * half, waist.y, z],
      [edge, hip.eave, foot],
      [edge, hip.eave, back],
    ]
    for (const side of [high, low]) plainTiles(f, side, blue)
    lining(f, low, 0x5a4334)
    lining(f, high, 0x5a4334)
    crest(f, [m, ridge - 0.02, end], [m + s * half, waist.y - 0.02, z], 0.07)
    crest(f, [m + s * half, waist.y - 0.02, z], [edge, hip.eave - 0.02, foot], 0.07)
    plank(f, [edge, hip.eave, foot], [edge, hip.eave, 14.6], 0.12, 0.03, 0x5b4535, 0.08)
  }
  const peak: XYZ[] = [
    [m - half, waist.y, z],
    [m + half, waist.y, z],
    [m, ridge, end],
  ]
  plainTiles(f, peak, blue)
  lining(f, peak, 0x5a4334)
  const front: XYZ[] = [
    [W, hip.eave, foot],
    [E, hip.eave, foot],
    [m + half, waist.y, z],
    [m - half, waist.y, z],
  ]
  plainTiles(f, front, blue)
  lining(f, front, 0x5a4334)
  crest(f, [m, ridge - 0.01, back], [m, ridge - 0.01, end])
  const t = ridge
  f.use('metal', 0x54585c)
  f.lathe(
    m,
    end,
    [
      [t - 0.05, 0.12],
      [t + 0.12, 0.09],
      [t + 0.16, 0.055],
      [t + 0.22, 0.05],
      [t + 0.29, 0.095],
      [t + 0.36, 0.05],
      [t + 0.44, 0.045],
      [t + 0.5, 0.11],
      [t + 0.54, 0.11],
      [t + 0.6, 0.045],
      [t + 0.68, 0.055],
      [t + 1.12, 0.02],
      [t + 1.2, 0.012],
      [t + 1.24, 0],
    ],
    14,
  )
}
// A pale gable stands over the roof on the side of the inn and runs down to the gutter.
function gable(f: Form) {
  const { x, thick, peak, low, front } = party
  const line: P[] = [
    [low.z, low.y - 0.5],
    [low.z, low.y],
    [peak.z, peak.y],
    [front.z, front.y],
    [front.z, front.y - 0.5],
  ]
  f.use('roughcast', 0xbab4a5)
  for (const s of [-1, 1])
    f.at(x, 0, 0, s * 90, () =>
      f.slab(
        line.map(([z, y]) => [s * z, y]),
        0,
        thick / 2,
      ),
    )
  for (const [p, q] of [
    [peak, low],
    [peak, front],
  ]) {
    f.use('stone', 0x5b5a58)
    f.bar([x, p.y + 0.02, p.z], [x, q.y + 0.02, q.z], thick + 0.06, 0.05)
    crest(f, [x, p.y + 0.02, p.z], [x, q.y + 0.02, q.z], 0.07)
  }
}
// The height of the house at a depth of the plan, for the walls beside the neighbours.
export const heightAt = (z: number, west: boolean) =>
  z < ridgeZ ? main(z) : west ? slope(z) : z < b.main.wall ? under(z) : parapet
