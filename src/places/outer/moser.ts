import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import { grow } from '../../plants/bedding.ts'
import { Form, letters, type XYZ } from '../cours/form.ts'
import { bush, cone, dice, grassPlot, hedge, shorn } from '../../plants/gardens.ts'
import { earth, heap } from '../../plants/flowerBeds.ts'
import { group } from '../../kit/kit.ts'
import { sites } from '../../kit/sculptureSites.ts'
import { addJet } from '../../renderer/jets.ts'
import { random } from '../../plants/weave.ts'
import {
  bank,
  benches,
  beyond,
  canal,
  cones,
  dark as evergreens,
  drop,
  edge,
  hedges,
  hedgeTop,
  inside,
  jar,
  jars,
  lawn,
  level,
  marigolds,
  origin,
  passage as wayOut,
  paved,
  pit,
  pool,
  poolTubs,
  ring,
  rise,
  round,
  slopes,
  tubs,
  type Point,
} from './moserPlan.ts'

// The garden of Moser et fils, nurserymen of Versailles, as A45406S shows it from beside
// Morancé: a ring of water with a pebble rim, a canal between tubs of marigolds, four great jars
// and a bank of rhododendrons in full flower. The gilded faun on the rim waits with the other
// figures. See docs/places/club.md.
const concrete = 0xc4bbac
const pebble = [0xd9d0bf, 0xc9bda9, 0xe2dacb, 0xbfb29c]
const dark = [0x4c4a49, 0x5a5654, 0x403f40]
const stone = [0xb3b1aa, 0xa6a49e, 0xbdbbb4, 0x9f9e99]
const deg = Math.PI / 180

export function moser() {
  const f = new Form(43)
  water(f)
  floor(f)
  course(f)
  paving(f)
  for (const [i, [x, z]] of jars.entries()) f.at(x, 0, z, 40 * i, () => vessel(f))
  for (const [x, z] of benches) f.at(x, 0, z, 0, () => bench(f))
  for (const [x, z] of tubs) pot(f, x, z, 0.125, 0.24)
  for (const [x, z] of poolTubs) pot(f, x, z, 0.16, 0.34)
  sign(f)
  pads(f)
  passage(f)
  behind(f)
  return f
}

// Points round the ring, `a` in degrees from the canal.
const at = (a: number, r: number, y: number): XYZ => [r * Math.cos(a * deg), y, r * Math.sin(a * deg)]
// A band between two rows of the same section, all round. `section` runs from [radius, height].
function sweep(f: Form, section: number[][], from: number, to: number, n = 72) {
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n]
    for (let k = 1; k < section.length; k++) {
      const [[r, y], [R, Y]] = [section[k - 1], section[k]]
      const l = Math.hypot(R - r, Y - y)
      const normal = (t: number) =>
        new Vector3(((Y - y) / l) * Math.cos(t * deg), (r - R) / l, ((Y - y) / l) * Math.sin(t * deg))
      const [p, q, s, t] = [at(a, r, y), at(b, r, y), at(b, R, Y), at(a, R, Y)]
      const [m, o] = [normal(a), normal(b)]
      f.tri(p, s, q, [m, o, o])
      f.tri(p, t, s, [m, m, o])
    }
  }
}
// One pebble bedded in cement: a low dome turned its own way, `out` its axis.
function stud(f: Form, p: XYZ, u: Vector3, v: Vector3, out: Vector3, r: number) {
  const n = r > 0.02 ? 11 : 6
  const k = 0.75 + 0.35 * f.random()
  const turn = f.random() * 6.3
  const ringAt = (i: number, s: number, h: number) => {
    const a = turn + (i / n) * 2 * Math.PI
    const [x, y] = [Math.cos(a) * r * s, Math.sin(a) * r * k * s]
    const side = u.clone().multiplyScalar(x).addScaledVector(v, y)
    return {
      p: [p[0] + side.x + out.x * h, p[1] + side.y + out.y * h, p[2] + side.z + out.z * h] as XYZ,
      n: side
        .multiplyScalar((0.35 + 0.6 * s) / r)
        .addScaledVector(out, 1.15 - 0.75 * s)
        .normalize(),
    }
  }
  const top: XYZ = [p[0] + out.x * r * 0.5, p[1] + out.y * r * 0.5, p[2] + out.z * r * 0.5]
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [
      ringAt(i, 1, -0.001),
      ringAt(i + 1, 1, -0.001),
      ringAt(i + 1, 0.62, r * 0.36),
      ringAt(i, 0.62, r * 0.36),
    ]
    f.tri(a.p, b.p, c.p, [a.n, b.n, c.n])
    f.tri(a.p, c.p, d.p, [a.n, c.n, d.n])
    f.tri(d.p, c.p, top, [d.n, c.n, out])
  }
}
// Pebbles over a flat or upright patch. `where` maps metres along and across to a point.
function studded(
  f: Form,
  long: number,
  wide: number,
  size: number,
  where: (s: number, t: number) => { p: XYZ; u: Vector3; out: Vector3 },
  tone: (s: number, t: number) => number[] | undefined,
) {
  const rows = Math.max(1, Math.round(wide / (size * 0.88)))
  for (let j = 0; j < rows; j++)
    for (let s = (j % 2) * size * 0.5; s < long; s += size) {
      const [a, b] = [
        s + (f.random() - 0.5) * size * 0.3,
        ((j + 0.5) / rows) * wide + (f.random() - 0.5) * size * 0.22,
      ]
      const colours = tone(a, b)
      if (!colours) continue
      const { p, u, out } = where(a, b)
      const v = new Vector3().crossVectors(out, u)
      f.use('stone', colours[Math.floor(f.random() * colours.length)], f.vary(0.09))
      stud(f, p, u, v, out, size * (0.5 + 0.07 * f.random()))
    }
}
// Pebbles on the upright side of a round wall. `inward` faces its middle.
const face =
  (r: number, low: number, from: number, inward: boolean, cx = 0) =>
  (s: number, t: number) => {
    const a = from * deg + s / r
    const [c, d] = [Math.cos(a), Math.sin(a)]
    const e = inward ? -1 : 1
    return {
      p: [cx + r * c, low + t, r * d] as XYZ,
      u: new Vector3(-d * -e, 0, c * -e),
      out: new Vector3(c * e, 0, d * e),
    }
  }

