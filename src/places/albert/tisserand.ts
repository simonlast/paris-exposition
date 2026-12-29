import { Form, type XYZ } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { casement, dim } from './bourgeois.ts'
import { axis, balcony, behind, front, heights as h, porch, room, wall } from './tisserandPlan.ts'
import { ridgeY, roofs } from './tisserandRoof.ts'
import { deck, facing } from './tousShell.ts'

// The weaver's house of the French village by Brunet, between the town hall and the bourgeois
// house: pale bricks in dark open joints, a bay on two floors set across the corner, a frieze of
// rings under the skirt of the roof, and an iron balcony over the porch. From A45441, A45436X
// and notice 00159580. No picture shows the workshop, so its rooms are shut and dark.
// With their dark joints they are as light as the shaded wall of the inn (A45436X).
const buff = [0xbcae97, 0xb4a793, 0xc3b59f, 0xada18c, 0xb8ab94, 0xc0b199, 0xb1a38b]
const joint = 0x564e43
const bare = { bricks: buff as readonly number[], joint }
export const oak = 0x6b5138
export const iron = 0x201f20
const cast = 0x9a917f
export type Hole = { l: number; r: number; y0: number; y1: number }
const course = 0.066
const brick = 0.232

export function tisserand() {
  const f = new Form(1207)
  ground(f)
  upper(f)
  emblem(f)
  porchOf(f)
  balconyOf(f)
  party(f)
  river(f)
  roofs(f)
  return f
}

