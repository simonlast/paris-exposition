import { Color, Matrix4, Vector3 } from 'three'
import { Form, type XYZ } from '../cours/form.ts'
import { africa, beasts, centre, egg, frieze, masks, porch, radius, statueMound } from './africaPlan.ts'
import { round as heap } from './earth.ts'
import { label } from './court.ts'
import marks from './africaDome.json' with { type: 'json' }

// French West and Equatorial Africa, Germain Olivier's mud-built palace. Plan
// from plate XI, west side from A45405, east side from A45442S to A45444S.
// The north and south sides carry the same parapet and plinth. Traces of
// carving on the north wall in A45405 are too slanted to copy and are left out.
// x runs east and z south, in metres of the plate.
// Matched to the white wall beside it in A45444S.
const mud = 0x776053
const both = [-1, 1]
type P2 = readonly [number, number]
type Hole = readonly [u0: number, u1: number, y0: number, y1: number]
type Horn = readonly [u: number, top: number, spread?: number]

// Hand-laid render is never flat. A slow swell of about a centimetre.
const dice = (i: number, j: number, k: number) => {
  const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453
  return v - Math.floor(v)
}
function swell(u: number, y: number, seed: number) {
  let sum = 0
  for (const [size, tall] of [
    [1.3, 0.016],
    [0.47, 0.007],
  ]) {
    const a = u / size + 40,
      b = y / size + 40,
      i = Math.floor(a),
      j = Math.floor(b)
    const s = (t: number) => t * t * (3 - 2 * t),
      p = s(a - i),
      q = s(b - j)
    const v = (x: number, z: number) => dice(x, z, seed)
    sum +=
      tall *
      ((v(i, j) * (1 - p) + v(i + 1, j) * p) * (1 - q) +
        (v(i, j + 1) * (1 - p) + v(i + 1, j + 1) * p) * q -
        0.5)
  }
  return sum
}
// The render dried in patches a metre or two wide, some rust and pale, some grey and darker, and
// dark stains hang from the horned tops (A45405). `x` and `z` are the place, `below` the way down
// from the top of the wall.
const patch = (a: number, b: number, k: number) => {
  const [i, j] = [Math.floor(a), Math.floor(b)]
  const s = (t: number) => t * t * (3 - 2 * t)
  const [p, q] = [s(a - i), s(b - j)]
  return (
    (dice(i, j, k) * (1 - p) + dice(i + 1, j, k) * p) * (1 - q) +
    (dice(i, j + 1, k) * (1 - p) + dice(i + 1, j + 1, k) * p) * q
  )
}
const bareMud = new Color(mud)
function stained(x: number, y: number, z: number, below: number, tone: number): XYZ {
  const u = x * 0.8 + z * 1.1
  const wide = patch(u / 1.9 + 40, y / 1.5 + 40, 3) - 0.5,
    small = patch(u / 0.6 + 40, y / 0.45 + 40, 5) - 0.5
  const reach = 0.35 + 1.5 * patch(u / 0.9 + 40, 7.5, 11) ** 2
  const hung = Math.max(0, 1 - Math.max(0, below) / reach) ** 1.3
  const foot = Math.max(0, 1 - y / 0.7) ** 2
  // Grey where it is dark, rust where it is pale.
  // Lower down the walls are more even.
  const high = 0.5 + 0.5 * Math.max(0, 1 - Math.max(0, below) / 4)
  const k = 1.06 + (0.52 * wide + 0.12 * small) * high - 0.3 * hung - 0.1 * foot
  const grey = 0.16 * hung - 0.22 * wide - 0.08 * small + 0.1 * foot
  const mean = 0.36 * bareMud.r + 0.44 * bareMud.g + 0.2 * bareMud.b
  return [bareMud.r, bareMud.g, bareMud.b].map((c) => tone * k * (c + (mean - c) * grey)) as [
    number,
    number,
    number,
  ]
}
// Parapet that sweeps up into horns.
// Each ends in a round tip about 25 cm wide, and its flanks run out in a hollow curve.
const crest =
  (base: number, horns: readonly Horn[] = []) =>
  (u: number) =>
    horns.reduce(
      (h, [at, top, spread = 1.15]) => {
        const d = Math.abs(u - at),
          round = 0.13
        if (d < round) return Math.max(h, top - round * 0.8 * (1 - Math.sqrt(1 - (d / round) ** 2)))
        const t = Math.max(0, 1 - (d - round) / spread)
        return Math.max(h, base + (top - round * 0.8 - base) * t ** 1.75)
      },
      base + 0.02 * Math.sin(u * 2.3 + base),
    )
