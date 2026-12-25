import * as T from 'three'
import { box, finish, flagstone, group, relief } from '../../kit/kit.ts'
import {
  clamp,
  dice,
  ease,
  fuse,
  painted,
  sheet,
  slab,
  type Paint,
  type V3,
} from '../../kit/southKit.ts'
import { atlas, spot } from './atlas.ts'
import {
  Carver,
  chestRing,
  chest,
  drawn,
  lattice,
  niche,
  panel,
  raised,
  weathered,
  type P,
} from './carving.ts'
import { bay as chartBay, field } from './scrolls.ts'
import { meanSlopes } from '../../renderer/slopes.ts'
import { gallery as clichy } from '../clichy/clichySites.ts'
import { floorAt, galerie, walk } from './layout.ts'
import { cases, fronts, panes, threads } from './shops.ts'

// Local axes: u south, y up from the floor, d out from the face of the piers.
const { bays, pitch, first, x: face, wall, half, ceiling, lip, top, back, end } = galerie
const lacquer = 0x343537,
  // Its flat faces toward the garden are matter, and hold the sky. A47099, A45572S.
  slate = 0x666a74,
  // Dull copper red: plain in A47099, and still seen in the shade in A45572S.
  red = 0x8a5c47,
  aisle = face - wall,
  heel = galerie.heel - face
export type Chart = { map: T.Texture; relief: T.Texture }

