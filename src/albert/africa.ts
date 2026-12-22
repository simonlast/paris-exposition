import { Matrix4, Vector3 } from 'three'
import { Form, type XYZ } from '../cours/form.ts'
import { africa, beasts, beds, frieze, masks, porch, vases } from './africaPlan.ts'

// French West and Equatorial Africa, Germain Olivier's mud-built palace. Plan
// from plate XI, west side from A45405, east side from A45442S to A45444S.
// The north and south sides carry the same parapet and plinth. Traces of
// carving on the north wall in A45405 are too slanted to copy and are left out.
// x runs east and z south, in metres of the plate.
const mud = 0x634a3e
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
    sum += tall * ((v(i, j) * (1 - p) + v(i + 1, j) * p) * (1 - q) + (v(i, j + 1) * (1 - p) + v(i + 1, j + 1) * p) * q - 0.5)
  }
  return sum
}
// Parapet that sweeps up into horns.
const crest = (base: number, horns: readonly Horn[] = []) => (u: number) =>
  horns.reduce((h, [at, top, spread = 1.15]) => {
    const d = Math.min(1, Math.max(0, Math.abs(u - at) - 0.08) / spread)
    return Math.max(h, base + (top - base) * (1 - d) ** 2.5)
  }, base + 0.02 * Math.sin(u * 2.3 + base))
const cuts = (a: number, b: number, step: number, more: number[]) => {
  const stops = [a, ...more.filter((v) => v > a + 0.01 && v < b - 0.01), b].sort((p, q) => p - q)
  return stops.flatMap((s, i) => {
    if (!i) return [s]
    const from = stops[i - 1],
      n = Math.max(1, Math.round((s - from) / step))
    return Array.from({ length: n }, (_, k) => from + ((s - from) * (k + 1)) / n)
  }).filter((v, i, all) => !i || v - all[i - 1] > 1e-4)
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
function wall(f: Form, a: P2, b: P2, { y0 = 0, base, horns, holes = [], thick = 0.42, roof = base - 0.9, tone = 1 }: Wall) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
    bearing = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
    seed = ++seeds
  const top = crest(base, horns),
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
    new Vector3((out(u - 0.05, y) - out(u + 0.05, y)) / 0.1, (out(u, y - 0.05) - out(u, y + 0.05)) / 0.1, 1).normalize()
  f.at(a[0], 0, a[1], bearing, () => {
    f.use('roughcast', mud, tone)
    const us = cuts(0, long, 0.36, holes.flatMap((h) => [h[0], h[1]])),
      ys = cuts(y0, y1, 0.36, holes.flatMap((h) => [h[2], h[3]]))
    const p = (u: number, y: number): XYZ => [u, y, out(u, y)]
    for (let i = 1; i < us.length; i++)
      for (let j = 1; j < ys.length; j++) {
        const [l, h, lo, hi] = [us[i - 1], us[i], ys[j - 1], ys[j]],
          cu = (l + h) / 2,
          cy = (lo + hi) / 2
        if (holes.some((o) => cu > o[0] && cu < o[1] && cy > o[2] && cy < o[3])) continue
        const [A, B, C, D] = [p(l, lo), p(h, lo), p(h, hi), p(l, hi)],
          [na, nb, nc, nd] = [normal(l, lo), normal(h, lo), normal(h, hi), normal(l, hi)]
        f.tri(A, B, C, [na, nb, nc])
        f.tri(A, C, D, [na, nc, nd])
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
        at(0, y1, 1, 0),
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
        f.tri(A.p, B.p, C.p, [A.n, B.n, C.n])
        f.tri(A.p, C.p, D.p, [A.n, C.n, D.n])
      }
      last = next
    }
    for (const u of [0, long]) {
      const line = section(u).map((s) => s.p)
      for (let k = 2; k < line.length; k++)
        if (u) f.tri(line[0], line[k], line[k - 1])
        else f.tri(line[0], line[k - 1], line[k])
    }
    // Mud is rounded by hand where two walls meet, which also closes the joint.
    f.tube([[0, y0, -0.015], [0, (y0 + base) / 2, -0.015], [0, base - 0.02, -0.015]], 0.035, 8)
    // Two parapets meet in a blunt cone, thicker than either.
    const corner = (horns ?? []).find((h) => h[0] === 0)
    if (corner && thick > 0.4) {
      const [, peak] = corner,
        rise = peak - base
      f.lathe(0.25, -0.25, [[base - 0.5, 0.3], [base, 0.31], [base + 0.35 * rise, 0.27], [base + 0.7 * rise, 0.22], [peak - 0.1, 0.17], [peak + 0.01, 0.12], [peak + 0.05, 0.02]], 14)
    }
  })
}
// Flat ring between two openings that share a foot, for stepped door frames.
function ring(f: Form, z: number, foot: number, [W, H]: P2, [w, h]: P2, depth: number) {
  f.slab([[-W, foot], [-w, foot], [-w, h], [w, h], [w, foot], [W, foot], [W, H], [-W, H]], z - depth, depth)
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
const hole = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }, zero: number): Hole => [zero + x - w / 2, zero + x + w / 2, y, y + h]

