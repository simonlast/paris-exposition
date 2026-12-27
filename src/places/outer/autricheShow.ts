import { Vector3 } from 'three'
import paint from './autrichePapers.json' with { type: 'json' }
import { Form, type XYZ } from '../cours/form.ts'
import { deck, front, hallRoom, show as S, way } from './autrichePlan.ts'
import { bowl, bowlLamp, box, dish, flowersIn, soft, trunk, vase } from './autricheWares.ts'

// The two show halls behind the long hall and the room of papers, from photographs 259252, 259253
// and 260036 of the museum in Vienna and its coloured picture of the east end. The bars of the
// cases are painted in blocks of red, yellow, black and white, two rows to a bar.
type P = [number, number]
type Roll = () => number
const grey = 0xaeaca3
const lumps = 0xe4e0d5
const blocks = [0xece7da, 0x1f2023, 0xa83a26, 0xece7da, 0x23252b, 0xd0a02e, 0x1f2023, 0xa83a26]
const dice = (seed: number): Roll => {
  let n = seed
  return () => {
    const v = Math.sin(++n * 12.9898) * 43758.5453
    return v - Math.floor(v)
  }
}

export function autricheShow() {
  const f = new Form(636)
  f.at(0, deck, 0, 0, () => {
    floors(f)
    walls(f)
    for (const c of caseRows) frame(f, c)
    papers(f)
    column(f)
  })
  return f
}
export function autricheShowWares() {
  const f = new Form(637)
  f.at(0, deck, 0, 0, () => {
    southGoods(f)
    middleGoods(f)
    northGoods(f)
    cornerGoods(f)
    paperGoods(f)
  })
  return f
}
// The white cloth over the room of papers. Its roof light stands right above it.
export function autrichePaperSky() {
  const f = new Form(638)
  const { w, e, n, s, h } = S.papers
  f.use('cloth', 0xf6f3ea)
  f.quad(
    [w, deck + h + 0.03, n],
    [e, deck + h + 0.03, n],
    [e, deck + h + 0.03, s],
    [w, deck + h + 0.03, s],
  )
  return f
}

// ---- shell ----
function floors(f: Form) {
  // Dark tiles in straight rows, laid by hand and never quite in line.
  const size = 0.2
  f.use('stone', 0x8b8a84)
  f.box((S.w + S.papers.w) / 2, -0.06, (S.n + S.s + 0.3) / 2, S.papers.w - S.w, 0.058, S.s + 0.3 - S.n)
  const roll = dice(3)
  for (let j = 0; S.n + j * size < S.s + 0.3; j++)
    for (let i = -1; S.w + i * size < S.e; i++) {
      const x = S.w + (i + 0.05 * roll()) * size
      const [l, r] = [Math.max(S.w, x + 0.002), Math.min(S.e, x + size - 0.002)]
      const z = S.n + j * size
      // The ramp covers the first rows below the long hall.
      if (r <= l || (z < S.ramp[1] - 0.1 && l < hallRoom.south[1])) continue
      f.use('stone', [0x3f403f, 0x373837, 0x494946, 0x3b3b3a][Math.floor(4 * roll())], f.vary(0.08))
      const y = 0.0008 * roll()
      f.quad([l, y, z + size - 0.002], [r, y, z + size - 0.002], [r, y, z + 0.002], [l, y, z + 0.002])
    }
  // Down from the long hall, on the same grey cloth as its floor.
  const [a, b] = S.ramp
  const [l, r] = hallRoom.south
  const y = front.sill - deck
  f.use('stone', 0x8d877c)
  f.quad([l, 0.003, b], [r, 0.003, b], [r, y, a], [l, y, a])
  f.quad([S.w, 0.002, S.n + 0.4], [l, 0.002, S.n + 0.4], [l, 0.002, S.n], [S.w, 0.002, S.n])
}