const cuts = (a: number, b: number, step: number, more: number[]) => {
  const stops = [a, ...more.filter((v) => v > a + 0.01 && v < b - 0.01), b].sort((p, q) => p - q)
  return stops
    .flatMap((s, i) => {
      if (!i) return [s]
      const from = stops[i - 1],
        n = Math.max(1, Math.round((s - from) / step))
      return Array.from({ length: n }, (_, k) => from + ((s - from) * (k + 1)) / n)
    })
    .filter((v, i, all) => !i || v - all[i - 1] > 1e-4)
}
type Wall = {
  y0?: number
  base: number
  horns?: Horn[]
  holes?: Hole[]
  thick?: number
  // Height at which the back of the parapet meets the roof.
  roof?: number
  tone?: number
}
let seeds = 0
// A wall between two points, seen from outside with `a` at the left.
function wall(
  f: Form,
  a: P2,
  b: P2,
  { y0 = 0, base, horns, holes = [], thick = 0.42, roof = base - 0.9, tone = 1 }: Wall,
) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
    bearing = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
    seed = ++seeds
  // A horn at the end of a wall keeps its round tip whole.
  const top = crest(
      base,
      horns?.map(([u, h, wide]) => [Math.min(long - 0.13, Math.max(0.13, u)), h, wide] as const),
    ),
    r = Math.min(0.11, thick * 0.3),
    y1 = base - Math.min(0.4, (base - y0) * 0.4)
  const edge = (u: number, y: number) => {
    let d = Math.min(u, long - u, y - y0, Math.abs(y - y1))
    for (const [l, h, lo, hi] of holes) {
      const dx = Math.max(l - u, u - h, 0),
        dy = Math.max(lo - y, y - hi, 0)
      d = Math.min(d, Math.hypot(dx, dy))
    }
    return Math.min(1, Math.max(0, d) / 0.35)
  }
  const out = (u: number, y: number) => edge(u, y) * swell(u, y, seed)
  const normal = (u: number, y: number) =>
    new Vector3(
      (out(u - 0.05, y) - out(u + 0.05, y)) / 0.1,
      (out(u, y - 0.05) - out(u, y + 0.05)) / 0.1,
      1,
    ).normalize()
  f.at(a[0], 0, a[1], bearing, () => {
    f.use('mud', mud, tone)
    const us = cuts(
        0,
        long,
        0.36,
        holes.flatMap((h) => [h[0], h[1]]),
      ),
      ys = cuts(
        y0,
        y1,
        0.36,
        holes.flatMap((h) => [h[2], h[3]]),
      )
    const p = (u: number, y: number): XYZ => [u, y, out(u, y)]
    const stain = ([u, y]: XYZ) =>
      stained(a[0] + ((b[0] - a[0]) * u) / long, y, a[1] + ((b[1] - a[1]) * u) / long, top(u) - y, tone)
    for (let i = 1; i < us.length; i++)
      for (let j = 1; j < ys.length; j++) {
        const [l, h, lo, hi] = [us[i - 1], us[i], ys[j - 1], ys[j]],
          cu = (l + h) / 2,
          cy = (lo + hi) / 2
        if (holes.some((o) => cu > o[0] && cu < o[1] && cy > o[2] && cy < o[3])) continue
        const [A, B, C, D] = [p(l, lo), p(h, lo), p(h, hi), p(l, hi)],
          [na, nb, nc, nd] = [normal(l, lo), normal(h, lo), normal(h, hi), normal(l, hi)]
        f.tri(A, B, C, [na, nb, nc], undefined, [A, B, C].map(stain))
        f.tri(A, C, D, [na, nc, nd], undefined, [A, C, D].map(stain))
      }
    // The parapet: up the front, over a soft top and down behind.
    const cols: number[] = [0]
    while (cols.at(-1)! < long - 0.01) {
      const u = cols.at(-1)!
      const near = (horns ?? []).some((h) => Math.abs(u - h[0]) < 0.75)
      cols.push(Math.min(long, u + (near ? 0.07 : 0.24)))
    }
    const section = (u: number): { p: XYZ; n: Vector3 }[] => {
      const h = top(u),
        s = (top(Math.min(long, u + 0.03)) - top(Math.max(0, u - 0.03))) / 0.06
      const at = (z: number, y: number, nz: number, ny: number) => ({
        p: [u, y, z] as XYZ,
        n: new Vector3(-s * ny, ny, nz).normalize(),
      })
      return [
        // A lip behind the wall below. Its corners fall elsewhere, and light
        // came through the seam in single dots.
        at(-0.01, y1 - 0.06, 1, 0),
        at(-0.002, y1, 1, 0),
        at(0, (y1 + h - r) / 2, 1, 0),
        at(0, h - r, 1, 0.1),
        at(-0.3 * r, h - 0.3 * r, 0.7, 0.7),
        at(-r, h, 0, 1),
        at(r - thick, h, 0, 1),
        at(0.3 * r - thick, h - 0.3 * r, -0.7, 0.7),
        at(-thick, h - r, -1, 0.1),
        at(-thick, Math.min(roof, h - r - 0.02), -1, 0),
      ]
    }
    let last = section(0)
    for (const u of cols.slice(1)) {
      const next = section(u)
      for (let k = 1; k < last.length; k++) {
        const [A, B, C, D] = [last[k - 1], next[k - 1], next[k], last[k]]
        f.tri(A.p, B.p, C.p, [A.n, B.n, C.n], undefined, [A.p, B.p, C.p].map(stain))
        f.tri(A.p, C.p, D.p, [A.n, C.n, D.n], undefined, [A.p, C.p, D.p].map(stain))
      }
      last = next
    }
    f.use('mud', mud, tone)
    // Three centimetres in, or the end would lie in the face of the next wall.
    for (const u of [0, long]) {
      const line = section(u).map(({ p }): XYZ => [u ? long - 0.03 : 0.03, p[1], p[2]])
      for (let k = 2; k < line.length; k++)
        if (u) f.tri(line[0], line[k], line[k - 1])
        else f.tri(line[0], line[k - 1], line[k])
    }
    // Mud is rounded by hand where two walls meet, which also closes the joint.
    // It wears the stains of the walls beside it.
    const pieces = Math.max(1, Math.round((base - y0) / 0.8))
    for (let i = 0; i < pieces; i++) {
      const [lo, hi] = [i, i + 1].map((k) => y0 + ((base - 0.02 - y0) * k) / pieces)
      f.paint(new Color(...stain([0, (lo + hi) / 2, 0])).getHex())
      f.tube(
        [
          [0.026, lo, -0.026],
          [0.026, hi, -0.026],
        ],
        0.03,
        8,
      )
    }
    f.paint(new Color(...stain([0.2, base - 0.2, 0])).getHex())
    // Two parapets meet in a blunt cone, thicker than either.
    const corner = (horns ?? []).find((h) => h[0] === 0)
    if (corner && thick > 0.4) {
      const [, peak] = corner,
        rise = peak - base
      f.lathe(
        0.25,
        -0.25,
        [
          [base - 0.5, 0.24],
          [base, 0.24],
          [base + 0.35 * rise, 0.23],
          [base + 0.7 * rise, 0.2],
          [peak - 0.12, 0.17],
          [peak - 0.02, 0.12],
          [peak + 0.03, 0.02],
        ],
        14,
      )
    }
  })
}
// Flat ring between two openings that share a foot, for stepped door frames.
function ring(f: Form, z: number, foot: number, [W, H]: P2, [w, h]: P2, depth: number) {
  f.slab(
    [
      [-W, foot],
      [-w, foot],
      [-w, h],
      [w, h],
      [w, foot],
      [W, foot],
      [W, H],
      [-W, H],
    ],
    z - depth,
    depth,
  )
}
// The sides and head of an opening, from `deep` out to `front`.
function reveal(f: Form, foot: number, [W, H]: P2, deep: number, front: number) {
  f.quad([-W, foot, front], [-W, foot, deep], [-W, H, deep], [-W, H, front])
  f.quad([W, foot, deep], [W, foot, front], [W, H, front], [W, H, deep])
  f.quad([-W, H, deep], [W, H, deep], [W, H, front], [-W, H, front])
}
// Floor of a sunk panel and its four sides.
function niche(f: Form, [l, r, b, t]: Hole, z: number, deep: number) {
  const d = z - deep
  f.quad([l, b, d], [r, b, d], [r, t, d], [l, t, d])
  f.quad([l, b, z], [l, b, d], [l, t, d], [l, t, z])
  f.quad([r, b, d], [r, b, z], [r, t, z], [r, t, d])
  f.quad([l, b, z], [r, b, z], [r, b, d], [l, b, d])
  f.quad([l, t, d], [r, t, d], [r, t, z], [l, t, z])
}
const hole = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }, zero: number): Hole => [
  zero + x - w / 2,
  zero + x + w / 2,
  y,
  y + h,
]

