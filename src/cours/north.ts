import { thicket } from '../bedding.ts'
import { climber, hedge, shorn } from '../gardens.ts'
import { group } from '../kit.ts'
import { Form, letters, type XYZ } from './form.ts'
import { clos, ringuet } from './northPlan.ts'

// Le Clos-Normand and the café of E. Ringuet et Cie. Ringuet stands behind Sweden in
// A45691. No photograph of Le Clos-Normand from the ground has been found. Walls, posts, doors, steps, hedges and boxes stand where plan
// VI of the official report draws them. The air photograph A-144_0025 gives the flat
// roofs, the skylight, the round roof terrace with its posts, and the heights to about
// half a metre. Inferred: colours, the glass between the posts, where the plan draws a
// double line, and all doors, which are plain and shut. No names, since none can be read.
type P = [number, number]
const sides = [-1, 1]
const lime = 0xeae2d1
const cream = 0xf1e6cb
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

// Window of the café: upright sides, then a bell that swings in to a round head.
// Heights and widths are scaled in A45691, 56 m from the camera.
const bell: P[] = [
  [1.62, 2.95],
  [1.42, 3.03],
  [1.2, 3.17],
  [1.03, 3.4],
  [0.87, 3.66],
  [0.6, 3.89],
  [0.3, 4.01],
  [0, 4.04],
]
const bellLine = (grow = 0): P[] => [
  ...bell.map(([x, y]): P => [-x - grow * Math.min(1, x), y + grow]),
  ...bell
    .slice(0, -1)
    .reverse()
    .map(([x, y]): P => [x + grow * Math.min(1, x), y + grow]),
]
const bellAt = (x: number) => {
  const a = Math.abs(x)
  for (let i = 1; i < bell.length; i++)
    if (a >= bell[i][0]) {
      const [[p, q], [r, t]] = [bell[i - 1], bell[i]]
      return t + ((a - r) / (p - r)) * (q - t)
    }
  return 4.04
}
const bellSill = 1.32
const bellHole = (x: number) =>
  ([[-1.62, bellSill], [1.62, bellSill], ...bellLine().reverse()] as number[][]).map(([a, b]): P => [
    a + x,
    b,
  ])
function bellWindow(f: Form, x: number) {
  const hole = bellHole(x)
  // Net curtains over the lower panes, a dark room above them.
  f.use('plaster', 0x2f2b25)
  f.slab(hole, -0.22, 0.01)
  f.use('plaster', 0xddd5c3, 0.9)
  for (let i = 0; i < 40; i++)
    f.box(x - 1.6 + (i + 0.5) * 0.08, bellSill, -0.17 + 0.012 * (i % 2), 0.078, 0.78, 0.012)
  f.use('pane', 0x8f9a98)
  f.slab(hole, -0.12, 0.006)
  f.use('wood', joinery)
  for (const s of sides)
    for (const at of [0.3, 0.95])
      f.box(x + s * at, bellSill, -0.095, 0.045, bellAt(at) - bellSill, 0.05, 0.004)
  f.box(x, 2.1, -0.093, 3.24, 0.045, 0.05, 0.004)
  f.box(x, 3.52, -0.093, 1.9, 0.045, 0.05, 0.004)
  for (const s of sides) f.box(x + s * 1.29, 2.86, -0.093, 0.68, 0.045, 0.05, 0.004)
  f.box(x, bellSill, -0.093, 3.24, 0.06, 0.05, 0.004)
  // A round moulding follows the head.
  f.use('limewash', cream)
  f.tube(
    bellLine(0.07).map(([a, b]) => [a + x, b, 0.01]),
    0.055,
    8,
  )
  f.box(x, bellSill - 0.09, 0.04, 3.5, 0.09, 0.16, 0.012)
}