function walls(f: Form) {
  const { w, e, n, s, h, end, six, papers: p } = S
  const wall = (
    x: number,
    z: number,
    turn: number,
    span: number,
    gaps: readonly (readonly [number, number, number])[] = [],
    high: number = h,
  ) =>
    f.at(x, 0, z, turn, () => {
      f.use('plaster', grey)
      const line: P[] = [[0, 0]]
      for (const [a, b, top] of gaps) line.push([a, 0], [a, top], [b, top], [b, 0])
      f.slab([...line, [span, 0], [span, high], [0, high]], -0.07, 0.07)
      for (const [a, b, top] of gaps) {
        f.quad([a, 0, -0.3], [a, 0, 0], [a, top, 0], [a, top, -0.3])
        f.quad([b, 0, 0], [b, 0, -0.3], [b, top, -0.3], [b, top, 0])
        f.quad([a, top, 0], [b, top, 0], [b, top, -0.3], [a, top, -0.3])
      }
    })
  const [l, r] = hallRoom.south
  const rise = front.sill - deck + hallRoom.door
  // North, broken by the ramp, up to the empty room.
  wall(w, n, 0, end - w, [[Math.max(0.001, l - w), r - w, rise]])
  // West, with the reveal of the glazed door to the gardens.
  wall(w, s, -90, s - n, [[s - 7.9, s - 6.9, 2.76]])
  // The south wall beside the window, then on either side of the way out.
  wall(S.a, s, 180, S.a - w)
  wall(way.l + 0.28, s, 180, way.l + 0.28 - S.a - S.bay * S.bays)
  wall(e, s, 180, e - way.r + 0.28)
  // The room without a photograph stays plain.
  wall(end + 0.2, six.n, 0, six.e - end - 0.2)
  wall(end + 0.2, six.s, -90, six.s - six.n)
  wall(six.e, six.n, 90, six.s - six.n)
  wall(end, n, 90, S.middle[1] - n)
  const cross = (z: number, turn: number) => {
    const span = e - end
    const [a, b] = turn ? [e - six.r, e - six.l] : [six.l - end, six.r - end]
    wall(turn ? e : end, z, turn, span, [[a, b, 2.6]])
  }
  cross(six.s, 180)
  cross(six.s + 0.25, 0)
  wall(e, six.s + 0.25, 90, s - six.s - 0.25, [
    [p.door[0] - six.s - 0.25, p.door[1] - six.s - 0.25, p.top],
  ])
  // A pale moulding round the door to the papers.
  f.at(e, 0, p.door[0], 90, () => {
    const d = p.door[1] - p.door[0]
    f.use('plaster', 0xc9c6bb)
    f.slab(
      [
        [-0.05, 0],
        [0, 0],
        [0, p.top],
        [d, p.top],
        [d, 0],
        [d + 0.05, 0],
        [d + 0.05, p.top + 0.05],
        [-0.05, p.top + 0.05],
      ],
      0,
      0.012,
    )
  })
  // Ceiling in one piece with the soffit of the passage.
  f.use('plaster', 0xb9b7ae)
  f.box((w + e) / 2, h, (n + s + 0.35) / 2, e - w + 0.1, 0.25, s + 0.35 - n + 0.1)
  // Walls of shells and leaves, pressed in plaster, run where wall or case meets the ceiling.
  const runs: readonly (readonly [number, number, number, number])[] = [
    [w, S.south, -90, S.south - S.north],
    [S.a, S.middle[0], 180, 0],
    [S.a, S.north, 0, end - S.a],
    [end, S.middle[0], 180, end - S.a],
    [S.a, S.middle[1], 0, end + 0.2 - S.a],
    [S.a + S.bay * S.bays, S.south, 180, S.bay * S.bays],
    [S.corner.w, S.south, 180, S.corner.w - S.a - S.bay * S.bays],
    [end + 0.2, six.s + 0.25, 0, S.corner.w - end - 0.2],
    [S.corner.w, S.corner.s, 0, e - S.corner.w],
    [e, S.corner.s, 90, S.corner.n2 - S.corner.s],
    [e, S.corner.n2, 180, e - S.corner.w],
    [S.a, S.middle[1], -90, S.middle[1] - S.middle[0]],
  ]
  runs.forEach(([x, z, turn, long], k) => long && f.at(x, 0, z, turn, () => ruffle(f, long, k)))
  for (let k = 0; k < 6; k++) bowlLamp(f, S.a + 0.7 + k * 1.75, h, (S.middle[1] + S.south) / 2)
  for (let k = 0; k < 5; k++) bowlLamp(f, S.a + 0.9 + k * 2, h, (S.north + S.middle[0]) / 2)
  bowlLamp(f, (six.l + six.r) / 2, h, (six.n + six.s) / 2)
  bowlLamp(f, (six.l + six.r) / 2, h, 10.5)
}
// Crumpled shells and leaves in a band 0.26 m high, each a fan of ribs turned its own way.
function ruffle(f: Form, long: number, seed: number) {
  const roll = dice(seed * 91)
  const foot = S.top + 0.015
  const tall = S.h - foot
  f.use('stucco', lumps, 0.92)
  f.box(long / 2, foot, 0.02, long, tall, 0.04)
  for (let x = 0.05; x < long; x += 0.05 + 0.035 * roll()) {
    const [r, turn, open] = [0.08 + 0.06 * roll(), roll() * 6.28, 1.5 + 1.6 * roll()]
    const y = foot + 0.06 + (tall - 0.12) * roll()
    const [n, m] = [14, 4]
    const deep = 0.045 + 0.035 * roll()
    f.use('stucco', lumps, f.vary(0.05))
    const at = (i: number, j: number): XYZ => {
      const [a, t] = [turn + open * (i / n - 0.5), 0.12 + (0.88 * j) / m]
      const wave = Math.cos((i * Math.PI) / 1.75)
      const q = r * t * (1 + 0.07 * wave * t)
      return [
        Math.max(-0.02, Math.min(long + 0.02, x + q * Math.cos(a))),
        Math.max(foot, Math.min(S.h - 0.004, y + q * Math.sin(a))),
        0.042 +
          deep *
            Math.sin(Math.PI * Math.min(1, 0.2 + 0.72 * t)) *
            (0.8 + 0.2 * Math.cos((i / n - 0.5) * Math.PI)) +
          0.011 * t * wave,
      ]
    }
    mesh(f, at, n, m)
  }
}
// A grid with smooth normals that face the viewer in front.
function mesh(f: Form, at: (i: number, j: number) => XYZ, n: number, m: number) {
  const v = (i: number, j: number) =>
    new Vector3(...at(Math.max(0, Math.min(n, i)), Math.max(0, Math.min(m, j))))
  const normal = (i: number, j: number) => {
    const q = v(i + 1, j)
      .sub(v(i - 1, j))
      .cross(v(i, j + 1).sub(v(i, j - 1)))
      .normalize()
    return q.z < 0 ? q.negate() : q
  }
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [
        [i, j],
        [i, j + 1],
        [i + 1, j + 1],
        [i + 1, j],
      ] as P[]
      const side =
        v(...b)
          .sub(v(...a))
          .cross(v(...c).sub(v(...a))).z > 0
      const face = (p: P, q: P, r: P) =>
        side
          ? f.tri(at(...p), at(...q), at(...r), [normal(...p), normal(...q), normal(...r)])
          : f.tri(at(...p), at(...r), at(...q), [normal(...p), normal(...r), normal(...q)])
      face(a, b, c)
      face(a, c, d)
    }
}

// The tiled column in the lobby, wound with vines between double lines, under a crown of points.
// Photograph 259252 shows it from the north. The figure on top of it is still missing.
function column(f: Form) {
  const { x, z, r } = S.column
  const [foot, top] = [0.36, 1.78]
  f.use('stone', 0xcdc8bb)
  f.lathe(
    x,
    z,
    [
      [0, r + 0.02],
      [foot - 0.01, r + 0.02],
      [foot, r + 0.012],
      [foot, r],
    ],
    48,
  )
  f.use('glaze', 0xd9d4c4)
  f.lathe(
    x,
    z,
    [
      [foot, r],
      [top, r],
    ],
    48,
  )
  const on = (a: number, y: number, out = 0.002): XYZ => [
    x + (r + out) * Math.sin(a),
    y,
    z + (r + out) * Math.cos(a),
  ]
  // Tile joints.
  f.use('stone', 0xa9a496)
  for (let k = 0; k < 6; k++)
    f.tube([on((k * Math.PI) / 3, foot, 0), on((k * Math.PI) / 3, top, 0)], 0.0016, 4)
  for (const y of [0.72, 1.08, 1.43])
    f.tube(
      Array.from({ length: 49 }, (_, i) => on((i * Math.PI) / 24, y, 0)),
      0.0016,
      4,
    )
  // A turn climbs 0.9 m, to the right as seen. Two bands, so a line comes every 0.45 m.
  const climb = 0.9
  const ink = 0x4a5646
  const lane = (from: number, turnBy: number) => {
    const pts: XYZ[][] = [[]]
    for (let i = 0; i <= 200; i++) {
      const y = from + (i / 200) * (top + climb)
      const wave = turnBy * 0.02 * Math.sin(i * 0.5)
      if (y + wave > foot + 0.012 && y + wave < top - 0.012)
        pts[pts.length - 1].push(on((i / 200) * ((top + climb) / climb) * 2 * Math.PI, y + wave, 0.001))
      else if (pts[pts.length - 1].length) pts.push([])
    }
    for (const p of pts) if (p.length > 1) f.tube(p, 0.0034, 5)
  }
  for (let k = 0; k < 2; k++) {
    const y = foot - climb + (k * climb) / 2
    f.use('glaze', ink)
    lane(y, 0)
    lane(y + 0.026, 0)
    lane(y + climb / 4 + 0.013, 1)
    // Leaves on short stalks to either side of the stem, drawn in outline.
    for (let i = 0; i < 200; i += 2) {
      const h = y + climb / 4 + 0.013 + (i / 200) * (top + climb) + 0.02 * Math.sin(i * 0.5)
      if (h < foot + 0.09 || h > top - 0.09) continue
      const a = (i / 200) * ((top + climb) / climb) * 2 * Math.PI
      const side = (i / 2) % 2 ? 1 : -1
      const q = 0.024 + 0.011 * Math.abs(Math.sin(i * 2.3))
      const lean = side * 1.57 + 0.5 * Math.sin(i * 1.7)
      const [ca, ch] = [a + ((q + 0.014) * Math.cos(lean)) / r, h + (q + 0.014) * Math.sin(lean)]
      const rim = Array.from({ length: 25 }, (_, j) => {
        const t = (j * Math.PI) / 12
        const e = q * (0.8 + 0.2 * Math.cos(3 * t)) * (1 + 0.25 * Math.cos(t))
        return on(ca + (e * Math.cos(t + lean)) / r, ch + e * Math.sin(t + lean))
      })
      f.use('glaze', side > 0 ? 0xaeb596 : 0xb9a79f)
      for (let j = 1; j < rim.length; j++) f.tri(on(ca, ch, 0.0025), rim[j - 1], rim[j])
      f.use('glaze', ink)
      f.tube(rim, 0.0021, 4)
      f.tube(
        [on(a, h), on(ca + (0.6 * q * Math.cos(lean)) / r, ch + 0.6 * q * Math.sin(lean), 0.003)],
        0.0019,
        4,
      )
    }
  }
  // The crown: a band and twenty points that lean out.
  f.use('glaze', 0xc9c4b2)
  f.lathe(
    x,
    z,
    [
      [top, r],
      [top, r + 0.016],
      [top + 0.1, r + 0.02],
      [top + 0.1, r - 0.02],
    ],
    48,
  )
  f.lathe(
    x,
    z,
    [
      [top + 0.1, r - 0.01],
      [top + 0.1, 0],
    ],
    48,
  )
  for (let k = 0; k < 20; k++) {
    const [a, d] = [(k * Math.PI) / 10, Math.PI / 21]
    const tip = on(a, top + 0.165, 0.04)
    const [p, q] = [on(a - d, top + 0.09, 0.018), on(a + d, top + 0.09, 0.018)]
    const back = on(a, top + 0.09, -0.03)
    f.use('glaze', 0xc9c4b2)
    f.tri(p, q, tip)
    f.tri(q, back, tip)
    f.tri(back, p, tip)
    f.use('glaze', ink)
    f.bar(on(a - d, top + 0.02, 0.018), on(a, top + 0.085, 0.022), 0.004, 0.003)
    f.bar(on(a, top + 0.085, 0.022), on(a + d, top + 0.02, 0.018), 0.004, 0.003)
  }
}