const glazed = (g: T.BufferGeometry) => {
  g.name = 'glazed lacquer'
  return g
}
// The south half of a pier in plan, front to back: a flat face, a step, then a
// shaft that rolls round to the flank. Read from the two nearest in A47099.
function outline(inset = 0): [number, number][] {
  const o: [number, number][] = [
    [0.5, 0],
    [0.5, -0.045],
  ]
  // Slight reeds down the shaft break the reflections into streaks. A47099.
  for (let i = 1; i <= 42; i++) {
    const a = (i * Math.PI) / 84,
      reed = inset - 0.0028 * (1 - Math.abs(Math.cos(a * 5))) * Math.sin(2 * a) ** 0.5
    o.push([0.5 + (half - 0.5 + reed) * Math.sin(a), -0.345 + (0.3 + reed) * Math.cos(a)])
  }
  return o
}
// Lacquer brushed downwards in long pulls. The sky lies on the shoulder in one
// broad band and a narrower one, strongest at the head and still there at the foot.
// Dust and scuffs have dulled the foot. A47099.
function brushed(x: number, y: number, z: number) {
  const front = z > -heel / 2
  const b = Math.atan2(Math.abs(x) - 0.5, (front ? z : -heel - z) + 0.345)
  const a = b + (x < 0 ? 3 : 0) + (front ? 0 : 7)
  const pull =
    0.5 * Math.sin(23 * a + 0.5 * Math.sin(1.1 * y)) +
    0.3 * Math.sin(51 * a + 2 + 0.7 * Math.sin(0.8 * y + 1)) +
    0.12 * Math.sin(97 * a + 0.3 * y)
  const drift = 0.03 * Math.sin(1.3 * y + 2 * (x > 0 ? 1 : 0))
  const high = 0.68 + 0.32 * ease(1.1, 3.4, y)
  const gleam = front
    ? high *
      (Math.exp(-(((b - 0.62 - drift) / 0.17) ** 2)) +
        0.45 * Math.exp(-(((b - 0.27 + drift) / 0.05) ** 2)))
    : 0.2
  const dust = ease(0.42, 0.02, y) * (0.28 + 0.2 * Math.sin(61 * a + 9 * y) * Math.sin(17 * y + 5 * a))
  const k = clamp(0.2 + 0.1 * pull + 0.62 * gleam + dust)
  const mix = (lo: number, hi: number) => Math.round(lo + (hi - lo) * k)
  return (mix(0x27, 0xb0) << 16) | (mix(0x29, 0xb4) << 8) | mix(0x2e, 0xbc)
}
const flutes = [4.44, 4.16, 3.89, 3.61, 3.33]
function pier() {
  const parts: T.BufferGeometry[] = []
  const flat = (a: V3, b: V3, c: V3, d: V3, color = lacquer) =>
    parts.push(
      sheet(
        1,
        1,
        (u, v) =>
          [0, 1, 2].map(
            (k) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v,
          ) as V3,
        color,
      ),
    )
  const levels = [-0.85, 0.12, 1.2, niche.high, ceiling]
  for (const s of [-1, 1])
    for (const f of [1, -1]) {
      // f = -1 repeats the front toward the shops.
      const at = (u: number, y: number, d: number): V3 => [s * u, y, f > 0 ? d : -heel - d]
      const turned = s * f < 0
      const run = outline()
      const strip = (
        o: [number, number][],
        from: number,
        to: number,
        color: number | typeof brushed,
      ) => {
        parts.push(
          sheet(
            o.length - 1,
            typeof color === 'number'
              ? 1
              : Math.max(1, Math.round((to - from) / (to < 1.3 ? 0.12 : 0.3))),
            (u, v) => {
              const [a, d] = o[Math.round(u * (o.length - 1))]
              return at(a, from + (to - from) * v, d)
            },
            color,
            turned,
          ),
        )
      }
      const q = (a: V3, b: V3, c: V3, d: V3, color = lacquer) =>
        turned ? flat(b, a, d, c, color) : flat(a, b, c, d, color)
      for (let j = 1; j < levels.length; j++) {
        const lo = levels[j - 1],
          hi = levels[j]
        strip([run[0], run[1]], lo, hi, lacquer)
        strip(run.slice(1), lo, hi, brushed)
        // The niche leaves only a narrow face either side.
        const inner = lo >= 1.2 && hi <= niche.high ? niche.half : 0
        q(at(inner, lo, 0), at(0.5, lo, 0), at(0.5, hi, 0), at(inner, hi, 0), f > 0 ? slate : lacquer)
        if (f > 0)
          q(
            at(half, lo, -0.345),
            at(half, lo, 0.345 - heel),
            at(half, hi, 0.345 - heel),
            at(half, hi, -0.345),
          )
      }
      const h = -niche.depth
      q(at(0, 1.2, h), at(niche.half, 1.2, h), at(niche.half, niche.high, h), at(0, niche.high, h))
      q(
        at(niche.half, 1.2, h),
        at(niche.half, 1.2, 0),
        at(niche.half, niche.high, 0),
        at(niche.half, niche.high, h),
      )
      q(
        at(0, niche.high, h),
        at(niche.half, niche.high, h),
        at(niche.half, niche.high, 0),
        at(0, niche.high, 0),
      )
      q(at(0, 1.2, 0), at(niche.half, 1.2, 0), at(niche.half, 1.2, h), at(0, 1.2, h))
      // Five red courses, cut round the shaft and a little way along its side.
      for (const y of flutes) {
        const o = outline(0.006).slice(1)
        o[0] = [0.5, -0.039]
        if (f > 0) o.push([half + 0.006, -0.4])
        else o.splice(-3)
        // The shade of the upper edge lies over each, as in A47099.
        strip(o, y - 0.02, y + 0.018, red)
        strip(o, y + 0.018, y + 0.027, groove)
        for (const e of [-0.02, 0.027])
          parts.push(
            sheet(
              o.length - 1,
              1,
              (u, v) => {
                const [a, d] = o[Math.round(u * (o.length - 1))]
                const k = v * 0.014
                return at(a - k * (a - 0.5 > 0.2 ? 1 : 0.3), y + e, d - k)
              },
              groove,
              e > 0 ? turned : !turned,
            ),
          )
      }
    }
  // Square head that carries the front, and the sill under each niche.
  parts.push(slab(0, ceiling, -heel / 2 - 0.0, 2 * half, field.low + 0.02 - ceiling, heel, lacquer))
  // Its face toward the garden holds the sky like the faces beside the niche.
  flat(
    [-half, ceiling, 0.001],
    [half, ceiling, 0.001],
    [half, field.low, 0.001],
    [-half, field.low, 0.001],
    slate,
  )
  parts.push(slab(0, 1.16, -0.03, 2 * niche.half + 0.03, 0.12, 0.17, lacquer))
  parts.push(slab(0, 1.16, -heel + 0.03, 2 * niche.half + 0.03, 0.12, 0.17, lacquer))
  // Half-octagonal chest under the spray, on both faces.
  for (const f of [1, -1]) {
    const lower = chestRing(chest.low),
      upper = chestRing(chest.high)
    const out = ([u, d]: number[], y: number): V3 => [u, y, f > 0 ? d : -heel - d * 0.6]
    for (let i = 1; i < 6; i++) {
      const a = out(lower[i - 1], chest.low),
        b = out(lower[i], chest.low),
        c = out(upper[i], chest.high),
        d = out(upper[i - 1], chest.high)
      if (f > 0) flat(a, b, c, d, slate)
      else flat(b, a, d, c)
    }
    for (const [r, y, up] of [
      [lower, chest.low, 0],
      [upper, chest.high, 1],
    ] as const) {
      const p = r.map((v) => out(v, y))
      for (const [a, b, c, d] of [
        [0, 1, 4, 5],
        [1, 2, 3, 4],
      ]) {
        if ((up === 1) === f > 0) flat(p[a], p[b], p[c], p[d])
        else flat(p[b], p[a], p[d], p[c])
      }
    }
  }
  return glazed(fuse(...parts))
}
// Section over an opening, from the lip under the fascia, along the ceiling, to
// the quarter round over the shop fronts.
function profile(): [d: number, y: number][] {
  const p: [number, number][] = [
    [0, field.low + 0.01],
    [0, lip],
  ]
  const r = lip - ceiling
  for (let i = 1; i <= 7; i++) {
    const a = (i * Math.PI) / 14
    p.push([-r * (1 - Math.cos(a)), lip - r * Math.sin(a)])
  }
  const R = 0.52
  p.push([aisle + R, ceiling])
  for (let i = 1; i <= 7; i++) {
    const a = (i * Math.PI) / 14
    p.push([aisle + R * (1 - Math.sin(a)), ceiling - R * (1 - Math.cos(a))])
  }
  return p
}
// Darker than the piers: the sunlit ground glows on it from below.
const dim = 0x1f1e1f,
  copper = 0x7d5644,
  groove = 0x17110f
// Copper keeps its colour where the light reaches it, on the beam, and is dull
// over the walk.
const tarnish = (_u: number, y: number, d: number) =>
  d > -0.42 || y < ceiling - 0.03 ? copper : 0x4a3129