// Bricks laid one by one in half bond on the face z = 0, set forward of dark raked joints.
export function brickwork(
  f: Form,
  l: number,
  r: number,
  y0: number,
  y1: number | ((x: number) => number),
  holes: readonly Hole[] = [],
  tone = 1,
  { bricks, joint, washed = 0 }: { bricks: readonly number[]; joint: number; washed?: number } = bare,
) {
  const topAt = typeof y1 === 'number' ? () => y1 : y1
  const most = typeof y1 === 'number' ? y1 : Math.max(...[l, r, (l + r) / 2].map(topAt), y1(l), y1(r))
  const rows = Math.ceil((most - y0) / course - 0.02)
  for (let j = 0; j < rows; j++) {
    const [a, b] = [y0 + j * course, Math.min(most, y0 + (j + 1) * course)]
    let free: P[] = [[l, r]]
    for (const o of holes) {
      if (b < o.y0 + 0.02 || a > o.y1 - 0.02) continue
      free = free.flatMap(([p, q]): P[] => [
        ...(p < o.l ? [[p, Math.min(q, o.l)] as P] : []),
        ...(q > o.r ? [[Math.max(p, o.r), q] as P] : []),
      ])
    }
    if (typeof y1 !== 'number') {
      // Under a slope the course stops where the coping starts.
      free = free.flatMap(([p, q]): P[] => {
        const n = 60
        const ok = Array.from({ length: n + 1 }, (_, i) => p + ((q - p) * i) / n).filter(
          (x) => topAt(x) > b - 0.02,
        )
        return ok.length ? [[ok[0], ok[ok.length - 1]]] : []
      })
    }
    for (const [p, q] of free) {
      if (q - p < 0.02) continue
      f.use('plaster', joint, tone)
      f.quad([p, a, -0.009], [q, a, -0.009], [q, b, -0.009], [p, b, -0.009])
      if (washed) {
        limed(f, p, q, a, b, j, bricks[0], joint, washed, tone)
        continue
      }
      const shift = (j % 2 ? 0.5 : 0) * brick + 0.012 * (f.random() - 0.5)
      for (let i = Math.floor((p - shift) / brick); i * brick + shift < q; i++) {
        const [x, X] = [
          Math.max(p, i * brick + shift + 0.004),
          Math.min(q, (i + 1) * brick + shift - 0.004),
        ]
        if (X - x < 0.012) continue
        f.use('stucco', bricks[Math.floor(f.random() * bricks.length)], f.vary(0.07) * tone)
        const [d, D] = [0.0012 * f.random(), 0.0012 * f.random()]
        const [s, t] = [a + 0.0055, b - 0.0055]
        f.quad([x, s, d], [X, s, D], [X, t, D], [x, t, d])
        f.quad([x, t, d], [X, t, D], [X, t, -0.009], [x, t, -0.009])
        f.quad([x, s, -0.009], [X, s, -0.009], [X, s, D], [x, s, d])
        f.quad([x, s, -0.009], [x, s, d], [x, t, d], [x, t, -0.009])
        f.quad([X, s, D], [X, s, -0.009], [X, t, -0.009], [X, t, D])
      }
    }
  }
}
// One course of rough bricks under many coats of limewash (A45440): a single white, with lumps, and
// joints that the wash has closed for `washed` of their length and left open and dark elsewhere.
function limed(
  f: Form,
  p: number,
  q: number,
  a: number,
  b: number,
  row: number,
  white: number,
  joint: number,
  washed: number,
  tone: number,
) {
  // Courses waver by a few millimetres. Neighbours share the same line.
  const lie = (x: number, y: number) =>
    y + 0.0032 * Math.sin(x * 2.3 + y * 5) + 0.0022 * Math.sin(x * 9.1 - y * 31)
  const cloud = (x: number, y: number) =>
    1 + 0.03 * Math.sin(x * 1.7 + y * 2.9) + 0.025 * Math.sin(x * 4.3 - y * 1.3 + 2)
  const shift = (row % 2 ? 0.5 : 0) * brick + 0.03 * (f.random() - 0.5)
  for (let i = Math.floor((p - shift) / brick); i * brick + shift < q; i++) {
    const [x, X] = [Math.max(p, i * brick + shift), Math.min(q, (i + 1) * brick + shift)]
    if (X - x < 0.012) continue
    const shade = tone * cloud(x, a) * f.vary(0.012)
    // The bed joint below, in two lengths, and the upright one at the left.
    const m = x + (X - x) * (0.3 + 0.4 * f.random())
    const [bed, bed2] = [f.random() < washed, f.random() < washed]
    const end = x === p || f.random() < washed + 0.15
    const deep = -0.009
    // An open joint shows the dark ground behind the course.
    const mortar = (u: number, U: number, v: number, V: number, closed: boolean) => {
      if (!closed) return
      const z = 0.0015 - 0.004 * f.random()
      f.use('stucco', white, shade * 0.97)
      f.quad([u, lie(u, v), z], [U, lie(U, v), z], [U, lie(U, V), z], [u, lie(u, V), z])
    }
    mortar(x, m, a, a + 0.012, bed)
    mortar(m, X, a, a + 0.012, bed2)
    mortar(x, x + 0.012, a + 0.01, b, end)
    // The face: rounded at its rim, with lumps of wash and no two bricks in one plane.
    const gap = () => 0.0055 + 0.006 * f.random()
    // At the end of a wall the wash runs round the corner.
    const [first, last] = [x === p, X === q]
    const xs = [
      first ? x + 0.004 : x + gap() + 0.002,
      x + (X - x) * (0.4 + 0.2 * f.random()),
      last ? X - 0.004 : X - 0.001,
    ]
    const low = xs.map(() => a + gap())
    const high = xs.map(() => b - 0.001 - 0.002 * f.random())
    const out = 0.004 * f.random()
    const z = () => out + 0.0035 * f.random()
    const mid = xs.map(z)
    const rim = xs.map(() => out - 0.001 - 0.002 * f.random())
    const top = xs.map(() => out - 0.002 * f.random())
    f.use('stucco', white, shade)
    for (let k = 0; k < 2; k++) {
      const [u, U] = [xs[k], xs[k + 1]]
      const [c, C] = [low[k] + 0.016, low[k + 1] + 0.014]
      f.quad(
        [u, lie(u, low[k]), rim[k]],
        [U, lie(U, low[k + 1]), rim[k + 1]],
        [U, lie(U, C), mid[k + 1]],
        [u, lie(u, c), mid[k]],
      )
      f.quad(
        [u, lie(u, c), mid[k]],
        [U, lie(U, C), mid[k + 1]],
        [U, lie(U, high[k + 1]), top[k + 1]],
        [u, lie(u, high[k]), top[k]],
      )
      // The underside shows only over an open joint.
      if (!(bed && bed2))
        f.quad(
          [u, lie(u, low[k]), deep],
          [U, lie(U, low[k + 1]), deep],
          [U, lie(U, low[k + 1]), rim[k + 1]],
          [u, lie(u, low[k]), rim[k]],
        )
    }
    f.quad(
      [xs[0], lie(xs[0], high[0]), top[0]],
      [xs[2], lie(xs[2], high[2]), top[2]],
      [xs[2], lie(xs[2], high[2]), deep],
      [xs[0], lie(xs[0], high[0]), deep],
    )
    f.quad(
      [x, lie(x, a), first ? -0.004 : deep],
      [xs[0], lie(xs[0], low[0]), rim[0]],
      [xs[0], lie(xs[0], high[0]), top[0]],
      [x, lie(x, b), first ? -0.004 : deep],
    )
    f.quad(
      [xs[2], lie(xs[2], low[2]), rim[2]],
      [X, lie(X, a), last ? -0.004 : deep],
      [X, lie(X, b), last ? -0.004 : deep],
      [xs[2], lie(xs[2], high[2]), top[2]],
    )
  }
}
// The sides and head of an opening, in the same bricks, with a row of bricks on edge as its sill.
function reveal(f: Form, o: Hole, deep = 0.13, sill = true) {
  f.at(o.l, 0, 0, -90, () => brickwork(f, 0, deep, o.y0, o.y1, [], 0.92))
  f.at(o.r, 0, 0, 90, () => brickwork(f, -deep, 0, o.y0, o.y1, [], 0.92))
  f.use('stucco', cast, 0.8)
  f.quad([o.l, o.y1, -deep], [o.r, o.y1, -deep], [o.r, o.y1, 0], [o.l, o.y1, 0])
  if (sill) onEdge(f, o.l - 0.07, o.r + 0.07, o.y0 - 0.115, 0.115, -deep, 0.055)
}
// Bricks on edge, rounded at the nose.
function onEdge(f: Form, l: number, r: number, y: number, tall: number, z0: number, z1: number) {
  const n = Math.max(1, Math.round((r - l) / 0.064))
  const w = (r - l) / n
  f.use('plaster', joint)
  f.box((l + r) / 2, y + 0.006, (z0 + z1) / 2 - 0.005, r - l - 0.01, tall - 0.014, z1 - z0 - 0.012)
  for (let i = 0; i < n; i++) {
    f.use('stucco', buff[Math.floor(f.random() * buff.length)], f.vary(0.08))
    f.box(l + (i + 0.5) * w, y + 0.002 * f.random(), (z0 + z1) / 2, w - 0.008, tall, z1 - z0, 0.012)
  }
}
const doors: readonly Hole[][] = [
  [{ l: 0.32, r: 1.66, y0: h.sill, y1: h.head }],
  [{ l: 0.26, r: 0.96, y0: h.sill, y1: h.head }],
  [{ l: 0.24, r: 0.86, y0: h.sill, y1: h.head }],
  [{ l: 0.27, r: 2.01, y0: h.sill, y1: h.head }],
  [{ l: 0.38, r: 1, y0: h.sill, y1: h.head }],
  [{ l: 0.16, r: 0.88, y0: h.sill, y1: h.head }],
]
const high: Record<number, Hole> = {
  2: { l: 0.24, r: 0.86, y0: h.upper[0], y1: h.upper[1] },
  3: { l: 0.27, r: 2.01, y0: h.upper[0], y1: h.upper[1] },
  4: { l: 0.38, r: 1, y0: h.upper[0], y1: h.upper[1] },
}
const face = (f: Form, i: number, fn: (long: number) => void) => facing(f, front[i], front[i + 1], fn)