function westPorch(f: Form) {
  const { axis, floor } = africa,
    [x, z0, z1] = [19.1, -6.6, 5.3],
    zero = axis - z0
  const { frame, rings, inner, mouth, panels } = porch
  const sunk = beasts.filter((b) => b.side === 'west')
  wall(f, [x, z0], [x, z1], {
    base: 10.62,
    roof: 9.9,
    horns: [[0.05, 12.1, 1.25], [2.53, 11.3, 0.95], [4.6, 11.2, 0.9], [7.32, 11.2, 0.9], [9.37, 11.3, 0.95], [11.85, 12, 1.25]],
    holes: [
      [zero - frame[0], zero + frame[0], porch.foot, frame[1]],
      [zero - rings[2][0], zero + rings[2][0], 0, porch.foot],
      ...sunk.map((b) => hole(b, zero)),
    ],
  })
  wall(f, [22, z0], [x, z0], { base: 10.55, roof: 9.9, horns: [[0.05, 11.3, 0.9], [2.85, 12.1, 1.25]] })
  wall(f, [x, z1], [22, z1], { base: 10.55, roof: 9.9, horns: [[0.05, 12, 1.25], [2.85, 11.3, 0.9]] })
  f.at(x, 0, axis, 90, () => {
    f.use('roughcast', mud, 0.98)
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
    const cut = panels.map((p) => hole(p, 0)).map(([l, r, b, t]) => [[l, b], [r, b], [r, t], [l, t]])
    const [W, H] = rings[1],
      [w, h] = rings[2]
    reveal(f, porch.foot, rings[1], band, z + step)
    f.slab([[-W, porch.foot], [-w, porch.foot], [-w, h], [w, h], [w, porch.foot], [W, porch.foot], [W, H], [-W, H]], band - 0.05, 0.05, cut)
    for (const p of panels) niche(f, hole(p, 0), band, porch.sunk)
    // Sills under the band and the plain reveals beside the steps.
    for (const s of both) {
      f.box((s * (frame[0] + w)) / 2, porch.foot - 0.12, band / 2 - 0.1, frame[0] - w + 0.02, 0.12, -band + 0.2 - 0.004)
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
    // Vestibule.
    const near = z - 0.3,
      far = -2.9,
      side = 2.85,
      high = 6
    f.use('plaster', 0x8a6b60)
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
      f.use('plaster', 0x3c3a30)
      f.box(X + s * 0.12, floor, (d0 + d1) / 2, 0.04, 2.2, 0.82)
      f.use('plaster', 0x14130f)
      f.box(X + s * 0.14, 3.38, (d0 + d1) / 2, 0.04, 0.4, 0.82)
      f.use('plaster', 0x8a6b60)
    }
    f.quad([-side, high, far], [side, high, far], [side, high, near], [-side, high, near])
    const [bw, bh] = [1.25, 4.8]
    ring(f, far, floor, [side, high], [bw, bh], 0.3)
    // Zigzag band round the inner door.
    f.use('plaster', 0x80675a)
    ring(f, far + 0.03, floor, [bw + 0.4, bh + 0.34], [bw + 0.1, bh + 0.08], 0.03)
    f.use('plaster', 0x4b4a45)
    const tooth = (x: number, y: number, up: boolean) => {
      const z = far + 0.034,
        s = 0.095
      if (up) f.tri([x - s, y - s, z], [x + s, y - s, z], [x, y + s, z])
      else f.tri([x - s, y - s, z], [x + s, y, z], [x - s, y + s, z])
    }
    for (let i = 0; i < 18; i++) for (const s of both) tooth(s * (bw + 0.25), floor + 0.12 + i * 0.21, false)
    for (let i = -7; i <= 7; i++) tooth(i * 0.2, bh + 0.21, true)
    // The room beyond keeps its shade.
    f.use('plaster', 0x5d4638)
    for (const s of both)
      f.quad(...((s > 0
        ? [[3.4, floor, -7], [3.4, floor, far - 0.3], [3.4, 6, far - 0.3], [3.4, 6, -7]]
        : [[-3.4, floor, far - 0.3], [-3.4, floor, -7], [-3.4, 6, -7], [-3.4, 6, far - 0.3]]) as [XYZ, XYZ, XYZ, XYZ]))
    f.quad([-3.4, floor, -7], [3.4, floor, -7], [3.4, 6, -7], [-3.4, 6, -7])
    f.quad([-3.4, 6, -7], [3.4, 6, -7], [3.4, 6, far], [-3.4, 6, far])
    f.use('stone', 0xa79a86)
    f.quad([-3.4, floor, far], [3.4, floor, far], [3.4, floor, -7], [-3.4, floor, -7])
    f.quad([-side, floor, -0.3], [side, floor, -0.3], [side, floor, far], [-side, floor, far])
    stairs(f, 2.62, 0.3, 0.28, 0.98)
  })
}
// Steps that turn both corners. `half` is the width of the top one.
function stairs(f: Form, half: number, spread: number, tread: number, front: number) {
  const n = 6,
    rise = africa.floor / n
  for (let k = 0; k < n; k++) {
    const w = half + spread * k,
      z = front - tread * (n - 1 - k)
    for (let x = -w; x < w - 0.01; ) {
      const l = Math.min(w - x, 1.1 + 0.5 * f.random())
      const e = w - x - l < 0.4 ? w - x : l
      f.use('stone', 0xc3bcae, f.vary(0.05))
      f.box(x + e / 2, 0, z / 2 - 0.4, e - 0.004, africa.floor - rise * k, z + 0.8, 0.012)
      x += e
    }
  }
}