function westPorch(f: Form) {
  const { axis, floor } = africa,
    [x, z0, z1] = [19.1, -6.6, 5.3],
    zero = axis - z0
  const { frame, rings, inner, mouth, panels } = porch
  const sunk = beasts.filter((b) => b.side === 'west')
  wall(f, [x, z0], [x, z1], {
    base: 10.62,
    roof: 9.9,
    horns: [
      [0.05, 12.1, 1.25],
      [2.53, 11.3, 0.95],
      [4.6, 11.2, 0.9],
      [7.32, 11.2, 0.9],
      [9.37, 11.3, 0.95],
      [11.85, 12, 1.25],
    ],
    holes: [
      [zero - frame[0], zero + frame[0], porch.foot, frame[1]],
      [zero - rings[2][0], zero + rings[2][0], 0, porch.foot],
      ...sunk.map((b) => hole(b, zero)),
    ],
  })
  wall(f, [22, z0], [x, z0], {
    base: 10.55,
    roof: 9.9,
    horns: [
      [0.05, 11.3, 0.9],
      [2.85, 12.1, 1.25],
    ],
  })
  wall(f, [x, z1], [22, z1], {
    base: 10.55,
    roof: 9.9,
    horns: [
      [0.05, 12, 1.25],
      [2.85, 11.3, 0.9],
    ],
  })
  f.at(x, 0, axis, 90, () => {
    f.use('mud', mud, 0.98)
    for (const b of sunk) niche(f, hole(b, 0), 0, 0.2)
    // Three fascias step back to the carved band, three more to the doorway.
    const step = porch.step
    let z = -step
    for (let i = 0; i < 2; i++) {
      ring(f, z, porch.foot, i ? rings[0] : frame, rings[i], step)
      reveal(f, porch.foot, i ? rings[0] : frame, z, z + step)
      z -= step
    }
    const band = -porch.depth
    const cut = panels
      .map((p) => hole(p, 0))
      .map(([l, r, b, t]) => [
        [l, b],
        [r, b],
        [r, t],
        [l, t],
      ])
    const [W, H] = rings[1],
      [w, h] = rings[2]
    reveal(f, porch.foot, rings[1], band, z + step)
    f.slab(
      [
        [-W, porch.foot],
        [-w, porch.foot],
        [-w, h],
        [w, h],
        [w, porch.foot],
        [W, porch.foot],
        [W, H],
        [-W, H],
      ],
      band - 0.05,
      0.05,
      cut,
    )
    for (const p of panels) niche(f, hole(p, 0), band, porch.sunk)
    // Sills under the band and the plain reveals beside the steps.
    for (const s of both) {
      f.box(
        (s * (frame[0] + w)) / 2,
        porch.foot - 0.12,
        band / 2 - 0.1,
        frame[0] - w + 0.02,
        0.12,
        -band + 0.2 - 0.004,
      )
      f.box(s * (w + 0.1), 0, band / 2 - 0.05, 0.2, porch.foot, -band - 0.02)
    }
    z = band - step
    for (let i = 0; i < inner.length; i++) {
      ring(f, z, floor - 0.02, i ? inner[i - 1] : rings[2], inner[i], step)
      reveal(f, floor - 0.02, i ? inner[i - 1] : rings[2], z, z + step)
      z -= step
    }
    ring(f, z, floor - 0.02, inner.at(-1)!, mouth, 0.3)
    reveal(f, floor - 0.02, inner.at(-1)!, z, z + step)
    // Solid clay behind the frames. Without it the sun came in between them.
    {
      const [w, h] = mouth
      f.box(0, h + 0.03, z - 0.17, 9, 1.9, 0.24)
      for (const s of both) f.box(s * (w + 0.03 + 0.9), floor, z - 0.17, 1.8, h + 0.1 - floor, 0.24)
    }
    // Vestibule.
    const near = z - 0.3,
      far = -2.9,
      side = 2.85,
      high = 6
    f.use('plaster', 0x83706a)
    for (const s of both) {
      const X = s * side
      const q = (z0: number, z1: number, y0: number, y1: number) =>
        s > 0
          ? f.quad([X, y0, z0], [X, y0, z1], [X, y1, z1], [X, y1, z0])
          : f.quad([X, y0, z1], [X, y0, z0], [X, y1, z0], [X, y1, z1])
      // z0 is the deeper end.
      const [d0, d1] = [-2.42, -1.62]
      q(far, d0, floor, high)
      q(d1, near, floor, high)
      q(d0, d1, 3.12, 3.38)
      q(d0, d1, 3.76, high)
      f.box(X - s * 0.04, 3.12, (d0 + d1) / 2, 0.1, 0.12, 1.1, 0.01)
      // Reveals, a plain door as pale as the wall, and a dark light over it.
      f.box(X + s * 0.1, floor, d0 - 0.1, 0.2, high - floor, 0.2)
      f.box(X + s * 0.1, floor, d1 + 0.1, 0.2, high - floor, 0.2)
      f.use('stone', 0xa79a86)
      f.box(X + s * 0.1, floor - 0.1, (d0 + d1) / 2, 0.24, 0.1, 0.9)
      f.use('wood', 0x5d4a3a)
      f.box(X + s * 0.12, floor, (d0 + d1) / 2, 0.04, 2.2, 0.82)
      f.use('plaster', 0x14130f)
      f.box(X + s * 0.17, floor, (d0 + d1) / 2, 0.04, high - floor, 0.9)
      f.use('plaster', 0x83706a)
    }
    f.quad([-side, high, far], [side, high, far], [side, high, near], [-side, high, near])
    const [bw, bh] = [1.25, 4.8]
    ring(f, far, floor, [side, high], [bw, bh], 0.3)
    // Zigzag band round the inner door.
    f.use('plaster', 0x4d4a47)
    const [iw, ih, ow, oh] = [bw + 0.1, bh + 0.08, bw + 0.36, bh + 0.34]
    ring(f, far + 0.03, floor, [ow, oh], [iw, ih], 0.03)
    // Pale lines on a dark ground: one along each edge, and the zigzag between them.
    f.use('plaster', 0x9a8d80)
    const lie = far + 0.0335
    const stroke = (a: P2, b: P2, w: number) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        [nx, ny] = [(-(b[1] - a[1]) / l) * w, ((b[0] - a[0]) / l) * w]
      f.quad(
        [a[0] - nx, a[1] - ny, lie],
        [b[0] - nx, b[1] - ny, lie],
        [b[0] + nx, b[1] + ny, lie],
        [a[0] + nx, a[1] + ny, lie],
      )
    }
    for (const e of [0.02, 0.24]) {
      for (const s of both) stroke([s * (iw + e), floor], [s * (iw + e), ih + e], 0.011)
      stroke([-iw - e, ih + e], [iw + e, ih + e], 0.011)
    }
    const run = (n: number, at: (t: number, high: boolean) => P2) => {
      for (let i = 0; i < n; i++) stroke(at(i / n, i % 2 > 0), at((i + 1) / n, i % 2 === 0), 0.014)
    }
    for (const s of both)
      run(38, (t, high) => [s * (iw + (high ? 0.215 : 0.045)), floor + (ih + 0.04 - floor) * t])
    run(26, (t, high) => [(iw + 0.045) * (2 * t - 1), ih + (high ? 0.215 : 0.045)])
    // No photograph shows the rooms, so the door is shut. A45405 has a dark
    // carved board over it, too dim to copy.
    shut(f, bw, floor, bh, far - 0.2, 0.93)
    f.use('stone', 0xa79a86)
    f.quad([-bw, floor, far], [bw, floor, far], [bw, floor, far - 0.3], [-bw, floor, far - 0.3])
    f.quad([-side, floor, -0.3], [side, floor, -0.3], [side, floor, far], [-side, floor, far])
    stairs(f, 2.62, 0.3, 0.28, 0.98)
  })
}
// A door of two dark leaves, each of three sunk panels, with a board over it.
function shut(f: Form, half: number, low: number, high: number, z: number, board = 0) {
  const top = high - board,
    stile = 0.13
  // Nothing shows through the cracks.
  f.use('plaster', 0x14100d)
  f.box(0, low - 0.1, z - 0.12, 2 * half + 0.8, high - low + 0.5, 0.1)
  if (board) {
    f.use('wood', 0x120d09)
    f.box(0, top, z - 0.03, 2 * half, board, 0.05)
    f.box(0, top - 0.02, z + 0.01, 2 * half, 0.12, 0.1, 0.012)
  }
  for (const s of both) {
    const a = s > 0 ? 0.004 : -half,
      b = s > 0 ? half : -0.004
    const rails = [low + 0.01, low + (top - low) * 0.36, low + (top - low) * 0.68, top - stile]
    f.use('wood', 0x17110c, f.vary(0.08))
    f.box((a + b) / 2, low, z - 0.04, b - a, top - low, 0.03)
    for (const x of [a + stile / 2, b - stile / 2])
      f.box(x, low + 0.01, z, stile, top - low - 0.01, 0.05, 0.008)
    for (const y of rails) f.box((a + b) / 2, y, z - 0.002, b - a - 2 * stile, stile, 0.046, 0.008)
  }
  // Ring handles of iron.
  f.use('metal', 0x2b2724)
  for (const s of both) {
    const x = s * (stile / 2 + 0.004),
      y = low + 1.1
    f.box(x, y - 0.03, z + 0.024, 0.05, 0.06, 0.012, 0.004)
    f.tube(
      Array.from({ length: 13 }, (_, i): XYZ => [
        x + 0.045 * Math.sin((i * Math.PI) / 6),
        y - 0.045 + 0.045 * Math.cos((i * Math.PI) / 6),
        z + 0.042,
      ]),
      0.006,
      6,
    )
  }
}
// Steps that turn both corners. `half` is the width of the top one.
function stairs(f: Form, half: number, spread: number, tread: number, front: number) {
  const n = 6,
    rise = africa.floor / n
  for (let k = 0; k < n; k++) {
    const w = half + spread * k,
      z = front - tread * (n - 1 - k)
    for (let x = -w; x < w - 0.01;) {
      const l = Math.min(w - x, 1.1 + 0.5 * f.random())
      const e = w - x - l < 0.4 ? w - x : l
      f.use('stone', 0xc3bcae, f.vary(0.05))
      f.box(x + e / 2, 0, z / 2 - 0.4, e - 0.004, africa.floor - rise * k, z + 0.8, 0.012)
      x += e
    }
  }
}