function water(f: Form) {
  const { open, wall, water, rim, out, low, high } = ring
  f.use('stone', concrete)
  // The outer rim, with a slightly rounded edge, and the lower wall within.
  sweep(
    f,
    [
      [out, 0],
      [out, high - 0.02],
      [out - 0.02, high],
      [rim + 0.02, high],
      [rim, high - 0.02],
      [rim, high - 0.115],
      [rim + 0.05, high - 0.115],
    ],
    -open,
    open,
  )
  // Under its lip the wall is dark with water.
  f.use('stone', 0x4d4a42)
  sweep(
    f,
    [
      [rim + 0.05, high - 0.115],
      [rim + 0.05, 0],
    ],
    -open,
    open,
  )
  const gap = Math.asin(round.half / water) / deg
  for (const e of [-1, 1]) {
    const [a, b] = e < 0 ? [-open, -gap] : [gap, open]
    f.use('stone', concrete, 1.03)
    sweep(
      f,
      [
        [water, 0],
        [water, low - 0.015],
        [water - 0.015, low],
        [wall + 0.012, low],
        [wall, low - 0.012],
        [wall, 0],
      ],
      a,
      b,
      40,
    )
    // Both walls end on the way between the houses. Only the plan shows where.
    f.use('stone', concrete, 0.97)
    const end = e * open
    const cap = (r: number, R: number, top: number) => {
      const q: XYZ[] = [at(end, r, 0), at(end, R, 0), at(end, R, top), at(end, r, top)]
      if (e < 0) q.reverse()
      f.quad(q[0], q[1], q[2], q[3])
    }
    cap(rim, out, high)
    cap(wall, water, low)
    // A low wall closes the water between them.
    f.at(...at(end, (water + rim) / 2, 0), end, () => {
      f.box(0, 0, -e * 0.1, rim - water + 0.12, high, 0.2, 0.01)
    })
  }
  // The gilded faun's slab is a yellower stone than the rim.
  const { faun } = ring
  if (sites.some((s) => s.cast === 'moser-faun')) {
    f.use('stone', 0xc6b98f)
    f.box(faun.x, high, faun.z, faun.long, faun.thick, faun.wide, 0.004)
    // A plain pier bears the slab where it leaves the rim. No photograph shows it: inferred.
    f.use('stone', concrete, 0.95)
    f.box((out + 4.96) / 2, canal.level, faun.z, 4.98 - out, high - canal.level, 0.24, 0.006)
  }
  // Floor of the ring, dark with leaves.
  f.use('stone', 0x3a3c34)
  sweep(
    f,
    [
      [rim + 0.05, 0.02],
      [water, 0.02],
    ],
    -open,
    open,
    40,
  )
  // White pebbles face the rim down to the water and the low wall down to the grass.
  const long = 2 * open * deg
  studded(f, long * rim, 0.09, 0.024, face(rim - 0.001, high - 0.11, -open, true), () => pebble)
  studded(
    f,
    long * wall,
    low - ring.paved - 0.015,
    0.026,
    face(wall - 0.001, ring.paved, -open, true),
    (s) =>
      Math.hypot(
        wall * Math.cos(-open * deg + s / wall) - round.x,
        wall * Math.sin(-open * deg + s / wall),
      ) >
      round.r + round.border
        ? pebble
        : undefined,
  )
}

// The pebble round, read from the far third that A45406S shows laid flat: eight leaves with a
// dark heart about a pale middle, three dots between two of them, and a pale band with a dark
// spot over every leaf. The nearer two thirds repeat it.
function pattern(x: number, z: number): number[] {
  const r = Math.hypot(x, z)
  const a = Math.atan2(z, x)
  if (r < 0.345) return r < 0.03 ? dark : pebble
  const eighth = Math.PI / 4
  const near = Math.round((a - eighth / 2) / eighth) * eighth + eighth / 2
  const off = a - near
  if (r > 0.745) return Math.hypot(r * Math.cos(off) - 0.795, r * Math.sin(off)) < 0.036 ? dark : pebble
  // The leaf, a rounded triangle that points outwards.
  const [u, v] = [r * Math.cos(off), r * Math.sin(off)]
  const leaf = (k: number) => {
    const t = (u - 0.52) / k + 0.52
    if (t < 0.385 || t > 0.69) return false
    const s = (t - 0.385) / 0.305
    return Math.abs(v / k) < 0.148 * Math.min(1, (s / 0.24) ** 0.5) * (1 - s) ** 0.62 * 1.18
  }
  if (leaf(0.45)) return dark
  if (leaf(1)) return pebble
  const between = Math.round(a / eighth) * eighth
  const [p, q] = [r * Math.cos(a - between), r * Math.sin(a - between)]
  if (Math.hypot(p - 0.575, q) < 0.04 || Math.hypot(p - 0.675, Math.abs(q) - 0.098) < 0.04) return pebble
  return grey
}
const grey = [0x86837c, 0x76746f, 0x918d85, 0x6c6a66]
const above = new Vector3(0, 1, 0)