function eastFront(f: Form) {
  const [x, z0, z1] = [45.7, 4.3, -8.5],
    zero = z0,
    half = 0.8
  const sunk = beasts.filter((b) => b.side === 'east'),
    signs = [frieze, { ...masks, x: masks.out }, { ...masks, x: -masks.out }]
  wall(f, [x, z0], [x, z1], {
    base: 10.42,
    roof: 9.8,
    horns: [[0.05, 11.45, 1.2], [2.6, 11.35, 1.5], [5.5, 11.35, 1.1], [12.75, 11.3, 1.2]],
    holes: [[zero - half, zero + half, 0, 3.92], ...sunk.map((b) => hole(b, zero)), ...signs.map((b) => hole(b, zero))],
  })
  wall(f, [37, z0], [x, z0], { y0: 8, base: 10.42, roof: 9.8, horns: [[8.65, 11.45, 1.4], [4.6, 11, 1]] })
  wall(f, [44.2, z0], [x, z0], { base: 8.3, roof: 8 })
  wall(f, [x, z1], [37, z1], { base: 10.42, roof: 9.8, horns: [[0.05, 11.3, 1.2], [4.6, 11, 1]] })
  f.at(x, 0, 0, 270, () => {
    f.use('roughcast', mud, 0.98)
    for (const b of sunk) niche(f, hole(b, 0), 0, 0.17)
    for (const b of signs) niche(f, hole(b, 0), 0, 0.05)
    // Door: a lintel band and three plain frames between tapered posts.
    ring(f, 0.16, africa.floor, [1.2, 5.02], [1.04, 4.3], 0.16)
    ring(f, 0.1, africa.floor, [1.06, 4.32], [0.93, 4.12], 0.1)
    ring(f, 0.04, africa.floor, [0.95, 4.14], [half, 3.92], 0.3)
    f.box(0, 4.38, 0.18, 2.36, 0.07, 0.08, 0.02)
    for (const s of both) {
      const X = s * 1.45
      const post: XYZ[] = []
      for (let i = 0; i <= 16; i++) post.push([X, 0.7 + (5.5 * i) / 16, 0.04])
      f.tube(post, (t) => 0.34 * (1 - 0.32 * t) * (t > 0.94 ? Math.sqrt(Math.max(0, 1 - ((t - 0.94) / 0.06) ** 2)) : 1), 14)
      f.box(s * 1.62, 0, 0.42, 0.98, 0.8, 1, 0.05)
    }
    // Leaves of the door stand open against the reveals.
    f.use('wood', 0x3a2b20)
    for (const s of both) f.box(s * (half - 0.04), africa.floor, -0.62, 0.05, 2.92, 0.75, 0.01)
    f.use('plaster', 0x2a201a)
    f.box(0, africa.floor, -3.2, 5, 4, 0.05)
    for (const s of both) f.box(s * 2.5, africa.floor, -1.8, 0.05, 4, 2.9)
    f.box(0, 4.9, -1.8, 5, 0.05, 2.9)
    f.use('stone', 0x8f8372)
    f.box(0, africa.floor - 0.05, -1.7, 5, 0.05, 3)
    f.at(0, 0, 0, 0, () => stairs(f, 0.86, 0.07, 0.27, 1.45))
    // Two little gables and the bar between them roof the carved frieze.
    f.use('roughcast', mud, 1.02)
    const roof = (cx: number) => {
      const w = 0.8,
        eave = 8.22,
        top = 8.98,
        t = 0.2
      f.slab([[cx - w - 0.12, eave - 0.05], [cx - w + 0.14, eave - 0.05], [cx, top - t], [cx + w - 0.14, eave - 0.05], [cx + w + 0.12, eave - 0.05], [cx + w + 0.12, eave + 0.13], [cx, top + 0.04], [cx - w - 0.12, eave + 0.13]], 0, 0.24)
      // A smaller chevron within.
      f.slab([[cx - 0.3, eave + 0.02], [cx - 0.18, eave + 0.02], [cx, eave + 0.27], [cx + 0.18, eave + 0.02], [cx + 0.3, eave + 0.02], [cx, eave + 0.44]], 0, 0.07)
      for (const s of both) f.box(cx + s * (w - 0.06), eave - 0.33, 0.07, 0.19, 0.3, 0.17, 0.025)
    }
    for (const s of both) roof(s * masks.out)
    f.box(0, 8.15, 0.11, 2 * (masks.out - 0.78), 0.2, 0.25, 0.03)
    f.box(0, 7.95, 0.05, 2 * (masks.out - 0.78), 0.12, 0.1, 0.02)
    for (const p of signs) {
      const [l, r, b, t] = hole(p, 0)
      for (const X of [l - 0.03, r + 0.03]) f.box(X, b, 0.015, 0.05, t - b, 0.05, 0.01)
    }
  })
}