function soffit() {
  const line = profile()
  const run = (from: number, to: number, l: [number, number][], color: Paint, lift = 0) =>
    sheet(
      l.length - 1,
      1,
      (a, b) => {
        const i = Math.round(a * (l.length - 1)),
          [d, y] = l[i]
        const [e, f] = l[Math.min(l.length - 1, i + 1)],
          [g, h] = l[Math.max(0, i - 1)]
        const n = Math.hypot(e - g, f - h) || 1
        // Raised ribs stand off along the normal, toward the visitor below.
        return [from + (to - from) * b, y + (lift * (e - g)) / n, d - (lift * (f - h)) / n] as V3
      },
      color,
    )
  // Thirteen bands to an opening, 31.8 cm apart: dull copper laid at the bottom
  // of grooves in the lacquer. A47099 shows the shade under their upper end and
  // along one side. They run on across the ceiling to the shops.
  const ribs = line.slice(1),
    deep = -0.012,
    wide = 0.024
  const parts: T.BufferGeometry[] = []
  const grooves = (from: number, to: number, l: [number, number][], at: number[]) => {
    let u = from
    for (const c of at) {
      parts.push(run(u, c - wide, l, dim), run(c - wide, c + wide, l, tarnish, deep))
      for (const s of [-1, 1]) parts.push(bevel(c + s * wide, l, s))
      u = c + wide
    }
    parts.push(run(u, to, l, dim))
  }
  // One side of a groove.
  const bevel = (u: number, l: [number, number][], s: number) => {
    const [a, b] = [run(u, u + 1, l, groove), run(u, u + 1, l, groove, deep)].map(
      (g) => g.attributes.position,
    )
    return sheet(
      l.length - 1,
      1,
      (t, v) => {
        const i = Math.round(t * (l.length - 1)),
          p = v > 0.5 === s > 0 ? a : b
        return [u, p.getY(i), p.getZ(i)] as V3
      },
      groove,
    )
  }
  const middles = Array.from({ length: 13 }, (_, i) => pitch / 2 + (i - 6) * 0.318)
  parts.push(run(half, pitch - half, line.slice(0, 2), dim))
  grooves(half, pitch - half, ribs, middles)
  for (const c of middles) {
    const [d, y] = ribs[0]
    parts.push(sheet(1, 1, (a, b) => [c + (a * 2 - 1) * wide, y, d + deep * (1 - b)], groove))
  }
  // A lintel behind the quarter round and a sill under the threshold. Daylight
  // came through the joints between the walk and the shops.
  parts.push(
    slab(pitch / 2, 4.1, aisle - 0.12, pitch, 0.55, 0.2, dim),
    slab(pitch / 2, -0.25, aisle - 0.1, pitch, 0.246, 0.5, dim),
  )
  // Behind the piers the ceiling runs on unbroken.
  const rear = line.filter(([d]) => d <= -heel)
  rear.unshift([-heel, ceiling])
  grooves(0, half, rear, [0.25, 0.56])
  grooves(pitch - half, pitch, rear, [pitch - 0.56, pitch - 0.25])
  return glazed(fuse(...parts))
}
// Rounded dark coping, along any straight stretch one metre long.
function coping() {
  const c: [number, number][] = [
    [0.0, 6.9],
    [0.035, 6.93],
    [0.07, 6.99],
    [0.08, 7.06],
    [0.065, 7.13],
    [0.02, 7.18],
    [-0.35, 7.19],
  ]
  return glazed(
    fuse(
      sheet(
        c.length - 1,
        1,
        (a, b) => {
          const [d, y] = c[Math.round(a * (c.length - 1))]
          return [1 - b, y, d]
        },
        0x3c383c,
      ),
    ),
  )
}
// Ochre canvas on a roller behind the lintel, with a hem and a slack belly.
function blind() {
  return fuse(
    sheet(
      14,
      10,
      (u, v) => [
        u - 0.5,
        v - 1,
        0.02 * Math.sin(Math.PI * v) * Math.sin(Math.PI * u) +
          0.006 * Math.sin(u * 40 + 3 * v) * (1 - v),
      ],
      (_, y) => (y < -0.965 ? 0xa8895a : 0xffffff),
    ),
    sheet(
      14,
      10,
      (u, v) => [0.5 - u, v - 1, 0.02 * Math.sin(Math.PI * v) * Math.sin(Math.PI * u) - 0.004],
      0xd9d2c0,
    ),
  )
}
function planter() {
  const { half: w, depth: d, height: h } = galerie.planter
  const ring = (s: number): [number, number][] => [
    [-w * s, 0],
    [-w * s, d * 0.42],
    [-w * 0.45 * s, d * s],
    [w * 0.45 * s, d * s],
    [w * s, d * 0.42],
    [w * s, 0],
  ]
  const cement = 0xdcd7ca
  const parts: T.BufferGeometry[] = []
  const courses: [number, number][] = [
    [0.985, 0],
    [1, 0.02],
    [1, h - 0.012],
    [0.985, h],
    [0.88, h],
    [0.87, h - 0.08],
  ]
  for (let j = 1; j < courses.length; j++) {
    const a = ring(courses[j - 1][0]),
      b = ring(courses[j][0])
    for (let i = 1; i < 6; i++)
      parts.push(
        sheet(
          1,
          1,
          (u, v) => {
            const r = v ? b : a
            const p = r[u ? i : i - 1]
            return [p[0], courses[j][1] * v + courses[j - 1][1] * (1 - v), p[1]]
          },
          cement,
        ),
      )
  }
  const soil = ring(0.88)
  const g = new T.ShapeGeometry(new T.Shape(soil.map(([u, z]) => new T.Vector2(u, -z))))
  g.rotateX(-Math.PI / 2)
  g.translate(0, h - 0.07, 0)
  parts.push(painted(g, 0x3c2f22))
  return fuse(...parts)
}
// Seven or eight plants of different age to a box, as in the four nearest in
// A47099: bare stems over open soil, broad crinkled leaves standing up and turning over at the
// tip, small round ones at the foot, and pale heads at the sides. The species is
// not named there.
function leafy(seed: number) {
  const roll = dice(seed),
    parts: T.BufferGeometry[] = []
  const { half: w, depth, height } = galerie.planter
  const soil = height - 0.08
  const greens = [0x7a8c60, 0x8c9c72, 0x6d8054, 0x9caa82, 0x82925f]
  const stalk = (path: (t: number) => V3, r: number, color: number) =>
    parts.push(
      sheet(
        4,
        4,
        (p, q) => {
          const [x, y, d] = path(q),
            b = p * 2 * Math.PI,
            k = r * (1 - 0.45 * q)
          return [x + k * Math.cos(b), y, d - k * Math.sin(b)]
        },
        color,
      ),
    )
  // One blade from `foot`, heading `a`, rising at `up` and falling by `bend`.
  const blade = (
    foot: V3,
    a: number,
    up: number,
    bend: number,
    long: number,
    wide: number,
    tone: number,
    round: number,
  ) => {
    const c = Math.cos(a),
      s = Math.sin(a),
      phase = roll() * 6,
      twist = (roll() - 0.5) * 0.9,
      skew = (roll() - 0.5) * 0.1,
      fold = 0.12 + 0.3 * roll(),
      nick = roll() < 0.3 ? 0.3 + 0.5 * roll() : 9
    const spine: [number, number][] = [[0, 0]]
    const rows = 12
    for (let i = 1; i <= rows; i++) {
      const h = up - (bend * (i - 0.5)) / rows
      spine.push([
        spine[i - 1][0] + (long / rows) * Math.cos(h),
        spine[i - 1][1] + (long / rows) * Math.sin(h),
      ])
    }
    const at = (t: number, e: number): V3 => {
      const [r, y] = spine[Math.round(t * rows)],
        h = up - bend * t
      const outline = Math.sin(Math.PI * Math.min(1, 0.02 + 0.98 * t) ** round) ** 0.75
      const torn = e > 0 && Math.abs(t - nick) < 0.09 ? 0.72 : 1
      const half =
        wide *
        outline *
        (1 + 0.07 * Math.sin(23 * t + phase) + 0.05 * Math.sin(41 * t + 2 * phase + e)) *
        torn
      // Pillowed between the side veins, waved along the rim.
      const crinkle =
        0.05 * wide * Math.sin(30 * t - 9 * Math.abs(e)) * (1 - e * e) +
        0.13 * wide * e * e * Math.sin(15 * t + phase + 2 * e)
      const lift = Math.abs(e) * fold * half * (1 - 0.7 * t) + crinkle * Math.min(1, 6 * t),
        q = e * half + skew * long * t * t,
        roll_ = twist * t
      const side = q * Math.cos(roll_) - lift * Math.sin(roll_),
        out = q * Math.sin(roll_) + lift * Math.cos(roll_)
      const R = r - out * Math.sin(h),
        X = foot[0] + c * R - s * side,
        Z = foot[2] + s * R + c * side
      const over = Math.max(0, Z - depth + 0.05, Math.abs(X) - w + 0.05)
      const Y = foot[1] + y + out * Math.cos(h)
      return [X, Math.max(Y, soil + 0.01 + (over ? 0.09 + 0.2 * over : 0)), Z]
    }
    const base = new T.Color(tone).offsetHSL(
      (roll() - 0.5) * 0.03,
      (roll() - 0.5) * 0.08,
      (roll() - 0.5) * 0.09,
    )
    const tip = roll() < 0.06 ? new T.Color(0x9a8a55) : base
    const shade = (e: number, t: number, under: boolean) => {
      const vein = Math.abs(e) < 0.01 ? 1 : 0.35 * Math.max(0, Math.cos(30 * t - 9 * Math.abs(e))) ** 6
      const k = base
        .clone()
        .lerp(tip, ease(0.75, 1, t))
        .lerp(new T.Color(0xb7c092), 0.4 * vein)
      return (under ? k.lerp(new T.Color(0xa9b394), 0.45) : k).getHex()
    }
    for (const under of [false, true]) {
      const g = sheet(6, rows, (p, q) => at(q, (p - 0.5) * 2), 0xffffff, under)
      const color = g.attributes.color
      const k = new T.Color()
      for (let i = 0; i < color.count; i++) {
        k.setHex(shade(((i % 7) / 6 - 0.5) * 2, Math.floor(i / 7) / rows, under))
        color.setXYZ(i, k.r, k.g, k.b)
      }
      parts.push(g)
    }
  }
  const room = (u: number) => depth - 0.16 - Math.max(0, Math.abs(u) - 0.45 * w) * 0.95
  for (let i = 0; i < 9; i++) {
    const u = ((i + 0.5) / 9 - 0.5) * 2 * (w - 0.14) + (roll() - 0.5) * 0.06,
      z = 0.09 + (room(u) - 0.05) * [0.2, 0.75, 0.4, 0.85, 0.15, 0.6, 0.9, 0.3, 0.7][i]
    const age = 0.62 + 0.38 * Math.sin(i * 2.4 + seed) ** 2,
      tall = (0.2 + 0.22 * age) * (1.1 - 0.45 * Math.abs(u)),
      lean = (roll() - 0.5) * 0.09
    const stem = (t: number): V3 => [u + lean * t * t, soil + tall * t, z + 0.04 * t * t]
    stalk(stem, 0.0085, 0x6d7350)
    const leaves = 6 + Math.floor(5 * age)
    for (let j = 0; j < leaves; j++) {
      const t = 0.5 + (0.5 * j) / (leaves - 1),
        [x, y, d] = stem(t)
      const a = j * 2.4 + i + roll() * 0.6,
        long = (0.13 + 0.2 * age * Math.sin(Math.PI * (0.25 + 0.6 * t))) * (0.75 + 0.45 * roll())
      const up = 0.35 + 1.0 * t + 0.25 * roll(),
        neck = 0.025 + 0.05 * roll()
      const foot: V3 = [
        x + neck * Math.cos(a) * Math.cos(up),
        y + neck * Math.sin(up),
        d + neck * Math.sin(a) * Math.cos(up),
      ]
      stalk(
        (q) => [x + (foot[0] - x) * q, y + (foot[1] - y) * q, d + (foot[2] - d) * q],
        0.0042,
        0x7d8758,
      )
      blade(
        foot,
        a,
        up,
        0.7 + 1.1 * roll(),
        long,
        long * (0.24 + 0.1 * roll()),
        greens[Math.floor(roll() * 5)],
        0.72,
      )
    }
  }
  // Round leaves on thin stalks near the rim.
  for (let i = 0; i < 16; i++) {
    const u = (((i * 0.618 + 0.13) % 1) - 0.5) * 2 * (w - 0.1),
      z = 0.05 + (room(u) + 0.02) * (0.35 + 0.65 * roll()),
      y = soil + 0.05 + 0.11 * roll(),
      a = roll() * 6.3
    stalk(
      (q) => [u + 0.02 * q * Math.cos(a), soil + (y - soil) * q, z + 0.02 * q * Math.sin(a)],
      0.003,
      0x7d8758,
    )
    blade(
      [u + 0.02 * Math.cos(a), y, z + 0.02 * Math.sin(a)],
      a,
      0.7 * roll(),
      0.6,
      0.06 + 0.035 * roll(),
      0.036 + 0.014 * roll(),
      0x7f9468,
      0.95,
    )
  }
  // Two or three thin plants stand apart, each a bare stalk under a loose bunch
  // of round pale leaves as broad as a hand.
  for (let i = 0; i < 3; i++) {
    const u = [0.82, -0.85, 0.3][i] * (w - 0.12),
      z = 0.1 + (room(u) - 0.08) * [0.7, 0.8, 0.95][i],
      tall = 0.26 + 0.08 * roll()
    const stem = (t: number): V3 => [u + 0.04 * t * t * Math.sign(u), soil + tall * t, z + 0.02 * t]
    stalk(stem, 0.005, 0xa3a87c)
    for (let j = 0; j < 7; j++) {
      const [x, y, d] = stem(0.55 + 0.075 * j),
        a = j * 2.4 + i
      blade(
        [x, y, d],
        a,
        0.9 - 0.5 * roll(),
        0.7,
        0.085 + 0.03 * roll(),
        0.043 + 0.012 * roll(),
        0xb4bf96,
        0.95,
      )
    }
  }
  // Loose pale spikes of small five-petalled flowers, mostly at either end.
  for (let i = 0; i < 10; i++) {
    const s = i % 3 ? (i % 2 ? 1 : -1) : 0.2,
      u = s * (w - 0.13 - 0.2 * roll()),
      z = 0.08 + (room(u) - 0.03) * roll(),
      y = soil + 0.28 + 0.16 * roll()
    stalk((q) => [u, soil + (y + 0.05 - soil) * q, z], 0.0038, 0x7f8a52)
    const heads = 14 + Math.floor(roll() * 8)
    for (let j = 0; j < heads; j++) {
      const a = j * 2.4,
        r = 0.018 + 0.04 * (1 - j / heads) + 0.008 * roll()
      const o: V3 = [u + r * Math.cos(a), y - 0.05 + (0.15 * j) / heads, z + r * Math.sin(a)]
      const size = 0.02 + 0.009 * roll(),
        up = 0.25 + 0.5 * roll()
      parts.push(
        sheet(
          30,
          2,
          (p, q) => {
            const b = -p * 2 * Math.PI,
              k = size * q * (0.12 + 0.88 * Math.abs(Math.cos(2.5 * b)) ** 0.6)
            const m = k * Math.cos(b) * Math.sin(up) + 0.35 * k
            return [
              o[0] + m * Math.cos(a) - k * Math.sin(b) * Math.sin(a),
              o[1] + k * Math.cos(b) * Math.cos(up),
              o[2] + m * Math.sin(a) + k * Math.sin(b) * Math.cos(a),
            ]
          },
          (x, h, d) =>
            Math.hypot(x - o[0], h - o[1], d - o[2]) < 0.004
              ? 0xc9a860
              : [0xece2cf, 0xe8d3c4, 0xf1ead8][i % 3],
        ),
      )
    }
  }
  return fuse(...parts)
}