function floor(f: Form) {
  const { r, border, half, x: cx } = round
  const y = ring.paved - 0.02
  f.use('stone', 0x9a9284)
  f.lathe(
    cx,
    0,
    [
      [0, r + 0.002],
      [y - 0.004, r + 0.002],
      [y - 0.004, 0],
    ],
    48,
  )
  const size = 0.021
  for (let j = 0; j * size * 0.88 < 2 * r; j++)
    for (let i = 0; i * size < 2 * r; i++) {
      const [x, z] = [
        i * size - r + (j % 2) * size * 0.5 + (f.random() - 0.5) * 0.006,
        j * size * 0.88 - r + (f.random() - 0.5) * 0.005,
      ]
      if (Math.hypot(x, z) > r - 0.008) continue
      // The drawing was measured on a round of 86 cm.
      const tones = pattern((x * 0.86) / r, (z * 0.86) / r)
      f.use('stone', tones[Math.floor(f.random() * tones.length)], f.vary(0.09))
      stud(
        f,
        [cx + x, y - 0.003, z],
        new Vector3(1, 0, 0),
        new Vector3(0, 0, 1).negate(),
        above,
        size * (0.5 + 0.06 * f.random()),
      )
    }
  f.use('stone', 0x2b2a28)
  f.lathe(
    cx,
    0,
    [
      [0.016, y],
      [0.016, y + 0.09],
      [0.011, y + 0.1],
      [0.011, y + 0.12],
      [0, y + 0.12],
    ],
    12,
  )
  // The kerb round it, two rows of dark pebbles in pale cement, open where the channel comes in.
  const cut = Math.asin(half / r)
  const top = ring.low
  const [a, b] = [cut, 2 * Math.PI - cut]
  const n = 64
  const ringAt = (t: number, q: number, h: number): XYZ => [cx + q * Math.cos(t), h, q * Math.sin(t)]
  f.use('stone', 0xd0c6b4)
  for (let i = 0; i < n; i++) {
    const [s, t] = [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n]
    f.quad(ringAt(s, r, top), ringAt(t, r, top), ringAt(t, r + border, top), ringAt(s, r + border, top))
    f.quad(ringAt(s, r, y - 0.02), ringAt(t, r, y - 0.02), ringAt(t, r, top), ringAt(s, r, top))
    f.quad(
      ringAt(t, r + border, 0),
      ringAt(s, r + border, 0),
      ringAt(s, r + border, top),
      ringAt(t, r + border, top),
    )
  }
  studded(
    f,
    (b - a) * r,
    top - y - 0.01,
    0.024,
    (s, t) => {
      const e = a + s / r
      return {
        p: [cx + r * Math.cos(e), y + t, r * Math.sin(e)],
        u: new Vector3(-Math.sin(e), 0, Math.cos(e)),
        out: new Vector3(-Math.cos(e), 0, -Math.sin(e)),
      }
    },
    () => pebble,
  )
  for (const [k, q] of [r + 0.055, r + 0.15].entries()) {
    const m = Math.round(((b - a) * q) / 0.088)
    for (let i = 0; i <= m; i++) {
      const e = a + ((b - a) * (i + (k ? 0.5 : 0))) / m
      if (e > b) continue
      f.use('stone', dark[i % 3], f.vary(0.1))
      stud(
        f,
        ringAt(e, q + 0.008 * (f.random() - 0.5), top),
        new Vector3(1, 0, 0),
        new Vector3(0, 0, -1),
        above,
        0.024,
      )
    }
  }
  // Fine pale grit fills the kerb between them.
  studded(
    f,
    (b - a) * (r + border / 2),
    border - 0.02,
    0.02,
    (s, t) => {
      const e = a + s / (r + border / 2)
      const p = ringAt(e, r + 0.01 + t, top - 0.003)
      return { p, u: new Vector3(1, 0, 0), out: above }
    },
    (s, t) => {
      const q = r + 0.01 + t
      for (const [k, line] of [r + 0.055, r + 0.15].entries()) {
        const m = Math.round(((b - a) * line) / 0.088)
        const i = (s / ((r + border / 2) * (b - a))) * m - (k ? 0.5 : 0)
        if (Math.hypot((i - Math.round(i)) * 0.088, q - line) < 0.03) return undefined
      }
      return pebble
    },
  )
  // The channel from the ring, between two kerbs of the same work.
  for (const e of [-1, 1]) {
    const [l, m] = [cx + Math.sqrt(r * r - half * half), ring.tip]
    f.use('stone', 0xd0c6b4)
    f.box((l + m) / 2, 0, e * (half + 0.055), m - l, top, 0.11, 0.006)
    for (let x = l + 0.05; x < m - 0.03; x += 0.062) {
      f.use('stone', dark[Math.floor(f.random() * 3)], f.vary(0.1))
      stud(f, [x, top, e * (half + 0.055)], new Vector3(0, 0, 1), new Vector3(1, 0, 0), above, 0.022)
    }
  }
  f.use('stone', 0xb7ab95)
  f.box((cx + r + ring.tip) / 2 - 0.05, 0, 0, ring.tip - cx - r + 0.1, y - 0.012, 2 * half, 0)
  // Large slabs with grass between them fill the space up to the low wall.
  f.use('mud', 0x5c6539)
  ;[...Array(24).keys()].forEach((i) => {
    const [p, q] = [area[i], area[i + 1]]
    f.tri([west, turf, 0], [q[0], turf, q[1]], [p[0], turf, p[1]])
  })
  // Its straight side towards the club is closed by the same cement.
  f.use('stone', concrete, 0.95)
  for (const [i, j] of [
    [24, 25],
    [25, 26],
    [26, 0],
  ]) {
    const [p, q] = [area[i], area[j]]
    f.quad([q[0], 0, q[1]], [q[0], ring.paved, q[1]], [p[0], ring.paved, p[1]], [p[0], 0, p[1]])
    f.quad([p[0], 0, p[1]], [p[0], ring.paved, p[1]], [q[0], ring.paved, q[1]], [q[0], 0, q[1]])
  }
  slabs(f, inner, ring.paved - 0.06, 0.055)
}
const flatAt = (a: number, r: number): Point => [r * Math.cos(a * deg), r * Math.sin(a * deg)]
// The floor within the low wall, and the grass in its joints a little below the slabs.
// Plate LVI shows its slabs as far as here, where the plate ends.
const west = 0.02
const area: Point[] = [
  ...Array.from({ length: 25 }, (_, i) => flatAt(-ring.open + (2 * ring.open * i) / 24, ring.wall)),
  [west, 2.01],
  [west, -2.01],
]
const turf = ring.paved - 0.022

function course(f: Form) {
  const { from, to, half, kerb, level } = canal
  f.use('stone', concrete, 1.02)
  for (const e of [-1, 1])
    f.box((from + to) / 2, level - 0.3, e * (half + kerb / 2), to - from, 0.345 - level, kerb, 0.008)
  f.box(to + kerb / 2, level - 0.3, 0, kerb, 0.345 - level, 2 * half + 2 * kerb, 0.008)
  for (const e of [-1, 1])
    f.box(
      (from + to + kerb) / 2,
      0,
      e * ((half + kerb + margin) / 2),
      to + kerb - from,
      0.04,
      margin - half - kerb,
      0.006,
    )
  // Kerb of the second pool, a hand wide.
  const grown = (w: number) =>
    pool.map(([x, z], i): Point => {
      const [a, b] = [pool[(i + pool.length - 1) % pool.length], pool[(i + 1) % pool.length]]
      const n = (p: Point, q: Point) => new Vector3(q[1] - p[1], 0, p[0] - q[0]).normalize()
      const [s, t] = [n(a, [x, z]), n([x, z], b)]
      const m = s.clone().add(t)
      m.multiplyScalar((2 * w) / m.lengthSq())
      return [x + m.x, z + m.z]
    })
  const [inner, outer] = [pool, grown(0.22)]
  const y = 0.055
  pool.forEach((_, i) => {
    const j = (i + 1) % pool.length
    const [a, b, c, d] = [inner[i], inner[j], outer[j], outer[i]]
    const up = (p: Point, h: number): XYZ => [p[0], h, p[1]]
    f.quad(up(a, y), up(b, y), up(c, y), up(d, y))
    f.quad(up(d, y), up(c, y), up(c, -0.05), up(d, -0.05))
    f.quad(up(b, -0.45), up(a, -0.45), up(a, y), up(b, y))
    f.quad(up(a, -0.45), up(b, -0.45), up(b, y), up(a, y))
  })
}