// The octagon under the dome, with leaning posts in its tall openings.
function drum(f: Form) {
  const [l, r, n, s, c] = [26.7, 35.1, -4.7, 4.1, 1.7]
  const line: P2[] = [[l, n + c], [l, s - c], [l + c, s], [r - c, s], [r, s - c], [r, n + c], [r - c, n], [l + c, n]]
  line.forEach((a, i) => {
    const b = line[(i + 1) % line.length],
      long = Math.hypot(b[0] - a[0], b[1] - a[1]),
      wide = long > 3
    wall(f, a, b, {
      y0: 8.4,
      base: 13.05,
      roof: 12.6,
      horns: [[0, 14.3, 1.05], [long, 14.3, 1.05], ...(wide ? [[long / 2, 14, 1] as Horn] : [])],
    })
    const bearing = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
    if (!wide || i % 4 === 0) {
      if (i === 4)
        // Spouts in the hollows of the parapet.
        f.at(a[0], 0, a[1], bearing, () => {
          for (const u of [1.35, 4]) spout(f, u, 11.7, 0.42)
        })
      return
    }
    f.at(a[0], 0, a[1], bearing, () => {
      for (let k = 0; k < 4; k++) {
        const u = long * (0.14 + 0.24 * k)
        spout(f, u, 12.75 - 0.05 * (k % 2), 1.15)
        const w = 0.5,
          foot = 9.3,
          peak = 11.75
        f.use('plaster', 0x2c1c15)
        f.tri([u - w, foot, 0.03], [u + w, foot, 0.03], [u, peak, 0.03])
        f.use('roughcast', mud, 0.92)
        for (const e of both) f.tube([[u + e * (w + 0.02), foot, 0.02], [u + e * w * 0.5, (foot + peak) / 2, 0.03], [u, peak + 0.08, 0.02]], 0.09, 7)
        f.use('wood', 0x8a6a52)
        for (const e of [-0.42, -0.1, 0.3]) f.tube([[u + e * w * 1.5, foot, 0.07], [u + e * 0.12, peak - 0.35 - 0.5 * Math.abs(e), 0.06]], 0.045, 6)
      }
    })
  })
  f.use('roughcast', mud, 0.85)
  f.at(0, 12.6, 0, 0, () => {
    const mid: XYZ = [(l + r) / 2, 0, (n + s) / 2]
    line.forEach((a, i) => {
      const b = line[(i + 1) % line.length]
      f.tri(mid, [a[0], 0, a[1]], [b[0], 0, b[1]])
    })
  })
}
function spout(f: Form, u: number, y: number, long: number) {
  f.use('wood', 0x54423a, f.vary(0.15))
  const r = 0.075
  const end = [u + 0.05 * (f.random() - 0.5), y + 0.02, long] as XYZ
  f.tube([[u, y, -0.1], [u, y + 0.01, long * 0.5], end], (t) => r * (1.12 - 0.22 * t), 9)
  // Open end of the split trunk.
  f.use('wood', 0x5b4434)
  const n = 8
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 2 * Math.PI,
      b = ((k + 1) / n) * 2 * Math.PI
    f.tri(end, [end[0] + r * 0.9 * Math.cos(a), end[1] + r * 0.9 * Math.sin(a), long], [end[0] + r * 0.9 * Math.cos(b), end[1] + r * 0.9 * Math.sin(b), long])
  }
}

// Dome of the great mosque type: a tall egg with drooping ribs and pegs.
// Half widths read from both sides.
const egg: P2[] = [[12.4, 3.4], [13.6, 3.32], [14.8, 3.18], [16.2, 2.95], [17.4, 2.74], [18.4, 2.48], [19.2, 2.17], [19.9, 1.84], [20.4, 1.5], [20.8, 1.1], [21.1, 0.66], [21.32, 0.32], [21.45, 0.18], [21.6, 0.17], [21.72, 0.13], [21.8, 0.02]]
const radius = (y: number) => {
  const i = Math.max(1, egg.findIndex(([h]) => h >= y)),
    [a, r] = egg[i - 1],
    [b, s] = egg[i]
  return r + ((s - r) * (y - a)) / (b - a)
}
function dome(f: Form) {
  const x = 30.9,
    z = -0.35
  f.use('roughcast', mud, 0.97)
  // Smooth the profile, and let the wall wander a little by hand.
  const section: number[][] = []
  for (let y = 12.4; y < 21; y += 0.3) section.push([y, (radius(y - 0.15) + 2 * radius(y) + radius(y + 0.15)) / 4 + 0.03 * Math.sin(y * 5)])
  section.push(...egg.filter(([y]) => y > 21).map((p) => [...p]))
  f.lathe(x, z, section, 44, 0.008, 5)
  const at = (a: number, y: number, up: number): XYZ => [x + (radius(y) + up) * Math.sin(a), y, z + (radius(y) + up) * Math.cos(a)]
  // Rolls of mud with round ends, laid on in rows (A45405, A45444S).
  const rows = [
    // Foot, length, how many, turn, thickness.
    [20.05, 0.5, 13, 0, 0.17],
    [18.35, 1.5, 15, 0.5, 0.165],
    [17.05, 1.6, 15, 0, 0.17],
    [15.2, 1.45, 16, 0.5, 0.18],
    [13.1, 2.2, 16, 0, 0.2],
  ]
  for (const [foot, long, n, turn, r] of rows)
    for (let i = 0; i < n; i++) {
      const a = ((i + turn + 0.3 * (f.random() - 0.5)) / n) * 2 * Math.PI,
        low = foot + 0.5 * (f.random() - 0.5),
        high = Math.min(20.75, low + long * f.vary(0.25)),
        wide = r * f.vary(0.12),
        lean = 0.05 * (f.random() - 0.5)
      const line: XYZ[] = [],
        size: number[] = []
      const cap = wide / (high - low + 2 * wide)
      // Close steps in the round ends, longer ones along the roll.
      const steps = [0, 0.03, 0.12, 0.27, 0.48, 0.73, 1].map((k) => k * cap)
      const all = [...steps, 0.3, 0.5, 0.7, ...steps.map((k) => 1 - k).reverse()]
      for (const t of all) {
        const y = high + wide + (low - high - 2 * wide) * t,
          e = Math.min(t, 1 - t) / cap
        line.push(at(a + lean * t, y, 0.3 * wide))
        size.push(wide * (e < 1 ? Math.sqrt(Math.max(0.0004, 1 - (1 - e) ** 2)) : 1 + 0.08 * Math.sin(9 * t + i)))
      }
      f.use('roughcast', mud, 0.97 * f.vary(0.05))
      f.tube(line, (t) => size[Math.round(t * (size.length - 1))], 12)
    }
  const pegs = [
    [20.15, 9, 0.5],
    [19.55, 10, 0],
    [17.55, 12, 0],
    [16.95, 12, 0.5],
    [15.6, 14, 0],
    [14.5, 12, 0.5],
  ]
  for (const [y, n, turn] of pegs)
    for (let i = 0; i < n; i++) {
      const a = ((i + turn + 0.35 * (f.random() - 0.5)) / n) * 2 * Math.PI,
        h = y + 0.4 * (f.random() - 0.5),
        long = 0.72 * f.vary(0.2)
      const p = at(a, h, -0.1),
        d = 0.12 * (f.random() - 0.5)
      f.use('wood', 0x3d3129, f.vary(0.22))
      const rise = 0.16 * f.vary(0.9),
        bend = 0.05 * (f.random() - 0.5)
      f.tube([p, [p[0] + 0.55 * long * Math.sin(a + d) + bend, p[1] + 0.55 * rise + bend, p[2] + 0.55 * long * Math.cos(a + d) - bend], [p[0] + long * Math.sin(a + d), p[1] + rise, p[2] + long * Math.cos(a + d)]], (t) => 0.043 * (1.1 - 0.3 * t), 7)
    }
}