export function ringuetPavilion() {
  const f = new Form(26)
  const { hall, loggia } = ringuet
  const { x0, x1, half, top } = hall
  const cornice = top - 0.62
  // The hall. A45691 and A73813X show the south wall and the east wall over the
  // veranda. The north wall repeats the south.
  const wall = (a: P, b: P, bells: boolean, named: boolean, holes: number[][][] = []) =>
    along(f, a, b, (long) => {
      const mid = long / 2
      f.use('limewash', cream)
      f.slab(
        box(0, 0, long, top),
        -0.25,
        0.25,
        bells ? [bellHole(mid - 3.1), bellHole(mid + 3.1)] : holes,
      )
      f.box(mid, cornice - 0.09, 0.05, long + 0.2, 0.1, 0.1, 0.012)
      f.box(mid, top - 0.07, 0.03, long + 0.12, 0.09, 0.12, 0.012)
      // A light trellis runs along the parapet.
      const n = Math.round(long / 0.24),
        w = long / n
      const board = named ? 2.15 : 0
      for (let i = 0; i < n; i++) {
        if (Math.abs((i + 0.5) * w - mid) < board) continue
        for (const s of sides)
          f.bar(
            [(i + 0.5 - s / 2) * w, cornice + 0.24, 0.012],
            [(i + 0.5 + s / 2) * w, top - 0.1, 0.012],
            0.022,
            0.02,
          )
      }
      if (named) {
        // The firm's name between two posts, on the south and east. A73813X shows both
        // in the winter after the fair, on boards that reach below the cornice. A line
        // of small letters under the name is unreadable and left out.
        const [foot, head] = [cornice - 0.12, top + 0.15]
        f.use('limewash', cream)
        f.box(mid, foot, 0.05, 2 * board, head - foot, 0.12, 0.008)
        for (const s of sides) f.box(mid + s * board, foot, 0.06, 0.15, head - foot, 0.17, 0.01)
        f.box(mid, head, 0.05, 2 * board + 0.2, 0.06, 0.2, 0.008)
        f.use('wood', 0x3b3934)
        const [y, z] = [cornice + 0.2, 0.112]
        letters(f, 'E. RINGUET', mid - 0.5, y, z, 2.7, 0.34, 0.052, 0.008)
        letters(f, 'ET', mid + 1.1, y + 0.02, z, 0.23, 0.17, 0.027, 0.008)
        letters(f, 'C', mid + 1.45, y + 0.02, z, 0.25, 0.34, 0.052, 0.008)
        letters(f, 'IE', mid + 1.75, y + 0.18, z, 0.18, 0.16, 0.026, 0.008)
      }
      if (!bells) return
      for (const s of sides) bellWindow(f, mid + s * 3.1)
      doors(f, mid, 2.1, 2.7)
    })
  wall([x0, half], [x1, half], true, true)
  wall([x1, -half], [x0, -half], true, false)
  wall([x0, -half], [x0, half], false, false)
  // An oval window under the name, over the roof of the veranda. A73813X and A45691.
  const [rx, ry, oy] = [0.93, 0.47, 4.02]
  const oval = (grow: number): P[] =>
    Array.from({ length: 40 }, (_, i) => {
      const t = (i / 20) * Math.PI
      return [half + (rx + grow) * Math.cos(t), oy + (ry + grow) * Math.sin(t)]
    })
  wall([x1, half], [x1, -half], false, true, [oval(0)])
  along(f, [x1, half], [x1, -half], () => {
    f.use('plaster', 0x35312a)
    f.slab(oval(0.02), -0.2, 0.01)
    f.use('pane', 0x8f9a98)
    f.slab(oval(0.01), -0.11, 0.006)
    f.use('wood', joinery)
    for (const u of [-0.62, -0.31, 0, 0.31, 0.62]) {
      const h = ry * Math.sqrt(1 - (u / rx) ** 2)
      f.box(half + u, oy - h, -0.08, 0.035, 2 * h, 0.04)
    }
    for (const v of [-0.16, 0.16]) {
      const w = rx * Math.sqrt(1 - (v / ry) ** 2)
      f.box(half, oy + v - 0.017, -0.078, 2 * w, 0.035, 0.044)
    }
    f.use('limewash', cream)
    const rim = oval(0.05).map(([a, b]): XYZ => [a, b, 0.01])
    f.tube([...rim, rim[0]], 0.04, 8)
  })
  veranda(f)
  // Flat roof behind the parapet, with a glazed roof over the hall.
  f.use('zinc', 0x7d8486)
  const y = top - 0.5
  f.quad([x0, y, half], [x1, y, half], [x1, y, -half], [x0, y, -half])
  const [a, b, d] = [-1.2, 4.6, 1.7]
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
// The veranda of glass before the east wall. Its white posts stand in pairs where
// plan VI has dots, and A45691 shows it from the south-east under the chestnuts.
function veranda(f: Form) {
  const { hall, loggia } = ringuet
  const { x1, half } = hall
  const [rail, head] = [1.12, 2.98]
  const run = (a: P, b: P, posts: number[], door: boolean) =>
    along(f, a, b, (long) => {
      f.use('wood', 0xeee9dc)
      for (const x of posts) {
        f.box(x, 0, -0.07, 0.13, head, 0.13, 0.008)
        f.box(x, head - 0.1, -0.07, 0.24, 0.1, 0.17, 0.02)
      }
      f.box(long / 2, head, -0.07, long, 0.2, 0.15, 0.006)
      const parts = door ? [posts.slice(0, 4), posts.slice(4)] : [posts]
      for (const part of parts)
        for (const [i, p] of part.slice(1).entries()) {
          const [u, w] = [part[i] + 0.065, p - 0.065]
          const mid = (u + w) / 2
          f.use('wood', 0xeee9dc)
          f.box(mid, rail - 0.07, -0.07, w - u, 0.07, 0.12, 0.008)
          f.box(mid, 0, -0.07, w - u, 0.1, 0.09, 0.008)
          // Squares of white lath under the rail.
          const n = Math.max(1, Math.round((w - u) / 0.2))
          for (let k = 1; k < n; k++) f.box(u + ((w - u) * k) / n, 0.1, -0.07, 0.035, rail - 0.17, 0.03)
          for (const y of [0.3, 0.51, 0.72, 0.9]) f.box(mid, y, -0.068, w - u, 0.035, 0.034)
          f.use('pane', 0x93a09d)
          f.slab(box(u, rail, w, head), -0.075, 0.006)
        }
      // Nothing is known of the room, so a plain dark screen closes it a step behind the glass.
      f.use('plaster', 0x4a4136)
      f.slab(box(0.9, 0, long - 0.9, head + 0.1), -0.95, 0.02)
      f.use('wood', 0x77705f)
      f.box(long / 2, 0, -0.5, long, 0.03, 0.9)
      if (door) doors(f, long / 2, posts[4] - posts[3] - 0.4, 2.6)
      // Lamps on iron arms, one at each pair of posts.
      for (const x of door ? [posts[3], posts[4]] : [posts[0]]) {
        f.use('metal', 0x35332f)
        f.tube(
          [
            [x, head + 0.1, 0.02],
            [x, head + 0.32, 0.2],
            [x, head + 0.3, 0.46],
            [x, head + 0.14, 0.5],
          ],
          0.012,
          6,
        )
        f.use('glaze', 0xf4f1e6)
        f.lathe(
          x,
          0.5,
          Array.from({ length: 9 }, (_, i) => {
            const t = (i / 8) * Math.PI
            return [head + 0.03 - 0.1 * Math.cos(t), 0.1 * Math.sin(t)] as [number, number]
          }),
          14,
        )
      }
    })
  run([x1, half], [loggia, half], [0.12, 0.4, 3.15, 4.18], false)
  run([loggia, half], [loggia, -half], [0.07, 0.58, 2.93, 3.41, 5.75, 6.28, 8.65, 9.23], true)
  run([loggia, -half], [x1, -half], [0.07, 1.1, 3.85, 4.13], false)
  // Flat roof with a deep white eave.
  f.use('wood', 0xeee9dc)
  f.box((x1 + loggia) / 2 + 0.17, head + 0.2, 0, loggia - x1 + 0.34, 0.2, 2 * half + 0.7, 0.02)
  f.use('zinc', 0x8a9092)
  f.box((x1 + loggia) / 2 + 0.17, head + 0.4, 0, loggia - x1 + 0.38, 0.03, 2 * half + 0.76, 0.006)
}
export function ringuetGarden() {
  const { hall, loggia, boxes } = ringuet
  const { x0, x1, half } = hall
  // Shrubs against the walls that the plan draws, except on the south, where A45691
  // shows the bare wall.
  for (const [a, b] of [
    [x0 - 0.2, -1.5],
    [1.5, x1],
  ])
    thicket('laurel', [a, -half - 0.35], [b, -half - 0.35], 8, { size: 0.55, depth: 0.2, uneven: 0.35 })
  thicket('laurel', [x0 - 0.35, -half], [x0 - 0.35, half], 15, { size: 0.55, depth: 0.2, uneven: 0.35 })
  // Flowers along the edge of the veranda's roof.
  const colours = [0xc4574a, 0xd98a86, 0xe6d5c0]
  for (const [a, b, n] of [
    [[x1 + 0.3, half - 0.1], [loggia - 0.1, half - 0.1], 10],
    [[loggia - 0.1, half - 0.4], [loggia - 0.1, -half + 0.4], 22],
  ] as [P, P, number][])
    thicket('bedding', a, b, n, { y: 3.4, size: 0.5, depth: 0.2, uneven: 0.5, colours })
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
