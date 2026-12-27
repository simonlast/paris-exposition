import type { Form, XYZ } from '../cours/form.ts'
import type { P } from './alsace.ts'
import { back, bay, cases, floor, half, patio, porch, side, thick, ways, wing } from './espagnePlan.ts'
import { northGlass } from './espagneGlass.ts'
import { arched, box, cut, joints, leads, plate, worn } from './espagneTile.ts'

// Inside the Spanish pavilion: a patio on four columns with a round pool, and a room to each
// side. The patio follows its plate in La Construction moderne: dark tiles to shoulder height,
// pale walls, brackets, beams and hanging lanterns. The glazed ceiling is told of in the
// text, but not drawn, so it is plain leaded glass here. The same plate looks into the east room.
// No picture shows the west room, so curtains close its doors.
const wall = 0xcfc8b6
const tile = 0x23303f
const dado = 1.72
const beam = { b: 3.95, t: 4.55 }
const mid = (patio.near + patio.far) / 2

export function patioRooms(f: Form) {
  paving(f)
  pool(f)
  walls(f)
  posts(f)
  above(f)
  rooms(f)
  shown(f)
}

// Red lozenges between pale bands, with a small light square on each crossing.
const clip = (line: XYZ[], [l, b, r, t]: readonly number[]) => {
  let p = line
  for (const [k, at, s] of [
    [0, l, 1],
    [0, r, -1],
    [2, b, 1],
    [2, t, -1],
  ] as const) {
    const out: XYZ[] = []
    p.forEach((a, i) => {
      const c = p[(i + 1) % p.length]
      const [u, v] = [s * (a[k] - at), s * (c[k] - at)]
      if (u >= 0) out.push(a)
      if (u * v < 0) {
        const m = u / (u - v)
        out.push([a[0] + (c[0] - a[0]) * m, a[1], a[2] + (c[2] - a[2]) * m])
      }
    })
    p = out
  }
  return p
}
function lay(f: Form, line: XYZ[], area: readonly number[]) {
  const p = clip(line, area)
  for (let i = 1; i < p.length - 1; i++) {
    const [a, b, c] = [p[0], p[i], p[i + 1]]
    const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0
    if (up) f.tri(a, b, c)
    else f.tri(a, c, b)
  }
}
function lozenges(f: Form, area: readonly number[], hole = 0) {
  const pitch = 0.44,
    band = 0.045,
    y = floor
  const [l, b, r, t] = area
  const across = (i: number, j: number, u: number, v: number): XYZ => {
    // The grid stands on its corners.
    const [p, q] = [(i + u) * pitch, (j + v) * pitch]
    return [(p - q) * 0.7071 + (l + r) / 2, y, (p + q) * 0.7071 + (b + t) / 2]
  }
  const n = Math.ceil((r - l + t - b) / pitch / 1.2)
  const e = band / pitch
  const ring = (i: number, j: number, u: number, v: number, U: number, V: number) => [
    across(i, j, u, v),
    across(i, j, U, v),
    across(i, j, U, V),
    across(i, j, u, V),
  ]
  for (let i = -n; i < n; i++)
    for (let j = -n; j < n; j++) {
      const c = across(i, j, 0.5, 0.5)
      if (c[0] < l - pitch || c[0] > r + pitch || c[2] < b - pitch || c[2] > t + pitch) continue
      if (Math.hypot(c[0], c[2] - mid) < hole) continue
      f.use('tile', 0x5c3026, f.vary(0.16))
      lay(f, ring(i, j, e, e, 1, 1), area)
      // Pale strips with blue marks, and the square where they meet.
      f.use('tile', 0xaca995, f.vary(0.08))
      lay(f, ring(i, j, e, 0, 1, e), area)
      lay(f, ring(i, j, 0, e, e, 1), area)
      const q = 0.17
      f.use('tile', (i + j) % 3 ? 0xb8b6a4 : 0x6f87a0, f.vary(0.08))
      lay(f, ring(i, j, 0, 0, e, e), area)
      f.at(0, 0.0016, 0, 0, () => {
        lay(f, ring(i, j, 0.5 - q + e / 2, 0.5 - q + e / 2, 0.5 + q + e / 2, 0.5 + q + e / 2), area)
        f.use('tile', 0x3b5575)
        f.at(0, 0.0012, 0, 0, () =>
          lay(f, ring(i, j, 0.47 + e / 2, 0.47 + e / 2, 0.53 + e / 2, 0.53 + e / 2), area),
        )
      })
    }
}
function paving(f: Form) {
  const { half: w, post, near, far, front } = patio
  const strip = 0.24
  // The middle square, then the walks round it, each within a border.
  lozenges(f, [-post + strip, far + strip, post - strip, near - strip], 0.78)
  lozenges(f, [-w, bay.shoulder, w, far - strip])
  lozenges(f, [-w, near + strip, w, front])
  for (const s of [-1, 1])
    lozenges(
      f,
      s < 0
        ? [-w, far - strip, -post - strip, near + strip]
        : [post + strip, far - strip, w, near + strip],
    )
  const band = (l: number, b: number, r: number, t: number) => {
    f.use('tile', 0x8b8f86)
    f.quad([l, floor + 0.001, t], [r, floor + 0.001, t], [r, floor + 0.001, b], [l, floor + 0.001, b])
    const long = r - l > t - b
    const n = Math.round((long ? r - l : t - b) / 0.12)
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n
      const [x, z] = long ? [l + (r - l) * u, (b + t) / 2] : [(l + r) / 2, b + (t - b) * u]
      f.use('tile', i % 2 ? 0x36506f : 0xbab8a8, f.vary(0.08))
      const h = 0.043
      f.quad(
        [x - h, floor + 0.003, z],
        [x, floor + 0.003, z + h],
        [x + h, floor + 0.003, z],
        [x, floor + 0.003, z - h],
      )
    }
    f.use('tile', 0x2c405c)
    const line = (L: number, B: number, R: number, T: number) =>
      f.quad([L, floor + 0.003, T], [R, floor + 0.003, T], [R, floor + 0.003, B], [L, floor + 0.003, B])
    if (long) for (const z of [b, t - 0.03]) line(l, z, r, z + 0.03)
    else for (const x of [l, r - 0.03]) line(x, b, x + 0.03, t)
  }
  for (const s of [-1, 1]) {
    band(
      Math.min(s * (post - strip), s * (post + strip)),
      far + strip,
      Math.max(s * (post - strip), s * (post + strip)),
      near - strip,
    )
    const z = s < 0 ? far : near
    band(-post - strip, z - strip, post + strip, z + strip)
  }
  // Boards of the side rooms, and sills in every way through.
  for (const s of [-1, 1])
    for (let i = 0; i < 26; i++) {
      const x = s * (patio.half + 0.01 + (i * (half - patio.half - 0.15)) / 26),
        X = s * (patio.half + 0.01 + ((i + 1) * (half - patio.half - 0.15)) / 26)
      f.use('stone', 0x8f8674, f.vary(0.05))
      f.quad(
        [Math.min(x, X), floor - 0.001, -wing.deep],
        [Math.max(x, X), floor - 0.001, -wing.deep],
        [Math.max(x, X), floor - 0.001, back],
        [Math.min(x, X), floor - 0.001, back],
      )
    }
}
function pool(f: Form) {
  const r = patio.pool
  // Ground between the cut lozenges and the ring.
  f.use('tile', 0x4f3029)
  f.lathe(
    0,
    mid,
    [
      [floor - 0.002, 1.35],
      [floor - 0.002, 0.6],
    ],
    48,
  )
  f.use('tile', 0x31343a)
  f.lathe(
    0,
    mid,
    [
      [floor, 0.8],
      [floor + 0.012, 0.79],
      [floor + 0.012, r + 0.07],
    ],
    48,
  )
  f.use('tile', 0xa9a894)
  f.lathe(
    0,
    mid,
    [
      [floor + 0.012, r + 0.075],
      [floor + 0.03, r + 0.065],
      [floor + 0.03, r + 0.005],
      [floor + 0.02, r],
    ],
    48,
  )
  // Upright tiles in the drum, pale and blue by turns.
  const n = 44
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i * 2 * Math.PI) / n, ((i + 1) * 2 * Math.PI) / n]
    f.use('tile', i % 2 ? 0x9a9a8c : 0x3b4f69, f.vary(0.1))
    const p = (t: number, y: number): XYZ => [r * Math.sin(t), y, mid + r * Math.cos(t)]
    f.quad(p(b, 0.1), p(a, 0.1), p(a, floor + 0.02), p(b, floor + 0.02))
  }
  f.use('tile', 0x8c9490)
  f.lathe(
    0,
    mid,
    [
      [0.1, r],
      [0.1, 0.001],
    ],
    32,
  )
  f.use('glass', 0x4a5c5e)
  f.lathe(
    0,
    mid,
    [
      [0.26, r - 0.002],
      [0.26, 0.001],
    ],
    40,
  )
  f.use('metal', 0x43433b)
  f.lathe(
    0,
    mid,
    [
      [0.1, 0.09],
      [0.22, 0.085],
      [0.27, 0.04],
      [0.33, 0.035],
      [0.36, 0.055],
      [0.4, 0.05],
      [0.44, 0.018],
      [0.47, 0.001],
    ],
    16,
  )
}