function eastFront(f: Form) {
  const [x, z0, z1] = [45.7, 4.3, -4.35],
    zero = z0,
    half = 0.8
  const sunk = beasts.filter((b) => b.side === 'east'),
    signs = [frieze, { ...masks, x: masks.out }, { ...masks, x: -masks.out }]
  wall(f, [x, z0], [x, z1], {
    base: 10.42,
    roof: 9.8,
    horns: [
      [0.05, 11.45, 1.2],
      [2.6, 11.35, 1.3],
      [5.5, 11.35, 1.15],
      [8.6, 11.5, 1.4],
    ],
    holes: [
      [zero - half, zero + half, 0, 3.92],
      ...sunk.map((b) => hole(b, zero)),
      ...signs.map((b) => hole(b, zero)),
    ],
  })
  wall(f, [37, z0], [x, z0], {
    y0: 8,
    base: 10.42,
    roof: 9.8,
    horns: [
      [8.65, 11.45, 1.4],
      [4.6, 11, 1],
    ],
  })
  wall(f, [44.2, z0], [x, z0], { base: 8.3, roof: 8 })
  wall(f, [x, z1], [37, z1], {
    base: 10.42,
    roof: 9.8,
    horns: [
      [0.05, 11.5, 1.2],
      [4.6, 10.9, 1],
    ],
  })
  wall(f, [x, z1], [44.6, z1], { base: 8.3, roof: 8 })
  f.at(x, 0, 0, 270, () => {
    f.use('mud', mud, 0.98)
    for (const b of sunk) niche(f, hole(b, 0), 0, 0.17)
    for (const b of signs) niche(f, hole(b, 0), 0, 0.05)
    // Door: a lintel band and three plain frames between tapered posts.
    ring(f, 0.16, africa.floor, [1.2, 5.02], [1.04, 4.3], 0.16)
    ring(f, 0.1, africa.floor, [1.06, 4.32], [0.93, 4.12], 0.1)
    ring(f, 0.04, africa.floor, [0.95, 4.14], [half, 3.92], 0.3)
    f.box(0, 4.42, 0.2, 2.3, 0.56, 0.2, 0.03)
    f.box(0, 4.32, 0.16, 2.3, 0.05, 0.1, 0.015)
    for (const s of both) {
      const X = s * 1.45
      // Broad and flat with soft corners, narrower and thinner towards a round head.
      const ring = (t: number) =>
        Array.from({ length: 21 }, (_, i): XYZ => {
          const a = (i / 20) * Math.PI,
            cap = t > 0.95 ? Math.sqrt(Math.max(0, 1 - ((t - 0.95) / 0.05) ** 2)) : 1
          const soft = (v: number) => Math.sign(v) * Math.abs(v) ** 0.55
          return [
            X + (0.36 - 0.09 * t) * cap * soft(Math.cos(a)),
            0.7 + 5.5 * t,
            (0.34 - 0.12 * t) * cap * soft(Math.sin(a)),
          ]
        })
      const stops = [0, 0.16, 0.32, 0.48, 0.64, 0.8, 0.92, 0.95, 0.965, 0.98, 0.99, 0.997, 1]
      const normal = (i: number) => {
        const a = (i / 20) * Math.PI
        return new Vector3(
          Math.cos(a) * Math.abs(Math.cos(a)) ** 0.8,
          0.03,
          Math.sin(a) * Math.abs(Math.sin(a)) ** 0.8,
        ).normalize()
      }
      for (let k = 1; k < stops.length; k++) {
        const [p, q] = [ring(stops[k - 1]), ring(stops[k])]
        for (let i = 0; i < 20; i++) {
          const [m, n] = [normal(i), normal(i + 1)]
          if (k < 8) {
            f.tri(p[i + 1], p[i], q[i], [n, m, m])
            f.tri(p[i + 1], q[i], q[i + 1], [n, m, n])
          } else {
            f.tri(p[i + 1], p[i], q[i])
            f.tri(p[i + 1], q[i], q[i + 1])
          }
        }
      }
      f.box(s * 1.62, 0, 0.42, 0.98, 0.8, 1, 0.05)
    }
    // Shut for the same reason. A45444S has it open on a dark room with a table.
    shut(f, half, africa.floor, 3.92, -0.3)
    f.use('stone', 0x8f8372)
    f.box(0, africa.floor - 0.05, -0.2, 2 * half, 0.05, 0.4)
    f.at(0, 0, 0, 0, () => stairs(f, 0.86, 0.07, 0.27, 1.45))
    // Two little gables and the bar between them roof the carved frieze.
    f.use('mud', mud, 1.02)
    const roof = (cx: number) => {
      const w = 0.8,
        eave = 8.22,
        top = 8.98,
        t = 0.2
      f.slab(
        [
          [cx - w - 0.12, eave - 0.05],
          [cx - w + 0.14, eave - 0.05],
          [cx, top - t],
          [cx + w - 0.14, eave - 0.05],
          [cx + w + 0.12, eave - 0.05],
          [cx + w + 0.12, eave + 0.17],
          [cx, top + 0.09],
          [cx - w - 0.12, eave + 0.17],
        ],
        0,
        0.34,
      )
      // A smaller chevron within.
      f.slab(
        [
          [cx - 0.3, eave + 0.02],
          [cx - 0.18, eave + 0.02],
          [cx, eave + 0.27],
          [cx + 0.18, eave + 0.02],
          [cx + 0.3, eave + 0.02],
          [cx, eave + 0.44],
        ],
        0,
        0.07,
      )
      for (const s of both) f.box(cx + s * (w - 0.06), eave - 0.35, 0.11, 0.2, 0.32, 0.26, 0.025)
    }
    for (const s of both) roof(s * masks.out)
    f.box(0, 8.12, 0.16, 2 * (masks.out - 0.78), 0.25, 0.35, 0.03)
    f.box(0, 7.95, 0.05, 2 * (masks.out - 0.78), 0.12, 0.1, 0.02)
    for (const p of signs) {
      const [l, r, b, t] = hole(p, 0)
      for (const X of [l - 0.03, r + 0.03]) f.box(X, b, 0.015, 0.05, t - b, 0.05, 0.01)
    }
  })
}