// ---- cases ----
type Case = { x: number; z: number; turn: number; widths: number[]; ends?: [boolean, boolean] }
const bays = (n: number) => Array.from({ length: n }, () => S.bay)
const long = S.end - S.a
const { corner } = S
const caseRows: readonly Case[] = [
  { x: S.a + S.bay * S.bays, z: S.south, turn: 180, widths: bays(S.bays), ends: [true, true] },
  { x: S.a, z: S.middle[1], turn: 0, widths: [...bays(9), long - 9 * S.bay], ends: [true, false] },
  { x: S.end, z: S.middle[0], turn: 180, widths: [long - 9 * S.bay, ...bays(9)], ends: [false, true] },
  { x: S.a, z: S.north, turn: 0, widths: [...bays(9), long - 9 * S.bay], ends: [true, false] },
  // The ends of the rows, seen from the lobby and from the passage.
  { x: S.a, z: S.south, turn: -90, widths: [-1] },
  { x: S.a, z: S.middle[0], turn: 90, widths: [S.middle[1] - S.middle[0]] },
  { x: S.a, z: S.n, turn: 90, widths: [S.north - S.n] },
  { x: S.a, z: S.s, turn: -90, widths: [S.s - S.south] },
  { x: S.a + S.bay * S.bays, z: S.south, turn: 90, widths: [S.s - S.south] },
  // Two single cases beside the door to the papers.
  { x: corner.w, z: corner.s, turn: 0, widths: [S.e - corner.w] },
  { x: corner.w, z: corner.n, turn: 90, widths: [corner.s - corner.n] },
  { x: S.e, z: corner.n2, turn: 180, widths: [S.e - corner.w] },
  { x: corner.w, z: S.s, turn: -90, widths: [S.s - corner.n2] },
].filter(({ widths }) => widths[0] > 0) as Case[]

let bar = 0
// A bar of coloured blocks, two rows wide, their joints out of step. (x, y) is its lower or left end.
function painted(f: Form, x: number, y: number, len: number, wide: number, up: boolean, z = 0) {
  const roll = dice(++bar * 37)
  const half = wide / 2
  for (const e of [-1, 1]) {
    let last = -1
    for (let t = 0; t < len - 1e-4;) {
      let step = 0.05 + 0.2 * roll() ** 1.6
      if (len - t - step < 0.035) step = len - t
      let k = Math.floor(blocks.length * roll())
      if (blocks[k] === last) k = (k + 1) % blocks.length
      last = blocks[k]
      f.use('wood', last, f.vary(0.05))
      if (up) f.box(x + (e * half) / 2, y + t, z - 0.022, half, step, 0.044)
      else f.box(x + t + step / 2, y + (e < 0 ? 0 : half), z - 0.02, step, half, 0.04)
      t += step
    }
  }
}
function frame(f: Form, c: Case) {
  bar = Math.round(c.x * 10 + c.z * 7 + c.turn)
  const [base, low, high, top] = S.rows
  const total = c.widths.reduce((a, b) => a + b, 0)
  f.at(c.x, 0, c.z, c.turn, () => {
    let x = 0
    const at = [0, ...c.widths.map((w) => (x += w))]
    at.forEach((u, i) =>
      painted(
        f,
        i === 0 ? u + 0.03 : i === at.length - 1 ? u - 0.03 : u,
        0,
        top + 0.012,
        0.06,
        true,
        0.002,
      ),
    )
    painted(f, 0, base - 0.055, total, 0.055, false)
    painted(f, 0, top - 0.045, total, 0.055, false)
    for (const y of [low, high]) painted(f, 0, y - 0.016, total, 0.032, false, -0.004)
    f.use('plaster', 0xd9d6ca)
    f.box(total / 2, 0, -0.03, total, base - 0.05, 0.04)
    f.use('pane', 0xe4ebe8)
    f.quad([0, base, -0.024], [total, base, -0.024], [total, top, -0.024], [0, top, -0.024])
  })
}

