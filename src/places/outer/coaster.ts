import { Color, Vector3 } from 'three'
import { Form, type XYZ } from '../cours/form.ts'
import { rect, wall, type P } from './alsace.ts'
import { deckLevel, farTrack, heightAt, hills, nearTrack, pitch, tracks } from './parkPlan.ts'

// The roller coaster behind the white front, in the frame of parkPlan.ts. A-144_0048 gives the
// line and height of its two tracks, A48037S the plastered hills with their openings and hoops.
// The side towards the street is not in any photograph and is left plain.
const plaster = 0xc2baab
const lead = 0x8b867c
const timber = 0x857d6f
const { near, far, half } = tracks
const step = 1.2
const low = -deckLevel - 0.05
// The openings are niches with plastered sides, dim but not black (A48037S).
const recess = 2.7
// Heights here count from the deck.
const nearAt = (x: number) => heightAt(nearTrack, x) - deckLevel
const farAt = (x: number) => heightAt(farTrack, x) - deckLevel
// Towards the station the far track swings away from the river.
const swing = (x: number) => (x < -60 ? ((x + 60) / 28) ** 2 * 2.7 : 0)

export function coaster() {
  const f = new Form(70)
  track(f, nearAt, -46, 384, () => -near)
  track(f, farAt, -88, 384, (x) => -far - swing(x))
  for (const hill of hills) mass(f, hill)
  portal(f)
  poles(f)
  crossing(f)
  posts(f, nearAt, -46, 384, () => -near)
  posts(f, farAt, -60, 384, () => -far)
  return f
}

// Thin poles on the crown of the second high hill, seen in both plates of the front.
function poles(f: Form) {
  f.use('wood', 0x5a5248)
  for (const [x, z, h, w] of [
    [105, -near + half + 0.1, 2.5, 0.11],
    [106.2, -near + half + 0.1, 1.8, 0.06],
    [105, -far - half - 0.1, 2.5, 0.11],
    [106.4, -far - half - 0.1, 1.9, 0.06],
  ])
    f.box(x, (z > -4 ? nearAt(x) : farAt(x)) - 0.1, z, w, h, w)
}

function track(f: Form, h: (x: number) => number, from: number, to: number, z: (x: number) => number) {
  for (let x = from; x < to;) {
    // Long straight pieces where it is level.
    const X = Math.min(to, x + (x > 245 ? 9 : step))
    const p = (a: number, o: number, up = 0): XYZ => [a, h(a) + up, z(a) + o]
    // Over the hills the bed is plastered smooth like the roof beside it (A73796X).
    const smooth = inHill(x) && inHill(X)
    if (smooth) f.use('plaster', plaster, 1.08)
    else f.use('wood', timber, f.vary(0.05))
    f.quad(p(x, half), p(X, half), p(X, -half), p(x, -half))
    f.quad(p(x, -half, -0.16), p(X, -half, -0.16), p(X, half, -0.16), p(x, half, -0.16))
    f.use('plaster', plaster)
    for (const s of [-1, 1]) f.bar(p(x, s * half, 0.02), p(X, s * half, 0.02), 0.2, 0.34)
    f.use('metal', 0x6a6864)
    for (const s of [-1, 1]) f.bar(p(x, s * 0.42, 0.09), p(X, s * 0.42, 0.09), 0.07, 0.09)
    f.use('wood', timber, 0.8)
    for (let a = x + 0.3; a < X && !smooth; a += 0.6)
      f.bar(p(a, -0.7, 0.03), p(a, 0.7, 0.03), 0.14, 0.06)
    x = X
  }
}