// The block under the dome, with leaning posts in its tall openings. Its
// corners are square to the north and cut to the south: A45405 and A45444S show
// ten horns against the sky, and each stands where one of them is seen.
function drum(f: Form) {
  const line: (readonly [x: number, z: number, horn: number])[] = [
    [26.7, -4.7, 15],
    [26.7, 1.7, 14.2],
    [28.1, 4.1, 15],
    [33.1, 4.1, 15],
    [35.1, 2.1, 14.4],
    [35.1, -4.7, 14.7],
  ]
  line.forEach(([ax, az, first], i) => {
    const [bx, bz, last] = line[(i + 1) % line.length],
      [a, b]: P2[] = [
        [ax, az],
        [bx, bz],
      ],
      long = Math.hypot(b[0] - a[0], b[1] - a[1]),
      wide = long > 3.5
    wall(f, a, b, {
      y0: 8.4,
      base: 13.65,
      roof: 12.6,
      horns: [
        [0, first, 1.3],
        [long, last, 1.3],
        ...(i === 5
          ? ([
              [2.04, 14.14, 0.9],
              [4.46, 14.3, 1.1],
            ] as Horn[])
          : wide
            ? [[i === 0 ? 4.4 : i === 4 ? 2.4 : long / 2, 14.4, 1.1] as Horn]
            : []),
      ],
      holes: i === 2 || i === 5 ? [[bay.from * long, bay.to * long, bay.sill, bay.head]] : [],
    })
    const bearing = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
    if (i !== 2 && i !== 5) {
      if (i === 4)
        // Spouts in the hollows of the parapet.
        f.at(a[0], 0, a[1], bearing, () => {
          for (const u of [1.7, 4.7]) spout(f, u, 13.1, 0.42)
        })
      return
    }
    f.at(a[0], 0, a[1], bearing, () => {
      for (const [k, at] of [1.2, 3.3, 4.4, 6.4].entries()) {
        const u = (at / 8.4) * long
        spout(f, u, 13.35 - 0.04 * (k % 2), 1.15)
      }
      bays(f, long)
    })
  })
  f.use('mud', mud, 0.85)
  f.at(0, 12.6, 0, 0, () => {
    const mid: XYZ = [30.9, 0, -0.3]
    line.forEach((a, i) => {
      const b = line[(i + 1) % line.length]
      f.tri(mid, [a[0], 0, a[1]], [b[0], 0, b[1]])
    })
  })
}
// The tower is open to the north between piers that hang down in points, with a
// row of small openings over them. Read off A45405 on the plane of the wall, which
// is seen steeply there. Nothing shows below the roof in front, so the sill is a
// guess. The south side is hidden and repeats it.
const bay = { from: 0.08, to: 0.86, sill: 10.7, head: 12.9 }
function bays(f: Form, long: number) {
  const k = long / 8.4
  const at = (line: P2[]) => line.map(([x, y]) => [(35.1 - x) * k, y]).reverse()
  const [l, r] = [bay.from * long, bay.to * long]
  f.use('mud', mud, 0.98)
  f.slab(
    [
      [l, bay.sill],
      [r, bay.sill],
      [r, bay.head],
      [l, bay.head],
    ],
    -0.3,
    0.3,
    [
      at([
        [28.9, 10.9],
        [29.08, 11.2],
        [29.6, 11.68],
        [30.2, 12.07],
        [30.55, 11.7],
        [30.9, 11.26],
        [31.4, 11.72],
        [31.92, 12.2],
        [32.25, 11.86],
        [32.58, 11.42],
        [32.95, 11.8],
        [33.3, 12.1],
        [33.75, 11.66],
        [34.1, 11.2],
        [34.24, 10.9],
      ]),
      at([
        [30.58, 12.59],
        [30.7, 12.81],
        [31.16, 12.68],
        [30.9, 12.56],
      ]),
      at([
        [31.98, 12.58],
        [32.1, 12.8],
        [32.5, 12.68],
        [32.25, 12.55],
      ]),
    ],
  )
  // Laths lean behind the openings, in the dark of the tower.
  f.use('plaster', 0x1d1714)
  f.quad(
    [l, bay.sill - 0.1, -0.75],
    [r, bay.sill - 0.1, -0.75],
    [r, bay.head, -0.75],
    [l, bay.head, -0.75],
  )
  for (const x of [29.7, 30.05, 30.5, 31.45, 31.85, 32.3, 33, 33.35, 33.8]) {
    f.use('wood', 0x57473a, f.vary(0.2))
    const u = (35.1 - x) * k
    f.tube(
      [
        [u - 0.3 * k, 10.75, -0.42],
        [u + 0.05, 11.5, -0.4],
        [u + 0.28 * k, 12.3, -0.44],
      ],
      0.04 * f.vary(0.15),
      6,
    )
  }
}
function spout(f: Form, u: number, y: number, long: number) {
  f.use('wood', 0x67564b, f.vary(0.12))
  // Half a trunk, thick and a little bent, so they sag and rise by a hand.
  const r = 0.095
  const end = [u + 0.05 * (f.random() - 0.5), y - 0.09 * f.random() * long, long] as XYZ
  f.tube([[u, y, -0.1], [u, y - 0.03 * long, long * 0.5], end], (t) => r * (1.12 - 0.22 * t), 10)
  // Open end of the split trunk.
  f.use('wood', 0x5b4434)
  const n = 8
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 2 * Math.PI,
      b = ((k + 1) / n) * 2 * Math.PI
    f.tri(
      end,
      [end[0] + r * 0.9 * Math.cos(a), end[1] + r * 0.9 * Math.sin(a), long],
      [end[0] + r * 0.9 * Math.cos(b), end[1] + r * 0.9 * Math.sin(b), long],
    )
  }
}