// One face of a wall inside: tiles below, lime above, openings cut through both.
function face(
  f: Form,
  l: number,
  r: number,
  b: number,
  t: number,
  holes: P[][],
  deep: number,
  tiled = true,
  tone = 0,
) {
  cut(f, [l, b, r, t], holes, deep, worn(3 + tone, b), wall, 0xb9b2a1)
  if (!tiled) return
  // Dado between the openings.
  const gaps = holes
    .filter((h) => Math.min(...h.map((p) => p[1])) < b + dado - 0.1)
    .map((h) => [Math.min(...h.map((p) => p[0])), Math.max(...h.map((p) => p[0]))])
    .sort((p, q) => p[0] - q[0])
  let from = l
  for (const [p, q] of [...gaps, [r, r]]) {
    if (p - from > 0.05) panel(f, from, p, b)
    from = Math.max(from, q)
  }
}
function panel(f: Form, l: number, r: number, b: number) {
  f.use('tile', tile)
  f.box((l + r) / 2, b, 0.009, r - l, dado - 0.14, 0.018)
  const size = 0.153,
    n = Math.max(1, Math.round((r - l) / size)),
    m = Math.round((dado - 0.14) / size)
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      if (f.random() < 0.45) continue
      f.use('tile', [0x26374b, 0x1f2a38, 0x2b3d52, 0x2a3340][Math.floor(f.random() * 4)])
      const [x, y] = [l + ((r - l) * (i + 0.5)) / n, b + ((dado - 0.14) * j) / m]
      f.box(x, y + 0.003, 0.0185, (r - l) / n - 0.006, (dado - 0.14) / m - 0.006, 0.003)
    }
  joints(f, l, b, r, b + dado - 0.14, 0.019, size, 0x141b24)
  // Painted frieze along the head.
  f.use('tile', 0x9da39a)
  f.box((l + r) / 2, b + dado - 0.14, 0.012, r - l, 0.11, 0.024)
  const k = Math.max(1, Math.round((r - l) / 0.1))
  for (let i = 0; i < k; i++) {
    f.use('tile', i % 2 ? 0x2f4a6b : 0x7a6a3c, f.vary(0.1))
    const x = l + ((r - l) * (i + 0.5)) / k,
      y = b + dado - 0.085
    f.slab(
      [
        [x - 0.036, y],
        [x, y - 0.038],
        [x + 0.036, y],
        [x, y + 0.038],
      ],
      0.02,
      0.006,
    )
  }
  f.use('tile', 0x253a55)
  f.box((l + r) / 2, b + dado - 0.03, 0.02, r - l, 0.035, 0.04, 0.008)
}
const wayTop = 3.55
function walls(f: Form) {
  const low = floor,
    high = 4.85
  // East and west, towards the side rooms.
  for (const s of [-1, 1] as const) {
    const list = s < 0 ? ways.west : ways.east
    const zs = [back, patio.front] as const,
      m = (zs[0] + zs[1]) / 2,
      w = (zs[1] - zs[0]) / 2
    // Seen from the patio: +x of the frame runs to the front in the west wall's back.
    f.at(s * patio.half, 0, m, s < 0 ? -90 : 90, () => {
      const turn = s < 0 ? -1 : 1
      const holes = list.map(([a, b], i) => {
        const c = turn * ((a + b) / 2 - m),
          h = (b - a) / 2
        return i
          ? arched(h, low, 2.35, 2.35 + h * 0.9, 14).map(([x, y]): P => [x + c, y])
          : box(c - h, low, c + h, wayTop)
      })
      face(f, -w, w, low, high, holes, thick, true, s)
    })
    // The same wall from the side room.
    f.at(s * (patio.half + thick), 0, m, s < 0 ? 90 : -90, () => {
      const turn = s < 0 ? 1 : -1
      const holes = list.map(([a, b], i) => {
        const c = turn * ((a + b) / 2 - m),
          h = (b - a) / 2
        return i
          ? arched(h, low, 2.35, 2.35 + h * 0.9, 14).map(([x, y]): P => [x + c, y])
          : box(c - h, low, c + h, wayTop)
      })
      cut(f, [-w, low, w, 4.4], holes, 0, worn(7 + s, low), 0x8f836f)
    })
  }
  for (const [a, b] of ways.west) drape(f, a, b)
  // The back wall with its broad window in a recess behind a flat arch.
  f.at(0, 0, back, 0, () => {
    const opening: P[] = [
      [1.72, 1.86],
      [1.72, 3.35],
      [1.6, 3.35],
      [1.6, 3.75],
      [1.3, 4.05],
      [0.8, 4.25],
      [0, 4.32],
      [-0.8, 4.25],
      [-1.3, 4.05],
      [-1.6, 3.75],
      [-1.6, 3.35],
      [-1.72, 3.35],
      [-1.72, 1.86],
    ]
    face(f, -patio.half, patio.half, low, high, [opening], 0.28, false, 5)
    panel(f, -patio.half, patio.half, low)
    f.at(0, 0, -0.28, 0, () => {
      cut(f, [-1.75, 1.8, 1.75, 4.4], [box(-1.5, 1.95, 1.5, 4.1)], 0.05, worn(8, 1.8), wall)
      f.at(0, 0, -0.06, 0, () => northGlass(f))
    })
  })
  // The front wall from within. Twin columns carry the arches to the washrooms, now shut.
  f.at(0, 0, patio.front, 180, () => {
    const door = arched(porch.door, low, 2.56, 3.36, 26)
    face(f, -patio.half, patio.half, low, high, [door], 0, true, 6)
    for (const s of [-1, 1])
      f.at(s * 2.75, 0, 0.02, 0, () => {
        f.use('plaster', 0x332f2a)
        plate(f, arched(0.42, low, 2.3, 2.68, 14), 0, 0.03)
        f.use('plaster', 0x4a4236)
        for (const x of [-0.2, 0.2]) f.box(x, low + 0.1, 0.034, 0.34, 1.72, 0.02, 0.005)
      })
  })
}
// White columns on square bases, brackets with a rolled end, and beams with fine mouldings.
function posts(f: Form) {
  const { post, near, far, half: w } = patio
  for (const x of [-post, post])
    for (const z of [near, far]) {
      f.use('stone', 0xd6d0bf)
      f.box(x, floor, z, 0.42, 0.09, 0.42, 0.012)
      f.lathe(
        x,
        z,
        [
          [floor + 0.09, 0.185],
          [floor + 0.13, 0.185],
          [floor + 0.16, 0.16],
          [floor + 0.2, 0.152],
          [2.0, 0.15],
          [3.12, 0.137],
          [3.13, 0.155],
          [3.17, 0.155],
          [3.18, 0.137],
          [3.24, 0.137],
          [3.32, 0.16],
        ],
        32,
      )
      f.use('stone', 0xcfc9b8)
      f.box(x, 3.3, z, 0.34, 0.34, 0.34, 0.02)
      f.box(x, 3.62, z, 0.4, 0.07, 0.4, 0.012)
      for (const a of [0, 90, 180, 270])
        f.at(x, 0, z, a, () => {
          f.use('plaster', wall)
          const line: number[][] = [
            [0, 3.95],
            [0, 3.66],
            [0.24, 3.66],
            [0.3, 3.69],
            [0.34, 3.75],
            [0.33, 3.82],
            [0.4, 3.86],
            [0.5, 3.9],
            [0.54, 3.95],
          ]
          f.at(0, 0, 0, -90, () =>
            f.slab(
              line.map(([d, y]) => [-d, y]),
              -0.13,
              0.26,
              [],
              true,
            ),
          )
        })
      lantern(f, x + (x > 0 ? 0.62 : -0.62), 3.55, z + (z > mid ? 0.62 : -0.62))
    }
  const span = (x: number, z: number, long: number, along: boolean) => {
    f.use('plaster', wall)
    const b = (y: number, h: number, t: number) =>
      f.box(x, y, z, along ? long : t, h, along ? t : long, 0.008)
    b(beam.b, 0.06, 0.26)
    b(beam.b + 0.06, 0.05, 0.3)
    b(beam.b + 0.11, beam.t - beam.b - 0.11, 0.34)
    b(beam.t - 0.1, 0.03, 0.37)
    b(beam.t - 0.03, 0.04, 0.4)
  }
  for (const s of [-1, 1]) {
    span(s * post, mid, near - far, false)
    span(0, s < 0 ? far : near, 2 * w, true)
    for (const z of [(near + patio.front) / 2, (far + back) / 2])
      span(s * post, z, Math.abs(z - (z > mid ? near : far)) * 2, false)
  }
  // Dark joists over the walks, with their stepped ends.
  for (let i = 0; i < 16; i++) {
    const z = back + 0.3 + (i * (patio.front - back - 0.6)) / 15
    f.use('wood', 0x3f3025, f.vary(0.12))
    for (const s of [-1, 1])
      f.box(s * ((post + w) / 2 + 0.05), 4.42, z, w - post - 0.2, 0.18, 0.12, 0.006)
  }
  for (let i = 0; i < 9; i++) {
    const x = -post + 0.24 + (i * (2 * post - 0.48)) / 8
    f.use('wood', 0x3f3025, f.vary(0.12))
    f.box(x, 4.42, (far + back) / 2, 0.12, 0.18, far - back - 0.1, 0.006)
    f.box(x, 4.42, (near + patio.front) / 2, 0.12, 0.18, patio.front - near - 0.1, 0.006)
  }
  f.use('wood', 0x54402f, 0.8)
  const lid = (l: number, r: number, a: number, b: number) =>
    f.quad([l, 4.61, a], [r, 4.61, a], [r, 4.61, b], [l, 4.61, b])
  lid(-w, w, back, far)
  lid(-w, w, near, patio.front)
  lid(-w, -post, far, near)
  lid(post, w, far, near)
}
function lantern(f: Form, x: number, y: number, z: number) {
  const r = 0.17
  const ring = (h: number, q: number, turn: number) =>
    Array.from({ length: 6 }, (_, i): XYZ => [
      x + q * Math.sin(((i + turn) * Math.PI) / 3),
      y + h,
      z + q * Math.cos(((i + turn) * Math.PI) / 3),
    ])
  const [a, b, c, d] = [
    ring(-0.15, r * 0.55, 0),
    ring(-0.05, r, 0.5),
    ring(0.06, r, 0.5),
    ring(0.16, r * 0.55, 0),
  ]
  f.use('glass', 0xd9cda8)
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6
    f.quad(b[i], b[j], c[j], c[i])
    f.tri(a[j], b[j], b[i])
    f.tri(a[j], b[i], a[i])
    f.tri(d[i], c[i], c[j])
    f.tri(d[i], c[j], d[j])
  }
  f.use('metal', 0x35302a)
  for (const q of [a, b, c, d]) for (let i = 0; i < 6; i++) f.bar(q[i], q[(i + 1) % 6], 0.008)
  for (let i = 0; i < 6; i++) {
    f.bar(b[i], c[i], 0.008)
    f.bar(a[i], b[i], 0.006)
    f.bar(c[i], d[i], 0.006)
    f.tube([a[i], [a[i][0], y - 0.24, a[i][2]]], 0.004, 4)
  }
  f.tube(
    [
      [x, y + 0.16, z],
      [x, 4.42, z],
    ],
    0.007,
    5,
  )
}
// The upper storey of the patio: blind panels between flat piers, and the ceiling of glass.
function above(f: Form) {
  const { post, near, far } = patio
  const [low, high] = [beam.t + 0.01, 9.3]
  const wide = post - 0.17,
    deep = (near - far) / 2 - 0.17
  for (let k = 0; k < 4; k++) {
    const [w, d] = k % 2 ? [deep, wide] : [wide, deep]
    f.at(0, 0, mid, 90 * k, () =>
      f.at(0, 0, -d, 0, () => {
        cut(f, [-w, low, w, high], [], 0, worn(20 + k, 0), wall)
        f.use('plaster', wall, 0.96)
        for (const y of [low + 0.34, low + 0.78]) f.box(0, y, 0.02, 2 * w, 0.05, 0.05, 0.008)
        for (const x of [-w * 0.66, 0, w * 0.66]) {
          f.use('plaster', 0x3b362f)
          f.box(x, low + 0.47, 0.004, 0.16, 0.16, 0.012)
          f.use('plaster', wall, 0.94)
          for (const e of [-1, 1]) f.box(x + e * 0.36, low + 0.4, 0.008, 0.018, 0.36, 0.018)
        }
        for (const x of [-w * 0.92, -w * 0.31, w * 0.31, w * 0.92]) {
          f.use('plaster', wall, 0.98)
          f.box(x, low + 0.83, 0.04, 0.17, high - low - 1.0, 0.08, 0.01)
          f.box(x, low + 0.83, 0.05, 0.22, 0.09, 0.11, 0.01)
        }
      }),
    )
  }
  f.use('pane', 0xc3cabb)
  f.quad(
    [-wide, high, mid - deep],
    [wide, high, mid - deep],
    [wide, high, mid + deep],
    [-wide, high, mid + deep],
  )
  f.at(0, high - 0.01, mid, 0, () => {
    const runs: number[][] = []
    for (let i = -4; i <= 4; i++) {
      runs.push([(i * wide) / 4.5, -deep, (i * wide) / 4.5, deep])
      runs.push([-wide, (i * deep) / 4.5, wide, (i * deep) / 4.5])
    }
    f.at(0, 0, 0, 0, () => leads(f, runs, 0, 0.012, 0x3c4144), Math.PI / 2)
  })
}

