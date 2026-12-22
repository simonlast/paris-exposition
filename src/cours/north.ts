import { thicket } from '../bedding.ts'
import { climber, hedge, shorn } from '../gardens.ts'
import { group } from '../kit.ts'
import { Form } from './form.ts'
import { clos, ringuet } from './northPlan.ts'

// Le Clos-Normand and the pavilion of E. Ringuet et Cie. No photograph from the
// ground has been found. Walls, posts, doors, steps, hedges and boxes stand where plan
// VI of the official report draws them. The air photograph A-144_0025 gives the flat
// roofs, the skylight, the round roof terrace with its posts, and the heights to about
// half a metre. Inferred: colours, the glass between the posts, where the plan draws a
// double line, and all doors, which are plain and shut. No names, since none can be read.
type P = [number, number]
const sides = [-1, 1]
const lime = 0xeae2d1
const joinery = 0xd9d2c1
const box = (x0: number, y0: number, x1: number, y1: number) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
]
// Draw along a wall from a to b, seen from its left hand when walking: z comes out.
const along = (f: Form, a: P, b: P, fn: (long: number) => void) =>
  f.at(a[0], 0, a[1], (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, () =>
    fn(Math.hypot(b[0] - a[0], b[1] - a[1])),
  )

// A plain pair of doors in the middle of a wall.
function doors(f: Form, x: number, wide: number, high: number, sill = 0) {
  f.use('wood', joinery)
  f.box(x, sill + high, 0.03, wide + 0.24, 0.12, 0.08, 0.006)
  for (const s of sides) {
    f.box(x + s * (wide / 2 + 0.06), sill, 0.03, 0.12, high, 0.08, 0.006)
    f.use('wood', 0x6f6655)
    f.box(x + (s * wide) / 4, sill + 0.02, 0.005, wide / 2 - 0.01, high - 0.03, 0.05, 0.005)
    f.use('wood', 0x655c4c)
    f.box(x + (s * wide) / 4, sill + 0.16, 0.033, wide / 2 - 0.24, 0.72, 0.012, 0.005)
    f.use('pane', 0x39403f)
    f.box(x + (s * wide) / 4, sill + 1.02, 0.028, wide / 2 - 0.24, high - 1.2, 0.006)
    f.use('wood', joinery)
  }
}

// Bays of glass over a low wall, between posts.
function glazed(f: Form, long: number, top: number, bays: number, shut: number[] = []) {
  const step = long / bays,
    [sill, head] = [0.78, Math.min(top - 0.5, 2.75)]
  f.use('limewash', lime)
  f.slab(
    box(0, 0, long, top),
    -0.22,
    0.22,
    Array.from({ length: bays }, (_, i) => i)
      .filter((i) => !shut.includes(i))
      .map((i) => box(i * step + 0.16, sill, (i + 1) * step - 0.16, head)),
  )
  for (let i = 0; i < bays; i++) {
    if (shut.includes(i)) continue
    const [a, b] = [i * step + 0.16, (i + 1) * step - 0.16]
    const wide = b - a,
      mid = (a + b) / 2
    // Pale curtains drawn over a dark room.
    f.use('plaster', 0xcfc6b3, 0.85)
    f.slab(box(a, sill, b, head), -0.21, 0.01)
    f.use('pane', 0xdfe8e6)
    f.slab(box(a, sill, b, head), -0.12, 0.006)
    f.use('wood', joinery)
    const n = Math.max(2, Math.round(wide / 0.75))
    for (let k = 0; k <= n; k++)
      f.box(a + 0.025 + ((wide - 0.05) * k) / n, sill, -0.1, 0.05, head - sill, 0.05)
    for (const y of [sill, sill + (head - sill) * 0.68, head - 0.05])
      f.box(mid, y, -0.098, wide, 0.05, 0.054)
    f.box(mid, sill - 0.05, 0.03, wide + 0.1, 0.05, 0.12, 0.006)
  }
  f.use('limewash', lime)
  for (let i = 0; i <= bays; i++) f.box(i * step, 0, 0.02, 0.2, top, 0.1, 0.01)
}
// Coping along the top of a wall.
const coping = (f: Form, long: number, y: number, h = 0.16) => {
  f.use('limewash', lime)
  f.box(long / 2, y - h, 0, long + 0.16, h, 0.3, 0.012)
}

export function ringuetPavilion() {
  const f = new Form(26)
  const { hall, loggia } = ringuet
  const { x0, x1, half, top } = hall
  // Three plain walls and, to the east, an open front between posts.
  along(f, [x0, half], [loggia, half], (long) => {
    f.use('limewash', lime)
    f.slab(box(0, 0, long, top), -0.25, 0.25, [box(x1 - x0 + 0.35, 0.95, long - 0.35, 3.3)])
    coping(f, long, top)
    doors(f, -x0, 2.1, 2.7)
  })
  along(f, [loggia, half], [loggia, -half], (long) => {
    f.use('limewash', lime)
    f.slab(box(0, 0, long, top), -0.25, 0.25, [
      box(0.35, 0.95, long / 2 - 1.3, 3.3),
      box(long / 2 + 1.3, 0.95, long - 0.35, 3.3),
    ])
    coping(f, long, top)
    doors(f, long / 2, 2, 2.7)
  })
  along(f, [loggia, -half], [x0, -half], (long) => {
    f.use('limewash', lime)
    f.slab(box(0, 0, long, top), -0.25, 0.25, [box(0.35, 0.95, loggia - x1 - 0.35, 3.3)])
    coping(f, long, top)
    doors(f, long + x0, 2.1, 2.7)
  })
  along(f, [x0, -half], [x0, half], (long) => {
    f.use('limewash', lime)
    f.slab(box(0, 0, long, top), -0.25, 0.25)
    coping(f, long, top)
  })
  // Glass in the openings of the east room, with drawn curtains.
  const glass = (a: P, b: P) =>
    along(f, a, b, (long) => {
      f.use('plaster', 0xcfc6b3, 0.85)
      f.slab(box(0, 0.95, long, 3.3), -0.24, 0.01)
      f.use('pane', 0xdfe8e6)
      f.slab(box(0, 0.95, long, 3.3), -0.15, 0.006)
      f.use('wood', joinery)
      const n = Math.round(long / 0.8)
      for (let k = 0; k <= n; k++) f.box((long * k) / n, 0.95, -0.12, 0.05, 2.35, 0.05)
      for (const y of [0.95, 2.6, 3.25]) f.box(long / 2, y, -0.118, long, 0.05, 0.054)
    })
  glass([x1 + 0.35, half], [loggia - 0.35, half])
  glass([loggia, half - 0.35], [loggia, 1.3])
  glass([loggia, -1.3], [loggia, -half + 0.35])
  glass([loggia - 0.35, -half], [x1 + 0.35, -half])
  // Flat roof behind the parapet, with a glazed roof over the hall.
  f.use('zinc', 0x7d8486)
  const y = top - 0.5
  f.quad([x0, y, half], [loggia, y, half], [loggia, y, -half], [x0, y, -half])
  const [a, b, d] = [-1.2, 5.2, 1.7]
  f.box((a + b) / 2, y, 0, b - a, 0.22, 2 * d)
  f.use('pane', 0x8b979a)
  for (const s of sides) {
    const [p, q] = s > 0 ? [a, b] : [b, a]
    f.quad([p, y + 0.24, s * d], [q, y + 0.24, s * d], [q, y + 0.62, 0], [p, y + 0.62, 0])
  }
  f.use('zinc', 0x7d8486)
  for (const [x, s] of [
    [a, -1],
    [b, 1],
  ])
    f.tri([x, y + 0.22, s * d], [x, y + 0.22, -s * d], [x, y + 0.62, 0])
  for (let i = 0; i <= 8; i++)
    for (const s of sides)
      f.bar([a + ((b - a) * i) / 8, y + 0.26, s * d], [a + ((b - a) * i) / 8, y + 0.64, 0], 0.035)
  // Boxes of the terrace.
  for (const [x, z] of ringuet.boxes) {
    f.use('wood', 0xe6e0d0, f.vary(0.05))
    f.box(x, 0.05, z, 0.44, 0.4, 0.44, 0.012)
    for (const s of sides) f.box(x + s * 0.17, 0, z, 0.05, 0.06, 0.4)
    f.use('roughcast', 0x4a3f30)
    f.box(x, 0.45, z, 0.38, 0.01, 0.38)
  }
  return f
}
export function ringuetGarden() {
  const { hall, boxes } = ringuet
  const { x0, x1, half } = hall
  // Shrubs against the walls, left open at the doors.
  for (const s of sides)
    for (const [a, b] of [
      [x0 - 0.2, -1.5],
      [1.5, x1],
    ])
      thicket('laurel', [a, s * (half + 0.35)], [b, s * (half + 0.35)], 8, {
        size: 0.95,
        depth: 0.25,
        uneven: 0.35,
      })
  thicket('laurel', [x0 - 0.35, -half], [x0 - 0.35, half], 15, { size: 0.95, depth: 0.25, uneven: 0.35 })
  for (const [x, z] of boxes)
    shorn(x, 0.42, z, [
      [0, 0.1],
      [0.12, 0.2],
      [0.34, 0.25],
      [0.56, 0.2],
      [0.68, 0.06],
    ])
}

export function closNormand() {
  const f = new Form(24)
  const { west, round, main, wing, bay, court } = clos
  const flat = (x0: number, x1: number, z0: number, z1: number, y: number) =>
    f.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0])
  // West room and its south face up to the high part.
  along(f, [west.x0, west.z1], [main.x0, west.z1], (long) => glazed(f, long, west.top, 3))
  along(f, [west.x0, round.z], [west.x0, west.z1], (long) => glazed(f, long, west.top, 6))
  // Round end, in sixteen flat bays. The straight wall runs into it.
  const at = (a: number, r: number): P => [round.x + r * Math.sin(a), round.z + r * Math.cos(a)]
  const [from, to] = [Math.PI * 0.72, Math.PI * 1.5]
  const n = 9
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n]
    along(f, at(a, round.r), at(b, round.r), (long) => glazed(f, long, west.top, 1))
  }
  const [cx, cz] = at(from, round.r)
  along(f, [west.x1, west.z0], [cx, cz], (long) => glazed(f, long, west.top, 2))
  // The court side: glass, and steps to a door.
  along(f, [bay.x0, main.z0], [west.x1, main.z0], (long) => {
    glazed(f, long, west.top, 5, [1])
    doors(f, long * 0.3, 1.5, 2.3, 0.3)
    f.use('stone', 0xcfc6b4)
    for (const [w, d, y] of [
      [2.2, 0.84, 0],
      [2.1, 0.42, 0.15],
    ])
      f.box(long * 0.3, y, d / 2, w, 0.15, d, 0.01)
  })
  // Terrace on the roof with a low rim and tall posts, two of them joined over the stair.
  f.use('zinc', 0xa9a696)
  flat(west.x0, main.x0, west.z0, west.z1, west.top - 0.06)
  flat(west.x0, west.x1, round.z, west.z0, west.top - 0.06)
  const ring = Array.from({ length: 33 }, (_, i) => at(Math.PI * (0.5 + i / 32), round.r))
  for (let i = 1; i < ring.length; i++)
    f.tri(
      [round.x, west.top - 0.06, round.z],
      [ring[i - 1][0], west.top - 0.06, ring[i - 1][1]],
      [ring[i][0], west.top - 0.06, ring[i][1]],
    )
  const rim = (a: P, b: P) =>
    along(f, a, b, (long) => {
      f.use('limewash', lime)
      f.box(long / 2, west.top - 0.1, -0.08, long + 0.12, 0.5, 0.24, 0.012)
    })
  rim([west.x0, west.z1], [main.x0, west.z1])
  rim([west.x0, round.z], [west.x0, west.z1])
  rim([west.x1, west.z0], [cx, cz])
  for (let i = 0; i < 14; i++)
    rim(at(from + ((to - from) * i) / 14, round.r), at(from + ((to - from) * (i + 1)) / 14, round.r))
  f.use('limewash', lime)
  const post = (x: number, z: number) => f.box(x, west.top + 0.38, z, 0.2, 2.3, 0.2, 0.012)
  for (const z of [5.9, 2.7, -0.5, -3.7, -6.9]) post(west.x0 + 0.1, z)
  for (const a of [0.78, 0.98, 1.2, 1.4]) post(...at(Math.PI * a, round.r - 0.1))
  for (const s of sides) f.box(round.x + s * 0.8, west.top - 0.06, round.z, 0.22, 2.4, 1.3, 0.012)
  f.box(round.x, west.top + 2.2, round.z, 1.82, 0.2, 1.3, 0.012)
  f.use('wood', 0x6f6655)
  f.box(round.x, west.top - 0.06, round.z, 1.4, 2.27, 0.08)

  // The high part, its walls showing above the terrace.
  along(f, [main.x0, main.z1], [main.x1, main.z1], (long) => {
    glazed(f, long, main.top, 5, [0, 2])
    for (const u of clos.doors) {
      doors(f, u, 1.3, 2.3, 0.3)
      f.use('stone', 0xcfc6b4)
      f.box(u, 0, 0.4, 2, 0.15, 0.8, 0.01)
      f.box(u, 0.15, 0.2, 1.9, 0.15, 0.4, 0.01)
    }
    coping(f, long, main.top)
  })
  f.use('limewash', lime)
  along(f, [main.x0, main.z0], [main.x0, main.z1], (long) => {
    f.slab(box(0, west.top - 0.1, long, main.top), -0.2, 0.2)
    coping(f, long, main.top)
  })
  along(f, [main.x1, main.z0], [main.x0, main.z0], (long) => {
    f.slab(box(0, west.top - 0.1, long, main.top), -0.2, 0.2)
    coping(f, long, main.top)
  })
  f.use('zinc', 0x9a9a92)
  flat(main.x0, main.x1, main.z0, main.z1, main.top - 0.14)
  // East wing with the stair, one step higher.
  const { x0, x1, z0, z1, top } = wing
  const windows = (long: number, count: number) => {
    f.use('limewash', lime)
    const holes = [0.9, 3.5].flatMap((y) =>
      Array.from({ length: count }, (_, i) => {
        const x = (long * (i + 0.5)) / count
        return box(x - 0.5, y, x + 0.5, y + 1.45)
      }),
    )
    f.slab(box(0, 0, long, top), -0.22, 0.22, holes)
    for (const [[a, y], , [b, Y]] of holes) {
      f.use('plaster', 0xcfc6b3, 0.85)
      f.slab(box(a, y, b, Y), -0.21, 0.01)
      f.use('pane', 0xdfe8e6)
      f.slab(box(a, y, b, Y), -0.12, 0.006)
      f.use('wood', joinery)
      for (const x of [a + 0.025, (a + b) / 2, b - 0.025]) f.box(x, y, -0.1, 0.05, Y - y, 0.05)
      for (const v of [y, y + 0.95, Y - 0.05]) f.box((a + b) / 2, v, -0.098, b - a, 0.05, 0.054)
      f.box((a + b) / 2, y - 0.05, 0.03, b - a + 0.1, 0.05, 0.12, 0.006)
    }
    coping(f, long, top)
  }
  along(f, [x0, z1], [x1, z1], (long) => windows(long, 2))
  along(f, [x1, z1], [x1, z0], (long) => windows(long, 4))
  along(f, [x1, z0], [bay.x1, z0], (long) => windows(long, 1))
  f.use('limewash', lime)
  along(f, [bay.x1, z0], [x0, z0], (long) => {
    f.slab(box(0, bay.top - 0.1, long, top), -0.22, 0.22)
    coping(f, long, top)
  })
  along(f, [x0, z0], [x0, main.z1], (long) => {
    f.slab(box(0, main.top - 0.2, long, top), -0.22, 0.22)
    f.slab(box(z1 - z0, 0, long, main.top), -0.02, 0.02)
    coping(f, long, top)
  })
  f.use('zinc', 0x9a9a92)
  flat(x0, x1, z0, z1, top - 0.14)
  // Bay with cut corners towards the court.
  const cut = 0.85
  const line: P[] = [
    [bay.x1, z0],
    [bay.x1, bay.z + cut],
    [bay.x1 - cut, bay.z],
    [bay.x0 + cut, bay.z],
    [bay.x0, bay.z + cut],
    [bay.x0, main.z0],
  ]
  for (let i = 1; i < line.length; i++)
    along(f, line[i - 1], line[i], (long) => {
      glazed(f, long, bay.top, long > 2.6 ? 2 : 1)
      coping(f, long, bay.top)
    })
  f.use('zinc', 0x9a9a92)
  const [ox, oz] = [(bay.x0 + bay.x1) / 2, bay.z + 1.5]
  for (let i = 0; i < line.length; i++) {
    const [a, b] = [line[i], line[(i + 1) % line.length]]
    f.tri([ox, bay.top - 0.14, oz], [a[0], bay.top - 0.14, a[1]], [b[0], bay.top - 0.14, b[1]])
  }
  // Low fence of the court between posts, with gaps to walk through.
  const fence = (a: P, b: P) =>
    along(f, a, b, (long) => {
      f.use('limewash', lime)
      f.box(long / 2, 0, 0, long, 0.5, 0.2, 0.012)
      const n = Math.max(1, Math.round(long / 1.6))
      f.use('wood', joinery)
      for (let i = 0; i <= n; i++) f.box((long * i) / n, 0, 0, 0.12, 1.15, 0.12, 0.008)
      for (const y of [0.72, 1.02]) f.box(long / 2, y, 0, long, 0.07, 0.04, 0.004)
    })
  let x = -4.4
  for (const [a, b] of court.gates) {
    fence([x, court.z], [a, court.z])
    x = b
  }
  fence([x, court.z], [court.x1, court.z])
  fence([court.x1, court.z], [court.x1, court.gate[0]])
  fence([court.x1, court.gate[1]], [court.x1, wing.z0])
  return f
}
export function closGarden() {
  const { west, round, main, wing, court } = clos
  // The plan draws a hedge along the outside of every wall.
  hedge(west.x0 - 0.35, (round.z + west.z1) / 2, 0.42, west.z1 - round.z, 0.72)
  hedge((west.x0 + main.x0) / 2, west.z1 + 0.33, main.x0 - west.x0 - 0.3, 0.42, 0.72)
  hedge(7.4, west.z1 + 0.33, 3.4, 0.42, 0.72)
  hedge(wing.x1 + 0.33, (wing.z0 + wing.z1) / 2, 0.42, wing.z1 - wing.z0, 0.8)
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.78 + 0.085 * i)
    thicket(
      'laurel',
      [round.x + (round.r + 0.35) * Math.sin(a), round.z + (round.r + 0.35) * Math.cos(a)],
      [round.x + (round.r + 0.35) * Math.sin(a + 0.25), round.z + (round.r + 0.35) * Math.cos(a + 0.25)],
      3,
      { size: 0.85, depth: 0.2 },
    )
  }
  let x = -4.2
  for (const [a, b] of [...court.gates, [court.x1, 0]]) {
    thicket(
      'foliage',
      [x, court.z + 0.35],
      [a, court.z + 0.35],
      Math.max(4, Math.round((a - x) * 2.2)),
      {
        size: 0.75,
        depth: 0.3,
      },
    )
    x = b
  }
  for (const [a, b] of [
    [court.z + 0.3, court.gate[0]],
    [court.gate[1], wing.z0],
  ])
    thicket('foliage', [court.x1 - 0.35, a], [court.x1 - 0.35, b], 5, { size: 0.75, depth: 0.3 })
  // Some of it climbs.
  for (const z of [4.2, -2.1, -8.4])
    group(west.x0, 0, z, -90, () => climber(0, 0.4, 0.06, 0.9, 2.5, 0.6))
}