// Dome of the great mosque type: a tall egg with drooping ribs and pegs.
function dome(f: Form) {
  const { x, z } = centre,
    top = egg.at(-1)![0]
  // A point on the wall or `up` metres off it, square to the slope.
  const at = (turn: number, y: number, up = 0) => {
    const r = radius(y),
      s = (radius(Math.min(top, y + 0.15)) - radius(Math.max(12.4, y - 0.15))) / 0.3,
      l = Math.hypot(1, s)
    return new Vector3(
      x + (r + up / l) * Math.sin(turn),
      y - (up * s) / l,
      z + (r + up / l) * Math.cos(turn),
    )
  }
  // A net of points as one smooth skin, `net[row][column]` from the top left.
  const skin = (net: Vector3[][]) => {
    const n = net.map((row, i) =>
      row.map((_, k) => {
        const down = net[Math.min(net.length - 1, i + 1)][k].clone().sub(net[Math.max(0, i - 1)][k]),
          side = row[Math.min(row.length - 1, k + 1)].clone().sub(row[Math.max(0, k - 1)])
        return down.cross(side).normalize()
      }),
    )
    for (let i = 1; i < net.length; i++)
      for (let k = 1; k < net[0].length; k++) {
        const [a, b, c, d] = [
          [i - 1, k - 1],
          [i, k - 1],
          [i, k],
          [i - 1, k],
        ].map(([p, q]) => ({ p: net[p][q].toArray() as XYZ, n: n[p][q] }))
        f.tri(a.p, b.p, c.p, [a.n, b.n, c.n])
        f.tri(a.p, c.p, d.p, [a.n, c.n, d.n])
      }
  }
  f.use('mud', mud, 0.97)
  // The wall wanders a little by hand.
  const levels = egg
    .filter(([y]) => y > 21)
    .map(([y]) => y)
    .reverse()
  levels.push(21.08)
  for (let y = 20.92; y > 12.4; y -= 0.24) levels.push(y)
  const round = 72
  skin(
    levels.map((y) =>
      Array.from({ length: round + 1 }, (_, k) => {
        const turn = (k / round) * 2 * Math.PI,
          soft = Math.min(1, Math.max(0, 20.9 - y))
        return at(turn, y, 2.2 * soft * swell(radius(y) * Math.sin(turn) + 9, y + 2 * Math.cos(turn), 5))
      }),
    ),
  )
  // Rolls of mud where the plates show them, round at the foot and worked into the wall above.
  for (const [t0, y0, t1, y1, wide] of marks.rolls) {
    const half = (wide / 2) * f.vary(0.08),
      turn = Math.atan2(Math.sin(t1 - t0), Math.cos(t1 - t0)),
      long = Math.max(0.05, y0 - y1 - 2 * half),
      flare = 1.3,
      wave = 6 * f.random()
    const rows = [-flare, -1.05, -0.92, -0.7, -0.4, 0].map((e) => e * half)
    const inner = Math.max(2, Math.round(long / 0.16))
    for (let i = 1; i < inner; i++) rows.push((long * i) / inner)
    rows.push(...[0, 0.4, 0.7, 0.92, 1.05, flare].map((e) => long + e * half))
    const across = [-flare, -1.08, -0.94, -0.78, -0.5, -0.2, 0.2, 0.5, 0.78, 0.94, 1.08, flare]
    f.use('mud', mud, 0.97 * f.vary(0.03))
    skin(
      rows.map((s) =>
        across.map((e) => {
          const end = s < 0 ? s : s > long ? s - long : 0,
            q = Math.hypot(end / half, e),
            rise =
              q < 0.9 ? Math.sqrt(1 - q * q) : 0.436 * Math.max(0, (flare - q) / (flare - 0.9)) ** 1.6,
            k = Math.min(1, Math.max(0, s / long)),
            y = y0 - half - s,
            swing = 0.02 * Math.sin(3 * s + wave)
          return at(
            t0 + turn * k + (e * half + swing) / Math.max(0.5, radius(y)),
            y,
            0.19 * (0.72 + 0.28 * k) * (half / 0.15) * rise * (1 + 0.07 * Math.sin(5 * s + wave)) -
              0.012,
          )
        }),
      ),
    )
  }
  // Rough sticks that carried the masons, each at its own place and slant.
  const stick = (turn: number, y: number, long: number, rise: number) => {
    const out = (d: number, h: number, side = 0) => {
      const r = radius(y) + d
      return new Vector3(
        x + r * Math.sin(turn) + side * Math.cos(turn),
        y + h,
        z + r * Math.cos(turn) - side * Math.sin(turn),
      )
    }
    const bend = () => 0.045 * (f.random() - 0.5),
      thick = 0.036 * f.vary(0.2)
    f.use('wood', 0x3d3129, f.vary(0.25))
    const line = [
      out(-0.12, -0.12 * (rise / long)),
      out(long * 0.35, rise * 0.35 + bend(), bend()),
      out(long * 0.7, rise * 0.7 + bend(), bend()),
      out(long, rise),
    ]
    f.tube(
      line.map((p) => p.toArray() as XYZ),
      (t) => thick * (1.15 - 0.3 * t),
      7,
    )
    // The sawn end.
    const tip = line[3],
      along = tip.clone().sub(line[2]).normalize(),
      side = new Vector3(0, 1, 0).cross(along).normalize(),
      up = along.clone().cross(side)
    f.use('wood', 0x7a6350)
    const ring = Array.from({ length: 7 }, (_, k) => {
      const a = (k / 7) * 2 * Math.PI
      return tip
        .clone()
        .addScaledVector(side, 0.85 * thick * Math.cos(a))
        .addScaledVector(up, 0.85 * thick * Math.sin(a))
        .toArray() as XYZ
    })
    for (let k = 2; k < 7; k++) f.tri(ring[0], ring[k - 1], ring[k])
    return tip
  }
  for (const [turn, y, long, rise] of marks.pegs) stick(turn, y, long, rise)
  // A shallow dish on the west side, perhaps a lamp for the evenings (A45405).
  const dish = stick(-2.18, 16.987, 0.72, 0.36)
  // Its rim is seen edge on from the road, so it leans down towards the walk.
  f.at(
    dish.x,
    dish.y,
    dish.z,
    (2.18 * 180) / Math.PI,
    () => {
      f.use('glaze', 0x5f4438)
      f.lathe(
        0,
        0,
        [
          [-0.01, 0.02],
          [0, 0.2],
          [0.035, 0.4],
          [0.05, 0.43],
          [0.065, 0.4],
          [0.1, 0.2],
          [0.11, 0.02],
        ],
        28,
      )
      f.use('glaze', 0xcfc6b4)
      for (const h of [0.038, 0.062])
        f.tube(
          Array.from({ length: 29 }, (_, k): XYZ => [
            0.435 * Math.cos((k / 14) * Math.PI),
            h,
            0.435 * Math.sin((k / 14) * Math.PI),
          ]),
          0.011,
          5,
        )
    },
    0.4,
  )
}