// One stretch of the front: carved, carved with fewer facets, and drawn.
function stretch(name: string, from: number, to: number) {
  const [near, mid, far] = [new Carver(), new Carver(), new Carver()]
  for (const k of [near, mid]) lattice(k, from, to)
  raised(near, from, to)
  raised(mid, from, to, true)
  drawn(far, from, to)
  return [near.build(name), mid.build(name + ', simpler'), far.build(name + ', drawn')]
}
function crown() {
  const k = new Carver()
  // The fruit and flowers are a casting, in src/kit/sculptureSites.ts.
  panel(k, 0xbca776, 0xcbc3a6)
  // Trellis between the spray and the fascia.
  k.board(
    [-0.36, 4.12, 0.004],
    [0.36, 4.12, 0.004],
    [0.36, 5.1, 0.004],
    [-0.36, 5.1, 0.004],
    'strip',
    0xbdb9b0,
  )
  k.board(
    [-0.36, 3.63, 0.004],
    [0.36, 3.63, 0.004],
    [0.36, 4.12, 0.004],
    [-0.36, 4.12, 0.004],
    'strip',
    0xbdb9b0,
    [0, 0.5],
  )
  // The face toward the shops repeats it in red. "D'un rouge éclatant."
  const from = k.size
  panel(k, 0xa8351f)
  for (let i = from; i < k.size; i++) {
    k.p[i * 3] *= -1
    k.p[i * 3 + 2] = -heel - k.p[i * 3 + 2]
    k.n[i * 3] *= -1
    k.n[i * 3 + 2] *= -1
  }
  // Two gold squares on the ceiling, between the pier and the shops.
  for (const s of [-1, 1]) {
    const u = s * 0.34,
      d = -1.5,
      r = 0.2,
      y = ceiling - 0.012
    k.board([u - r, y, d - r], [u + r, y, d - r], [u + r, y, d + r], [u - r, y, d + r], 'square')
  }
  return k
}
// Mosaic of the aisle, four square repeats to a bay.
function mosaic() {
  const k = new Carver(),
    n: P = [0, 1, 0],
    s = pitch / 4
  for (let i = 0; i < 4; i++)
    for (let d = 0; d > aisle; d -= s) {
      const e = Math.max(aisle, d - s),
        f = (d - e) / s
      const q = (u: number, z: number, a: number, b: number) =>
        k.vertex([u, 0.004, z], spot('mosaic', a, b), 0xffffff, 1, n)
      k.face(q(i * s, d, 0, 0), q(i * s + s, d, 1, 0), q(i * s + s, e, 1, f), q(i * s, e, 0, f))
    }
  return k.build('gallery mosaic')
}