// Irregular slabs: the cells of scattered points, cut to the outline and drawn in from their
// joints. `long` and `deep` set how far the points lie apart along z and x.
function cells(line: readonly Point[], deep: number, long: number, random: () => number) {
  const xs = line.map((p) => p[0]),
    zs = line.map((p) => p[1])
  const [l, r, t, b] = [
    Math.min(...xs) - deep,
    Math.max(...xs) + deep,
    Math.min(...zs) - long,
    Math.max(...zs) + long,
  ]
  const seeds: Point[] = []
  let row = 0
  for (let x = l; x < r; x += deep, row++)
    for (let z = t + (row % 2) * long * 0.5; z < b; z += long)
      seeds.push([x + (random() - 0.5) * deep * 0.75, z + (random() - 0.5) * long * 0.7])
  const cut = (poly: Point[], n: Point, d: number) => {
    const out: Point[] = []
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length]
      const [a, c] = [p[0] * n[0] + p[1] * n[1] - d, q[0] * n[0] + q[1] * n[1] - d]
      if (a <= 0) out.push(p)
      if (a < 0 !== c < 0 && a !== c)
        out.push([p[0] + ((q[0] - p[0]) * a) / (a - c), p[1] + ((q[1] - p[1]) * a) / (a - c)])
    })
    return out
  }
  return seeds.map((s) => {
    let poly: Point[] = [
      [s[0] - 3, s[1] - 3],
      [s[0] + 3, s[1] - 3],
      [s[0] + 3, s[1] + 3],
      [s[0] - 3, s[1] + 3],
    ]
    for (const o of seeds) {
      const d = Math.hypot(o[0] - s[0], o[1] - s[1])
      if (!d || d > 4) continue
      const n: Point = [(o[0] - s[0]) / d, (o[1] - s[1]) / d]
      poly = cut(poly, n, ((o[0] + s[0]) / 2) * n[0] + ((o[1] + s[1]) / 2) * n[1])
    }
    return { poly, cut }
  })
}
function convexCut(line: readonly Point[]) {
  // Half planes of a convex outline.
  let area = 0
  line.forEach(([a, b], i) => {
    const [c, d] = line[(i + 1) % line.length]
    area += a * d - c * b
  })
  return line.map((p, i): [Point, number] => {
    const q = line[(i + 1) % line.length]
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
    const n: Point =
      area > 0 ? [(q[1] - p[1]) / l, (p[0] - q[0]) / l] : [(p[1] - q[1]) / l, (q[0] - p[0]) / l]
    return [n, p[0] * n[0] + p[1] * n[1]]
  })
}
// Slabs over an outline, about `deep` by `long` with joints as wide as `joint`. None lies where
// `free` says no, and each stops at the straight edge that `by` gives for its middle.
type Floor = {
  line: readonly Point[]
  deep: number
  long: number
  joint: number
  free?: (x: number, z: number, middle: boolean) => boolean
  by?: (middle: Point) => [normal: Point, reach: number]
}
const middle = (p: readonly Point[]): Point => [
  p.reduce((s, q) => s + q[0], 0) / p.length,
  p.reduce((s, q) => s + q[1], 0) / p.length,
]
// The outlines of the slabs, one after the other.
export function* laid({ line, deep, long, joint, free = () => true, by }: Floor, random: () => number) {
  const edges = convexCut(line)
  for (const { poly, cut } of cells(line, deep, long, random)) {
    let p = poly
    for (const [n, d] of edges) p = cut(p, n, d)
    if (p.length < 3) continue
    if (by) p = cut(p, ...by(middle(p)))
    if (p.length < 3) continue
    const mid = middle(p)
    // Draw every side in by half a joint, wider at some sides than at others.
    const sides = convexCut(p)
    let q = p
    for (const [n, d] of sides) q = cut(q, n, d - joint * (0.3 + 0.7 * random()))
    if (q.length < 3) continue
    let area = 0
    q.forEach(([a, b], i) => {
      const [c, d] = q[(i + 1) % q.length]
      area += (a * d - c * b) / 2
    })
    if (Math.abs(area) < 0.04 || !free(...mid, true) || !q.every((v) => free(...v, false))) continue
    if (area < 0) q.reverse()
    yield { q, mid }
  }
}
export function slabs(f: Form, floor: Floor & { seed?: number }, low: number, thick: number) {
  for (const { q, mid } of laid(floor, floor.seed ? random(floor.seed) : () => f.random())) {
    const y = low + thick * (0.9 + 0.2 * f.random())
    const tilt = [(f.random() - 0.5) * 0.008, (f.random() - 0.5) * 0.008]
    const h = (v: Point) => y + (v[0] - mid[0]) * tilt[0] + (v[1] - mid[1]) * tilt[1]
    const small = (v: Point, k: number): Point => {
      const l = Math.hypot(v[0] - mid[0], v[1] - mid[1])
      const s = Math.max(0, l - k) / l
      return [mid[0] + (v[0] - mid[0]) * s, mid[1] + (v[1] - mid[1]) * s]
    }
    f.use('stone', stone[Math.floor(f.random() * stone.length)], f.vary(0.09))
    const inner = q.map((v) => small(v, 0.014))
    q.forEach((v, i) => {
      const j = (i + 1) % q.length
      const w = q[j]
      const top = (e: Point): XYZ => [e[0], h(e), e[1]]
      const lip = (e: Point): XYZ => [e[0], h(e) - 0.007, e[1]]
      f.tri([mid[0], h(mid), mid[1]], top(inner[j]), top(inner[i]))
      f.quad(top(inner[i]), top(inner[j]), lip(w), lip(v))
      f.quad(lip(v), lip(w), [w[0], low - 0.01, w[1]], [v[0], low - 0.01, v[1]])
    })
  }
}
// A flat border of cement carries the tubs on either side of the canal (plate LVI).
const margin = 0.81
// The gravel of the fair lies a finger high here, so the earth in the joints stands over it.
const joint = 0.036
// Behind the end of the canal the slabs begin at once (A45406S).
const begins = canal.to + canal.kerb
const walks: readonly Point[][] = [
  [
    [paved.left, paved.north],
    [begins, paved.north],
    [begins, -margin],
    [paved.left, -margin],
  ],
  [
    [paved.left, margin],
    [begins, margin],
    [begins, paved.south],
    [paved.left, paved.south],
  ],
  [
    [begins, -2.6],
    [paved.right, -2.6],
    [paved.right, 2.6],
    [begins, 2.6],
  ],
]
const clear = (x: number, z: number) =>
  Math.hypot(x, z) > ring.out + 0.02 &&
  !inside(pool, x, z) &&
  edge(pool, x, z) > 0.23 &&
  !(x < canal.to + canal.kerb && x > canal.to && Math.abs(z) < canal.half + canal.kerb)
// Round the second pool the slabs are cut along its kerb.
function poolside([x, z]: Point): [Point, number] {
  let best: [Point, number] = [[0, 0], 0]
  let far = -Infinity
  pool.forEach(([a, b], i) => {
    const [c, d] = pool[(i + 1) % pool.length]
    const l = Math.hypot(c - a, d - b)
    const [u, v] = [(d - b) / l, (a - c) / l]
    const e = u * (24.5 - a) + v * (0 - b) > 0 ? -1 : 1
    const off = e * (u * (x - a) + v * (z - b))
    if (off > far) [far, best] = [off, [[-e * u, -e * v], -(e * (u * a + v * b) + 0.25)]]
  })
  return best
}
const outer = walks.map((line, i): Floor & { seed: number } => ({
  line,
  deep: 0.86,
  long: 1.32,
  joint: 0.055,
  seed: 3 + i,
  ...(i < 2 ? { free: clear } : { by: poolside }),
}))
// Before the ring the slabs are as large, with a hand of grass round the pebbles.
const inner = {
  line: area,
  deep: 0.95,
  long: 0.95,
  joint: 0.075,
  seed: 11,
  by: ([x, z]: Point): [Point, number] => {
    const l = Math.hypot(x - round.x, z)
    const [u, v] = [(x - round.x) / l, z / l]
    return [[-u, -v], -(round.x * u + round.r + round.border + 0.07)]
  },
}
function paving(f: Form) {
  for (const floor of outer) {
    const { line } = floor
    const [[l, t], , [r, b]] = line
    const step = 0.15
    f.use('mud', 0x5c6539)
    // Earth in the joints, left out over the water.
    for (let x = Math.min(l, r); x < Math.max(l, r) - 0.01; x += step)
      for (let z = Math.min(t, b); z < Math.max(t, b) - 0.01; z += step) {
        const [X, Z] = [Math.min(x + step, Math.max(l, r)), Math.min(z + step, Math.max(t, b))]
        if (
          [
            [x, z],
            [X, z],
            [x, Z],
            [X, Z],
          ].some(([a, b]) => inside(pool, a, b))
        )
          continue
        f.quad([x, joint, z], [x, joint, Z], [X, joint, Z], [X, joint, z])
      }
    slabs(f, floor, 0.012, 0.034)
  }
}