function body(f: Form) {
  for (const s of both) {
    // North, then its mirror to the quay. One frame serves both, so the walls
    // are listed from the left as each is seen.
    const z = (v: number) => (s < 0 ? v : -v - 1.05)
    const w = (a: P2, b: P2, o: Wall) =>
      s < 0
        ? wall(f, a, b, o)
        : wall(f, b, a, {
            ...o,
            horns: o.horns?.map(([u, h, w]) => [Math.hypot(b[0] - a[0], b[1] - a[1]) - u, h, w] as Horn),
          })
    const [near, far] = [z(-9.4), z(-11.8)]
    // Slanting wall between porch and wing.
    w([24.8, near], [22, z(-6.6)], { base: 9.05, roof: 8.6 })
    // West end of the wing, with its mask and beast.
    const end: P2[] = [
      [24.8, far],
      [24.8, near],
    ]
    wall(f, ...(s < 0 ? (end as [P2, P2]) : ([end[1], end[0]] as [P2, P2])), {
      base: 9.8,
      roof: 8.6,
      horns: [
        [0.05, 10.55, 1.05],
        [2.35, 10.5, 0.95],
      ],
      holes: [
        [0.86, 1.8, 6.72, 7.64],
        [0.42, 2.14, 1.25, 2.47],
      ],
    })
    w([37, far], [24.8, far], {
      base: 9.5,
      roof: 8.6,
      horns: [
        [0.05, 10.4, 1.05],
        [2.9, 10.2, 0.9],
        [6.1, 10.1, 0.9],
        [9.4, 10.2, 0.9],
        [12.15, 10.55, 1.05],
      ],
    })
    // The north one is seen in the ministry's photograph 00159226.
    const east: P2[] = [
      [37, z(-8.4)],
      [37, far],
    ]
    const [mask, beast] = s < 0 ? [1.5, 1.15] : [0.6, 0.3]
    wall(f, ...(s < 0 ? (east as [P2, P2]) : ([east[1], east[0]] as [P2, P2])), {
      base: 9.8,
      roof: 8.6,
      horns:
        s < 0
          ? [
              [0.45, 10.35, 0.9],
              [3.35, 10.5, 1.05],
            ]
          : [[0.05, 10.5, 1.05]],
      holes: [
        [mask, mask + 0.94, 6.72, 7.64],
        [beast, beast + 1.72, 1.25, 2.47],
      ],
    })
    f.use('mud', mud, 0.98)
    for (const [X, b] of [
      [24.8, 90],
      [37, 270],
    ] as const)
      f.at(X, 0, b === 90 ? (s < 0 ? far : near) : s < 0 ? z(-8.4) : far, b, () => {
        const [a, c] = b === 90 ? [0.86, 0.42] : [mask, beast]
        niche(f, [a, a + 0.94, 6.72, 7.64], 0, 0.14)
        niche(f, [c, c + 1.72, 1.25, 2.47], 0, 0.17)
      })
    // Two hollow trunks drain each slanting roof.
    const [ax, az, bx, bz] = [24.8, near, 22, z(-6.6)]
    const slant = (Math.atan2(s < 0 ? bz - az : az - bz, s < 0 ? bx - ax : ax - bx) * 180) / Math.PI
    f.at(s < 0 ? ax : bx, 0, s < 0 ? az : bz, slant, () => {
      for (const u of [0.75, 3.15]) spout(f, u, 8.45, 0.5)
    })
  }
  // Low rooms at the south-east corner.
  wall(f, [44.3, 8.4], [44.3, 4.2], { base: 9, roof: 8.5, horns: [[0.05, 9.5, 0.6]] })
  wall(f, [37, 8.4], [44.3, 8.4], { base: 9, roof: 8.5, horns: [[7.25, 9.5, 0.6]] })
  // The same rooms at the north-east corner, with trunks that drain them.
  wall(f, [44.75, -4.2], [44.75, -9], { base: 8.85, roof: 8.4, horns: [[4.75, 9.05, 0.5]] })
  wall(f, [44.75, -9], [37, -9], { base: 8.85, roof: 8.4, horns: [[0.05, 9.05, 0.5]] })
  f.at(44.75, 0, 0, 270, () => spout(f, 5.5, 7.95, 0.5))
  f.at(44.75, 0, -9, 180, () => [2, 5.2].forEach((u) => spout(f, u, 8.3, 0.5)))
  // Flat roofs.
  f.use('mud', mud, 0.8)
  const flat = (x0: number, x1: number, z0: number, z1: number, y: number) =>
    f.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0])
  flat(19.2, 22.3, -6.5, 5.2, 9.9)
  flat(37, 45.6, -4.2, 4.2, 9.8)
  flat(37, 44.2, 4.2, 8.3, 8.5)
  flat(37, 44.65, -8.9, -4.2, 8.4)
  f.quad([22, 8.6, 5.3], [24.8, 8.6, 8.3], [24.8, 8.6, -9.4], [22, 8.6, -6.6])
  flat(24.8, 37, -11.7, 10.7, 8.6)
}
// A bench of dressed blocks runs round the foot of every wall.
function plinth(f: Form) {
  const line = africa.outline,
    n = line.length,
    out = 0.05
  const west = [-2.72, 2.72].map((v) => africa.axis + v)
  line.forEach((_, i) => {
    // The outline runs clockwise on the plan, so walk it backwards.
    const a = line[(i + 1) % n],
      b = line[i]
    const d = [b[0] - a[0], b[1] - a[1]],
      l = Math.hypot(d[0], d[1])
    const [ux, uz] = [d[0] / l, d[1] / l]
    const at = (t: number): P2 => [a[0] + ux * t - uz * out, a[1] + uz * t + ux * out]
    const run = (t0: number, t1: number) =>
      t1 - t0 > 0.05 &&
      wall(f, at(t0), at(t1), { y0: -0.12, base: 1.17, thick: 0.3, roof: 0.9, tone: 0.97 })
    const gap = (lo: number, hi: number) => {
      const [p, q] = [(lo - a[1]) / uz, (hi - a[1]) / uz].sort((s, t) => s - t)
      run(-out, p)
      run(q, l + out)
    }
    if (Math.abs(a[0] - 19.1) < 0.1 && Math.abs(b[0] - 19.1) < 0.1) gap(west[0], west[1])
    else if (Math.abs(a[0] - 45.65) < 0.1 && Math.abs(b[0] - 45.65) < 0.1) gap(-1.2, 1.2)
    else run(-out, l + out)
  })
}