// Beads and leaves get smaller than a dot. Before that they take on the tone and the slopes
// that the chart has at their place, or they sparkle with every step.
const onChart = 'varying vec2 chartAt;varying vec3 chartAlong,chartOut;\n'
const charted = `if(afar>0.){
          vec3 there=texture2D(normalMap,chartAt).xyz*2.-1.,along=normalize(chartAlong),out_=normalize(chartOut);
          slopes=mix(slopes,there,afar);
          normal=normalize(mix(normal,normalize(there.x*along+there.y*cross(out_,along)+there.z*out_),afar));
        }`
// `front` is for the fascia alone: every place on it has its own on the chart.
function chartFinish({ map, relief: slope }: Chart, front = false) {
  map.colorSpace = T.SRGBColorSpace
  for (const t of [map, slope]) {
    t.wrapS = T.RepeatWrapping
    t.anisotropy = 8
  }
  const gold = new T.MeshStandardMaterial({ map, normalMap: slope, vertexColors: true, roughness: 0.5 })
  gold.name = 'Galerie des boutiques'
  gold.customProgramCacheKey = () => (front ? 'galerie front' : 'galerie')
  // The chart's colour tells its three substances apart: black lacquer, gilding
  // and matt paint. Gilding is the only one whose blue falls well under its red.
  gold.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        float leafed=smoothstep(.72,.5,diffuseColor.b/max(.02,diffuseColor.r))*smoothstep(.36,.56,diffuseColor.g/max(.02,diffuseColor.r));
        float dark=1.-smoothstep(.045,.09,diffuseColor.r);
        metalnessFactor=.42*leafed*(1.-dark);
        roughnessFactor=mix(mix(.62,.4,leafed),.24,dark);`,
      )
      // Carved pieces have their own slopes. The drawn ones are for the trellis,
      // the mosaic and the front seen from afar.
      .replace(
        '#include <normal_fragment_maps>',
        `vec3 carved=normal;
        #include <normal_fragment_maps>
        normal=normalize(mix(carved,normal,vColor.a));
        vec3 slopes=mix(vec3(0.,0.,1.),texture2D(normalMap,vNormalMapUv).xyz*2.-1.,vColor.a);
        ${front ? charted : ''}`,
      )
    s.fragmentShader = meanSlopes(s.fragmentShader, 'slopes')
    if (!front) return
    s.vertexShader = (onChart + s.vertexShader).replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      chartAt=vec2(position.x/${chartBay.toFixed(4)},1.-(${field.high.toFixed(4)}-position.y)*${(atlas.width / chartBay / atlas.height).toFixed(6)});
      chartAlong=normalMatrix*vec3(1.,0.,0.);chartOut=normalMatrix*vec3(0.,0.,1.);`,
    )
    const [red, green, blue] = new T.Color(weathered).toArray()
    s.fragmentShader = (onChart + s.fragmentShader).replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      float afar=smoothstep(14.,34.,length(vViewPosition));
      if(afar>0.) diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(map,chartAt).rgb*vec3(${red.toFixed(4)},${green.toFixed(4)},${blue.toFixed(4)}),afar);`,
    )
  }
  return gold
}
// Blinds as drawn in the two photographs that show them, metres below the
// ceiling; the rest are inferred. Counted from the north.
const drops: Record<number, number> = {
  0: 0.3,
  3: 0.35,
  5: 0.7,
  8: 0.3,
  9: 1.1,
  11: 0.25,
  12: 0.3,
  13: 0.4,
  14: 1.45,
  16: 0.2,
  19: 0.3,
}

export function boutiques(scene: T.Scene, charts: Chart) {
  const frame = new T.Group()
  frame.name = 'Galerie des boutiques'
  frame.position.set(face, 0, first)
  frame.rotation.y = -Math.PI / 2
  const material = chartFinish(charts),
    carved = chartFinish(charts, true)
  const rise = (i: number) => (floorAt(first + (i + 1) * pitch) - floorAt(first + i * pitch)) / pitch
  const levels = [...Array(bays + 1)].map((_, i) => floorAt(first + i * pitch))
  const floor = new T.InstancedMesh(mosaic(), material, bays)
  const bay = stretch('gallery fascia', 0, pitch),
    crowns = new T.InstancedMesh(crown().build('gallery crown'), material, bays + 1)
  // Each bead and leaf keeps its own shape until it is a dot or less. Before a simpler version
  // comes, all have the tone of the chart, so nobody sees the change.
  const add = (shapes: T.BufferGeometry[], m: T.Matrix4) => {
    const lod = new T.LOD()
    m.decompose(lod.position, lod.quaternion, lod.scale)
    for (const [i, d] of [0, 30, 75].entries()) {
      const mesh = new T.Mesh(shapes[i], carved)
      mesh.receiveShadow = true
      mesh.castShadow = false
      // A shear of one in six hundred, too fine for the LOD's own frame.
      mesh.userData.customFinish = true
      lod.addLevel(mesh, d, 0.06)
    }
    frame.add(lod)
  }
  const m = new T.Matrix4()
  for (let i = 0; i < bays; i++) {
    m.makeTranslation(i * pitch, levels[i], 0)
    m.elements[1] = rise(i)
    floor.setMatrixAt(i, m)
    add(bay, new T.Matrix4().makeTranslation(i * pitch, levels[i], 0))
  }
  for (let i = 0; i <= bays; i++) crowns.setMatrixAt(i, m.makeTranslation(i * pitch, levels[i], 0))
  crowns.receiveShadow = crowns.castShadow = true
  crowns.userData.customFinish = true
  crowns.computeBoundingSphere()
  frame.add(crowns)
  floor.receiveShadow = true
  floor.userData.customFinish = true
  floor.computeBoundingSphere()
  frame.add(floor)
  // The front turns both corners. The north end is seen in A47152S.
  const returned = back - face
  for (const [name, x, turn, level] of [
    ['north', -end, -Math.PI / 2, levels[0]],
    ['south', bays * pitch + end, Math.PI / 2, levels[bays]],
  ] as const) {
    const from = name === 'north' ? 0.9 - returned : -0.9,
      to = name === 'north' ? 0.9 : returned - 0.9
    const at = new T.Matrix4().makeRotationY(turn).setPosition(x, level, name === 'north' ? -0.9 : -0.9)
    add(stretch('gallery end ' + name, from, to), at)
  }
  // Short stretches over the end piers.
  for (const [from, to, i] of [
    [-end, 0, 0],
    [0, end, bays],
  ] as const)
    add(stretch('gallery corner', from, to), new T.Matrix4().makeTranslation(i * pitch, levels[i], 0))
  scene.add(frame)

  for (let i = 0; i <= bays; i++)
    group(face, levels[i], first + i * pitch, 90, () => {
      relief('galerie-pier', pier, 0, 0, 0, 1, 1, 1, 0xffffff)
      const z = first + i * pitch
      if (z > 128.05) {
        // Smooth cement, stained at the foot. A47099.
        finish('coat', () => relief('galerie-planter', planter, 0, 0, 0.004, 1, 1, 1, 0xffffff))
        const flip = i % 2 ? -1 : 1
        relief(
          'galerie-leaves-' + (i % 3),
          () => leafy(47099 + (i % 3)),
          0,
          0,
          0,
          1,
          1,
          1,
          0xffffff,
          flip * 4,
        )
      }
    })
  for (let i = 0; i < bays; i++)
    group(face, levels[i], first + i * pitch, 90, () => {
      relief('galerie-soffit', soffit, 0, 0, 0, 1, 1, 1, 0xffffff, 0, rise(i))
      relief('galerie-coping', coping, -0.01, 0, 0, pitch + 0.02, 1, 1, 0xffffff, 0, rise(i))
      const drop = drops[i]
      if (drop)
        relief(
          'galerie-blind',
          blind,
          pitch / 2,
          ceiling - 0.02,
          -0.52,
          pitch - 2 * half - 0.06,
          drop,
          1,
          0xcfa865,
        )
    })
  // The mass behind: ends, rear block, roof.
  group(face, levels[0], first, 90, () => {
    const l = bays * pitch + 2 * end,
      mid = (bays * pitch) / 2,
      drop = levels[0]
    // Shops are 3.2 m deep in front of a solid rear range.
    const solid = back - face - 6.45
    // The roof is sunk behind the fascia: from the wine tower the station's windows
    // show right over its edge (pc-esplanade-night-2). The skylights are measured
    // on the vertical air photograph.
    const sunk = 1,
      wide = back - face
    box(mid, -drop, -6.45 - solid / 2, l - 0.06, top - sunk - 0.1, solid, 0xd8ccb4)
    box(mid, top - sunk - 0.16, -wide / 2 - 0.06, l - 0.06, 0.16, wide - 0.16, 0x625f58)
    box(mid, top - sunk - 0.1, -0.26, l - 0.1, sunk + 0.08, 0.18, 0xb9b2a3)
    for (const u of [-end, bays * pitch + end])
      box(u - Math.sign(u) * 0.2, top - sunk - 0.1, -wide / 2, 0.18, sunk + 0.08, wide - 0.2, 0xb9b2a3)
    for (const [z0, z1] of [
      [115.2, 125.8],
      [132.6, 137.8],
      [139.4, 145],
      [146.2, 151],
      [162.4, 168],
      [174.4, 181.4],
      [186, 197.4],
      [204.6, 227.2],
    ]) {
      const long = z1 - z0,
        u = (z0 + z1) / 2 - first,
        n = Math.round(long / 1.1)
      box(u, top - sunk, -6.25, long, 0.22, 3.2, 0xa9a598)
      box(u, top - sunk + 0.22, -6.25, long - 0.12, 0.03, 3.08, 0x9fa9a6)
      box(u, top - sunk + 0.22, -6.25, long, 0.06, 0.09, 0x77756e)
      for (let k = 1; k < n; k++)
        box(u + (k / n - 0.5) * long, top - sunk + 0.22, -6.25, 0.05, 0.05, 3.1, 0x77756e)
    }
    // Lacquered cheeks close both ends of the shops, 25 cm thick.
    for (const s of [-1, 1]) {
      const u = s < 0 ? -end + 0.13 : bays * pitch + end - 0.13,
        y = s < 0 ? 0 : levels[bays] - drop
      relief(
        'galerie-cheek',
        () => glazed(fuse(slab(0, -0.85, 0, 0.25, 0.85 + field.low + 0.02, 1, lacquer))),
        u,
        y,
        (aisle - (back - face)) / 2,
        1,
        1,
        back - wall,
        0xffffff,
      )
      // Head of the passage between the end pier and the cheek.
      relief(
        'galerie-head',
        () => glazed(fuse(slab(0, ceiling - 0.02, 0, 0.25, field.low + 0.04 - ceiling, 1, lacquer))),
        u,
        y,
        (aisle - heel) / 2,
        1,
        1,
        -aisle - heel,
        0xffffff,
      )
      relief(
        'galerie-stub',
        () => glazed(fuse(sheet(1, 1, (a, b) => [a * 0.9, ceiling, -0.7 - (1 - b) * 2.5], lacquer))),
        s < 0 ? -0.9 : bays * pitch,
        y,
        0,
        1,
        1,
        1,
        0xffffff,
      )
      relief('galerie-coping', coping, s < 0 ? -end : bays * pitch, y, 0, end, 1, 1, 0xffffff)
      group(s < 0 ? -end : bays * pitch + end, y, 0, 0, () =>
        group(0, 0, 0, s < 0 ? 90 : -90, () =>
          relief('galerie-coping', coping, s < 0 ? -returned : 0, 0, 0, returned, 1, 1, 0xffffff),
        ),
      )
    }
  })
  cases(levels)
  fronts(levels)
  scene.add(panes(levels), threads(levels))
  promenade()
}
// The same pale concrete as the terrace it runs into, poured in wide bays. The
// plate shows no paving stones, only hairline joints and a long crack.
function promenade() {
  const { west, north, south } = walk,
    roll = dice(5094),
    from = west + 0.36,
    w = (face - from) / 2,
    long = pitch / 2
  for (let z = north; z < south - 0.05; z += long) {
    const b = Math.min(south, z + long),
      c = (z + b) / 2
    for (let r = 0; r < 2; r++)
      flagstone(
        from + (r + 0.5) * w,
        floorAt(c) - 0.12,
        c,
        w - 0.005,
        0.12,
        b - z - 0.005,
        [0xe8e5dd, 0xe3e0d7, 0xece9e1][Math.floor(roll() * 3)],
      )
  }
  const mid = (north + south) / 2,
    l = south - north
  box((west + face) / 2 + 0.05, 0, mid, face - west - 0.1, floorAt(north) - 0.12, l, 0xb5aa97)
  for (let z = north; z < south - 0.1; z += 1.372) {
    const c = z + 0.686
    // The gallery of Place Clichy runs on into the walk. A45571X.
    if (c > clichy.north && c < clichy.south) continue
    flagstone(west + 0.17, 0, c, 0.3, floorAt(c) - 0.09, 1.366, 0xc2b7a3)
    flagstone(west + 0.17, floorAt(c) - 0.09, c, 0.38, 0.095, 1.366, 0xd9cfbc)
  }
}