const inHill = (x: number) => hills.some(({ l, r }) => x > l && x < r)
// Plastered sides from the ground to the tracks, with tall openings that are dark inside.
function mass(f: Form, { l, r, first }: (typeof hills)[number]) {
  const side = (h: (x: number) => number, z: number, turn: number) => {
    const top: P[] = []
    for (let x = r; x > l; x -= step) top.push([x, h(x) - 0.1])
    top.push([l, h(l) - 0.1])
    const holes: P[][] = []
    for (let x = first; !turn && x + 1.5 < r; x += 7.2) {
      const t = Math.min(h(x - 1.5), h(x + 1.5)) - 1.5
      if (x - 1.5 > l + 0.4 && t > 3.6) holes.push(rect(x - 1.5, 3.2, x + 1.5, t))
    }
    const flip = (line: P[]) => (turn ? line.map(([x, y]): P => [-x, y]).reverse() : line)
    f.at(0, 0, z, turn, () => {
      f.use('plaster', plaster)
      wall(f, flip([[l, low], [r, low], ...top]), 0, 0.3, holes.map(flip))
      if (!turn) {
        stained(f, l, r, h, holes)
        if (first === hills[0].first) signBars(f, holes)
      }
      // Black depth on the plate, darker than the shade alone would make it.
      f.use('plaster', plaster, 0.2)
      for (const hole of holes)
        f.slab(
          flip(hole).map(([x, y]) => [x, y]),
          -recess,
          0,
        )
      f.use('plaster', plaster, 0.45)
      for (const hole of holes) {
        const [[a, b], , [c, d]] = hole
        const [u, v] = turn ? [-c, -a] : [a, c]
        // Deep reveals.
        f.quad([u, b, -0.28], [u, b, -recess], [u, d, -recess], [u, d, -0.28])
        f.quad([v, b, -recess], [v, b, -0.28], [v, d, -0.28], [v, d, -recess])
        f.quad([u, d, -recess], [v, d, -recess], [v, d, -0.28], [u, d, -0.28])
        f.quad([u, b, -0.28], [v, b, -0.28], [v, b, -recess], [u, b, -recess])
      }
    })
  }
  side(nearAt, -near + half + 0.12, 0)
  side(farAt, -far - half - 0.12, 180)
  // Ends, below the tracks.
  f.use('plaster', plaster)
  for (const [x, s] of [
    [l, -1],
    [r, 1],
  ] as const) {
    const [a, b] = [-near + half + 0.12, -far - half - 0.12]
    const [p, q]: XYZ[] = [
      [x, low, a],
      [x, low, b],
    ]
    const [u, v]: XYZ[] = [
      [x, farAt(x) - 0.1, b],
      [x, nearAt(x) - 0.1, a],
    ]
    if (s > 0) f.quad(p, q, u, v)
    else f.quad(q, p, v, u)
  }
  // The pale roof between and beside the tracks.
  f.use('plaster', plaster, 1.12)
  for (let x = l; x < r - 1e-6; x += step) {
    const X = Math.min(r, x + step)
    const q = (a: number, z: number): XYZ => {
      const t = Math.min(1, Math.max(0, (z + far) / (far - near)))
      return [a, nearAt(a) * t + farAt(a) * (1 - t) - 0.05, z]
    }
    const [n, m] = [-near + half + 0.12, -far - half - 0.12]
    f.quad(q(x, n), q(X, n), q(X, m), q(x, m))
  }
  // Hoops that stand out over the roof between and beside the tracks.
  f.use('zinc', lead)
  for (const z of [-near + half + 0.1, -(near + far) / 2, -far - half - 0.1])
    for (let x = l; x < r - step; x += step)
      f.bar(
        [x, Math.max(nearAt(x), z < -4 ? farAt(x) : 0) + 0.1, z],
        [x + step, Math.max(nearAt(x + step), z < -4 ? farAt(x + step) : 0) + 0.1, z],
        0.24,
        0.3,
      )
}

// A tall timber frame over the tracks where the great hill ends, with bars between its two rails.
// A45420S shows it behind the hoods of the gateway. In May it did not stand yet.
function portal(f: Form) {
  const x = hills[0].l + 0.3
  const [r, l] = [-0.95, -5.6]
  const [foot, top] = [12.6, 19.4]
  f.use('wood', timber)
  for (const z of [r, l]) f.box(x, foot, z, 0.18, top - foot, 0.18)
  f.box(x, top, (l + r) / 2, 0.16, 0.13, r - l + 0.18)
  f.box(x, top - 1.28, (l + r) / 2, 0.16, 0.14, r - l + 1.8)
  for (const [z, s] of [
    [r, 1],
    [l, -1],
  ])
    f.bar([x, top - 2.3, z], [x, top - 1.25, z + s * 0.8], 0.1)
  for (let i = 1; i < 18; i++) f.box(x, top - 1.15, l + (i * (r - l)) / 18, 0.03, 1.16, 0.03)
}