// ---- goods ----
const pale = 0xdedacd
const cloths = [0xa83a26, 0x34466a, 0xd0a02e, 0x5a4354, 0x4b6a52, 0x24211f, 0xded4bd, 0xc46a3a]
const leathers = [0x3a241a, 0x5a3320, 0x231c19, 0x74472a, 0x4a1d1c]
const base = S.rows[0]
function plinth(f: Form, x: number, z: number, w: number, h: number, d: number) {
  f.use('plaster', pale)
  f.box(x, base, z, w, h, d, 0.004)
  return base + h
}
// A lamp with a foot and one of the shades that stood in the south row.
function lamp(f: Form, h: number, r: number, kind: number, colour: number) {
  f.use('wood', 0x2a231e)
  f.lathe(
    0,
    0,
    [
      [0, 0.09],
      [0.015, 0.09],
      [0.03, 0.03],
      [h * 0.3, 0.016],
      [h * 0.34, 0.03],
      [h * 0.4, 0.014],
      [h * 0.72, 0.011],
    ],
    18,
  )
  const lines: readonly (readonly P[])[] = [
    [
      [0.58, 1],
      [0.7, 0.96],
      [0.84, 0.72],
      [0.95, 0.4],
      [1, 0.12],
    ],
    [
      [0.62, 1],
      [1, 0.16],
    ],
    [
      [0.55, 0.45],
      [0.62, 0.8],
      [0.75, 1],
      [0.88, 0.8],
      [0.96, 0.4],
    ],
  ]
  const line = lines[kind]
  const ribs = 12
  const p = (i: number, j: number, scallop = 1): XYZ => {
    const a = (i * Math.PI) / ribs / 2
    const pinch = 1 - (kind === 1 ? 0.03 : 0.07) * Math.abs(Math.sin((a * ribs) / 2)) * scallop
    return [r * line[j][1] * pinch * Math.sin(a), line[j][0] * h, r * line[j][1] * pinch * Math.cos(a)]
  }
  for (let j = 1; j < line.length; j++)
    for (let i = 0; i < ribs * 4; i++) {
      f.use('leaf', colour, i % 4 === 0 ? 0.8 : 1)
      f.quad(p(i, j - 1), p(i + 1, j - 1), p(i + 1, j), p(i, j))
    }
  f.use('metal', 0xb8934a)
  f.lathe(
    0,
    0,
    [
      [h * line[line.length - 1][0], 0.02],
      [h * 1.02, 0.012],
      [h * 1.05, 0],
    ],
    12,
  )
}
// A cloth laid over an edge: a flat part, then a fall in folds.
function fall(
  f: Form,
  x: number,
  y: number,
  z: number,
  w: number,
  drop: number,
  colour: number,
  line: number,
  seed: number,
) {
  const [n, m] = [30, 24]
  soft(
    f,
    (i, j) => {
      const [u, t] = [i / n - 0.5, j / m]
      const down = Math.max(0, t - 0.2) / 0.8
      const flat = Math.min(1, t / 0.2)
      const fold = 0.022 * down * Math.sin(u * 17 + seed + 2 * Math.sin(3 * down + seed))
      return [
        x + u * w * (1 - 0.16 * down * Math.sin(seed)) + 0.03 * down * Math.sin(seed * 3),
        y + 0.004 - drop * down * (1 + 0.12 * Math.sin(u * 7 + seed)),
        z - 0.2 * (1 - flat) + 0.012 + fold + 0.02 * down,
      ]
    },
    n,
    m,
    (i, j) =>
      seed % 3 < 1
        ? Math.floor(j / 2) % 5 === 1
          ? line
          : colour
        : seed % 3 < 2
          ? (i * 3 + j * 5) % 17 < 2
            ? line
            : colour
          : i % 10 === 4 || i % 10 === 6
            ? line
            : colour,
  )
}
function basket(f: Form, r: number, h: number, colour: number) {
  const n = 28
  for (let j = 0; j < Math.round(h / 0.016); j++) {
    f.use('wood', colour, f.vary(0.12))
    const y = 0.008 + j * 0.016
    const q = r * (0.72 + 0.28 * Math.sqrt(y / h))
    f.tube(
      Array.from({ length: n + 1 }, (_, i): XYZ => {
        const a = (i * 2 * Math.PI) / n
        const o = q + 0.004 * ((i + j) % 2 ? 1 : -1)
        return [o * Math.sin(a), y, o * Math.cos(a)]
      }),
      0.0085,
      5,
    )
  }
  f.use('wood', colour, 0.8)
  f.tube(
    Array.from({ length: 15 }, (_, i): XYZ => [
      r * 0.98 * Math.cos((i * Math.PI) / 14),
      h + r * 0.95 * Math.sin((i * Math.PI) / 14),
      0,
    ]),
    0.009,
    7,
  )
}
function bag(f: Form, w: number, h: number, colour: number) {
  f.use('wood', colour)
  const d = 0.07
  f.slab(
    [
      [-w / 2, 0],
      [w / 2, 0],
      [w * 0.46, h * 0.8],
      [w * 0.4, h],
      [-w * 0.4, h],
      [-w * 0.46, h * 0.8],
    ],
    -d / 2,
    d,
    [],
    true,
  )
  f.use('wood', colour, 0.8)
  f.slab(
    [
      [-w * 0.43, h * 0.98],
      [w * 0.43, h * 0.98],
      [w * 0.4, h * 0.5],
      [0, h * 0.42],
      [-w * 0.4, h * 0.5],
    ].reverse() as P[],
    d / 2,
    0.006,
  )
  f.tube(
    [
      [-w * 0.24, h, 0],
      [-w * 0.2, h * 1.45, 0],
      [w * 0.2, h * 1.45, 0],
      [w * 0.24, h, 0],
    ],
    0.007,
    7,
  )
  f.use('metal', 0xc3a25c)
  f.box(0, h * 0.43, d / 2 + 0.007, 0.022, 0.028, 0.006, 0.001)
}
// The south row in front of the window: pale posts and shelves at many heights with lamps, bags,
// baskets, vases and cloths.
function southGoods(f: Form) {
  const back = (S.south + S.s) / 2 + 0.02
  f.use('plaster', 0xcfcbbe)
  f.box(S.a + (S.bay * S.bays) / 2, base - 0.05, back, S.bay * S.bays, 0.05, 0.56)
  const roll = dice(400)
  for (let i = 0; i < S.bays; i++) {
    const x = S.a + S.bay * (i + 0.5)
    const [l, r] = [x - 0.24, x + 0.24]
    const [ha, hb] = [0.35 + 1.25 * roll(), 0.12 + 0.55 * roll()]
    const a = plinth(f, i % 2 ? l : r, back + 0.08, 0.34, ha, 0.26)
    const b = plinth(f, i % 2 ? r : l, back - 0.06, 0.38, hb, 0.3)
    const put = (u: number, y: number, z: number, turn: number, fn: () => void) =>
      f.at(u, y, z, turn, fn)
    const c = cloths[Math.floor(8 * roll())]
    put(i % 2 ? l : r, a, back + 0.08, 180, () => {
      if (i % 3 === 0) lamp(f, 0.62, 0.2, i % 2, [0xe6dcc3, 0xc9a566][i % 2])
      else if (i % 3 === 1) vase(f, i, 0.42, i % 2 ? 0x34466a : 0xe2dac8, 0xb4643a, [0, 3][i % 2])
      else {
        vase(f, 2, 0.3, 0x7a3c2c, 0xd8c79a, 3)
        flowersIn(f, 0.29, 0.22, 24, [0xe9dfd0, 0xd9b04a, 0xd9774b])
      }
    })
    put(i % 2 ? r : l, b, back - 0.06, 180 + 20 * (roll() - 0.5), () => {
      if (i % 4 === 0) bag(f, 0.26, 0.19, leathers[i % 5])
      else if (i % 4 === 1) basket(f, 0.15, 0.15, 0x7a5a35)
      else if (i % 4 === 2) lamp(f, 0.5, 0.15, 2, 0xe9e2cf)
      else trunk(f, 0.3, 0.17, 0.2, leathers[i % 5])
    })
    put(x + 0.04, base, S.south + 0.14, 180 + 30 * (roll() - 0.5), () => {
      if (i % 3 === 0) box(f, 0.24, 0.07, 0.14, leathers[(i + 2) % 5])
      else if (i % 3 === 1) bag(f, 0.2, 0.13, leathers[(i + 1) % 5])
      else bowl(f, 0.1, 0xe2dac8, c)
    })
    // A shelf at the second rail in every other bay.
    if (i % 2 === 0) {
      f.use('plaster', pale)
      f.box(x - 0.1, S.rows[2], back, 0.72, 0.022, 0.4, 0.003)
      put(x - 0.26, S.rows[2] + 0.022, back, 180, () => vase(f, 1 + i, 0.26, 0xe2dac8, c, 1))
      put(x + 0.06, S.rows[2] + 0.022, back + 0.03, 180, () => vase(f, 3 + i, 0.32, c, 0xe2dac8, 4))
    } else fall(f, x + 0.1, S.rows[2] + 0.36, back, 0.36, 0.95, c, 0x24211f, i)
    if (i % 2) {
      f.use('wood', 0x2a231e)
      f.tube(
        [
          [x - 0.12, S.rows[2] + 0.34, back - 0.1],
          [x + 0.34, S.rows[2] + 0.34, back - 0.1],
        ],
        0.009,
        7,
      )
      f.tube(
        [
          [x + 0.34, base, back - 0.1],
          [x + 0.34, S.rows[2] + 0.36, back - 0.1],
        ],
        0.012,
        7,
      )
    }
  }
}
// The double row between the halls, parted by pale screens and hung with printed cloths.
function middleGoods(f: Form) {
  const mid = (S.middle[0] + S.middle[1]) / 2
  f.use('plaster', 0xcfcbbe)
  f.box(S.a + long / 2, base - 0.05, mid, long - 0.02, 0.05, S.middle[1] - S.middle[0] - 0.06)
  const roll = dice(900)
  for (let i = 0; i < 10; i++) {
    const w = i < 9 ? S.bay : long - 9 * S.bay
    const x = S.a + S.bay * i + w / 2
    if (w < 0.4) continue
    f.use('plaster', pale)
    if (i % 3 !== 1) f.box(x, base, mid, w * 0.94, S.top - base, 0.03)
    for (const side of [1, -1]) {
      const [c, d] = [cloths[Math.floor(8 * roll())], cloths[Math.floor(8 * roll())]]
      f.at(x, 0, mid, side > 0 ? 0 : 180, () => {
        const k = (i + (side > 0 ? 0 : 4)) % 4
        if (k === 0) {
          // A tailor's stand with a length of cloth, no figure.
          fall(f, -0.18, S.rows[2] + 0.55, 0.24, 0.5, 2.1, c, d === c ? 0x24211f : d, i)
          f.at(0.26, plinth(f, 0.26, 0.28, 0.3, 0.45, 0.26), 0.28, 0, () =>
            vase(f, i, 0.3, d, 0xe2dac8, 4),
          )
        } else if (k === 1) {
          const top = plinth(f, -0.24, 0.24, 0.36, 0.8 + 0.4 * roll(), 0.28)
          f.at(-0.24, top, 0.24, 0, () => lamp(f, 0.55, 0.18, i % 3, 0xe6dcc3))
          f.at(0.22, plinth(f, 0.22, 0.26, 0.4, 0.3, 0.32), 0.26, 0, () =>
            basket(f, 0.16, 0.17, 0x8a6a40),
          )
          f.at(0.24, base, 0.4, 20, () => dish(f, 0.09, 0xe2dac8, 0x34466a))
        } else if (k === 2) {
          for (const [y, q] of [
            [S.rows[1], 0],
            [S.rows[2], 1],
          ] as const) {
            f.use('plaster', pale)
            f.box(0, y, 0.24, w * 0.8, 0.02, 0.36, 0.003)
            for (let j = 0; j < 3; j++)
              f.at(-0.26 + 0.26 * j, y + 0.021, 0.22 + 0.05 * (j % 2), 15 * j, () =>
                (j + q) % 2
                  ? bag(f, 0.2, 0.15, leathers[(i + j) % 5])
                  : vase(f, i + j, 0.24, j ? 0xe2dac8 : c, d, [0, 4][j % 2]),
              )
          }
          f.at(0, base, 0.26, -12, () => trunk(f, 0.46, 0.26, 0.26, leathers[i % 5]))
        } else {
          fall(f, 0.18, S.rows[2] + 0.62, 0.2, 0.34, 1.3, d, 0xe2dac8, i + 1)
          fall(f, -0.16, S.rows[2] + 0.3, 0.26, 0.36, 1.5, c, 0x24211f, i + 2)
          for (let j = 0; j < 4; j++)
            f.at(-0.28 + 0.18 * j, base, 0.32, 30 * j, () =>
              box(f, 0.13, 0.05 + 0.02 * j, 0.1, leathers[(i + j) % 5]),
            )
        }
      })
    }
  }
}
// Shallow cases against the wall of the long hall.
function northGoods(f: Form) {
  const roll = dice(1500)
  for (let i = 0; i < 9; i++) {
    const x = S.a + S.bay * (i + 0.5)
    for (const y of [base, S.rows[1], S.rows[2]]) {
      f.use('plaster', pale)
      f.box(x, y - 0.02, (S.n + S.north) / 2 - 0.02, S.bay, 0.02, 0.54)
      for (let j = 0; j < 3; j++) {
        const c = cloths[Math.floor(8 * roll())]
        const light = roll() < 0.6
        f.at(
          x - 0.32 + 0.32 * j + 0.06 * (roll() - 0.5),
          y,
          S.n + 0.2 + 0.22 * roll(),
          40 * (roll() - 0.5),
          () => {
            const k = Math.floor(roll() * 6)
            if (k < 3)
              vase(
                f,
                Math.floor(roll() * 5),
                0.2 + 0.22 * roll(),
                light ? 0xe2dac8 : c,
                light ? c : 0xcdbf9f,
                [0, 4, 3, 4, 1][Math.floor(roll() * 5)],
              )
            else if (k === 3) bowl(f, 0.11 + 0.03 * roll(), light ? 0xe2dac8 : c, light ? c : 0xcdbf9f)
            else if (k === 4) box(f, 0.18, 0.1, 0.13, leathers[Math.floor(roll() * 5)])
            else f.at(0, 0.12, -0.05, 0, () => dish(f, 0.12, 0xe2dac8, c), 1.35)
          },
        )
      }
    }
  }
}
// Beside the door to the papers. The north case is as in the coloured picture: a dark lamp and a
// leather screen on the shelf, below it a pale lamp, dried twigs in a turned bowl and a shawl.
function cornerGoods(f: Form) {
  const x = (corner.w + S.e) / 2
  const z = (corner.n + corner.s) / 2
  f.use('plaster', grey)
  f.box(x, base - 0.05, z, S.e - corner.w - 0.02, 0.05, corner.s - corner.n - 0.02)
  f.use('wood', 0x25201d)
  f.box(x, S.rows[1] - 0.012, z, S.e - corner.w - 0.08, 0.024, corner.s - corner.n - 0.1, 0.003)
  f.box(x - 0.12, base, z + 0.1, 0.045, S.rows[1] - base, 0.045)
  const y = S.rows[1] + 0.012
  f.at(x - 0.1, y, z + 0.02, 0, () => lamp(f, 0.62, 0.15, 1, 0x26211f))
  f.at(x + 0.22, y, z - 0.08, -8, () => box(f, 0.2, 0.46, 0.03, 0x4a2a1c, false))
  f.at(x - 0.36, y, z + 0.08, 20, () => {
    f.use('wood', 0x3a1f18)
    f.box(0, 0, 0, 0.13, 0.17, 0.02, 0.003)
    f.use('leaf', 0xc98a62)
    f.box(0, 0.025, 0.008, 0.09, 0.12, 0.005)
  })
  f.at(x + 0.02, base, z - 0.02, 0, () => lamp(f, 0.72, 0.14, 1, 0xe9e2cf))
  f.at(x - 0.3, base, z - 0.1, 0, () => vase(f, 2, 0.36, 0xc79a34, 0x4a3a2a, 4))
  f.at(x + 0.2, base, z + 0.06, 0, () => {
    f.use('wood', 0x1f1a18)
    f.lathe(
      0,
      0,
      [
        [0, 0.09],
        [0.03, 0.12],
        [0.05, 0.11],
        [0.1, 0.15],
        [0.12, 0.14],
        [0.2, 0.17],
        [0.23, 0.16],
        [0.26, 0.17],
        [0.255, 0.15],
        [0.2, 0.14],
      ],
      26,
    )
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4
      const [c, s] = [Math.cos(a), Math.sin(a)]
      f.tube(
        [
          [0.05 * c, 0.18, 0.04 * s],
          [0.12 * c, 0.36, 0.07 * s],
          [0.2 * c, 0.5 + 0.03 * k, 0.1 * s],
        ],
        (t) => 0.008 - 0.005 * t,
        6,
      )
      f.tube(
        [
          [0.12 * c, 0.36, 0.07 * s],
          [0.1 * c + 0.08 * s, 0.5, 0.1 * s],
        ],
        0.0045,
        5,
      )
    }
  })
  fall(f, x - 0.34, S.rows[1] - 0.05, z + 0.05, 0.3, 0.6, 0x7a3b34, 0xd8c79a, 1)
  // The south one is only an edge in the pictures.
  const zs = (corner.n2 + S.s) / 2
  f.use('plaster', grey)
  f.box(x, base - 0.05, zs, S.e - corner.w - 0.02, 0.05, S.s - corner.n2 - 0.02)
  f.at(x - 0.1, plinth(f, x - 0.1, zs, 0.4, 0.7, 0.3), zs, 180, () =>
    vase(f, 4, 0.5, 0x34466a, 0xe2dac8, 0),
  )
  f.at(x + 0.3, base, zs, 180, () => basket(f, 0.14, 0.18, 0x7a5a35))
}