function ground(f: Form) {
  doors.forEach((holes, i) =>
    face(f, i, (long) => {
      brickwork(f, 0, long, -0.06, h.band[0], holes)
      for (const o of holes) {
        reveal(f, o)
        shopWindow(f, o)
        dim(f, o.l, o.r, o.y0, o.y1, 0.75)
      }
      band(f, long, mitre(i), mitre(i + 1))
      if (i < 2 || i === 5) frieze(f, long, i)
    }),
  )
}
// Brown oak: a great pane under a row of leaded lights.
function shopWindow(f: Form, { l, r, y0, y1 }: Hole) {
  const [w, z] = [0.055, -0.13]
  f.use('oak', oak)
  f.board([1, 0, 0], () => {
    f.box((l + r) / 2, y0, z, r - l, 0.08, 0.08, 0.007)
    f.box((l + r) / 2, y1 - w, z, r - l, w, 0.08, 0.007)
    f.box((l + r) / 2, h.transom[0], z + 0.012, r - l, h.transom[1] - h.transom[0], 0.1, 0.012)
  })
  f.board([0, 1, 0], () => {
    for (const x of [l + w / 2, r - w / 2]) f.box(x, y0, z, w, y1 - y0, 0.08, 0.007)
  })
  f.use('pane', 0x77807f)
  const [a, b, c, d] = [l + w, r - w, y0 + 0.08, h.transom[0]]
  f.quad([a, c, z], [b, c, z], [b, d, z], [a, d, z])
  leadedPane(f, a, b, h.transom[1], y1 - w, z)
}
// Small upright panes in lead, each course half a pane on, as in the dining room.
export function leadedPane(
  f: Form,
  l: number,
  r: number,
  y0: number,
  y1: number,
  z: number,
  tall = 0.2,
  wide = 0.115,
  both = false,
) {
  const rows = Math.max(1, Math.round((y1 - y0) / tall)),
    n = Math.max(2, Math.round((r - l) / wide))
  const [H, W] = [(y1 - y0) / rows, (r - l) / n]
  const hue = [0x8f958f, 0x989c94, 0x878f8c, 0x9ea096]
  for (let i = 0; i < n; i++) {
    const off = i % 2 ? H / 2 : 0
    for (let j = i % 2 ? -1 : 0; j < rows; j++) {
      const [a, b] = [Math.max(y0, y0 + j * H + off), Math.min(y1, y0 + (j + 1) * H + off)]
      if (b - a < 0.01) continue
      f.use('glass', hue[Math.floor(4 * f.random())], f.vary(0.06))
      const [x, X] = [l + i * W, l + (i + 1) * W]
      f.quad([x, a, z], [X, a, z], [X, b, z], [x, b, z])
      if (both) f.quad([X, a, z - 0.002], [x, a, z - 0.002], [x, b, z - 0.002], [X, b, z - 0.002])
      f.use('metal', 0x4a4a48)
      if (b < y1 - 0.01) f.box((x + X) / 2, b - 0.004, z, W, 0.008, 0.01)
    }
    f.use('metal', 0x4a4a48)
    if (i) f.box(l + i * W, y0, z, 0.008, y1 - y0, 0.011)
  }
}
// Pebbles in dark cement over the ground floor, brought forward in a soft roll.
const mitre = (i: number) => {
  if (i < 1 || i > front.length - 2) return 0
  const angle = (k: number) => Math.atan2(front[k + 1][1] - front[k][1], front[k + 1][0] - front[k][0])
  return Math.tan(Math.atan2(Math.sin(angle(i - 1) - angle(i)), Math.cos(angle(i - 1) - angle(i))) / 2)
}
function band(f: Form, long: number, l: number, r: number) {
  const [y0, y1] = h.band
  const line: P[] = [
    [0, y0],
    [0.045, y0 + 0.012],
    [0.062, y0 + 0.05],
    [0.055, y0 + 0.2],
    [0.03, y1 - 0.02],
    [0, y1],
  ]
  f.use('spatter', 0x6c6355)
  for (let i = 1; i < line.length; i++) {
    const [[a, b], [c, d]] = [line[i - 1], line[i]]
    f.quad([-l * a, b, a], [long + r * a, b, a], [long + r * c, d, c], [-l * c, d, c])
  }
  const n = Math.round(long * 260)
  const hue = [0xa2927a, 0x8b7b62, 0xb3a488, 0x5a5145, 0x93805f]
  for (let i = 0; i < n; i++) {
    const [x, t] = [long * f.random(), f.random()]
    const [y, z] = [y0 + 0.05 + 0.17 * t, 0.062 - 0.01 * t]
    const s = 0.004 + 0.005 * f.random()
    f.use('stucco', hue[Math.floor(5 * f.random())], f.vary(0.15))
    const [A, B, C, D]: XYZ[] = [
      [x - s, y, z],
      [x, y - s, z],
      [x + s, y, z],
      [x, y + s, z],
    ]
    const top: XYZ = [x, y, z + 0.6 * s]
    f.tri(A, B, top)
    f.tri(B, C, top)
    f.tri(C, D, top)
    f.tri(D, A, top)
  }
}
// Rings and crosses scratched pale out of a dark ground, between the band and the skirt.
function frieze(f: Form, long: number, i: number) {
  const [y0, y1] = [h.band[1], h.low + 0.35]
  f.use('stucco', 0x57513f)
  f.quad([0, y0, -0.004], [long, y0, -0.004], [long, y1, -0.004], [0, y1, -0.004])
  const hue = [0x928566, 0x857a5e, 0x9b8e6c]
  const ring = (x: number, y: number, r: number, w = 0.022, sy = 1) => {
    const n = 28
    f.use('stucco', hue[Math.floor(3 * f.random())], f.vary(0.08))
    const at = (k: number, q: number): XYZ => {
      const a = (k / n) * 2 * Math.PI
      return [x + q * Math.cos(a), y + q * sy * Math.sin(a), 0]
    }
    for (let k = 0; k < n; k++) f.quad(at(k, r), at(k + 1, r), at(k + 1, r - w), at(k, r - w))
  }
  const cross = (x: number, y: number, s: number, w: number) => {
    f.use('stucco', hue[2], f.vary(0.05))
    for (const t of [-1, 1]) {
      const [c, d] = [Math.SQRT1_2 * s, Math.SQRT1_2 * w * 0.5]
      const line: XYZ[] = [
        [x - c + d, y - t * c - t * d, 0.001],
        [x + c + d, y + t * c - t * d, 0.001],
        [x + c - d, y + t * c + t * d, 0.001],
        [x - c - d, y - t * c + t * d, 0.001],
      ]
      if (t > 0) f.quad(line[0], line[1], line[2], line[3])
      else f.quad(line[3], line[2], line[1], line[0])
    }
  }
  const mid = (y0 + h.low) / 2 + 0.02
  const cluster = (x: number, r: number) => {
    ring(x, mid, r)
    ring(x, mid, r * 0.45, 0.014)
    for (let k = 0; k < 6; k++) {
      const a = ((k + 0.5) / 6) * 2 * Math.PI
      ring(x + 1.75 * r * Math.cos(a), mid + 1.75 * r * Math.sin(a), r * 0.82)
    }
  }
  if (i === 0) for (const x of [0.45, 1.12, 1.79]) cluster(x, 0.165)
  else {
    cross(long / 2, mid, 0.5, 0.075)
    for (const [a, b] of [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ] as P[])
      ring(long / 2 + 0.33 * a, mid + 0.33 * b, 0.12)
  }
}
function upper(f: Form) {
  for (const i of [2, 3, 4])
    face(f, i, (long) => {
      const o = high[i]
      brickwork(f, 0, long, h.band[1], h.eave + 0.12, [o])
      reveal(f, o)
      curtained(f, o, i === 3 ? 4 : 1)
      dim(f, o.l, o.r, o.y0, o.y1, 0.8)
    })
  // Its sides run back over the skirts.
  const [L, R] = [front[2], front[5]]
  const [x, z] = axis.inward
  const reach = (wall.east - L[0]) / x
  facing(f, [L[0] + x * reach, L[1] + z * reach], L, (long) =>
    brickwork(f, 0, long, h.low, h.eave + 0.3),
  )
  const far = (wall.main - R[1]) / z
  facing(f, R, [R[0] + x * far, wall.main], (long) => brickwork(f, 0, long, h.low, h.eave + 0.3))
  facing(f, [R[0] + x * far, wall.main], [wall.west, wall.main], (long) =>
    brickwork(f, 0, long, h.top - 0.2, h.eave + 0.5),
  )
}
// Upper windows: a dark light over a transom, and white curtains tied at the waist or hung straight.
function curtained(f: Form, { l, r, y0, y1 }: Hole, lights: number) {
  const [w, z] = [0.05, -0.12]
  const bar = y0 + 0.72 * (y1 - y0)
  f.use('oak', oak)
  f.board([1, 0, 0], () => {
    f.box((l + r) / 2, y0, z, r - l, 0.065, 0.07, 0.006)
    f.box((l + r) / 2, y1 - w, z, r - l, w, 0.07, 0.006)
    if (lights > 1) f.box((l + r) / 2, bar, z, r - l, 0.045, 0.07, 0.006)
  })
  f.board([0, 1, 0], () => {
    for (let i = 0; i <= lights; i++) {
      const x = l + ((r - l) * i) / lights + (i === 0 ? w / 2 : i === lights ? -w / 2 : 0)
      f.box(x, y0, z, w, y1 - y0, 0.07, 0.006)
    }
  })
  f.use('pane', 0x7d8584)
  f.quad([l + w, y0 + 0.06, z], [r - w, y0 + 0.06, z], [r - w, y1 - w, z], [l + w, y1 - w, z])
  for (let i = 0; i < lights; i++) {
    const [a, b] = [l + ((r - l) * i) / lights + w * 0.8, l + ((r - l) * (i + 1)) / lights - w * 0.8]
    if (lights > 1) drape(f, a, b, y0 + 0.06, bar, z - 0.06, 0.36, 0x8d8a80)
    else drape(f, a, b, y0 + 0.06, y1 - w, z - 0.06, 1, 0x7c7a72)
  }
}
// A gathered curtain. `waist` is its width at the tie, as a part of its full width.
export function drape(
  f: Form,
  l: number,
  r: number,
  y0: number,
  y1: number,
  z: number,
  waist: number,
  hex = 0xc4bfb1,
) {
  const n = Math.max(10, Math.round((r - l) / 0.012))
  const m = (l + r) / 2
  const rows = waist < 1 ? 12 : 3
  const at = (i: number, j: number): XYZ => {
    const t = j / rows
    const k = waist < 1 ? 1 - (1 - waist) * Math.exp(-(((t - 0.36) / 0.2) ** 2)) : 1
    const fold = 0.011 * Math.sin(i * 1.75 + 0.4 * Math.sin(i * 0.7)) * (0.6 + 0.9 * k)
    return [m + (l + ((r - l) * i) / n - m) * k, y0 + (y1 - y0) * t, z + fold]
  }
  f.use('plaster', hex, f.vary(0.03))
  for (let i = 0; i < n; i++)
    for (let j = 0; j < rows; j++) f.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1))
  if (waist < 1) {
    f.use('plaster', 0x8f8674)
    const [y, w] = [y0 + 0.36 * (y1 - y0), ((r - l) / 2) * waist + 0.006]
    f.box(m, y - 0.018, z + 0.004, 2 * w, 0.036, 0.034, 0.012)
  }
}
// The weaver's sign in flat wrought iron, held off the bricks under the middle window.
function emblem(f: Form) {
  face(f, 3, () =>
    f.at(0, 0, 0.05, 0, () => {
      f.use('metal', iron)
      const strip = (line: readonly P[], thick = 0.012) =>
        f.slab(
          line.map((p) => [...p]),
          -thick / 2,
          thick,
          [],
          true,
        )
      strip([
        [0.54, 3.72],
        [0.6, 3.72],
        [0.59, 4.03],
        [0.545, 4.03],
      ])
      strip([
        [0.52, 3.36],
        [0.62, 3.36],
        [0.64, 3.72],
        [0.51, 3.72],
      ])
      for (const x of [0.77, 0.9]) {
        strip([
          [x - 0.022, 3.44],
          [x + 0.026, 3.44],
          [x + 0.022, 4.07],
          [x - 0.018, 4.07],
        ])
        strip([
          [x - 0.04, 3.44],
          [x + 0.045, 3.44],
          [x + 0.038, 3.7],
          [x - 0.034, 3.7],
        ])
      }
      strip([
        [0.72, 3.93],
        [0.97, 3.93],
        [0.97, 3.97],
        [0.72, 3.97],
      ])
      strip([
        [0.72, 3.72],
        [0.97, 3.72],
        [0.97, 3.76],
        [0.72, 3.76],
      ])
      strip([
        [1.05, 4.05],
        [1.13, 4.05],
        [1.76, 3.42],
        [1.68, 3.36],
      ])
      strip([
        [1.65, 3.5],
        [1.69, 3.46],
        [1.69, 4.06],
        [1.65, 4.06],
      ])
      for (const [x, y] of [
        [1.58, 3.86],
        [1.5, 3.78],
        [1.59, 3.74],
        [1.44, 3.88],
        [1.6, 3.64],
      ] as P[])
        f.at(x, y, 0, 0, () =>
          f.lathe(
            0,
            0,
            [
              [-0.026, 0.002],
              [-0.018, 0.02],
              [0, 0.028],
              [0.018, 0.02],
              [0.026, 0.002],
            ],
            10,
          ),
        )
      // Pins into the wall.
      for (const [x, y] of [
        [0.57, 3.98],
        [0.57, 3.45],
        [0.835, 3.95],
        [0.835, 3.74],
        [1.1, 4.02],
        [1.67, 3.98],
        [1.7, 3.44],
      ] as P[])
        f.bar([x, y, 0], [x, y, -0.055], 0.012)
    }),
  )
}
function porchOf(f: Form) {
  const { east, west, front: z0, door, head } = porch
  const top = balcony.slab[0]
  // Piers on both sides of the opening.
  facing(f, front[6], [east - 0.24, z0 + 0.09], (long) => brickwork(f, 0, long, -0.06, top))
  facing(f, [west + 0.42, z0 + 0.09], [west, z0 + 0.09], (long) => brickwork(f, 0, long, -0.06, top))
  facing(f, [east - 0.24, z0 + 0.09], [east - 0.24, wall.main], (long) => {
    // A pair of doors to the workshop, shut.
    const o = { l: 0.42, r: 1.86, y0: h.floor, y1: 2.5 }
    brickwork(f, 0, long, -0.06, top, [o])
    reveal(f, o, 0.1, false)
    for (const s of [0, 1]) leaf(f, o.l + 0.72 * s, o.l + 0.72 * (s + 1), h.floor, 2.5, -0.1, s === 0)
  })
  f.at(west + 0.42, 0, z0 + 0.33, -90, () => brickwork(f, 0, 0.24, -0.06, top))
  // The wall towards the bourgeois house.
  f.at(west + 0.2, 0, wall.main, -90, () => brickwork(f, 0, wall.main - z0 - 0.3, -0.06, top))
  f.at(0, 0, wall.main, 180, () => {
    const o = { l: -door[1], r: -door[0], y0: h.floor, y1: head }
    brickwork(f, -east + 0.2, -west - 0.2, -0.06, top + 0.08, [o])
    reveal(f, o, 0.11, false)
  })
  // Clay tiles underfoot, and the stone step before them.
  f.use('mud', 0x5f554a)
  deck(
    f,
    [
      [east - 0.2, z0],
      [west, z0],
      [west, wall.main],
      [east - 0.2, wall.main],
    ],
    h.floor - 0.02,
    h.floor - 0.003,
  )
  const size = 0.16
  for (let x = west; x < east - 0.24; x += size)
    for (let z = z0; z < wall.main + 0.1; z += size) {
      f.use('tile', [0x8a6a55, 0x82634f, 0x91705a, 0x7d6250][Math.floor(4 * f.random())], f.vary(0.06))
      const [a, b] = [Math.min(east - 0.24, x + size - 0.005), z + size - 0.005]
      const y = h.floor + 0.0012 * f.random()
      f.quad([x, y, b], [a, y, b], [a, y, z], [x, y, z])
    }
  f.use('stucco', cast)
  deck(
    f,
    [
      [-10.72, 9.72],
      [-10.98, 9.27],
      [-12.32, 9.27],
      [-12.58, 9.72],
    ],
    -0.1,
    h.floor,
  )
}
// A boarded oak leaf with two rails, and a handle at one side.
export function leaf(f: Form, l: number, r: number, y0: number, y1: number, z: number, right: boolean) {
  // Dark behind the boards, so that no light shows between them.
  f.use('plaster', 0x1d1916)
  f.quad([l, y0, z - 0.005], [r, y0, z - 0.005], [r, y1, z - 0.005], [l, y1, z - 0.005])
  f.use('oak', oak, 0.92)
  f.board([0, 1, 0], () => {
    const n = Math.max(3, Math.round((r - l) / 0.12))
    for (let i = 0; i < n; i++)
      f.box(
        l + ((i + 0.5) * (r - l)) / n,
        y0 + 0.008,
        z,
        (r - l) / n - 0.004,
        y1 - y0 - 0.012,
        0.042,
        0.004,
      )
  })
  f.board([1, 0, 0], () => {
    for (const y of [y0 + 0.16, y1 - 0.34])
      f.box((l + r) / 2, y, z + 0.028, r - l - 0.03, 0.13, 0.028, 0.006)
  })
  f.use('metal', 0x3a3836)
  const [x, s] = right ? [r - 0.08, -1] : [l + 0.08, 1]
  f.tube(
    [
      [x, y0 + 1, z + 0.02],
      [x, y0 + 1, z + 0.065],
      [x + s * 0.12, y0 + 1, z + 0.065],
    ],
    0.009,
    7,
  )
}
// Iron balcony over the porch. A45436X shows its west half close up. The east half mirrors it.
function balconyOf(f: Form) {
  const { front: z, slab, rail, back } = balcony
  const [E, W] = [porch.east - 0.02, porch.west + 0.02]
  f.use('stucco', cast, 0.94)
  f.box((E + W) / 2, slab[0], (z + wall.main) / 2, E - W, slab[1] - slab[0], wall.main - z, 0.035)
  // The wall under the skirt.
  f.at(0, 0, back, 180, () => {
    brickwork(f, 7.7, -wall.west, slab[1], h.top)
  })
  f.at(E, 0, z + 0.07, 180, () => {
    const long = E - W
    f.use('metal', iron)
    const bar = (a: P, b: P, w = 0.016) => f.bar([a[0], a[1], 0], [b[0], b[1], 0], w)
    const [low, foot, top] = [slab[1] + 0.05, slab[1] + 0.21, slab[1] + 0.86]
    for (const y of [low, foot, top]) bar([0, y], [long, y], 0.02)
    bar([0, rail], [long, rail], 0.034)
    const m = long / 2
    for (const [x, y] of [
      [0.02, rail],
      [m, rail + 0.13],
      [long - 0.02, rail],
    ] as P[]) {
      bar([x, slab[1]], [x, y], 0.036)
      if (x === m)
        f.at(x, 0, 0, 0, () =>
          f.lathe(
            0,
            0,
            [
              [y, 0.026],
              [y + 0.035, 0.012],
              [y + 0.075, 0.002],
            ],
            8,
          ),
        )
    }
    for (const s of [-1, 1]) {
      const at = (u: number): number => m + s * u
      const reach = m - 0.03
      // The thick curve that climbs from the middle post to the corner of the rail.
      const curve = (t: number): P => [
        0.02 + (reach - 0.02) * t,
        slab[1] + 0.5 + (rail - slab[1] - 0.52) * (0.35 * t + 0.65 * t * t),
      ]
      const line = Array.from({ length: 19 }, (_, i) => curve(i / 18))
      f.use('metal', iron)
      f.tube(
        line.map(([u, y]): XYZ => [at(u), y, 0]),
        (t) => 0.02 + 0.012 * Math.sin(Math.PI * t),
        8,
      )
      const hoop = (u: number, y: number, r: number) => {
        f.use('metal', iron)
        f.tube(
          Array.from({ length: 25 }, (_, i): XYZ => {
            const a = (i / 24) * 2 * Math.PI
            return [at(u) + r * Math.cos(a), y + r * Math.sin(a), 0]
          }),
          0.0105,
          6,
        )
      }
      // Rings of growing size sit on the curve, each with a smaller one inside.
      for (const [t, r] of [
        [0.12, 0.066],
        [0.29, 0.08],
        [0.48, 0.098],
        [0.72, 0.132],
      ] as P[]) {
        const [u, y] = curve(t)
        const [a, b] = curve(t + 0.02)
        const l = Math.hypot(a - u, b - y)
        const [nx, ny] = [-(b - y) / l, (a - u) / l]
        hoop(u + nx * (r + 0.015), y + ny * (r + 0.015), r)
        hoop(u + nx * (r * 0.62 + 0.012), y + ny * (r * 0.62 + 0.012), r * 0.55)
      }
      for (const [t, k, r] of [
        [0.2, 0.2, 0.036],
        [0.39, 0.235, 0.04],
      ] as [number, number, number][]) {
        const [u, y] = curve(t)
        hoop(u - k * 0.62, y + k * 0.78, r)
      }
      // Below the curve pointed bars pass from one arch into the next. Plain bars fill the end.
      f.use('metal', iron)
      const cell = 0.092
      const under = (u: number) => {
        const t = (u - 0.02) / (reach - 0.02)
        return Math.min(top, curve(Math.max(0, Math.min(1, t)))[1])
      }
      for (let i = 0; i < 6; i++) {
        const u = 0.06 + i * cell
        const y1 = under(u)
        const half = foot + 0.3
        bar([at(u), foot], [at(u), Math.min(half, y1)], 0.012)
        if (y1 > half)
          for (const d of [-0.5, 0.5]) {
            const v = u + d * cell
            const stop = under(v)
            const arch = Array.from({ length: 7 }, (_, k): XYZ => {
              const t = k / 6
              return [at(u + d * cell * Math.sin((t * Math.PI) / 2)), half + 0.13 * t, 0]
            })
            f.tube(arch, 0.006, 5)
            if (stop > half + 0.13) bar([at(v), half + 0.13], [at(v), stop], 0.012)
          }
      }
      for (let u = 0.68; u < reach - 0.04; u += 0.068) bar([at(u), low], [at(u), top], 0.013)
    }
  })
  // Short returns to the wall.
  f.use('metal', iron)
  for (const x of [W + 0.02])
    for (const y of [slab[1] + 0.05, slab[1] + 0.21, slab[1] + 0.86, rail])
      f.bar([x, y, z + 0.07], [x, y, back], 0.02)
}
// The brick wall between this house and the next stands above both roofs under a sloping coping.
const edge: readonly P[] = [
  [9.72, 5.84],
  [12.5, 8.74],
  [14.1, ridgeY + 0.28],
  [behind.party.z, behind.party.y],
]
const over = (z: number) => {
  for (let i = 1; i < edge.length; i++)
    if (z <= edge[i][0]) {
      const [[a, b], [c, d]] = [edge[i - 1], edge[i]]
      return b + ((d - b) * (z - a)) / (c - a)
    }
  return edge[edge.length - 1][1]
}
function party(f: Form) {
  const [E, W] = [wall.west + 0.2, wall.west - 0.06]
  const [n, s] = [edge[0][0], edge[3][0]]
  const low = (z: number) => over(z) - 0.1
  // Seen from the square its east face is on the right hand of the balcony.
  for (let i = 1; i < edge.length; i++) {
    const [a, b] = [edge[i - 1][0], edge[i][0]]
    const most = (z: number) => low(Math.min(b, Math.max(a, z)))
    f.at(E, 0, b, -90, () => brickwork(f, 0, b - a, balcony.slab[1], (x) => most(b - x)))
    // Smooth render on the side of the next house.
    f.at(W, 0, a, 90, () => {
      f.use('stucco', 0x918a7e)
      f.quad([0, 3, 0], [b - a, 3, 0], [b - a, low(b), 0], [0, low(a), 0])
    })
  }
  f.at(E, 0, n, 180, () => brickwork(f, 0, E - W, balcony.slab[1], low(n)))
  const { foot, front: end } = behind.party
  f.at(W, 0, s, 0, () => brickwork(f, 0, E - W, foot, low(s)))
  // Its lower part goes on to the street beside the terrace.
  f.at(W, 0, end, 0, () => brickwork(f, 0, E - W, -0.06, foot - 0.07))
  f.at(E, 0, end, -90, () => brickwork(f, 0, end - wall.back + 0.02, -0.06, foot - 0.07))
  f.use('stucco', cast)
  f.box(
    (E + W) / 2,
    foot - 0.07,
    (end + wall.back) / 2 + 0.02,
    E - W + 0.06,
    0.07,
    end - wall.back + 0.08,
    0.012,
  )
  // Bricks on edge along the slope.
  for (let i = 1; i < edge.length; i++) {
    const [[a, b], [c, d]] = [edge[i - 1], edge[i]]
    const long = Math.hypot(c - a, d - b)
    f.use('plaster', joint)
    const w = (E - W) / 2 + 0.018
    const at = (x: number, t: number, down: number): XYZ => [
      (E + W) / 2 + x,
      b + (d - b) * t - down,
      a + (c - a) * t,
    ]
    f.quad(at(w, 0, 0.13), at(w, 1, 0.13), at(w, 1, 0.012), at(w, 0, 0.012))
    f.quad(at(-w, 1, 0.13), at(-w, 0, 0.13), at(-w, 0, 0.012), at(-w, 1, 0.012))
    f.quad(at(-w, 0, 0.012), at(w, 0, 0.012), at(w, 1, 0.012), at(-w, 1, 0.012))
    const m = Math.round(long / 0.066)
    for (let k = 0; k < m; k++) {
      f.use('stucco', buff[Math.floor(f.random() * buff.length)], f.vary(0.08))
      const [p, q, r, s] = [k / m, (k + 0.88) / m, w + 0.008, 0.122]
      const corner = (x: number, t: number, y: number) => at(x, t, y)
      f.quad(corner(r, p, s), corner(r, p, 0), corner(r, q, 0), corner(r, q, s))
      f.quad(corner(r, q, s), corner(r, q, 0), corner(r, p, 0), corner(r, p, s))
      f.quad(corner(-r, p, s), corner(-r, q, s), corner(-r, q, 0), corner(-r, p, 0))
      f.quad(corner(-r, p, 0), corner(-r, q, 0), corner(r, q, 0), corner(r, p, 0))
    }
  }
}
// The river side: two tall windows under the eave, a slab over the garden door, and a hood that
// follows the curved window of the dining room. The low windows on the stairs are from the plan.
function river(f: Form) {
  const { bow } = room
  const { hood, canopy, eave, raised } = behind
  facing(f, [wall.west, wall.back], [wall.east, wall.back], (long) => {
    const at = (x: number) => x - wall.west
    const way = { l: at(bow.to), r: at(bow.from), y0: -0.1, y1: hood.y[0] }
    const door = { l: at(behind.door[0]), r: at(behind.door[1]), y0: h.floor, y1: 2.3 }
    const stairs = [
      { l: at(-12.2), r: at(-11.6), y0: 1.3, y1: 2.4 },
      { l: at(-11.4), r: at(-10.8), y0: 1.3, y1: 2.4 },
    ]
    const tops = behind.windows.map(([l, r]) => ({
      l: at(l),
      r: at(r),
      y0: behind.sill,
      y1: behind.head,
    }))
    brickwork(f, 0, long, -0.06, eave.y + 0.35, [way, door, ...stairs, ...tops])
    brickwork(f, at(raised.from), long, eave.y + 0.35, raised.y + 0.2)
    reveal(f, door, 0.11, false)
    leaf(f, door.l, door.r, h.floor, door.y1, -0.11, false)
    f.use('oak', oak, 0.85)
    f.board([1, 0, 0], () => {
      f.box((door.l + door.r) / 2, door.y1 - 0.045, -0.05, door.r - door.l, 0.06, 0.1, 0.004)
      f.box((door.l + door.r) / 2, door.y1 - 0.045, -0.13, door.r - door.l + 0.1, 0.2, 0.08)
    })
    for (const o of [...stairs, ...tops]) {
      reveal(f, o)
      f.use('oak', oak)
      casement(f, o.l, (o.l + o.r) / 2, o.y0, o.y1, -0.13)
      casement(f, (o.l + o.r) / 2, o.r, o.y0, o.y1, -0.13)
      dim(f, o.l, o.r, o.y0, o.y1)
    }
    f.use('stucco', cast, 1.04)
    const [y, Y] = canopy.y
    const out = canopy.z - wall.back
    const mid = (at(canopy.from) + at(canopy.to)) / 2
    f.box(mid, y, out / 2 - 0.05, canopy.to - canopy.from, Y - y, out + 0.1, 0.015)
    // The beam over the curved window, and the slab on it.
    const arc = (l: number, r: number, sag: number, z = 0): P[] =>
      Array.from({ length: 25 }, (_, i) => {
        const t = i / 12 - 1
        return [l + ((r - l) * i) / 24, z + sag * (1 - t * t)]
      })
    const cap = (line: P[], back: number, low: number, high: number) =>
      deck(f, [...line, [line[24][0], -back], [line[0][0], -back]], low, high)
    f.use('stucco', cast, 0.96)
    cap(arc(way.l - 0.08, way.r + 0.08, bow.sag + 0.1, 0.03), 0.09, 3.04, hood.y[0])
    cap(arc(way.l - 0.2, way.r + 0.2, bow.sag + 0.2, 0.05), 0.05, hood.y[0], hood.y[1])
    // A broad pipe from the gutter to the ground.
    f.use('metal', 0x7f786c)
    const x = at(behind.pipe)
    const z = eave.z - wall.back
    f.tube(
      [
        [x + 0.2, eave.y - 0.05, z + 0.05],
        [x + 0.2, eave.y - 0.16, z + 0.04],
        [x + 0.12, eave.y - 0.34, 0.2],
        [x, eave.y - 0.56, 0.08],
        [x, eave.y - 0.75, 0.075],
        [x, 0.02, 0.075],
      ],
      0.05,
      14,
    )
    for (const t of [3.6, 2.1, 0.6])
      f.tube(
        [
          [x, t, 0.075],
          [x, t + 0.08, 0.075],
        ],
        0.06,
        14,
      )
  })
  // Low kerbs of stone round two beds, open before the door.
  const { kerb, beds } = behind
  const deep = kerb.z - wall.back
  for (const [l, r] of beds) {
    f.use('stucco', 0xaaa496)
    f.box((l + r) / 2, -0.06, kerb.z - 0.11, r - l, kerb.y + 0.06, 0.22, 0.02)
    for (const x of [l + 0.09, r - 0.09]) {
      if (x < -12 || x > -4.2) continue
      f.box(x, -0.06, kerb.z - deep / 2 - 0.1, 0.18, kerb.y + 0.06, deep - 0.2, 0.02)
    }
    f.use('mud', 0x5a4a37)
    f.box((l + r) / 2, 0, kerb.z - deep / 2 - 0.1, r - l - 0.2, 0.09, deep - 0.2)
  }
}