// The plaster of the hills was grey and blotched, with runs of rain from the top and from the
// sills (A48037S). It lies over the river side in small pieces, each corner with its own tone.
export const noise = (x: number, y: number) => {
  const [i, j] = [Math.floor(x), Math.floor(y)]
  const [u, v] = [x - i, y - j].map((t) => t * t * (3 - 2 * t))
  const at = (a: number, b: number) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
    return s - Math.floor(s)
  }
  return (
    (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
    (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
  )
}
// Skimmed on in sheets about two metres high, it wrinkled and split at the laths behind.
const sheet = { wide: 2.3, high: 2.05 } as const
function stained(f: Form, l: number, r: number, h: (x: number) => number, holes: readonly P[][]) {
  const cell = 0.29
  const sides = holes.map((hole) => [hole[0][0], hole[2][0], hole[0][1], hole[2][1]])
  const stops = [l, ...sides.flatMap(([a, b]) => [a, b]), r]
  const xs = stops.slice(1).flatMap((b, i) => {
    const n = Math.max(1, Math.round((b - stops[i]) / cell))
    return Array.from({ length: n }, (_, k) => stops[i] + ((b - stops[i]) * (k + 1)) / n)
  })
  xs.unshift(l)
  const base = new Color(plaster)
  const tint = (x: number, y: number): XYZ => {
    const down = h(x) - y
    const patches = noise(x * 0.45, y * 0.4) * 0.5 + noise(x * 1.3 + 9, y * 1.1) * 0.5
    const runs = noise(x * 3.1, y * 0.12 + 4) ** 2 * Math.exp(-down / 5)
    const trowel = 0.07 * noise(x * 2.2 + y * 1.3, y * 0.6 - x * 0.35 + 30)
    const sill = sides.some(([a, b, foot]) => x > a - 0.2 && x < b + 0.2 && y < foot + 0.05)
      ? 0.1 * noise(x * 4, 2)
      : 0
    const own = 0.07 * noise(Math.floor(x / sheet.wide) * 5.3, Math.floor(y / sheet.high) * 7.1)
    const k = 1.12 - 0.27 * patches - 0.24 * runs - trowel - sill - own
    return [base.r * k ** 0.94, base.g * k, base.b * k ** 1.08]
  }
  const roof = (x: number) => h(x) - 0.1
  // Hollows and swellings of a hand's breadth, dying away at the edges.
  const swell = (x: number, y: number) => {
    const rim = Math.min(
      1,
      (x - l) / 0.6,
      (r - x) / 0.6,
      Math.max(0, roof(x) - y) / 0.6,
      ...sides.map(([a, b, c, d]) => Math.max(0, a - x, x - b, c - y, y - d) / 0.5),
    )
    return (
      0.008 +
      0.075 *
        Math.max(0, rim) *
        (0.65 * noise(x * 1.5 + 2, y * 0.42) + 0.35 * noise(x * 3.4, y * 1.2 + 6))
    )
  }
  const at = (x: number, y: number): XYZ => [x, y, swell(x, y)]
  const normal = ([x, y]: XYZ) =>
    new Vector3(
      (swell(x - 0.05, y) - swell(x + 0.05, y)) / 0.1,
      (swell(x, y - 0.05) - swell(x, y + 0.05)) / 0.1,
      1,
    ).normalize()
  f.use('plaster', plaster)
  for (let i = 1; i < xs.length; i++) {
    const [a, b] = [xs[i - 1], xs[i]]
    const hole = sides.find(([p, q]) => (a + b) / 2 > p && (a + b) / 2 < q)
    const strip = (foot: number, top: (x: number) => number) => {
      const n = Math.max(1, Math.round((top((a + b) / 2) - foot) / cell))
      const p = (x: number, j: number) => at(x, foot + ((top(x) - foot) * j) / n)
      for (let j = 0; j < n; j++) {
        const q = [p(a, j), p(b, j), p(b, j + 1), p(a, j + 1)]
        const c = q.map(([x, y]) => tint(x, y))
        const m = q.map(normal)
        f.tri(q[0], q[1], q[2], [m[0], m[1], m[2]], undefined, [c[0], c[1], c[2]])
        f.tri(q[0], q[2], q[3], [m[0], m[2], m[3]], undefined, [c[0], c[2], c[3]])
      }
    }
    if (hole) {
      strip(low, () => hole[2])
      strip(hole[3], roof)
    } else strip(low, roof)
  }
  // Seams between the sheets, and cracks that wander up from them. A split shows the dark behind.
  const open = (x: number, y: number) =>
    x > l + 0.1 &&
    x < r - 0.1 &&
    y < roof(x) - 0.12 &&
    sides.every(([a, b, c, d]) => x < a - 0.04 || x > b + 0.04 || y < c - 0.04 || y > d + 0.04)
  const scratch = (line: P[], w: (t: number) => number, tone: number, lift: number) => {
    f.use('plaster', plaster, tone)
    for (let i = 1; i < line.length; i++) {
      const [[a, b], [c, d]] = [line[i - 1], line[i]]
      if (!open(a, b) || !open(c, d)) continue
      const long = Math.hypot(c - a, d - b)
      const [u, v] = [-(d - b) / long / 2, (c - a) / long / 2]
      const [p, q] = [w((i - 1) / (line.length - 1)), w(i / (line.length - 1))]
      const on = (x: number, y: number): XYZ => [x, y, swell(x, y) + lift]
      f.quad(
        on(a - u * p, b - v * p),
        on(c - u * q, d - v * q),
        on(c + u * q, d + v * q),
        on(a + u * p, b + v * p),
      )
    }
  }
  const foot = 2.6
  for (let row = 0, y = foot; row < 8; row++, y += sheet.high) {
    const line: P[] = []
    for (let x = l + 0.12; x < r - 0.1; x += 0.3)
      line.push([x, y + 0.09 * noise(x * 0.8, row * 3.7) - 0.03])
    scratch(line, (t) => 0.012 + 0.016 * noise(t * 90, row), 0.62, 0.006)
    for (let x = l + 0.4 + 0.8 * f.random(); x < r - 0.3; x += 0.75 + 0.9 * f.random()) {
      const whole = f.random() < 0.4
      const high = whole ? sheet.high : 0.35 + 1.1 * f.random()
      const from = whole ? y : y + (sheet.high - high) * f.random()
      const lean = 0.16 * (f.random() - 0.5)
      const wide = f.random() < 0.14 ? 0.07 : 0.022
      const n = Math.max(4, Math.round(high / 0.2))
      const crack = Array.from({ length: n + 1 }, (_, i): P => [
        x + (lean * i) / n + 0.07 * noise(i * 0.7, x * 9),
        from + (high * i) / n,
      ])
      scratch(crack, (t) => 0.006 + wide * Math.sin(Math.PI * t), wide > 0.05 ? 0.2 : 0.5, 0.007)
    }
  }
}
// Two rails across the head of the tall opening beside the last. They carried a word in letters
// set with bulbs. A48037S cuts it off before its end, "HIS", so the letters are left out.
function signBars(f: Form, holes: readonly P[][]) {
  const hole = holes[holes.length - 2]
  const [[a], , [b, top]] = hole
  f.use('wood', 0x6f675a)
  for (const y of [top - 0.22, top - 1.32]) f.box((a + b) / 2, y, -0.2, b - a, 0.11, 0.1)
}

// Timber trestles between the hills, one in every half bay.
function posts(f: Form, h: (x: number) => number, from: number, to: number, z: (x: number) => number) {
  const every = pitch / 2
  for (let x = Math.ceil(from / every) * every; x < to; x += every) {
    if (inHill(x) || (x > -76 && x < -46)) continue
    const [top, m] = [h(x) - 0.2, z(x)]
    f.use('wood', timber, f.vary(0.08))
    for (const s of [-1, 1]) f.box(x, low, m + s * 0.8, 0.16, top - low, 0.16)
    f.bar([x, low + 0.4, m - 0.8], [x, top * 0.55, m + 0.8], 0.1, 0.05)
    f.bar([x, top * 0.55, m - 0.8], [x, top - 0.2, m + 0.8], 0.1, 0.05)
    f.box(x, top - 0.16, m, 0.14, 0.18, 2.1)
    const next = x + every
    if (inHill(next) || next > to) continue
    for (const s of [-1, 1]) {
      f.bar([x, top * 0.5, m + s * 0.8], [next, top * 0.5, z(next) + s * 0.8], 0.1, 0.05)
      if (Math.round(x / every) % 2)
        f.bar([x, low + 0.3, m + s * 0.86], [next, top * 0.5, z(next) + s * 0.86], 0.09, 0.04)
    }
  }
}

// White lattice girders carry the far track over the road from the bridge.
function crossing(f: Form) {
  const [l, r] = [-75, -47]
  const n = 14
  f.use('wood', 0xd9d2c3)
  for (const s of [-1, 1]) {
    const p = (i: number, up: number): XYZ => {
      const x = l + ((r - l) * i) / n
      return [x, farAt(x) + up, -far - swing(x) + s * (half + 0.12)]
    }
    for (let i = 0; i < n; i++) {
      for (const up of [-0.25, 1.05]) f.bar(p(i, up), p(i + 1, up), 0.1, 0.12)
      f.bar(p(i, -0.2), p(i + 1, 1), 0.06, 0.05)
      f.bar(p(i, 1), p(i + 1, -0.2), 0.06, 0.05)
      f.bar(p(i, -0.2), p(i, 1), 0.08, 0.08)
    }
    for (const x of [l, r])
      f.box(x, low, -far - swing(x) + s * (half + 0.12), 0.3, farAt(x) - low, 0.3, 0.01)
  }
}