// A heavy dark curtain that hangs in a way to the west room, from z = a to z = b.
function drape(f: Form, a: number, b: number) {
  f.use('plaster', 0x4a2c26)
  const x = -patio.half - thick / 2
  const n = Math.round((b - a) / 0.03)
  const fold = (i: number): number => x + 0.035 * Math.sin(i * 1.1) + 0.012 * Math.sin(i * 0.37)
  for (let i = 0; i < n; i++) {
    const [p, q] = [b - ((b - a) * i) / n, b - ((b - a) * (i + 1)) / n]
    f.quad(
      [fold(i), floor + 0.01, p],
      [fold(i + 1), floor + 0.01, q],
      [fold(i + 1), 3.45, q],
      [fold(i), 3.45, p],
    )
  }
}

// The rooms at the sides: dark hangings, a flat ceiling and the back of the outer walls.
function rooms(f: Form) {
  for (const s of [-1, 1] as const) {
    const colour = s > 0 ? 0x6e5a48 : 0x80766a
    f.at(s * (half - thick), 0, side.mid, s < 0 ? -90 : 90, () => {
      const opening = s < 0 ? box(-0.68, floor, 0.68, 3.3) : box(-0.68, 0.95, 0.68, 3.3)
      cut(
        f,
        [-3.5, floor, 3.5, 4.4],
        [opening, ...[-side.window, side.window].map((x) => box(x - 0.25, 1.35, x + 0.25, 3.25))],
        0.04,
        worn(30 + s, floor),
        colour,
        0xb9b2a1,
      )
      if (s > 0) scallops(f, 3.45)
    })
    for (const [z, turn] of [
      [back + thick, 0],
      [-wing.deep - 0.04, 180],
    ])
      f.at(s * 5.6, 0, z, turn, () => {
        cut(f, [-1.75, floor, 1.75, 4.4], [], 0, worn(33 + s, floor), colour)
        if (s > 0) scallops(f, 1.7)
      })
    f.use('plaster', 0x9b9281)
    const [l, r] = [Math.min(s * 3.85, s * 7.4), Math.max(s * 3.85, s * 7.4)]
    f.quad([l, 4.39, back], [r, 4.39, back], [r, 4.39, -wing.deep], [l, 4.39, -wing.deep])
  }
}
// A painted border that hangs in small scallops under the ceiling.
function scallops(f: Form, w: number) {
  f.use('plaster', 0x4b382c)
  f.box(0, 3.62, 0.006, 2 * w, 0.62, 0.012)
  const n = Math.round(w / 0.16)
  for (let i = -n; i < n; i++) {
    const x = ((i + 0.5) * w) / n
    f.slab(
      arched(w / n / 2, 3.63, 3.6, 3.48, 8).map(([a, b]) => [a + x, b]),
      0,
      0.012,
    )
  }
  f.use('plaster', 0x8a6c42)
  for (const y of [3.74, 4.1]) f.box(0, y, 0.014, 2 * w, 0.02, 0.006)
}