// A great jar of pale stoneware, turned by hand and never quite even.
// Widest below the middle, with a narrow neck, as its outline runs in A45406S (153 pixels to a metre
// at 1,600 wide). Even grey stone, finely speckled.
function vessel(f: Form) {
  f.use('stone', 0xbdb8b0)
  const { r, high } = jar
  f.lathe(
    0,
    0,
    [
      [0, 0.262],
      [0.04, 0.315],
      [0.12, 0.383],
      [0.23, 0.44],
      [0.37, r],
      [0.5, 0.446],
      [0.62, 0.41],
      [0.74, 0.355],
      [0.85, 0.29],
      [0.94, 0.243],
      [0.98, 0.24],
      [1.0, 0.256],
      [high, 0.25],
      [high, 0.215],
      [0.95, 0.205],
    ],
    44,
    0.006,
    5,
  )
  f.use('mud', 0x3a2f25)
  f.lathe(
    0,
    0,
    [
      [0.95, 0.21],
      [0.97, 0],
    ],
    20,
  )
}
// Slats on two frames whose posts end in a flat arm.
function bench(f: Form) {
  const red = 0x6b4a3d
  const half = 1.02
  for (const e of [-1, 1]) {
    f.use('wood', red, f.vary(0.05))
    for (const z of [-0.2, 0.22]) f.box(e * half, 0, z, 0.06, 0.62, 0.06, 0.005)
    f.box(e * half, 0.62, 0.01, 0.085, 0.032, 0.54, 0.006)
    f.box(e * half, 0.34, 0.01, 0.045, 0.06, 0.4, 0.004)
  }
  for (let i = 0; i < 6; i++) {
    f.use('wood', red, f.vary(0.1))
    f.box(0, 0.4, -0.2 + 0.084 * i, 2 * half - 0.02, 0.026, 0.066, 0.004)
  }
}
// A round pot of pale cement with a dark inner pail.
function pot(f: Form, x: number, z: number, r: number, h: number) {
  f.use('stone', 0xc6bfb0, f.vary(0.05))
  f.lathe(
    x,
    z,
    [
      [0, r * 0.97],
      [h - 0.008, r],
      [h, r - 0.006],
      [h, r - 0.018],
      [h - 0.05, r - 0.02],
    ],
    22,
  )
  f.use('metal', 0x23231f)
  f.lathe(
    x,
    z,
    [
      [h - 0.03, r - 0.012],
      [h + 0.018, r - 0.012],
      [h + 0.018, r - 0.022],
      [h - 0.02, r - 0.024],
    ],
    20,
  )
  f.use('mud', 0x342b22)
  f.lathe(
    x,
    z,
    [
      [h - 0.022, r - 0.02],
      [h - 0.014, 0],
    ],
    14,
  )
}
// Leaves of water lilies lie on the ring: thick by the mouth of the channel, as in A45406S, and
// larger ones in the south wing, as on plate LVI.
function pads(f: Form) {
  const y = ring.level + 0.006
  for (const [from, to, n, wide] of [
    [-17, 14, 46, 1],
    [44, 63, 26, 1.75],
    [-60, -48, 12, 1],
    [-30, -22, 8, 1],
  ])
    for (let i = 0; i < n; i++) {
      const [a, q] = [
        from + (to - from) * f.random(),
        ring.water + 0.16 + (ring.rim - ring.water - 0.32) * f.random(),
      ]
      const r = wide * (0.05 + 0.07 * f.random())
      const notch = f.random() * 6.3
      const [x, , z] = at(a, q, 0)
      const lift = 0.004 * f.random()
      f.use('leaf', [0x58683c, 0x66743f, 0x4d5f3b, 0x77804a][i % 4], f.vary(0.12))
      const edge = (k: number): XYZ => {
        const t = notch + 0.16 + (k / 11) * (2 * Math.PI - 0.32)
        return [x + r * Math.cos(t), y + lift + 0.006 * Math.sin(3 * t + i), z + r * Math.sin(t)]
      }
      for (let k = 0; k < 11; k++) f.tri([x, y + lift, z], edge(k + 1), edge(k))
    }
}
// The way out climbs between the yews, trodden and pale at first.
function passage(f: Form) {
  const [from, to] = [paved.right - 0.05, wayOut + 0.05]
  const n = 12
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 6; k++) {
      const [a, b] = [i, i + 1].map((j) => from + ((to - from) * j) / n)
      const [c, d] = [k, k + 1].map((j) => -1.55 + (3.1 * j) / 6)
      f.use('mud', 0xaaa494, f.vary(0.03))
      f.quad(
        [a, level(a, 0) + 0.03, c],
        [a, level(a, 0) + 0.03, d],
        [b, level(b, 0) + 0.03, d],
        [b, level(b, 0) + 0.03, c],
      )
    }
}
// Behind the hedge: a low picket fence with a hoop for roses, and a garden bench seen from its back.
function behind(f: Form) {
  const { x, fence, hoop, bench } = beyond
  const paint = 0x5d6b64
  const [from, to] = fence
  const posts = 3
  for (let i = 0; i < posts; i++) {
    f.use('wood', paint, f.vary(0.05))
    f.box(x, drop, from + ((to - from) * i) / (posts - 1), 0.06, 0.88, 0.06, 0.005)
  }
  for (const y of [0.2, 0.66]) {
    f.use('wood', paint, f.vary(0.05))
    f.box(x - 0.03, drop + y, (from + to) / 2, 0.022, 0.05, to - from, 0.003)
  }
  const n = Math.round((to - from) / 0.125)
  for (let i = 1; i < n; i++) {
    f.use('wood', paint, f.vary(0.09))
    f.box(x - 0.052, drop + 0.06, from + ((to - from) * i) / n, 0.02, 0.76, 0.045, 0.003)
  }
  f.use('metal', 0x4a4f48)
  const rise = hoop.high - hoop.r
  const line: XYZ[] = [[x + 0.1, drop - 0.05, hoop.z - hoop.r]]
  for (let k = 0; k <= 20; k++)
    line.push([
      x + 0.1,
      drop + rise + hoop.r * Math.sin((k / 20) * Math.PI),
      hoop.z - hoop.r * Math.cos((k / 20) * Math.PI),
    ])
  line.push([x + 0.1, drop - 0.05, hoop.z + hoop.r])
  f.tube(line, 0.013, 7)
  const half = bench.long / 2
  for (const z of [-half + 0.06, half - 0.06]) {
    f.use('wood', paint, f.vary(0.05))
    f.bar([bench.x, drop, bench.z + z], [bench.x - 0.09, drop + 0.82, bench.z + z], 0.055, 0.055)
    f.box(bench.x + 0.42, drop, bench.z + z, 0.055, 0.4, 0.055, 0.004)
  }
  for (let i = 0; i < 5; i++) {
    f.use('wood', paint, f.vary(0.07))
    f.box(bench.x + 0.04 + 0.095 * i, drop + 0.4, bench.z, 0.075, 0.025, bench.long, 0.004)
  }
  for (const y of [0.5, 0.78]) {
    f.use('wood', paint, f.vary(0.05))
    f.box(bench.x - 0.09 * (y / 0.82), drop + y, bench.z, 0.03, 0.055, bench.long, 0.004)
  }
  const m = Math.round(bench.long / 0.11)
  for (let i = 1; i < m; i++) {
    const z = bench.z - half + (bench.long * i) / m
    f.use('wood', paint, f.vary(0.08))
    f.bar([bench.x - 0.055, drop + 0.52, z], [bench.x - 0.086, drop + 0.79, z], 0.045, 0.016)
  }
}
// The nursery's board among the marigolds. A45406S gives its place, its size and its lines, which
// a visitor reads from the ring.
function sign(f: Form) {
  const [x, z] = [7.2, -4.81]
  f.at(x, level(x, z), z, 75, () => {
    f.use('metal', 0x8d8a80)
    f.box(0, 0, -0.012, 0.022, 0.44, 0.008)
    f.use('metal', 0x23262a)
    f.box(0, 0.413, 0, 0.415, 0.132, 0.012, 0.002)
    f.use('stucco', 0xf0ece0)
    letters(f, 'MOSER ET FILS', 0, 0.499, 0.0065, 0.36, 0.036, 0.008, 0.001)
    letters(f, 'VERSAILLES', 0, 0.464, 0.0065, 0.24, 0.021, 0.0055, 0.001)
    letters(f, 'RUE ST SYMPHORIEN', 0, 0.428, 0.0065, 0.36, 0.022, 0.0055, 0.001)
  })
}