// ---- the room of papers ----
const spines = [
  0x35548c, 0x9fb4c4, 0xe3dfd0, 0x5b4a86, 0x2a2c3a, 0xb9b04a, 0x6f8f6a, 0xe3dfd0, 0x274066, 0x8a6aa0,
]
function papers(f: Form) {
  const { w, e, n, s, h } = S.papers
  f.use('stone', 0xb1aa9c)
  f.box((w + e) / 2 - 0.12, -0.05, (n + s) / 2, e - w + 0.26, 0.052, s - n)
  f.use('plaster', 0x24262b)
  for (const [x, z, turn, span] of [
    [w, n, 0, e - w],
    [e, n, 90, s - n],
    [e, s, 180, e - w],
  ] as const)
    f.at(x, 0, z, turn, () =>
      f.slab(
        [
          [0, 0],
          [span, 0],
          [span, h],
          [0, h],
        ],
        -0.06,
        0.06,
      ),
    )
  f.at(w, 0, s, -90, () => {
    const [a, b] = [s - S.papers.door[1], s - S.papers.door[0]]
    f.use('plaster', grey)
    f.slab(
      [
        [0, 0],
        [a, 0],
        [a, S.papers.top],
        [b, S.papers.top],
        [b, 0],
        [s - n, 0],
        [s - n, h],
        [0, h],
      ],
      -0.06,
      0.06,
    )
  })
  // Pale bars under the cloth ceiling.
  f.use('wood', 0x2a2724)
  for (let k = 0; k <= 5; k++) f.box(w + ((e - w) * k) / 5, h - 0.02, (n + s) / 2, 0.035, 0.03, s - n)
  for (let k = 0; k <= 2; k++) f.box((w + e) / 2, h - 0.021, n + ((s - n) * k) / 2, e - w, 0.03, 0.035)
}
// Colours in the order in which the coloured picture shows them, with the width of each.
const strip = (code: string) =>
  (code.match(/.{7}/g) ?? []).map(
    (q) => [parseInt(q.slice(0, 6), 16), parseInt(q[6], 16) * paint.step] as const,
  )