// Glazed cases on slender legs, with Spanish ware in and beside them.
const ware = [0xb7ad93, 0x4a6283, 0x9b7a3b, 0x6d3a2a, 0x54705f, 0xc0b9a5]
function pot(f: Form, x: number, y: number, z: number, h: number, kind: number, colour: number) {
  const r = h * [0.36, 0.42, 0.26, 0.55][kind % 4]
  const shape = [
    [
      [0, 0.55],
      [0.12, 0.72],
      [0.4, 1],
      [0.62, 0.9],
      [0.78, 0.55],
      [0.9, 0.5],
      [1, 0.62],
    ],
    [
      [0, 0.5],
      [0.3, 0.95],
      [0.5, 1],
      [0.7, 0.8],
      [0.8, 0.62],
      [0.86, 0.7],
      [1, 0.72],
    ],
    [
      [0, 0.7],
      [0.08, 0.6],
      [0.35, 1],
      [0.55, 0.85],
      [0.72, 0.42],
      [0.88, 0.42],
      [1, 0.6],
    ],
    [
      [0, 0.4],
      [0.1, 0.36],
      [0.35, 0.5],
      [0.7, 0.85],
      [1, 1],
    ],
  ][kind % 4]
  f.use('tile', colour, f.vary(0.1))
  f.lathe(
    x,
    z,
    [
      ...shape.map(([t, k]) => [y + t * h, k * r]),
      [y + h, shape[shape.length - 1][1] * r * 0.86],
      [y + h * 0.6, 0.001],
    ],
    24,
  )
  f.use('tile', ware[(kind + 3) % ware.length], 0.8)
  for (const t of [0.42, 0.52])
    f.lathe(
      x,
      z,
      [
        [y + t * h, r * 1.002],
        [y + (t + 0.03) * h, r * 1.002],
      ],
      24,
    )
}
function shown(f: Form) {
  for (const [n, c] of cases.entries()) {
    const [x, z, w, d] = [c.x, c.z, c.w, c.d]
    const [leg, top] = [floor + 0.82, floor + 1.72]
    f.use('wood', 0x2e2119)
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        f.box(x + i * (w / 2 - 0.03), floor, z + j * (d / 2 - 0.03), 0.045, leg - floor, 0.045, 0.006)
        f.use('metal', 0x55493a)
        f.box(x + i * (w / 2 - 0.008), leg, z + j * (d / 2 - 0.008), 0.014, top - leg, 0.014)
        f.use('wood', 0x2e2119)
      }
    f.box(x, leg - 0.09, z, w, 0.09, d, 0.008)
    f.box(x, floor + 0.14, z, w - 0.1, 0.025, 0.03, 0.004)
    f.use('metal', 0x55493a)
    f.box(x, top, z, w, 0.014, d)
    f.use('pane', 0xb4c0bd)
    for (const i of [-1, 1]) {
      const a = x + i * (w / 2 - 0.006),
        b = z + i * (d / 2 - 0.006)
      f.quad(
        [a, leg, z - (i * -d) / 2],
        [a, leg, z - (i * d) / 2],
        [a, top, z - (i * d) / 2],
        [a, top, z + (i * d) / 2],
      )
      f.quad(
        [x - (i * w) / 2, leg, b],
        [x + (i * w) / 2, leg, b],
        [x + (i * w) / 2, top, b],
        [x - (i * w) / 2, top, b],
      )
      f.quad(
        [x - w / 2, leg + 0.3 * (i + 1.5), z + d / 2 - 0.02],
        [x + w / 2, leg + 0.3 * (i + 1.5), z + d / 2 - 0.02],
        [x + w / 2, leg + 0.3 * (i + 1.5), z - d / 2 + 0.02],
        [x - w / 2, leg + 0.3 * (i + 1.5), z - d / 2 + 0.02],
      )
    }
    const long = Math.max(w, d) - 0.24
    for (const [k, y] of [leg + 0.002, leg + 0.152, leg + 0.752 - 0.3 + 0.0, top + 0.015].entries()) {
      if (k === 1) continue
      for (let i = 0; i < 6; i++) {
        const u = -long / 2 + (long * (i + 0.5)) / 6 + 0.03 * (f.random() - 0.5)
        const h = 0.09 + 0.09 * f.random()
        pot(
          f,
          x + (w > d ? u : 0.12 * (f.random() - 0.5)),
          y,
          z + (w > d ? 0.12 * (f.random() - 0.5) : u),
          k === 3 ? h * 1.7 : h,
          i + n + k,
          ware[(i * 2 + n + k) % ware.length],
        )
      }
    }
  }
  // Large jars on the floor under the east windows.
  for (const [x, z, h, k] of [
    [6.95, -7.6, 0.72, 0],
    [6.9, -5.2, 0.66, 1],
    [6.9, -3.5, 0.5, 3],
    [3.2, -6.5 + 2.1, 0.42, 3],
  ] as const)
    pot(f, x, floor, z, h, k, ware[k])
}