// Everything that grows, in the same frame.
const orange = [0xcf9148, 0xd8a058, 0xc48340, 0xdcae6a]
const lilac = [0xc9c6e6, 0xd6d3ec, 0xbcb8de, 0xd0cce9],
  white = [0xe6e0e2, 0xeee9e9, 0xdccfd8],
  purple = [0x9a7d99, 0xa78ba4, 0x8f7390],
  red = [0x94636c, 0xa1727a, 0x865962],
  copper = [0xb08a76, 0xa67f6e, 0xba9684]
// One tall jet stands in the middle of the pebble round in plate LVI of volume XI, on a short
// dark pipe. Its top is above the edge of that plate, over 2.6 m up. A45406S, in the misty
// morning, shows the round without it.
function fountain() {
  // The plate shows one slender stem that loosens above two metres. No jet this strong stays
  // whole: its strands reach unequal heights, so that the top is ragged.
  for (let k = 0; k < 4; k++) {
    const lean = 0.004 + 0.02 * Math.sqrt(k / 3),
      turn = 2.4 * k + 0.6
    addJet({
      from: new Vector3(origin.x + round.x, ring.paved + 0.1 - drop, origin.z),
      push: new Vector3(lean * Math.cos(turn), 8 - 0.36 * k, lean * Math.sin(turn)),
      floor: ring.paved - drop,
      bore: 0.006,
      tight: 0.45,
    })
  }
}
export function moserGarden() {
  fountain()
  grassPlot('moser-lawn', lawn, () => drop + 0.05)
  // Only grass that shows is grown: none under the beds. At the east and the south the slopes reach a
  // hand under the lawns next to them, whose worn edges bared the hole that the garden lies in.
  const under = (at: number, edge: number) => (at === edge ? edge + 0.12 : at)
  slopes.forEach((line, i) =>
    grassPlot(
      'moser-slope' + i,
      line.map(([x, z]) => [under(x, pit.east), under(z, pit.south)]),
      (x, z) => level(x, z) + 0.045,
      {
        wild: true,
        fine: 0.6,
        bare: [bank, ...marigolds],
      },
    ),
  )
  banks()
  border()
  grassy()
  // The clipped bush beside the end of the ring. Its place and size come from plate LVI.
  // Two layers of shoots, so that its dark heart never shows.
  for (const less of [0, 0.03])
    shorn(
      0.5 + 0.1 * less,
      drop,
      2.77,
      [
        [0.42, 0],
        [0.54, 0.18],
        [0.57, 0.42],
        [0.51, 0.66],
        [0.35, 0.84],
        [0.14, 0.94],
        [0, 0.96],
      ].map(([q, h]) => [Math.max(0, q - less), h - less * (h / 0.96)]),
      0.1 + 5 * less,
    )
  // Pots along the canal: marigolds, none like the next.
  tubs.forEach(([x, z], i) => potted(x, z, 0.235, 0.9, i))
  poolTubs.forEach(([x, z], i) => potted(x, z, 0.335, 1.15, 40 + i))
  jars.forEach(([x, z], i) => trails(x, z, i))
  rushes()
  for (const h of hedges) {
    const foot = level(h.x - 0.3, 0) - 0.03
    hedge(h.x, (h.from + h.to) / 2, 0.62, h.to - h.from, hedgeTop - foot, foot)
  }
  for (const [x, z, h] of cones) cone(x, z, 0.37, h - level(x, z), level(x, z))
  // A low line of red-violet before the hedge.
  for (const [a, b] of [
    [-5.6, -1.6],
    [1.7, 5.6],
  ]) {
    const r = dice(a, 29)
    grow(
      'rhododendron',
      Array.from({ length: 11 }, (_, i) => ({
        x: 29.05 + 0.3 * (r() - 0.5),
        y: level(29.05, 0) - 0.02,
        z: a + ((b - a) * (i + 0.5)) / 11,
        size: 0.56 + 0.1 * r(),
        turn: 6.3 * r(),
        colour: red[i % 3],
      })),
    )
  }
  // Dense dark conifers stand along the lawn, larger shrubs behind them as the plan has them.
  for (const [x, z, r, h] of evergreens) cone(x, z, r, h, level(x, z) + 0.03)
  for (const [x, z, r, h] of [
    [13.2, 7.4, 1.2, 1.8],
    [19.6, 6.4, 1.1, 1.7],
    [9.8, 9.4, 1.2, 1.9],
    [23.4, 5.4, 1.1, 2.2],
    [25.3, 5.6, 1.1, 2.4],
    [26.6, 8.7, 1.1, 2.0],
    [31.6, 7.6, 1.2, 2.4],
    [31.8, 3.8, 1.0, 2.0],
  ])
    bush(x, z, r, h, level(x, z) + 0.04)
  {
    const r = dice(24, 6)
    grow(
      'rhododendron',
      [
        [22.4, 4.6],
        [24.4, 4.4],
        [23.2, 6.6],
        [26.4, 6.0],
      ].map(([x, z], i) => ({
        x,
        y: level(x, z) + 0.05,
        z,
        size: 1.2 + 0.2 * r(),
        turn: 6.3 * r(),
        colour: [red, purple, red, lilac][i][i % 3],
      })),
    )
  }
  heap('lowLeaves', 15.5, 2.24, 13.2, 0.24, { y: 0.03, tall: 0.75, step: 0.17, lean: 0.8 })
}
function potted(x: number, z: number, y: number, size: number, seed: number) {
  const r = dice(x + seed, z)
  grow(
    'marigold',
    Array.from({ length: 4 }, (_, i) => ({
      x: x + 0.045 * Math.cos(i * 1.7 + seed),
      y: y - 0.01,
      z: z + 0.045 * Math.sin(i * 1.7 + seed),
      size: size * (0.62 + 0.2 * r()),
      height: size * (0.62 + 0.3 * r()),
      turn: 6.3 * r(),
      tilt: new Vector3(0.5 * (r() - 0.5), 1, 0.5 * (r() - 0.5)).normalize(),
      colour: orange[(i + seed) % 4],
    })),
  )
  grow(
    'lowLeaves',
    Array.from({ length: 3 }, (_, i) => ({
      x: x + 0.05 * Math.cos(i * 2.1),
      y: y - 0.01,
      z: z + 0.05 * Math.sin(i * 2.1),
      size: size * 0.85,
      turn: 6.3 * r(),
    })),
  )
}
// Grass in the joints of both floors, and between the slabs and the low wall.
function grassy() {
  const plants: Parameters<typeof grow>[1] = []
  const r = dice(31, 7)
  for (const [floors, y] of [
    [[inner], turf],
    [outer, joint],
  ] as [(Floor & { seed: number })[], number][])
    for (const floor of floors) {
      const slabs = [...laid(floor, random(floor.seed))].map(({ q }) => q)
      const near: Point[] = []
      const step = 0.15
      const tuft = (x: number, z: number, turn: number) => {
        if (
          !inside(floor.line, x, z) ||
          (floor.free && !floor.free(x, z, false)) ||
          (floor !== inner && (inside(pool, x, z) || edge(pool, x, z) < 0.24)) ||
          Math.hypot(x - round.x, z) < round.r + round.border + 0.015
        )
          return
        if (
          slabs.some((q) => inside(q, x, z)) ||
          near.some(([a, b]) => Math.hypot(a - x, b - z) < 0.6 * step)
        )
          return
        near.push([x, z])
        // Feet have worn some of it away.
        if (r() < 0.1) return
        const size = 0.62 + 0.2 * r()
        plants.push({
          x,
          y,
          z,
          size,
          height: size * (0.9 + 0.5 * r()),
          turn: turn + (r() < 0.5 ? Math.PI : 0),
        })
      }
      const run = (a: Point, b: Point, off: number) => {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1])
        const [u, v] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
        for (let t = 0.3 * step; t < l; t += step)
          tuft(a[0] + u * t + v * off, a[1] + v * t - u * off, Math.atan2(-v, u))
      }
      for (const q of slabs)
        q.forEach((a, i) => [-0.024, 0.024].forEach((off) => run(a, q[(i + 1) % q.length], off)))
      if (floor === inner) for (let i = 0; i < 24; i++) run(floor.line[i], floor.line[i + 1], -0.03)
      if (floor === inner)
        for (let i = 0; i < 40; i++) {
          const at = (k: number): Point => [
            round.x + (round.r + round.border + 0.045) * Math.cos((k / 40) * 6.2832),
            (round.r + round.border + 0.045) * Math.sin((k / 40) * 6.2832),
          ]
          run(at(i), at(i + 1), 0)
        }
    }
  grow('jointGrass', plants)
}
// Nasturtiums heap over the mouth of a jar and hang from it in a few long tongues.
function trails(x: number, z: number, seed: number) {
  const r = dice(x, z + seed)
  const lip = jar.high
  const gold = [0xe3a63c, 0xe9b755, 0xdb9433, 0xe0a045]
  const strong = Array.from({ length: 4 }, (_, k) => (seed ? 0.45 + 0.55 * r() : [0.95, 1, 0.5, 0.7][k]))
  const around = 26
  grow(
    'flowerTrail',
    Array.from({ length: around }, (_, i) => {
      const a = (i / around) * 2 * Math.PI + 0.2 * r()
      // Tongues hang at four places, the one that A45406S shows among them.
      const k = Math.round((a - 0.25 * seed) / (Math.PI / 2))
      const near = Math.cos(4 * (a - 0.25 * seed))
      const size = 0.5 + 0.12 * r() + (near > 0.3 ? 0.78 * strong[((k % 4) + 4) % 4] : 0)
      return {
        x: x + 0.22 * Math.sin(a),
        y: lip - 0.005,
        z: z + 0.22 * Math.cos(a),
        size,
        turn: a,
        colour: gold[i % 4],
      }
    }),
  )
  grow(
    'flowerTrail',
    Array.from({ length: 22 }, (_, i) => {
      const a = i * 2.39996
      const q = 0.17 * Math.sqrt((i + 0.3) / 22)
      return {
        x: x + q * Math.sin(a),
        y: lip + 0.09 * (1 - q / 0.17),
        z: z + q * Math.cos(a),
        size: 0.85 + 0.25 * r(),
        height: 0.22 + 0.16 * r(),
        turn: a,
        tilt: new Vector3(0.35 * (r() - 0.5), 1, 0.35 * (r() - 0.5)).normalize(),
        colour: gold[i % 4],
      }
    }),
  )
}
// The bank: lilac at the foot, then drifts of white, red-violet and copper, green above.
function banks() {
  earth(bank, 0, 0, 0, (x, z) => 0.03 + rise(x, z) + level(x, z), 0.3)
  const r = dice(17, 4)
  const step = 0.5
  const swell = (x: number, z: number) =>
    Math.sin(1.1 * x + 0.6 * z) + Math.sin(0.7 * x - 1.7 * z + 2) + 0.5 * Math.sin(2.3 * x + 1.9 * z)
  const open: Parameters<typeof grow>[1] = [],
    green: Parameters<typeof grow>[1] = []
  for (let x = 3; x < 28; x += step)
    for (let z = -12; z < -3.4; z += step) {
      const [px, pz] = [x + 0.4 * (r() - 0.5), z + 0.4 * (r() - 0.5)]
      if (!inside(bank, px, pz)) continue
      const deep = -4 - pz
      const s = swell(px, pz)
      const tones =
        deep < 1.1
          ? s > 1.9
            ? copper
            : lilac
          : deep < 2.1
            ? s > 0.9
              ? red
              : s > 0
                ? white
                : s > -0.9
                  ? purple
                  : lilac
            : s > 0.8
              ? white
              : s > -0.2
                ? lilac
                : s > -1
                  ? red
                  : purple
      const y = rise(px, pz) + level(px, pz) - 0.05
      const size = 0.92 + 0.25 * r() + 0.14 * Math.min(2, Math.max(0, deep))
      const plant = {
        x: px,
        y,
        z: pz,
        size,
        height: size * (0.95 + 0.25 * r()),
        turn: 6.3 * r(),
        tilt: new Vector3(0.2 * (r() - 0.5), 1, 0.16 + 0.2 * (r() - 0.5)).normalize(),
        colour: tones[Math.floor(tones.length * r())],
      }
      ;(deep > 3 && r() < 0.6 ? green : open).push(plant)
    }
  grow('rhododendron', open)
  grow('rhododendronGreen', green)
  // Dark evergreens close the bank behind, a head higher than the flowers.
  const dark: Parameters<typeof grow>[1] = []
  for (const [x, z, q, size] of [
    [6, -9.7, 0.9, 1.75],
    [8.2, -8.7, 1, 1.9],
    [10.2, -7.8, 1, 1.9],
    [12.2, -7.1, 1, 1.8],
    [14.2, -6.3, 0.9, 1.65],
    [16, -5.6, 0.7, 1.75],
    [17.4, -5.1, 0.5, 1.75],
    [18.7, -4.8, 0.45, 1.7],
    [19.9, -4.4, 0.4, 1.6],
    [21, -4.0, 0.3, 1.45],
  ])
    for (let i = 0; i < 9; i++) {
      const [a, o] = [i * 2.39996 + r(), q * Math.sqrt((i + 0.3) / 9)]
      const [px, pz] = [x + o * Math.cos(a), z + o * Math.sin(a)]
      const s = size * (0.8 + 0.3 * r())
      dark.push({
        x: px,
        y: rise(px, pz) + level(px, pz) - 0.05,
        z: pz,
        size: s,
        height: s * (1 + 0.2 * r()),
        turn: 6.3 * r(),
        tilt: new Vector3(0.2 * Math.cos(a), 1, 0.2 * Math.sin(a)).normalize(),
      })
    }
  grow('rhododendronGreen', dark)
}
function border() {
  marigolds.forEach((line, k) => {
    earth(line, 0, 0, 0, (x, z) => 0.05 + level(x, z), 0.3)
    const r = dice(k + 5, 8)
    const plants: Parameters<typeof grow>[1] = [],
      low: Parameters<typeof grow>[1] = []
    for (let x = 2; x < 9.4; x += 0.2)
      for (let z = -8; z < 8; z += 0.2) {
        const [px, pz] = [x + 0.12 * (r() - 0.5), z + 0.12 * (r() - 0.5)]
        if (!inside(line, px, pz) || Math.hypot(px, pz) < ring.out + 0.1 || edge(line, px, pz) < 0.07)
          continue
        const y = level(px, pz) + 0.05
        plants.push({
          x: px,
          y,
          z: pz,
          size: 0.7 + 0.25 * r(),
          // An even carpet over dark leaves, that leaves the board free.
          height: 0.5 + 0.2 * r(),
          turn: 6.3 * r(),
          colour: orange[Math.floor(4 * r())],
          shade: 0.35,
        })
        if (r() < 0.6) low.push({ x: px + 0.1, y, z: pz + 0.08, size: 0.9 + 0.3 * r(), turn: 6.3 * r() })
      }
    grow('marigold', plants)
    grow('lowLeaves', low)
  })
}
// Four clumps of round leaves stand in the ring, and lilies lie on the water by the channel.
function rushes() {
  const r = dice(4, 3)
  const clumps = [
    [-42, 3],
    [-38, 4],
    [-14, 4],
    [-10, 3],
    [15, 4],
    [20, 3],
    [40, 3],
    [45, 3],
  ]
  grow(
    'roundleaf',
    clumps.flatMap(([a, n]) =>
      Array.from({ length: n }, () => {
        const [x, z] = flatAt(a + 5 * (r() - 0.5), 2.98 + 0.36 * (r() - 0.5))
        const size = 0.78 + 0.3 * r()
        return { x, y: ring.level - 0.02, z, size, turn: 6.3 * r() }
      }),
    ),
  )
  // Swords stand among the southern clump on plate LVI, just outside A45406S.
  grow(
    'waterSwords',
    [
      [46, 3.0],
      [49, 3.12],
      [43, 3.16],
      [50, 2.92],
    ].map(([a, q]) => {
      const [x, z] = flatAt(a, q)
      return { x, y: ring.level - 0.02, z, size: 0.85 + 0.3 * r(), turn: 6.3 * r() }
    }),
  )
}