// Standing spines in the colours of the picture, or in ours where it does not reach.
function books(
  f: Form,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  code?: string,
  turn = 1,
) {
  const roll = dice(seed)
  const row = code ? strip(code) : []
  for (let u = 0, k = 0; u < w - 0.006; k++) {
    const [c, wide] = row.length
      ? row[(turn > 0 ? k : 7 * row.length - 1 - k) % row.length]
      : [spines[Math.floor(spines.length * roll())], 0.012 + 0.034 * roll()]
    const t = Math.min(w - u, wide)
    const tall = h * (0.8 + 0.18 * roll())
    f.use('leaf', c, f.vary(0.05))
    f.box(x + u + t / 2, y, 0.085 + 0.012 * roll(), t - 0.001, tall, 0.14, 0.001)
    if (t > 0.012 && roll() < 0.4) {
      f.use('leaf', roll() < 0.6 ? 0xd9d4c2 : 0x8f7a4a)
      f.box(x + u + t / 2, y + tall * (0.62 + 0.15 * roll()), 0.094, t * 0.76, tall * 0.1, 0.142)
    }
    u += t
  }
}
// Lengths of cloth or paper hung side by side in soft folds.
function hung(f: Form, x: number, y: number, w: number, h: number, code: string) {
  const row = strip(code)
  const total = row.reduce((a, [, b]) => a + b, 0)
  const at = (u: number) => {
    let left = u * total
    for (const [c, b] of row) if ((left -= b) <= 0) return c
    return row[row.length - 1][0]
  }
  const [n, m] = [90, 8]
  soft(
    f,
    (i, j) => [
      x + (w * i) / n,
      y + h * (1 - j / m),
      0.12 + (0.012 + 0.012 * (j / m)) * Math.sin(i * 0.62 + 1.4 * Math.sin(i * 0.21) + 0.05 * j),
    ],
    n,
    m,
    (i) => at((i + 0.5) / n),
  )
}
// Folded stuffs in a pile, the folds to the front.
function pile(f: Form, x: number, y: number, w: number, h: number, code: string) {
  const row = strip(code).reverse()
  const total = row.reduce((a, [, b]) => a + b, 0)
  let at = y
  for (const [c, b] of row) {
    const t = (b * h) / total
    f.use('leaf', c, f.vary(0.05))
    const r = t / 2
    const edge = Array.from({ length: 9 }, (_, i): XYZ => [
      x,
      at + r - r * Math.cos((i * Math.PI) / 8),
      0.13 + Math.min(r, 0.02) * Math.sin((i * Math.PI) / 8),
    ])
    for (let i = 1; i < edge.length; i++)
      f.quad(
        edge[i - 1],
        [x + w, edge[i - 1][1], edge[i - 1][2]],
        [x + w, edge[i][1], edge[i][2]],
        edge[i],
      )
    at += t
  }
}
// Squares of blue-black and white paper, cut by hand, along every division.
function checker(f: Form, x: number, y: number, w: number, h: number, sides = 'lrtb') {
  const run = (a: number, b: number, len: number, up: boolean, wide = 0.026) => {
    const roll = dice(a * 91 + b * 37 + len)
    for (let t = 0, k = 0; t < len - 1e-4; k++) {
      const step = Math.min(len - t, 0.018 + 0.03 * roll())
      f.use(
        'leaf',
        k % 2
          ? [0xcfd3c6, 0xb4c0bd, 0xdcd8c8][Math.floor(3 * roll())]
          : [0x1c2430, 0x232f3d, 0x2b2430][Math.floor(3 * roll())],
      )
      f.box(up ? a : a + t + step / 2, up ? b + t : b, 0.163, up ? wide : step, up ? step : wide, 0.02)
      t += step
    }
  }
  if (sides.includes('b')) run(x, y, w, false)
  if (sides.includes('t')) run(x, y + h - 0.026, w, false)
  if (sides.includes('l')) run(x + 0.013, y, h, true)
  if (sides.includes('r')) run(x + w - 0.013, y, h, true)
}
// A coloured box with its shelves and the small dark pieces on them: figures, combs and fans cut in
// horn or wood. The picture gives their outline and place, no more.
function niche(
  f: Form,
  x: number,
  y: number,
  w: number,
  h: number,
  colour: number,
  rows: number,
  seed: number,
) {
  f.use('plaster', colour)
  f.quad([x, y, 0.012], [x + w, y, 0.012], [x + w, y + h, 0.012], [x, y + h, 0.012])
  for (const e of [x + 0.004, x + w - 0.004]) f.box(e, y, 0.085, 0.008, h, 0.15)
  for (let k = 0; k <= rows; k++)
    f.box(x + w / 2, y + (h * k) / rows - (k ? 0.008 : 0), 0.085, w, 0.008, 0.15)
  const roll = dice(seed)
  for (let k = 0; k < rows; k++) {
    const at = y + (h * k) / rows + (k ? 0 : 0.008)
    for (let u = 0.05 + 0.03 * roll(); u < w - 0.04; u += 0.07 + 0.07 * roll()) {
      const kind = roll()
      f.use('wood', [0x2c1d14, 0x3f2a1b, 0x1f1917][Math.floor(3 * roll())])
      const [z, q] = [0.07 + 0.06 * roll(), 0.09 + 0.05 * roll()]
      f.at(x + u, at, z, 50 * (roll() - 0.5), () => {
        if (kind < 0.35) {
          // A fan of ribs on a foot.
          f.box(0, 0, 0, 0.05, 0.008, 0.026, 0.002)
          for (let i = -4; i <= 4; i++)
            f.bar(
              [0, 0.008, 0],
              [q * 0.42 * Math.sin(i * 0.24), 0.02 + q * Math.cos(i * 0.24) * (1 - 0.012 * i * i), 0],
              0.0105,
              0.006,
            )
        } else if (kind < 0.8)
          f.lathe(
            0,
            0,
            [
              [0, 0.02],
              [0.007, 0.02],
              [0.012, 0.012],
              [q * 0.3, 0.017],
              [q * 0.48, 0.01],
              [q * 0.6, 0.017],
              [q * 0.74, 0.013],
              [q * 0.8, 0.006],
              [q * 0.84, 0.0105],
              [q * 0.92, 0.012],
              [q, 0.004],
              [q, 0],
            ],
            14,
          )
        else {
          f.box(0, 0, 0, 0.07, 0.006, 0.03, 0.002)
          f.tube(
            [
              [-0.03, 0.006, 0],
              [-0.022, 0.034, 0],
              [0.012, 0.036, 0],
              [0.03, 0.07, 0],
              [0.044, 0.064, 0],
            ],
            (t) => 0.009 + 0.004 * Math.sin(3 * t),
            8,
          )
        }
      })
    }
  }
}
// Marbled paper. One tone runs into the next in veins, drawn in strips of one colour each.
function marbled(
  f: Form,
  x: number,
  y: number,
  w: number,
  h: number,
  tones: number[],
  seed: number,
  z = 0.16,
) {
  const roll = dice(seed)
  const phase = Array.from({ length: 6 }, () => roll() * 6.28)
  const size = 0.0045
  const [n, m] = [Math.round(w / size), Math.round(h / size)]
  const tone = (i: number, j: number) => {
    const [a, b] = [i * size * 16, j * size * 16]
    const p =
      a +
      1.5 * Math.sin(b * 1.1 + phase[0]) +
      0.7 * Math.sin(b * 3.1 + a * 1.7 + phase[1]) +
      0.35 * Math.sin(a * 5.3 - b * 4.1 + phase[2])
    const q = b + 1.4 * Math.sin(a * 0.9 + phase[3]) + 0.6 * Math.sin(a * 2.9 - b * 1.3 + phase[4])
    const v = 0.5 + 0.28 * Math.sin(p * 1.3) + 0.24 * Math.sin(q * 1.7 + p * 0.6 + phase[5])
    return tones[Math.max(0, Math.min(tones.length - 1, Math.floor(v * tones.length)))]
  }
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n;) {
      const c = tone(i, j)
      let k = i + 1
      while (k < n && tone(k, j) === c) k++
      f.use('leaf', c)
      const [l, r, b, t] = [x + (i * w) / n, x + (k * w) / n, y + (j * h) / m, y + ((j + 1) * h) / m]
      f.quad([l, b, z], [r, b, z], [r, t, z], [l, t, z])
      i = k
    }
  f.use('leaf', 0x24262b)
  f.box(x + w / 2, y, z / 2, w, h, z - 0.002)
}
// The long striped length in the middle, every stripe as in the picture. It bellies forward and
// ends in a stiff pale hem with cut corners.
function scarf(f: Form, x: number, w: number, top: number, foot: number) {
  const bands = strip(paint.scarf)
  const total = bands.reduce((a, [, b]) => a + b, 0)
  const [n, m] = [16, 300]
  const at = (j: number) => {
    let left = ((j + 0.5) / m) * total
    for (const [c, b] of bands) if ((left -= b) <= 0) return c
    return bands[bands.length - 1][0]
  }
  soft(
    f,
    (i, j) => {
      const [u, t] = [i / n - 0.5, j / m]
      const arch = 1 - 4 * u * u
      return [
        x + w * (u + 0.5),
        top - (top - foot) * t + 0.022 * arch * Math.sin(Math.PI * Math.min(1, t * 1.02)),
        0.19 + 0.035 * arch + 0.006 * Math.sin(t * 21),
      ]
    },
    n,
    m,
    (_, j) => at(j),
  )
  f.use('leaf', 0xc4c6ba)
  f.slab(
    [
      [x + 0.05, foot - 0.13],
      [x + w - 0.05, foot - 0.13],
      [x + w, foot + 0.004],
      [x, foot + 0.004],
    ],
    0.19,
    0.008,
  )
}
function paperGoods(f: Form) {
  const { w, e, n, s, h } = S.papers
  const dark = (span: number) => {
    f.use('wood', 0x1b1c20)
    f.box(span / 2, 0, 0.1, span, 0.13, 0.2, 0.004)
    f.use('plaster', 0x1d2027)
    f.quad([0, 0.13, 0.008], [span, 0.13, 0.008], [span, h - 0.17, 0.008], [0, h - 0.17, 0.008])
    // The band of crossed strips below the ceiling.
    f.use('leaf', 0x16201f)
    f.box(span / 2, h - 0.165, 0.07, span, 0.15, 0.14)
    for (let u = 0.03; u < span - 0.03; u += 0.062) {
      f.use('leaf', [0x3f6a62, 0x55786a, 0x2f5450][Math.round(u * 50) % 3])
      for (const t of [-1, 1])
        f.bar(
          [u - 0.05 * t, h - 0.155, 0.144 + 0.002 * t],
          [u + 0.05 * t, h - 0.03, 0.144 + 0.002 * t],
          0.016,
          0.004,
        )
    }
  }
  const shelf = (x: number, y: number, long: number) => {
    f.use('wood', 0xa9b0a6)
    f.box(x + long / 2, y - 0.012, 0.086, long, 0.012, 0.16, 0.001)
  }
  // East, square before the door. Every place, width and colour is read from the coloured picture.
  f.at(e, 0, n, 90, () => {
    const span = s - n
    dark(span)
    const leaves = [0x1c2a20, 0x3a5236, 0x7d9068, 0xb9c49a, 0x4c6444]
    marbled(f, 0.01, 1.96, 0.24, 0.5, leaves, 5)
    marbled(f, 0.29, 1.96, 0.32, 0.5, leaves, 8)
    shelf(0.64, 2.29, 0.82)
    books(f, 0.64, 2.29, 0.82, 0.19, 11, paint.top)
    shelf(0.64, 2.11, 0.82)
    books(f, 0.64, 2.11, 0.24, 0.16, 12, paint.mid)
    niche(f, 0.88, 2.1, 0.38, 0.17, 0x20222b, 1, 41)
    books(f, 1.26, 2.11, 0.2, 0.16, 13, paint.top)
    shelf(0.64, 1.96, 0.82)
    books(f, 0.64, 1.96, 0.82, 0.13, 14, paint.mid)
    niche(f, 0.33, 0.95, 1.08, 0.96, 0xb8512a, 2, 21)
    checker(f, 0.3, 0.92, 1.14, 1.02)
    niche(f, 0.01, 1.62, 0.26, 0.31, 0xb39a2e, 1, 22)
    marbled(f, 0.01, 1.3, 0.26, 0.3, [0x5a2f2c, 0xa06a58, 0xcfae90, 0x3a2322], 6)
    shelf(0.01, 1.11, 0.26)
    books(f, 0.01, 1.11, 0.26, 0.17, 15, paint.left)
    shelf(0.01, 0.93, 0.26)
    books(f, 0.01, 0.93, 0.26, 0.15, 16, paint.left2)
    shelf(0.01, 0.67, 1.45)
    books(f, 0.01, 0.67, 1.45, 0.24, 17, paint.long)
    marbled(f, 0.01, 0.14, 0.12, 0.48, [0x14181d, 0x1f2a2c, 0x2c3c3c], 9)
    niche(f, 0.16, 0.17, 0.5, 0.46, 0x3a3a38, 1, 23)
    checker(f, 0.14, 0.15, 0.55, 0.5)
    hung(f, 0.72, 0.14, 0.74, 0.5, paint.folds)
    checker(f, 1.47, 0.13, 0.6, 2.36, 'lr')
    scarf(f, 1.515, 0.5, 2.43, 0.36)
    niche(f, 2.1, 2.03, 0.45, 0.43, 0xb98a62, 1, 24)
    niche(f, 2.1, 1.58, 0.45, 0.43, 0xc7a55c, 1, 25)
    marbled(f, 2.1, 1.33, 0.26, 0.21, [0x14202c, 0x2a4660, 0x8aa0b0, 0x1c2c40], 26)
    marbled(f, 2.4, 1.33, 0.15, 0.21, [0x0f141c, 0x182230, 0x22303f], 27)
    for (const x of [2.09, 2.36]) {
      marbled(f, x + 0.02, 1.04, 0.2, 0.24, [0x10141a, 0x1b222b, 0x2b3640], x * 90)
      checker(f, x, 1.02, 0.25, 0.28)
    }
    pile(f, 2.09, 0.64, 0.47, 0.35, paint.stack)
    shelf(2.09, 0.42, 0.29)
    books(f, 2.09, 0.42, 0.29, 0.19, 28, paint.green)
    shelf(2.09, 0.14, 0.6)
    books(f, 2.09, 0.14, 0.6, 0.26, 29, paint.low)
    marbled(f, 2.57, 0.44, 0.12, 2.05, [0x10151f, 0x19233a, 0x26365a, 0x141a28], 30)
  })
  // The side walls are out of sight in every picture. They take up the same kinds.
  for (const [x, z, turn, seed] of [
    [w, n, 0, 100],
    [e, s, 180, 200],
  ] as const)
    f.at(x, 0, z, turn, () => {
      const span = e - w
      dark(span)
      const l = 0.19
      const codes = [paint.low, paint.long, paint.green, paint.top, paint.mid, paint.left]
      for (const [k, [y, t]] of (
        [
          [0.15, 0.3],
          [0.48, 0.24],
          [0.75, 0.24],
          [1.02, 0.2],
        ] as const
      ).entries()) {
        shelf(l, y, 0.76)
        books(f, l, y, 0.76, t, seed + k, codes[(k + seed / 100) % 6], -1)
      }
      niche(f, l + 0.02, 1.3, 0.72, 0.5, seed === 100 ? 0xc7a55c : 0xb8512a, 1, seed + 9)
      checker(f, l, 1.28, 0.76, 0.54)
      shelf(l, 1.86, 0.76)
      books(f, l, 1.86, 0.76, 0.26, seed + 5, codes[(4 + seed / 100) % 6])
      shelf(l, 2.17, 0.76)
      books(f, l, 2.17, 0.76, 0.28, seed + 6, codes[(5 + seed / 100) % 6], -1)
      checker(f, 0.96, 0.13, 0.03, 2.36, 'l')
      hung(f, 1.01, 0.14, 0.72, 0.62, paint.folds)
      pile(f, 1.01, 0.82, 0.72, 0.42, paint.stack)
      marbled(f, 1.01, 1.29, 0.34, 0.54, [0x20304a, 0x5b7fa0, 0xc9cdc0, 0x6a527f], seed)
      marbled(f, 1.38, 1.29, 0.35, 0.54, [0x1c2a20, 0x3a5236, 0x7d9068, 0xb9c49a], seed + 1)
      shelf(1.01, 1.88, 0.72)
      books(f, 1.01, 1.88, 0.72, 0.25, seed + 7, paint.top, -1)
      shelf(1.01, 2.18, 0.72)
      books(f, 1.01, 2.18, 0.72, 0.27, seed + 8, paint.mid)
    })
}