// Samples of African timber against the slanting wall: a squared trunk on the
// ground, and stumps whose upper halves are planed and oiled.
function timbers(f: Form) {
  f.at(23.4 - 0.71 * 0.66, 0, -8 - 0.71 * 0.66, 135, () => {
    // Grey and hacked by the axe below, planed and oiled over the front above. `side` is
    // the colour of the planed corner to the right, `dome` the height of an uneven top.
    const stump = (
      x: number,
      z: number,
      w: number,
      d: number,
      h: number,
      planed: number,
      colour: number,
      side = 0,
      dome = 0.02,
      part = 1,
    ) => {
      const face = Array.from({ length: 11 }, (_, i) => {
        const a = (i / 10) * Math.PI
        return [
          x + (w / 2) * Math.cos(a) * (0.93 + 0.1 * f.random()),
          z - d / 2 - (d / 2) * Math.sin(a) * (0.88 + 0.2 * f.random()),
        ]
      })
      const front: number[][] = Array.from({ length: 5 }, (_, i) => [x - w / 2 + (w * i) / 5, z])
      const line = [...front, [x + w / 2, z], ...face]
      const rows = 9
      const jag = line.map((_, i) =>
        Array.from({ length: rows + 1 }, () => (i < 6 ? 0.018 : 0.03) * (f.random() - 0.5)),
      )
      const cut = h - planed
      const at = (i: number, j: number): XYZ => {
        const k = i % line.length,
          [u, v] = line[k],
          y = j < rows - 1 ? (cut * j) / (rows - 1) : j === rows - 1 ? cut : h
        const flat = j >= rows - 1 && k <= 9
        return [u + (flat ? 0 : jag[k][j]), y, v + (flat ? 0.006 : jag[k][j])]
      }
      line.forEach((_, i) => {
        for (let j = 0; j < rows; j++) {
          const smooth = j === rows - 1 && (i < Math.round(5 * part) || (i >= 5 && i < 9 && side > 0))
          if (smooth) f.use('wood', i < 5 ? colour : side)
          else f.use('stone', 0x5b554d, f.vary(0.04))
          const quad = () => f.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1))
          if (smooth) f.standing(quad)
          else quad()
        }
      })
      f.use('stone', 0x8a8478)
      const mid: XYZ = [x, h + dome, z - d / 2]
      for (let i = 0; i < line.length; i++) f.tri(at(i, rows), at(i + 1, rows), mid)
    }
    // Along the wall, out from it, width, thickness, height, planed length.
    stump(-1.05, 0.1, 0.95, 0.3, 2.05, 0.24, 0x4a3022, 0, 0.02, 0.6)
    stump(-0.22, 0.05, 0.36, 0.3, 2.27, 0.8, 0x5e4029, 0, 0.02)
    stump(0.4, 0.22, 0.7, 0.55, 2.4, 1.02, 0x4b3021, 0x86603a, 0.07)
    stump(1.18, 0.05, 0.6, 0.35, 2.23, 0.84, 0x593720, 0xa98f6c)
    label(f, -0.99, 1.31, 0.115, 0.125, 0.075)
    label(f, -0.98, 0.99, 0.115, 0.125, 0.075)
    label(f, -0.2, 1.34, 0.065, 0.115, 0.075)
    label(f, 0.32, 1.2, 0.235, 0.09, 0.075)
    label(f, 1.12, 1.36, 0.065, 0.125, 0.08)
    f.use('plaster', 0xdedbd0)
    for (const [x, y, z] of [
      [-0.2, 1.53, 0.06],
      [0.32, 1.56, 0.231],
    ])
      f.box(x, y, z, 0.13, 0.095, 0.006)
    // The trunk, still rough on its edges.
    const ends: XYZ[][] = []
    for (let i = 0; i <= 24; i++) {
      const x = -2.25 + (4.45 * i) / 24,
        j = () => 0.035 * (f.random() - 0.5)
      ends.push([
        [x, 0.02, 0.95 + j()],
        [x, 0.09 + j(), 1.07],
        [x, 0.56 + j(), 1.08 + j()],
        [x, 0.64 + j(), 1],
        [x, 0.65 + j(), 0.52],
        [x, 0.02, 0.48],
      ])
    }
    for (let i = 1; i < ends.length; i++)
      for (let k = 0; k < 5; k++) {
        f.use('stone', k === 3 ? 0x8d8779 : 0x5f5a51, f.vary(0.03))
        f.quad(ends[i - 1][k], ends[i][k], ends[i][k + 1], ends[i - 1][k + 1])
      }
    f.use('wood', 0xb28a72)
    for (const [e, flip] of [
      [ends[0], true],
      [ends[24], false],
    ] as const)
      for (let k = 2; k < 6; k++) flip ? f.tri(e[0], e[k - 1], e[k]) : f.tri(e[0], e[k], e[k - 1])
    label(f, 0.05, 0.5, 1.09, 0.12, 0.07)
  })
}
// White granite base of a statue between the pavilions, on a round of turf.
// The marble man on it is not made yet.
function statueBase(f: Form) {
  heap(f, statueMound, statueMound.high, 0x615b45)
  f.at(statueMound.x, 0, statueMound.z, 0, () => {
    // Its shape beside the bear's panel: 1.3 m wide below, 0.8 m above.
    const at = (y: number) => 0.66 - 0.14 * y
    let y = 0.06
    for (const h of [0.34, 0.4, 0.38, 0.4, 0.26]) {
      f.use('stone', 0x83868a, f.vary(0.05))
      const [a, b] = [at(y), at(y + h)]
      for (let k = 0; k < 4; k++)
        f.at(0, 0, 0, k * 90, () => {
          f.quad([-a, y, a], [a, y, a], [b, y + h, b], [-b, y + h, b])
        })
      y += h
    }
    f.quad([-at(y), y, at(y)], [at(y), y, at(y)], [at(y), y, -at(y)], [-at(y), y, -at(y)])
  })
}

export const africaFrame = () =>
  new Matrix4().makeRotationY((-africa.bearing * Math.PI) / 180).setPosition(africa.x, 0, africa.z)
export function africaPavilion() {
  seeds = 0
  const f = new Form(146)
  body(f)
  westPorch(f)
  eastFront(f)
  drum(f)
  dome(f)
  plinth(f)
  timbers(f)
  statueBase(f)
  return f
}