// The two sheets of water for the mirror: the ring, then canal and pool on one level.
function flat(triangles: Point[][]) {
  const g = new BufferGeometry()
  g.setAttribute(
    'position',
    new Float32BufferAttribute(
      triangles.flatMap((t) => t.flatMap(([x, z]) => [x, 0, z])),
      3,
    ),
  )
  g.computeVertexNormals()
  return g
}
export function moserWater() {
  const n = 64
  const annulus: Point[][] = []
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map((k) => -ring.open + (2 * ring.open * k) / n)
    const [p, q, s, t] = [
      flatAt(a, ring.water - 0.01),
      flatAt(b, ring.water - 0.01),
      flatAt(b, ring.rim + 0.01),
      flatAt(a, ring.rim + 0.01),
    ]
    annulus.push([p, q, s], [p, s, t])
  }
  const [l, r, h] = [canal.from - 0.1, canal.to, canal.half + 0.01]
  const mid: Point = [24.5, 0]
  return [
    // Looked round from the widest gap between the clumps. From close beside one, its leaves
    // drew streaks across the whole mirror.
    { level: ring.level, shape: flat(annulus), tiles: 0, seat: flatAt(-26, 3.9) },
    {
      level: canal.level,
      shape: flat([
        [
          [l, -h],
          [l, h],
          [r, h],
        ],
        [
          [l, -h],
          [r, h],
          [r, -h],
        ],
      ]),
      tiles: 0.075,
      seat: [19.04, 0.16] as Point,
      alone: true,
    },
    // Each of the three has its own mirror. In that of the canal, taken 5 m away, the pots round
    // this one broke up into lines of dots.
    {
      level: canal.level,
      shape: flat(pool.map((p, i): Point[] => [mid, pool[(i + 1) % pool.length], p])),
      tiles: 0.075,
      seat: mid,
      alone: true,
    },
  ]
}