function body(f: Form) {
  for (const s of both) {
    // North, then its mirror to the quay. One frame serves both, so the walls
    // are listed from the left as each is seen.
    const z = (v: number) => (s < 0 ? v : -v - 1.05)
    const w = (a: P2, b: P2, o: Wall) => (s < 0 ? wall(f, a, b, o) : wall(f, b, a, { ...o, horns: o.horns?.map(([u, h, w]) => [Math.hypot(b[0] - a[0], b[1] - a[1]) - u, h, w] as Horn) }))
    const [near, far] = [z(-9.4), z(-11.8)]
    // Slanting wall between porch and wing.
    w([24.8, near], [22, z(-6.6)], { base: 9.05, roof: 8.6 })
    // West end of the wing, with its mask and beast.
    const end: P2[] = [[24.8, far], [24.8, near]]
    wall(f, ...(s < 0 ? (end as [P2, P2]) : ([end[1], end[0]] as [P2, P2])), {
      base: 9.8,
      roof: 8.6,
      horns: [[0.05, 10.55, 1.05], [2.35, 10.5, 0.95]],
      holes: [[0.86, 1.8, 6.72, 7.64], [0.42, 2.14, 1.25, 2.47]],
    })
    w([37, far], [24.8, far], { base: 9.5, roof: 8.6, horns: [[0.05, 10.4, 1.05], [2.9, 10.2, 0.9], [6.1, 10.1, 0.9], [9.4, 10.2, 0.9], [12.15, 10.55, 1.05]] })
    const east: P2[] = [[37, z(-8.4)], [37, far]]
    wall(f, ...(s < 0 ? (east as [P2, P2]) : ([east[1], east[0]] as [P2, P2])), {
      base: 9.8,
      roof: 8.6,
      horns: [[s < 0 ? 3.35 : 0.05, 10.5, 1.05]],
      holes: s > 0 ? [[0.6, 1.54, 6.72, 7.64], [0.3, 2.02, 1.25, 2.47]] : [],
    })
    f.use('roughcast', mud, 0.98)
    for (const [X, b, sides] of [
      [24.8, 90, both],
      [37, 270, [1]],
    ] as const)
      if ((sides as readonly number[]).includes(s))
        f.at(X, 0, s < 0 ? far : b === 90 ? near : far, b, () => {
          const [a, c] = b === 90 ? [0.86, 0.42] : [0.6, 0.3]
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
  // Flat roofs.
  f.use('roughcast', mud, 0.8)
  const flat = (x0: number, x1: number, z0: number, z1: number, y: number) => f.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0])
  flat(19.2, 22.3, -6.5, 5.2, 9.9)
  flat(37, 45.6, -8.4, 4.2, 9.8)
  flat(37, 44.2, 4.2, 8.3, 8.5)
  f.quad([22, 8.6, 5.3], [24.8, 8.6, 8.3], [24.8, 8.6, -9.4], [22, 8.6, -6.6])
  flat(24.8, 37, -11.7, 10.7, 8.6)
}
// A bench of dressed blocks runs round the foot of every wall.
function plinth(f: Form) {
  const line = africa.outline,
    n = line.length,
    out = 0.1
  const west = [-2.72, 2.72].map((v) => africa.axis + v)
  line.forEach((_, i) => {
    // The outline runs clockwise on the plan, so walk it backwards.
    const a = line[(i + 1) % n],
      b = line[i]
    const d = [b[0] - a[0], b[1] - a[1]],
      l = Math.hypot(d[0], d[1])
    const [ux, uz] = [d[0] / l, d[1] / l]
    const at = (t: number): P2 => [a[0] + ux * t - uz * out, a[1] + uz * t + ux * out]
    const run = (t0: number, t1: number) => t1 - t0 > 0.05 && wall(f, at(t0), at(t1), { y0: -0.12, base: 1.17, thick: 0.3, roof: 0.9, tone: 0.97 })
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

// The terrace before the west front (A45405): brick-edged beds, glazed vases
// on tiled piers, benches, and the timbers shown by the forests service.
function terrace(f: Form) {
  for (const { line, piers } of beds) {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      f.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, () => {
        // Pale blocks with open joints below, a course of brick on top.
        f.use('stone', 0x4d443c)
        f.box(0, 0, 0, l, 0.24, 0.1)
        const n = Math.max(1, Math.round(l / 0.24))
        for (let k = 0; k < n; k++)
          for (const row of [0, 1]) {
            f.use('stone', 0xc6b9a6, f.vary(0.1))
            const w = l / n
            f.box(-l / 2 + (k + 0.5) * w, 0.01 + row * 0.12, 0, row ? w - 0.012 : w * 0.72, 0.112, 0.16, 0.008)
          }
        const m = Math.max(1, Math.round(l / 0.22))
        for (let k = 0; k < m; k++) {
          f.use('stone', 0xb9826a, f.vary(0.12))
          f.box(-l / 2 + ((k + 0.5) * l) / m, 0.25, 0, l / m - 0.008, 0.06, 0.2, 0.008)
        }
      })
    }
    for (const [x, z] of piers) {
      f.use('stone', 0xb79683, f.vary(0.04))
      f.box(x, 0, z, 0.62, 0.62, 0.62, 0.014)
      for (const b of [0, 90, 180, 270])
        f.at(x, 0, z, b, () => {
          f.use('plaster', 0x33403c)
          f.box(0, 0.17, 0.3, 0.3, 0.3, 0.028, 0.004)
          f.use('tile', 0x9fb4b0)
          // Eight-pointed star of the tile.
          for (const t of [0, 45]) {
            const c = [0, 1, 2, 3].map((k) => ((t + 45 + 90 * k) * Math.PI) / 180)
            const p = c.map((q) => [0.115 * Math.cos(q), 0.32 + 0.115 * Math.sin(q)])
            const o = c.map((q) => [0.085 * Math.cos(q), 0.32 + 0.085 * Math.sin(q)])
            f.slab(p, 0.312, 0.006, [o])
          }
          f.slab([[-0.035, 0.32], [0, 0.285], [0.035, 0.32], [0, 0.355]], 0.312, 0.006)
        })
    }
  }
  for (const [x, z] of vases) {
    f.use('tile', 0x44585b)
    const v = [[0, 0.2], [0.02, 0.21], [0.12, 0.27], [0.28, 0.345], [0.44, 0.385], [0.56, 0.385], [0.66, 0.35], [0.73, 0.295], [0.755, 0.265], [0.775, 0.275], [0.79, 0.27], [0.79, 0.225], [0.7, 0.22], [0.5, 0.33]]
    f.lathe(x, z, v.map(([y, r]) => [0.62 + y, r]), 36)
  }
}

// Cast-iron gas candelabrum of the Paris streets, fluted, with a leafy
// capital under the lantern.
export function candelabrum(f: Form, x: number, z: number, h: number) {
  const k = h / 4.45,
    slim = h < 5 ? 0.76 * k : k
  f.at(x, 0, z, 0, () => {
    f.use('metal', 0x2c2a26)
    f.lathe(0, 0, [[0, 0.33], [0.07, 0.33], [0.09, 0.29], [0.2, 0.28], [0.22, 0.24], [0.34, 0.2], [0.4, 0.15], [0.46, 0.17], [0.5, 0.17], [0.54, 0.125]].map(([y, r]) => [y * k, r * slim]), 24)
    f.lathe(0, 0, [[0.54, 0.118], [1.15, 0.112]].map(([y, r]) => [y * k, r * slim]), 84, 0.045, 14)
    f.lathe(0, 0, [[1.15, 0.13], [1.18, 0.135], [1.32, 0.13], [1.35, 0.115]].map(([y, r]) => [y * k, r * slim]), 20)
    f.lathe(0, 0, [[1.35, 0.098], [3, 0.08]].map(([y, r]) => [y * k, r * slim]), 84, 0.06, 14)
    f.lathe(0, 0, [[3, 0.095], [3.03, 0.1], [3.06, 0.082], [3.1, 0.082], [3.27, 0.11], [3.3, 0.16], [3.34, 0.16], [3.36, 0.06], [3.45, 0.045], [3.52, 0.07], [3.56, 0.11], [3.6, 0.12]].map(([y, r]) => [y * k, r * slim]), 20)
    for (let i = 0; i < 8; i++)
      f.at(0, 0, 0, i * 45, () => {
        f.tube([[0, 3.09 * k, 0.09 * slim], [0, 3.2 * k, 0.115 * slim], [0, 3.27 * k, 0.155 * slim], [0, 3.245 * k, 0.175 * slim]], (t) => (0.026 - 0.012 * t) * k, 5)
      })
    // Lantern: eight panes that widen upwards, a crown and a tin cap.
    const [y0, y1, r0, r1] = [3.62 * k, 4.03 * k, 0.125 * k, 0.21 * k]
    for (let i = 0; i < 8; i++) {
      const [a, b] = [i, i + 1].map((j) => (j * Math.PI) / 4)
      const p = (t: number, r: number, y: number): XYZ => [r * Math.sin(t), y, r * Math.cos(t)]
      f.use('metal', 0x2c2a26)
      f.bar(p(a, r0, y0), p(a, r1, y1), 0.016 * k)
      f.bar(p(a, r1, y1), p(b, r1, y1), 0.03 * k)
      f.bar(p(a, r0, y0), p(b, r0, y0), 0.022 * k)
      f.bar(p(a, r1, y1), p(a, r1 * 1.1, y1 + 0.075 * k), 0.022 * k)
      f.use('pane', 0xd5dcd8)
      f.quad(p(a, r0, y0), p(b, r0, y0), p(b, r1, y1), p(a, r1, y1))
    }
    f.use('zinc', 0x9b9a92)
    f.lathe(0, 0, [[4.04, 0.2], [4.1, 0.19], [4.2, 0.135], [4.26, 0.08], [4.27, 0.055]].map(([y, r]) => [y * k, r * k]), 20)
    f.use('metal', 0x2c2a26)
    f.lathe(0, 0, [[4.26, 0.07], [4.29, 0.075], [4.31, 0.05], [4.35, 0.045], [4.37, 0.065], [4.4, 0.05], [4.45, 0.004]].map(([y, r]) => [y * k, r * k]), 12)
    // Mantle and its glass.
    f.use('plaster', 0xe9e4d4)
    f.lathe(0, 0, [[3.66, 0.02], [3.78, 0.028], [3.86, 0.018], [3.9, 0.002]].map(([y, r]) => [y * k, r * k]), 8)
  })
}
// Oak bench with a swept back, its splats pierced by ovals. It faces +z.
function bench(f: Form, x: number, z: number, bearing: number, tag: boolean) {
  const W = 0.93,
    oak = 0x46301f
  f.at(x, 0, z, bearing, () => {
    const wood = () => f.use('wood', oak, f.vary(0.12))
    for (const s of both) {
      wood()
      f.box(s * W, 0, 0.24, 0.065, 0.64, 0.065, 0.006)
      f.bar([s * W, 0, -0.27], [s * W, 0.98, -0.36], 0.065, 0.065)
      f.lathe(s * W, -0.36, [[0.97, 0.03], [0.99, 0.042], [1.02, 0.045], [1.05, 0.03], [1.06, 0.002]], 10)
      f.tube([[s * W, 0.67, 0.3], [s * W, 0.665, 0.18], [s * W, 0.64, 0], [s * W, 0.66, -0.31]], 0.034, 8)
      f.box(s * W, 0.14, 0, 0.035, 0.05, 0.5, 0.004)
      f.box(s * W, 0.36, 0, 0.04, 0.07, 0.5, 0.004)
    }
    wood()
    f.box(0, 0.14, -0.02, 2 * W, 0.045, 0.035, 0.004)
    for (const v of [0.23, -0.25]) f.box(0, 0.345, v, 2 * W, 0.085, 0.03, 0.005)
    for (let i = 0; i < 4; i++) {
      wood()
      f.box(0, 0.43, 0.2 - i * 0.135, 2 * W - (i ? 0.02 : -0.04), 0.024, 0.128, 0.005)
    }
    f.at(0, 0.45, -0.29, 0, () => {
      wood()
      f.box(0, 0.06, 0, 2 * W - 0.05, 0.06, 0.03, 0.004)
      // Back rail, higher in the middle.
      const top = (u: number) => 0.55 + 0.1 * Math.cos((u / W) * Math.PI) ** 1
      const low = 0.4
      const line: number[][] = [[-W + 0.03, low], [W - 0.03, low]]
      for (let i = 0; i <= 20; i++) {
        const u = (W - 0.03) * (1 - i / 10)
        line.push([u, top(u)])
      }
      f.slab(line, -0.018, 0.036, [], true)
      for (let i = 0; i < 6; i++) {
        const u = -W + (2 * W * (i + 1)) / 7
        wood()
        const oval = Array.from({ length: 12 }, (_, k) => [u + 0.024 * Math.cos((k * Math.PI) / 6), 0.26 + 0.072 * Math.sin((k * Math.PI) / 6)])
        f.slab([[u - 0.052, 0.11], [u + 0.052, 0.11], [u + 0.052, low + 0.01], [u - 0.052, low + 0.01]], -0.009, 0.018, [oval], true)
      }
      if (tag) label(f, 0, 0.55, 0.022, 0.072, 0.06)
    }, -0.1)
  })
}
const label = (f: Form, x: number, y: number, z: number, w: number, h: number) => {
  f.use('plaster', 0xe6e4da)
  f.slab(Array.from({ length: 18 }, (_, k) => [x + w * Math.cos((k * Math.PI) / 9), y + h * Math.sin((k * Math.PI) / 9)]), z - 0.004, 0.006)
}
// Samples of African timber against the slanting wall: a squared trunk on the
// ground, and stumps whose upper halves are planed and oiled.
function timbers(f: Form) {
  f.at(23.4 - 0.71 * 0.66, 0, -8 - 0.71 * 0.66, 135, () => {
    const stump = (x: number, z: number, w: number, d: number, h: number, planed: number, colour: number) => {
      const face = Array.from({ length: 9 }, (_, i) => {
        const a = (i / 8) * Math.PI
        return [x + (w / 2) * Math.cos(a) * (0.94 + 0.12 * f.random()), z - d / 2 - (d / 2) * Math.sin(a) * (0.9 + 0.2 * f.random())]
      })
      const front: number[][] = [[x - w / 2, z], [x + w / 2, z]]
      const line = [...front, ...face]
      f.standing(() => {
        line.forEach(([a, b], i) => {
          const [c, e] = line[(i + 1) % line.length]
          f.use('wood', i ? 0x423f3a : 0x4a4742, f.vary(0.12))
          const cut = i ? 0 : planed
          f.quad([a, 0, b], [c, 0, e], [c, h - cut, e], [a, h - cut, b])
          if (cut) {
            f.use('wood', colour)
            f.quad([a, h - cut, b], [c, h - cut, e], [c, h, e], [a, h, b])
          }
        })
      })
      f.use('wood', 0x8a8478)
      for (let i = 2; i < line.length; i++) f.tri([line[0][0], h, line[0][1]], [line[i - 1][0], h + 0.02, line[i - 1][1]], [line[i][0], h, line[i][1]])
    }
    // Along the wall, out from it, width, thickness, height, planed length.
    stump(-0.92, 0.1, 0.95, 0.3, 1.72, 0.26, 0x32241a)
    stump(-0.12, 0.05, 0.36, 0.3, 1.98, 0.85, 0x3f2a1c)
    stump(0.42, 0.22, 0.7, 0.55, 2.24, 1.05, 0x3d2b1a)
    stump(1.32, 0.05, 0.6, 0.35, 1.93, 0.86, 0x382214)
    label(f, -0.86, 0.98, 0.105, 0.125, 0.075)
    label(f, -0.86, 0.66, 0.105, 0.125, 0.075)
    label(f, -0.09, 1.02, 0.055, 0.115, 0.075)
    label(f, 0.4, 0.88, 0.225, 0.09, 0.075)
    label(f, 1.3, 1.04, 0.055, 0.125, 0.08)
    f.use('plaster', 0xdedbd0)
    for (const [x, y, z] of [[-0.09, 1.22, 0.055], [0.4, 1.25, 0.225]]) f.box(x, y, z, 0.13, 0.095, 0.006)
    // The trunk, still rough on its edges.
    const ends: XYZ[][] = []
    for (let i = 0; i <= 12; i++) {
      const x = -2.25 + (4.45 * i) / 12,
        j = () => 0.018 * (f.random() - 0.5)
      ends.push([[x, 0.02, 0.95 + j()], [x, 0.09 + j(), 1.07], [x, 0.56 + j(), 1.08 + j()], [x, 0.64 + j(), 1], [x, 0.65 + j(), 0.52], [x, 0.02, 0.48]])
    }
    for (let i = 1; i < ends.length; i++)
      for (let k = 0; k < 5; k++) {
        f.use('wood', k === 3 ? 0x6b665d : 0x484540, f.vary(0.1))
        f.quad(ends[i - 1][k], ends[i][k], ends[i][k + 1], ends[i - 1][k + 1])
      }
    f.use('wood', 0xb28a72)
    for (const [e, flip] of [[ends[0], true], [ends[12], false]] as const)
      for (let k = 2; k < 6; k++) flip ? f.tri(e[0], e[k - 1], e[k]) : f.tri(e[0], e[k], e[k - 1])
    label(f, 0.05, 0.5, 1.09, 0.12, 0.07)
  })
  // One slab leans on the corner of the porch.
  f.at(18.72, 0, -6.05, 90, () => {
    f.standing(() => {
      f.use('wood', 0x474a45)
      f.box(0, 0, 0, 0.78, 1.38, 0.2, 0.02)
    })
  }, -0.08)
}
// Three-legged pot of flowers on the pier by the road.
function tripod(f: Form, [x, z]: P2) {
  f.use('tile', 0x5d6a6c)
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3 + 0.3
    f.tube([[x + 0.15 * Math.sin(a), 0.62, z + 0.15 * Math.cos(a)], [x + 0.145 * Math.sin(a), 0.85, z + 0.145 * Math.cos(a)], [x + 0.06 * Math.sin(a), 1.05, z + 0.06 * Math.cos(a)]], (t) => 0.075 + 0.055 * t, 10)
  }
  f.lathe(x, z, [[0.95, 0.1], [1.02, 0.2], [1.12, 0.235], [1.2, 0.22], [1.24, 0.19], [1.25, 0.21], [1.27, 0.2], [1.24, 0.17], [1.18, 0.02]], 20)
}
// White granite base of a statue between the pavilions, on a round of turf.
// The marble man on it is not made yet.
function statueBase(f: Form) {
  f.at(53.3, 0, 4.95, 0, () => {
    const at = (y: number) => 0.7 - 0.115 * y
    let y = 0.06
    for (const h of [0.34, 0.4, 0.38, 0.4, 0.3]) {
      f.use('stone', 0xa9adac, f.vary(0.05))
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
  terrace(f)
  timbers(f)
  tripod(f, beds[0].piers[0])
  statueBase(f)
  bench(f, 9.55, -10.72, 186, true)
  bench(f, 14.35, -5.7, 90, false)
  bench(f, 14.35, 6.4, 90, false)
  for (const [x, z, h] of [[-5.67, -9.03, 4.45], [-5.82, 8.25, 4.45], [6.35, -18.05, 6.4], [53, 8.2, 4.45]]) candelabrum(f, x, z, h)
  return f
}
