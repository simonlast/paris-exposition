import * as T from 'three'
import { groundPicture } from './backdrop/groundPicture.ts'
import { cell, meadow } from './meadow.ts'
import { closeCity, placement, reflectedCity } from './kit.ts'
import { lampShadow } from './bridgeLights.ts'

// Garden plants modelled leaf by leaf, for beds a visitor stands beside.
// The plates show what sprays on cards cannot: small separate leaves on
// stalks, dark gaps between them and a different habit for every species.
//   A47096S  pelargoniums with leaves of 5 to 8 cm and heads of 10 to 13 cm,
//            airy shrubs over a dark thicket, two loose conifers
//   A45593S  hollyhocks, a ribbon of nasturtiums, small-leaved shrubs
// Each species is a few plants of some thousand triangles, repeated at every
// size and angle. A lighter version with fewer, larger leaves takes over
// further off. No atlas and no transparency, so leaves cost no overdraw.

type V = T.Vector3
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
const up = V(0, 1, 0)
type Rgb = readonly [number, number, number]
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]

function random(seed: number) {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// What a surface is, for shading: how it takes the sun and which parts of
// the pattern it carries.
const Kind = { leaf: 0, zoned: 1, stem: 2, petal: 3 }

class Weave {
  position: number[] = []
  normal: number[] = []
  tone: number[] = []
  // Sky access, swing, kind, and the way out from the heart of a leaf.
  data: number[] = []
  // Set for turf, which sinks into the ground with distance. 1 is mown, and
  // long grass, which already has its own swells, is 0.8.
  low = 0
  index: number[] = []
  rnd: () => number
  // `coarse` draws one leaf for several, larger. Sizes grow to match.
  coarse: number
  constructor(seed: number, coarse: number) {
    this.rnd = random(seed)
    this.coarse = coarse
  }
  jit(d: number) {
    return (this.rnd() - 0.5) * 2 * d
  }
  keep() {
    return this.rnd() * this.coarse < 1
  }
  get grown() {
    return this.coarse > 1 ? Math.pow(this.coarse, 0.46) : 1
  }
  vertex(p: V, n: V, c: Rgb, access: number, swing: number, kind: number, edge: number) {
    this.position.push(p.x, p.y, p.z)
    this.normal.push(n.x * 127, n.y * 127, n.z * 127, 0)
    // Square root keeps the dark greens apart in eight bits.
    for (const k of c) this.tone.push(255 * Math.sqrt(Math.min(1, Math.max(0, k))))
    this.tone.push(255 * edge)
    this.data.push(255 * Math.min(1, access), 255 * swing, 85 * kind, 255 * this.low)
    return this.position.length / 3 - 1
  }
  // One corner of a blade of grass, `reach` metres to its side.
  blade(
    p: V,
    side: V,
    reach: number,
    rank: number,
    c: Rgb,
    access: number,
    swing: number,
    edge: number,
  ) {
    const at = p.clone().addScaledVector(side, reach)
    const n = V(side.x * Math.sign(reach) * 0.99, rank, side.z * Math.sign(reach) * 0.99)
    return this.vertex(at, n, c, access, swing, Kind.stem, edge)
  }
  // A leaf folded along its midrib. `along` leads from the stalk to the tip.
  oval(at: V, along: V, face: V, length: number, width: number, c: Rgb, access: number, swing: number) {
    const side = V(0, 0, 0).crossVectors(along, face).normalize()
    const n = V(0, 0, 0).crossVectors(side, along).normalize()
    const l = length * this.grown,
      w = width * this.grown * 0.5
    const drop = 0.16 * l
    // Broad leaves round out where they are seen close.
    if (this.coarse === 1 && width > 0.42 * length) {
      if (length < 0.05) {
        const spine = this.vertex(at, n, c, access * 0.8, swing, Kind.leaf, 0)
        for (const hand of [-1, 1])
          for (const t of [0.3, 0.72])
            this.vertex(
              at
                .clone()
                .addScaledVector(along, t * l)
                .addScaledVector(side, hand * (1.1 - 0.3 * t) * w)
                .addScaledVector(n, 0.3 * w - drop * t * t),
              n
                .clone()
                .addScaledVector(side, -0.34 * hand)
                .normalize(),
              c,
              access,
              swing,
              Kind.leaf,
              1,
            )
        const end = this.vertex(
          at.clone().addScaledVector(along, l).addScaledVector(n, -drop),
          n,
          c,
          access,
          swing,
          Kind.leaf,
          0.6,
        )
        this.index.push(
          spine,
          spine + 3,
          spine + 4,
          spine,
          spine + 4,
          end,
          spine,
          end,
          spine + 2,
          spine,
          spine + 2,
          spine + 1,
        )
        return
      }
      const points = [
        [0.24, 0.36],
        [0.56, 0.5],
        [0.82, 0.3],
      ]
      const spine = this.vertex(at, n, c, access * 0.8, swing, Kind.leaf, 0)
      for (const hand of [-1, 1])
        for (const [t, half] of points)
          this.vertex(
            at
              .clone()
              .addScaledVector(along, t * l)
              .addScaledVector(side, hand * half * 2 * w)
              .addScaledVector(n, 0.3 * half * 2 * w - drop * t * t),
            n
              .clone()
              .addScaledVector(side, -0.34 * hand)
              .normalize(),
            c,
            access,
            swing,
            Kind.leaf,
            1,
          )
      const end = this.vertex(
        at
          .clone()
          .addScaledVector(along, l)
          .addScaledVector(n, -1.1 * drop),
        n.clone().addScaledVector(along, 0.3).normalize(),
        c,
        access,
        swing,
        Kind.leaf,
        0.6,
      )
      const heart = this.vertex(
        at
          .clone()
          .addScaledVector(along, 0.5 * l)
          .addScaledVector(n, -0.3 * drop),
        n,
        c,
        access,
        swing,
        Kind.leaf,
        0.1,
      )
      const ring = [spine, spine + 4, spine + 5, spine + 6, end, spine + 3, spine + 2, spine + 1]
      for (let i = 0; i < 8; i++) this.index.push(heart, ring[i], ring[(i + 1) % 8])
      return
    }
    const mid = at.clone().addScaledVector(along, 0.46 * l)
    const a = this.vertex(at, n, c, access * 0.8, swing, Kind.leaf, 0)
    const b = this.vertex(
      mid
        .clone()
        .addScaledVector(side, -w)
        .addScaledVector(n, 0.3 * w),
      n.clone().addScaledVector(side, 0.34).normalize(),
      c,
      access,
      swing,
      Kind.leaf,
      1,
    )
    const d = this.vertex(
      mid
        .clone()
        .addScaledVector(side, w)
        .addScaledVector(n, 0.3 * w),
      n.clone().addScaledVector(side, -0.34).normalize(),
      c,
      access,
      swing,
      Kind.leaf,
      1,
    )
    const e = this.vertex(
      at.clone().addScaledVector(along, l).addScaledVector(n, -drop),
      n.clone().addScaledVector(along, 0.3).normalize(),
      c,
      access,
      swing,
      Kind.leaf,
      0.6,
    )
    this.index.push(a, d, e, a, e, b)
  }
  // A round leaf, cupped and waved, with a notch where the stalk joins.
  disc(
    at: V,
    along: V,
    face: V,
    radius: number,
    c: Rgb,
    access: number,
    swing: number,
    { rim = 11, lobes = 0, cup = 0.25, kind = Kind.zoned } = {},
  ) {
    const n = face.clone().addScaledVector(along, -face.dot(along)).normalize()
    const side = V(0, 0, 0).crossVectors(along, n)
    const r = radius * this.grown
    if (this.coarse > 1) rim = 7
    const heart = this.vertex(at, n, c, access * 0.85, swing, kind, 0)
    const phase = this.rnd() * 6.3
    const first = heart + 1
    for (let i = 0; i <= rim; i++) {
      // Leave a wedge open towards the stalk.
      const a = -Math.PI + 0.22 + ((2 * Math.PI - 0.44) * i) / rim
      const reach = r * (lobes ? 0.92 + 0.08 * Math.cos(lobes * a) : 0.9 + 0.1 * Math.sin(5 * a + phase))
      const out = along.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a))
      const wave = cup + 0.2 * Math.sin(3 * a + phase) + 0.1 * Math.sin(5 * a - phase)
      const p = at
        .clone()
        .addScaledVector(out, reach)
        .addScaledVector(n, wave * r)
      this.vertex(
        p,
        n
          .clone()
          .addScaledVector(out, -0.75 * wave)
          .normalize(),
        c,
        access,
        swing,
        kind,
        1,
      )
      if (i) this.index.push(heart, first + i - 1, first + i)
    }
  }
  // Three-sided stem through the given points.
  stem(path: V[], from: number, to: number, c: Rgb, access: number, swing = 0) {
    const sides = this.coarse > 1 ? 2 : 3
    for (const [i, p] of path.entries()) {
      const t = i / (path.length - 1)
      const d = (path[i + 1] ?? p)
        .clone()
        .sub(path[i - 1] ?? p)
        .normalize()
      const u = V(d.z + 0.01, 0, -d.x).normalize(),
        w = V(0, 0, 0).crossVectors(d, u)
      const r = (from + (to - from) * t) * this.grown
      for (let k = 0; k < sides; k++) {
        const a = (k * 2 * Math.PI) / sides
        const out = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a))
        this.vertex(
          p.clone().addScaledVector(out, r),
          sides < 3 ? w : out,
          c,
          access * (0.4 + 0.6 * t),
          swing * t,
          Kind.stem,
          0.5,
        )
      }
      if (!i) continue
      const b = this.position.length / 3 - sides
      if (sides < 3) this.index.push(b - 2, b - 1, b, b, b - 1, b + 1)
      else
        for (let k = 0; k < 3; k++) {
          const q = (k + 1) % 3
          this.index.push(b - 3 + k, b - 3 + q, b + k, b + k, b - 3 + q, b + q)
        }
    }
  }
  // Five petals. Seen from more than a few metres only their outline counts.
  floret(at: V, face: V, radius: number, c: Rgb, access: number, swing: number, notch = 0.6) {
    const u = V(face.z + 0.013, 0.02, -face.x).normalize(),
      w = V(0, 0, 0).crossVectors(face, u)
    const r = radius * this.grown
    const heart = this.vertex(
      at,
      face,
      mix(c, [0.6, 0.35, 0.35], 0.18),
      access * 0.8,
      swing,
      Kind.petal,
      0,
    )
    const n = this.coarse > 1 ? 4 : 10
    const turn = this.rnd() * 6.3
    for (let i = 0; i < n; i++) {
      const a = turn + (i * 2 * Math.PI) / n
      const reach = n === 10 && i % 2 ? notch * r : r
      const out = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a))
      const p = at
        .clone()
        .addScaledVector(out, reach)
        .addScaledVector(face, 0.22 * r)
      this.vertex(
        p,
        face.clone().addScaledVector(out, -0.2).normalize(),
        c,
        access,
        swing,
        Kind.petal,
        1,
      )
      this.index.push(heart, heart + 1 + i, heart + 1 + ((i + 1) % n))
    }
  }
  geometry(name: string) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.position, 3))
    g.setAttribute('normal', new T.BufferAttribute(Int8Array.from(this.normal), 4, true))
    g.setAttribute('tone', new T.BufferAttribute(Uint8Array.from(this.tone), 4, true))
    g.setAttribute('data', new T.BufferAttribute(Uint8Array.from(this.data), 4, true))
    g.setIndex(this.index)
    g.computeBoundingSphere()
    g.name = name
    return g
  }
}

const smooth = (t: number) => {
  const x = Math.min(1, Math.max(0, t))
  return x * x * (3 - 2 * x)
}
// A gently curved shoot from one point in a direction, bending with `sag`.
function shoot(w: Weave, from: V, dir: V, length: number, steps: number, wander: number, sag: number) {
  const path = [from.clone()]
  const d = dir.clone().normalize()
  for (let i = 0; i < steps; i++) {
    d.add(V(w.jit(wander), w.jit(wander) - sag, w.jit(wander))).normalize()
    path.push(path[i].clone().addScaledVector(d, length / steps))
  }
  return path
}
const along = (path: V[], t: number) => {
  const s = Math.min(path.length - 1.001, Math.max(0, t * (path.length - 1))),
    i = Math.floor(s)
  return {
    p: path[i].clone().lerp(path[i + 1], s - i),
    d: path[i + 1].clone().sub(path[i]).normalize(),
  }
}

// Zonal pelargonium, about 45 cm across and 40 cm high before scaling.
function pelargonium(w: Weave, heads = 4, pale = 0) {
  const dark = mix([0.065, 0.11, 0.042], [0.17, 0.23, 0.11], pale),
    fresh = mix([0.23, 0.315, 0.135], [0.42, 0.48, 0.29], pale)
  const shoots = 6
  for (let k = 0; k < shoots; k++) {
    const a = k * 2.39996 + w.jit(0.4)
    const lean = k ? 0.35 + 0.5 * w.rnd() : 0.1
    const dir = V(Math.cos(a) * lean, 1, Math.sin(a) * lean).normalize()
    const height = 0.25 + 0.13 * w.rnd()
    const path = shoot(w, V(Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03), dir, height, 4, 0.14, -0.05)
    w.stem(path, 0.007, 0.004, [0.1, 0.12, 0.05], 0.45)
    const leaves = 17
    for (let i = 0; i < leaves; i++) {
      const keep = w.keep()
      const t = 0.14 + (0.86 * (i + w.rnd() * 0.6)) / leaves
      const b = i * 2.39996 + k + w.jit(0.3)
      const { p } = along(path, t)
      // Lower leaves have longer stalks and reach out for the light.
      const stalk = (0.045 + 0.075 * (1 - t) * w.rnd() + 0.03 * w.rnd()) * (0.8 + 0.4 * w.rnd())
      const out = V(Math.cos(b), 0.2 + 0.9 * t + w.jit(0.3), Math.sin(b)).normalize()
      const at = p.clone().addScaledVector(out, stalk)
      if (!keep) continue
      const face = V(Math.cos(b) * 0.65 + w.jit(0.45), 1, Math.sin(b) * 0.65 + w.jit(0.45)).normalize()
      const access = 0.16 + 0.84 * smooth((at.y - 0.06) / 0.27 + 0.35 * Math.hypot(at.x, at.z))
      const c = mix(dark, fresh, 0.75 * w.rnd() ** 1.6 + 0.25 * t)
      if (w.coarse === 1) w.stem([p, at], 0.0022, 0.0016, [0.12, 0.17, 0.05], access * 0.7)
      w.disc(
        at,
        V(out.x, 0.12, out.z).normalize(),
        face,
        0.026 + 0.015 * w.rnd() * (1.2 - 0.5 * t),
        c,
        access,
        0.3 * t,
      )
    }
    if (k >= heads) continue
    // Heads stand clear of the leaves on long bare stalks and nod.
    const { p } = along(path, 0.92)
    const rise = 0.055 + 0.075 * w.rnd()
    const top = p
      .clone()
      .add(V(Math.cos(a + 0.6) * 0.05 + w.jit(0.03), rise, Math.sin(a + 0.6) * 0.05 + w.jit(0.03)))
    w.stem(
      [
        p,
        p
          .clone()
          .lerp(top, 0.55)
          .add(V(w.jit(0.01), 0.01, w.jit(0.01))),
        top,
      ],
      0.0028,
      0.0024,
      [0.15, 0.2, 0.07],
      0.9,
      0.7,
    )
    umbel(
      w,
      top,
      V(Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35).normalize(),
      0.026 + 0.018 * w.rnd(),
      26 + Math.floor(22 * w.rnd()),
    )
  }
}
// The same plant kept in a pot for years, as beside the Swedish basin in
// A45691: two to four bare woody stems, broad leaves that hang from long
// stalks, and a few heads at different stages. 62 cm high before scaling.
function leggy(w: Weave) {
  const dark: Rgb = [0.042, 0.068, 0.033],
    fresh: Rgb = [0.125, 0.17, 0.085]
  const stems = 3 + Math.floor(2 * w.rnd())
  const first = w.rnd() * 6.3
  for (let k = 0; k < stems; k++) {
    const a = first + (k * 6.283) / stems + w.jit(0.5)
    const lean = 0.12 + 0.38 * w.rnd()
    const tall = k ? 0.26 + 0.24 * w.rnd() : 0.5 + 0.08 * w.rnd()
    const path = shoot(
      w,
      V(Math.cos(a) * 0.035, 0, Math.sin(a) * 0.035),
      V(Math.cos(a) * lean, 1, Math.sin(a) * lean),
      tall,
      6,
      0.17,
      -0.07,
    )
    w.stem(path, 0.0085, 0.0045, [0.13, 0.115, 0.06], 0.75)
    const leaves = Math.round(42 * tall + 7)
    for (let i = 0; i < leaves; i++) {
      const keep = w.keep()
      const t = 0.25 + (0.75 * (i + 0.7 * w.rnd())) / leaves
      const b = i * 2.39996 + k + w.jit(0.5)
      const { p } = along(path, t)
      // Old leaves are the largest and hang lowest. The tip is a small tuft.
      const age = Math.min(1, 1.45 * (1 - t) + 0.25 * w.rnd())
      const stalk = (0.03 + 0.085 * age) * (0.75 + 0.5 * w.rnd())
      const out = V(Math.cos(b), 0.75 - 0.75 * age + w.jit(0.25), Math.sin(b)).normalize()
      const at = p.clone().addScaledVector(out, stalk)
      if (!keep) continue
      const droop = 0.35 + 0.8 * age * w.rnd() + 0.75 * age
      const face = V(Math.cos(b) * droop + w.jit(0.3), 1, Math.sin(b) * droop + w.jit(0.3)).normalize()
      const access = 0.42 + 0.58 * smooth(0.25 + 0.55 * t + 2.2 * Math.hypot(at.x, at.z))
      // One in a dozen has turned yellow.
      const c =
        w.rnd() < 0.04 * age
          ? ([0.23, 0.22, 0.075] as Rgb)
          : mix(dark, fresh, 0.55 * w.rnd() + 0.45 * t * t)
      if (w.coarse === 1)
        w.stem(
          [
            p,
            p
              .clone()
              .lerp(at, 0.6)
              .add(V(0, 0.008, 0)),
            at,
          ],
          0.0024,
          0.0017,
          [0.13, 0.17, 0.06],
          access * 0.8,
        )
      w.disc(
        at,
        V(out.x, -0.75 * droop, out.z).normalize(),
        face,
        (0.025 + 0.04 * age) * (0.85 + 0.3 * w.rnd()),
        c,
        access,
        0.35,
        { rim: 15, lobes: 7, cup: 0.08 - 0.26 * age },
      )
    }
    if (k === 2) continue
    const heads = 1
    for (let h = 0; h < heads; h++) {
      const { p } = along(path, 0.97 - 0.2 * h)
      const b = a + h * 2.2 + w.jit(0.6)
      const top = p
        .clone()
        .add(V(Math.cos(b) * (0.05 + 0.04 * h), 0.09 + 0.05 * w.rnd(), Math.sin(b) * (0.05 + 0.04 * h)))
      w.stem(
        [
          p,
          p
            .clone()
            .lerp(top, 0.55)
            .add(V(w.jit(0.012), 0.012, w.jit(0.012))),
          top,
        ],
        0.003,
        0.0024,
        [0.16, 0.2, 0.08],
        0.95,
        0.7,
      )
      const axis = V(Math.cos(b) * 0.55, 1, Math.sin(b) * 0.55).normalize()
      // One head is still opening: a few florets over a ring of nodding buds.
      const open = k !== 1
      umbel(w, top, axis, open ? 0.031 : 0.019, open ? 30 + Math.floor(12 * w.rnd()) : 9)
      if (w.coarse === 1)
        for (let i = 0; i < (open ? 5 : 12); i++) {
          const q = i * 2.4 + b
          const bud = top
            .clone()
            .add(V(Math.cos(q) * 0.022, -0.012 - 0.012 * w.rnd(), Math.sin(q) * 0.022))
          w.stem(
            [top, bud, bud.clone().add(V(0, -0.008, 0))],
            0.0009,
            0.0022,
            [0.2, 0.24, 0.1],
            0.8,
            0.7,
          )
        }
    }
  }
}
function umbel(w: Weave, at: V, axis: V, size: number, florets: number) {
  // From across a lawn a head is a single spot of colour.
  const n = w.coarse > 9 ? 1 : w.coarse > 1 ? 5 : florets
  const q = new T.Quaternion().setFromUnitVectors(up, axis)
  for (let i = 0; i < n; i++) {
    const y = 1 - (1.42 * (i + 0.5)) / n,
      r = Math.sqrt(Math.max(0, 1 - y * y)),
      a = i * 2.39996
    const d = V(Math.cos(a) * r, y, Math.sin(a) * r).applyQuaternion(q)
    const p = at.clone().addScaledVector(d, size * (0.6 + 0.75 * w.rnd()))
    const c = 0.72 + 0.28 * w.rnd()
    const face = d
      .clone()
      .add(V(w.jit(0.75), 0.25 + w.jit(0.75), w.jit(0.75)))
      .normalize()
    // Lower florets are a little shaded by the upper ones.
    w.floret(
      p,
      face,
      w.coarse > 9 ? 0.012 : w.coarse > 1 ? size * 0.42 : 0.0115 + 0.0055 * w.rnd(),
      [c, c, c],
      0.62 + 0.38 * smooth(0.5 + 0.6 * y),
      0.7,
    )
  }
}

type Habit = {
  height: number
  spread: number
  leaders: number
  // Side shoots along every leader, and leaves along every side shoot.
  shoots: number
  leaves: number
  length: number
  width: number
  dark: Rgb
  fresh: Rgb
  // Young growth, often red or bronze, towards the tips.
  tip?: Rgb
  // Height below which the stems are bare, as a share.
  bare?: number
  sag?: number
  upright?: number
  depth?: number
  bloom?: number
  // Radius of a petal's tip from the heart, in metres.
  flower?: number
}
// A shrub of several leaders, each with side shoots of uneven length.
function shrub(w: Weave, h: Habit) {
  const {
    height,
    spread,
    leaders,
    shoots,
    leaves,
    bare = 0.12,
    sag = 0.02,
    upright = 0.8,
    depth = 1,
  } = h
  const bark: Rgb = [0.085, 0.07, 0.05]
  for (let k = 0; k < leaders; k++) {
    const a = k * 2.39996 + w.jit(0.5)
    const lean = (k ? 0.25 + 0.75 * w.rnd() : 0.1) * spread
    const tall = height * (k ? 0.52 + 0.46 * w.rnd() : 1)
    const path = shoot(
      w,
      V(Math.cos(a) * 0.08 * spread, 0, Math.sin(a) * 0.08 * spread),
      V(Math.cos(a) * lean, height * 0.75, Math.sin(a) * lean),
      tall,
      6,
      0.1,
      sag * 0.4,
    )
    w.stem(path, 0.006 + 0.005 * height, 0.002, bark, 0.6, 0.3)
    for (let i = 0; i < shoots; i++) {
      const t = bare + (1 - bare) * ((i + 0.8 * w.rnd()) / shoots)
      const { p, d } = along(path, t)
      const b = i * 2.39996 + k * 1.7 + w.jit(0.6)
      const reach = (0.16 + 0.3 * w.rnd()) * spread * (1.25 - 0.8 * t) + 0.05
      const dir = V(Math.cos(b), upright * (0.55 + 0.7 * w.rnd()), Math.sin(b)).addScaledVector(d, 0.5)
      const twig = shoot(w, p, dir, reach, 3, 0.18, sag * (1.5 - t))
      if (w.coarse < 3) w.stem(twig, 0.0035, 0.0014, bark, 0.55, 0.4)
      for (let j = 0; j < leaves; j++) {
        if (!w.keep()) continue
        const s = (j + w.rnd()) / leaves
        const at = along(twig, 0.12 + 0.88 * s)
        const e = j * 2.4 + i
        const out = V(Math.cos(e), 0.35 + w.jit(0.6), Math.sin(e)).normalize()
        const point = at.d.clone().multiplyScalar(0.75).add(out).normalize()
        const face = V(w.jit(0.8) + 0.4 * Math.cos(b), 1, w.jit(0.8) + 0.4 * Math.sin(b)).normalize()
        const rim = Math.hypot(at.p.x, at.p.z) / Math.max(0.1, 0.55 * spread)
        const access =
          0.13 +
          0.87 *
            smooth((0.62 * at.p.y) / height + 0.45 * rim * (0.6 + 0.4 * depth) - 0.16 * depth + 0.12 * s)
        const old = w.rnd()
        let c = mix(h.dark, h.fresh, old * old * 0.8 + 0.2 * s)
        if (h.tip) c = mix(c, h.tip, smooth(1.7 * t * s - 0.35 + w.jit(0.3)))
        const size = 0.75 + 0.5 * w.rnd()
        w.oval(at.p, point, face, h.length * size, h.width * size, c, access, 0.35 + 0.5 * t)
      }
      if (h.bloom && w.rnd() < h.bloom) {
        const end = twig[twig.length - 1]
        for (let f = 0; f < (w.coarse > 1 ? 1 : 3); f++)
          w.floret(
            end.clone().add(V(w.jit(0.03), w.jit(0.02), w.jit(0.03))),
            V(Math.cos(b) * 0.5 + w.jit(0.4), 1, Math.sin(b) * 0.5 + w.jit(0.4)).normalize(),
            w.coarse > 9 && h.flower ? 0.013 : (h.flower ?? 0.021) * (w.coarse > 1 ? 1.24 : 1),
            [0.9, 0.9, 0.9],
            0.95,
            0.8,
          )
      }
    }
  }
}

// Half a metre of clipped privet run to leg, 1.2 m high: many upright whips,
// bare and grey below the knee, with a dark leafy face above and this year's
// shoots standing over the cut. A45549S.
function quickset(w: Weave) {
  const dark: Rgb = [0.05, 0.075, 0.032],
    fresh: Rgb = [0.17, 0.225, 0.085]
  const whips = 11
  for (let k = 0; k < whips; k++) {
    const x = ((k + 0.5 + w.jit(0.9)) / whips - 0.5) * 0.54,
      z = 0.36 * (((k * 0.618) % 1) - 0.5) + w.jit(0.05)
    const tall = 1.14 + 0.07 * w.rnd() + (w.rnd() < 0.3 ? 0.09 : 0)
    const path = shoot(w, V(x, 0, z), V(w.jit(0.13), 1, w.jit(0.13) + 0.12 * z), tall, 7, 0.05, 0)
    w.stem(path, 0.0075 + 0.003 * w.rnd(), 0.002, [0.24, 0.215, 0.165], 0.75, 0.75)
    const twigs = 25
    for (let i = 0; i < twigs; i++) {
      // A few leaves linger low down. The face closes at knee height.
      const t = i < 1 ? 0.2 + 0.16 * w.rnd() : 0.38 + 0.62 * ((i - 1 + w.rnd()) / (twigs - 1)) ** 0.85
      const { p } = along(path, t)
      const b = i * 2.39996 + k * 1.3 + w.jit(0.5)
      const reach = (0.07 + 0.13 * w.rnd()) * (1.1 - 0.45 * t)
      const dir = V(0.8 * Math.cos(b), 0.55 + 0.7 * w.rnd() + 0.8 * t ** 6, Math.sin(b))
      const twig = shoot(w, p, dir, reach, 2, 0.1, 0.01)
      if (w.coarse < 3) w.stem(twig, 0.0022, 0.0011, [0.1, 0.1, 0.055], 0.55, 0.5)
      const leaves = 10
      for (let j = 0; j < leaves; j++) {
        if (!w.keep()) continue
        const at = along(twig, (j + w.rnd()) / leaves)
        const e = j * 2.4 + i
        const point = at.d
          .clone()
          .multiplyScalar(0.9)
          .add(V(Math.cos(e), 0.25 + w.jit(0.5), Math.sin(e)))
          .normalize()
        const face = V(w.jit(0.6) + 0.5 * Math.cos(b), 1, w.jit(0.6) + 0.5 * Math.sin(b)).normalize()
        // Light reaches the two faces and the top.
        const access = 0.1 + 0.9 * smooth(2.6 * Math.abs(at.p.z) - 0.2 + 0.75 * (at.p.y / 1.2) ** 2.5)
        const young = w.rnd()
        const c = mix(dark, fresh, 0.55 * young * young + 0.45 * t ** 5 * w.rnd())
        const size = 0.8 + 0.45 * w.rnd()
        w.oval(
          at.p,
          point,
          face,
          0.043 * size,
          0.02 * size,
          c,
          access * (w.coarse > 1 ? 0.72 : 1),
          0.15 + 0.3 * t,
        )
      }
    }
  }
}

// Hollyhock: a coarse leafy foot and tall spires carrying buds and pale
// open flowers up one side. A45593S, left foreground.
function hollyhock(w: Weave) {
  const dull: Rgb = [0.21, 0.27, 0.145],
    pale: Rgb = [0.43, 0.49, 0.32]
  for (let k = 0; k < 5; k++) {
    const a = k * 2.39996 + w.jit(0.5)
    const lean = 0.05 + 0.16 * w.rnd()
    const tall = k ? 0.45 + 0.7 * w.rnd() : 1.25
    const path = shoot(
      w,
      V(Math.cos(a) * 0.09, 0, Math.sin(a) * 0.09),
      V(Math.cos(a) * lean, 1, Math.sin(a) * lean),
      tall,
      7,
      0.055,
      0,
    )
    w.stem(path, 0.0085, 0.0035, [0.2, 0.25, 0.1], 0.8, 0.6)
    const leaves = 13
    for (let i = 0; i < leaves; i++) {
      const keep = w.keep()
      const t = 0.05 + (0.78 * (i + 0.7 * w.rnd())) / leaves
      const b = i * 2.39996 + a
      const { p } = along(path, t)
      const stalk = 0.17 * (1 - t) * (0.6 + 0.6 * w.rnd()) + 0.03
      const at = p.clone().add(V(Math.cos(b) * stalk, 0.4 * stalk, Math.sin(b) * stalk))
      if (w.coarse === 1) w.stem([p, at], 0.003, 0.002, dull, 0.6)
      if (!keep) continue
      const face = V(Math.cos(b) * 0.7 + w.jit(0.35), 0.9, Math.sin(b) * 0.7 + w.jit(0.35)).normalize()
      w.disc(
        at,
        V(Math.cos(b), -0.25, Math.sin(b)).normalize(),
        face,
        (0.08 * (1 - t) + 0.032) * (0.8 + 0.4 * w.rnd()),
        mix(dull, pale, w.rnd()),
        0.34 + 0.66 * smooth(p.y / 0.5),
        0.4,
        { rim: 15, lobes: 5, cup: -0.12, kind: Kind.leaf },
      )
    }
    // Spire. Buds crowd the top, open flowers sit below them.
    const buds = 17
    for (let i = 0; i < buds; i++) {
      if (w.coarse > 1 && i % (w.coarse > 9 ? 6 : 2)) continue
      const t = 0.42 + (0.58 * i) / buds
      const { p } = along(path, t)
      const b = i * 2.1 + a + w.jit(0.5)
      const out = V(Math.cos(b), 0.35, Math.sin(b)).normalize()
      const at = p.clone().addScaledVector(out, 0.02 + 0.014 * (1 - t))
      if (t < 0.88 && w.rnd() < 0.24) {
        const c = 0.8 + 0.2 * w.rnd()
        w.floret(at, out, 0.027 + 0.012 * w.rnd(), [c, c, 0.9 * c], 1, 0.8, 0.94)
      } else {
        w.oval(
          at,
          V(out.x * 0.5, 1, out.z * 0.5).normalize(),
          out,
          0.034,
          0.024,
          mix(dull, pale, 0.5 + 0.5 * w.rnd()),
          1,
          0.8,
        )
        w.oval(
          at,
          V(out.x, 0.2, out.z).normalize(),
          up,
          0.075 * (1.2 - t),
          0.034,
          mix(dull, pale, w.rnd()),
          1,
          0.8,
        )
      }
    }
  }
}

// Nasturtiums: parasol leaves at every height on thin stalks, with open
// flowers among them. The ragged ribbon in A45593S.
function nasturtium(w: Weave) {
  const mid: Rgb = [0.15, 0.23, 0.08],
    pale: Rgb = [0.37, 0.43, 0.2]
  for (let i = 0; i < 46; i++) {
    const keep = w.keep()
    const a = i * 2.39996,
      r = 0.21 * Math.sqrt((i + 0.5) / 46) * (0.85 + 0.3 * w.rnd())
    const h = (0.09 + 0.17 * w.rnd()) * (1.15 - 1.6 * r)
    const at = V(Math.cos(a) * r, h, Math.sin(a) * r)
    if (!keep) continue
    if (w.coarse === 1)
      w.stem(
        [V(at.x * 0.4, 0, at.z * 0.4), V(at.x * 0.85, h * 0.6, at.z * 0.85), at],
        0.0018,
        0.0014,
        mid,
        0.5,
      )
    const face = V(Math.cos(a) * 0.5 + w.jit(0.4), 1, Math.sin(a) * 0.5 + w.jit(0.4)).normalize()
    w.disc(
      at,
      V(Math.cos(a), 0, Math.sin(a)),
      face,
      0.024 + 0.018 * w.rnd(),
      mix(mid, pale, w.rnd()),
      0.2 + 0.8 * smooth(h / 0.17),
      0.5,
      { rim: 8, cup: 0.12, kind: Kind.leaf },
    )
  }
  const flowers = w.coarse > 9 ? 3 : w.coarse > 1 ? 8 : 16
  for (let i = 0; i < flowers; i++) {
    const a = i * 2.39996 + 1,
      r = 0.2 * Math.sqrt((i + 0.5) / flowers)
    const h = (0.2 + 0.07 * w.rnd()) * (1.12 - 1.4 * r)
    const c = 0.75 + 0.25 * w.rnd()
    // Some are yellow whatever the plant's own colour.
    const hue: Rgb = i % 3 ? [c, c, c] : [c, c * 1.0, c]
    w.floret(
      V(Math.cos(a) * r, h, Math.sin(a) * r),
      V(Math.cos(a) * 0.55 + w.jit(0.4), 0.85, Math.sin(a) * 0.55 + w.jit(0.4)).normalize(),
      0.022 + 0.008 * w.rnd(),
      hue,
      1,
      0.6,
      0.78,
    )
  }
}

// A young false cypress in a box: open tiers of flat sprays that turn up at
// the end, with the stem showing between them. A47096S, beside the door.
function cypress(w: Weave) {
  const deep: Rgb = [0.03, 0.062, 0.026],
    fresh: Rgb = [0.105, 0.155, 0.06]
  const H = 2
  w.stem(shoot(w, V(0, 0, 0), up, H, 8, 0.03, 0), 0.02, 0.004, [0.1, 0.075, 0.05], 0.7, 0.2)
  const branches = 118
  for (let k = 0; k < branches; k++) {
    const t = (k + 0.7 * w.rnd()) / branches
    const y = 0.22 + t * (H - 0.26)
    const a = k * 2.39996 + w.jit(0.4)
    const reach = (0.72 * Math.pow(1 - t, 0.85) + 0.06) * (0.45 + 0.7 * w.rnd())
    const path = shoot(
      w,
      V(0, y, 0),
      V(Math.cos(a), 0.12 + 0.6 * t + w.jit(0.25), Math.sin(a)),
      reach,
      4,
      0.16,
      -0.07,
    )
    w.stem(path, 0.005, 0.0015, [0.09, 0.075, 0.045], 0.5, 0.3)
    const side = V(-Math.sin(a), 0, Math.cos(a))
    const sprigs = Math.round(8 + 34 * reach)
    for (let i = 0; i < sprigs; i++) {
      const s = 0.12 + (0.88 * (i + w.rnd())) / sprigs
      const { p, d } = along(path, s)
      const hand = i % 2 ? 1 : -1
      const dir = d
        .clone()
        .addScaledVector(side, hand * (0.9 - 0.5 * s))
        .add(V(w.jit(0.2), w.jit(0.25), w.jit(0.2)))
        .normalize()
      const l = (0.07 + 0.08 * w.rnd()) * (1.1 - 0.35 * s)
      const c = mix(deep, fresh, 0.15 + 0.6 * s * w.rnd() + 0.25 * w.rnd())
      const access = 0.2 + 0.8 * smooth(s * 0.95 + 0.25 * t)
      // Each sprig is a feather of a few scale-leaved blades.
      for (const [f, q] of [
        [0, 1],
        [0.55, 0.72],
        [-0.55, 0.72],
      ]) {
        if (!w.keep()) continue
        const blade = dir.clone().addScaledVector(side, f).normalize()
        w.oval(
          p.clone().addScaledVector(dir, 0.2 * l * (1 - q)),
          blade,
          V(w.jit(0.5), 1, w.jit(0.5)).normalize(),
          l * q,
          0.024,
          c,
          access,
          0.4 * s,
        )
      }
    }
  }
}

// A young spruce with weeping boughs, 6 m high and 3.8 m across, from
// A45712S and A46150S. Boughs leave the trunk in loose whorls, sag under
// their own weight and lift at the ends. Twigs hang from them in curtains, so
// the crown is a stack of dark shelves with daylight between, not a cone.
function spruce(w: Weave) {
  const deep: Rgb = [0.05, 0.072, 0.046],
    fresh: Rgb = [0.2, 0.245, 0.15]
  const bark: Rgb = [0.1, 0.075, 0.052]
  const H = 6
  const trunk = shoot(w, V(0, 0, 0), up, H, 9, 0.022, 0)
  w.stem(trunk, 0.075, 0.008, bark, 0.5, 0.15)
  let y = 0.42,
    k = 0
  while (y < H - 0.3) {
    const t = y / H
    const arms = t > 0.8 ? 4 : 5
    // Some years were better than others.
    const year = 0.78 + 0.34 * w.rnd()
    for (let i = 0; i < arms; i++) {
      const a = (i * 6.283) / arms + k * 1.1 + w.jit(0.42)
      const reach = (2.15 * Math.pow(1 - t, 1.05) + 0.13) * year * (0.72 + 0.42 * w.rnd())
      const root = along(trunk, t).p.add(V(0, w.jit(0.09), 0))
      const out = V(Math.cos(a), 0, Math.sin(a)),
        side = V(-out.z, 0, out.x)
      const sag = (0.42 - 0.6 * t) * reach
      const bend = w.jit(0.16) * reach
      const bough = (u: number) =>
        root
          .clone()
          .addScaledVector(out, reach * u)
          .addScaledVector(side, bend * u * u)
          .add(V(0, (t > 0.6 ? 0.3 * reach * u : 0.06 * u) - sag * Math.sin(2.35 * u) * u ** 0.6, 0))
      const path = [0, 0.25, 0.5, 0.75, 1].map(bough)
      w.stem(path, 0.006 + 0.009 * reach, 0.0025, bark, 0.42, 0.35)
      const twigs = Math.round(7 + 15 * reach)
      for (let j = 0; j < twigs; j++) {
        const u = 0.14 + (0.86 * (j + w.rnd())) / twigs
        const hand = j % 2 ? 1 : -1
        const at = bough(u)
        const l =
          (0.13 + 0.3 * reach * Math.sin(Math.PI * Math.min(0.96, 0.22 + 0.72 * u))) *
          (0.65 + 0.6 * w.rnd())
        const dir = out
          .clone()
          .multiplyScalar(0.62 + 0.4 * u)
          .addScaledVector(side, hand * (1.05 - 0.55 * u))
          .add(V(0, -0.2 - 0.5 * w.rnd() * (1 - 0.7 * t), 0))
          .normalize()
        const droop = 0.35 + 0.5 * w.rnd()
        const n = Math.round(6 + 26 * l)
        for (let q = 0; q < n; q++) {
          if (!w.keep()) continue
          const s = (q + w.rnd()) / n
          const p = at
            .clone()
            .addScaledVector(dir, l * s)
            .add(V(0, -droop * l * s * s, 0))
          const flat = V(-dir.z, 0, dir.x)
          const point = dir
            .clone()
            .addScaledVector(flat, (q % 2 ? 1 : -1) * (0.75 - 0.4 * s))
            .add(V(0, -0.25 - 0.55 * droop * s + w.jit(0.22), 0))
            .normalize()
          // Out at the end of a bough and up in the crown there is light.
          const access = 0.16 + 0.84 * smooth(1.05 * u * (0.55 + 0.45 * s) + 0.35 * t - 0.12)
          const c = mix(deep, fresh, 0.6 * w.rnd() * u + 0.4 * s * u)
          w.oval(
            p,
            point,
            V(w.jit(0.55), 1, w.jit(0.55)).normalize(),
            0.075 + 0.05 * w.rnd(),
            0.027,
            c,
            access,
            0.25 + 0.5 * u,
          )
        }
      }
    }
    y += 0.3 + 0.14 * w.rnd()
    k++
  }
}

// A stool of bamboo, 3.1 m high: canes that rise straight and nod at the top
// under fans of narrow leaves, as along the paling in A45712S.
function bamboo(w: Weave) {
  const old: Rgb = [0.1, 0.13, 0.05],
    young: Rgb = [0.27, 0.32, 0.13]
  const canes = 13
  for (let k = 0; k < canes; k++) {
    const a = k * 2.39996 + w.jit(0.5),
      r = 0.34 * Math.sqrt((k + 0.5) / canes)
    const tall = 3.1 * (0.6 + 0.42 * w.rnd())
    const lean = 0.05 + 0.17 * w.rnd()
    const from = V(Math.cos(a) * r, 0, Math.sin(a) * r)
    const nod = 0.13 + 0.2 * w.rnd()
    const cane = (t: number) =>
      from
        .clone()
        .add(
          V(
            Math.cos(a) * tall * (lean * t + nod * t ** 4),
            tall * (t - 0.13 * t ** 5),
            Math.sin(a) * tall * (lean * t + nod * t ** 4),
          ),
        )
    w.stem([0, 0.35, 0.65, 0.85, 1].map(cane), 0.0085, 0.0025, [0.3, 0.31, 0.13], 0.6, 0.4)
    const nodes = 21
    for (let i = 0; i < nodes; i++) {
      const t = 0.16 + (0.84 * (i + 0.6 * w.rnd())) / nodes
      const p = cane(t)
      const b = i * 2.6 + a + w.jit(0.7)
      const l =
        (0.16 + 0.32 * Math.sin(Math.PI * Math.min(0.95, 0.15 + t * 0.8))) * (0.6 + 0.7 * w.rnd())
      const end = p.clone().add(V(Math.cos(b) * l, 0.35 * l, Math.sin(b) * l))
      if (w.coarse < 3)
        w.stem(
          [
            p,
            p
              .clone()
              .lerp(end, 0.55)
              .add(V(0, 0.05 * l, 0)),
            end,
          ],
          0.002,
          0.0009,
          [0.22, 0.25, 0.1],
          0.6,
          0.5,
        )
      const fans = 13
      for (let j = 0; j < fans; j++) {
        if (!w.keep()) continue
        const s = 0.25 + (0.75 * (j + w.rnd())) / fans
        const at = p
          .clone()
          .lerp(end, s)
          .add(V(w.jit(0.02), w.jit(0.02), w.jit(0.02)))
        const c = b + (j % 2 ? 1 : -1) * (0.35 + 0.8 * w.rnd())
        // Leaves hang from the tip of the twig.
        const point = V(Math.cos(c), -0.25 - 0.75 * w.rnd(), Math.sin(c)).normalize()
        const rim = Math.hypot(at.x, at.z) / 0.75
        const access = 0.15 + 0.85 * smooth(0.5 * t + 0.6 * rim)
        w.oval(
          at,
          point,
          V(w.jit(0.6), 1, w.jit(0.6)).normalize(),
          0.095 + 0.06 * w.rnd(),
          0.019,
          mix(old, young, w.rnd() * 0.75 + 0.25 * t),
          access,
          0.4 + 0.5 * t,
        )
      }
    }
  }
}

// A tile of clipped box, 34 cm across, lying in the plane of the cut. Tiles
// are turned to face out from the hedge. Shoots have grown out unevenly since
// the shears passed.
function box(w: Weave) {
  const dark: Rgb = [0.045, 0.075, 0.025],
    fresh: Rgb = [0.23, 0.29, 0.1]
  const shoots = 34
  for (let i = 0; i < shoots; i++) {
    const a = i * 2.39996,
      r = 0.18 * Math.sqrt((i + 0.5) / shoots)
    const x = Math.cos(a) * r + w.jit(0.015),
      z = Math.sin(a) * r + w.jit(0.015)
    const stray = w.rnd() < 0.1 ? 0.035 : 0
    const tall = 0.045 + 0.03 * w.rnd() + stray
    const dir = V(w.jit(0.5), 1, w.jit(0.5)).normalize()
    const young = w.rnd()
    for (let j = 0; j < 9; j++) {
      if (!w.keep()) continue
      const t = (j + w.rnd()) / 9
      const b = j * 2.4 + i
      const out = V(Math.cos(b), 0.5 + 0.6 * t, Math.sin(b)).normalize()
      const at = V(x, -0.03, z).addScaledVector(dir, (tall + 0.03) * t)
      w.oval(
        at,
        out,
        V(w.jit(0.5) - 0.4 * Math.cos(b), 1, w.jit(0.5) - 0.4 * Math.sin(b)).normalize(),
        0.0235 + 0.008 * w.rnd(),
        0.014,
        mix(dark, fresh, 0.55 * t * young + 0.45 * w.rnd() * t),
        0.2 + 0.8 * t,
        0.12 * t,
      )
    }
  }
}
// A tile of yew or thuja, 40 cm across: short feathery sprays, all rising.
function yew(w: Weave) {
  const deep: Rgb = [0.024, 0.048, 0.022],
    fresh: Rgb = [0.11, 0.155, 0.055]
  const sprays = 17
  for (let i = 0; i < sprays; i++) {
    const a = i * 2.39996,
      r = 0.2 * Math.sqrt((i + 0.5) / sprays)
    const from = V(Math.cos(a) * r, -0.05, Math.sin(a) * r)
    const dir = V(w.jit(0.6), 1, w.jit(0.6)).normalize()
    const l = 0.1 + 0.09 * w.rnd()
    const side = V(dir.z, 0.3, -dir.x).cross(dir).normalize().applyAxisAngle(dir, w.jit(3))
    for (let j = 0; j < 13; j++) {
      if (!w.keep()) continue
      const t = (j + 0.6 * w.rnd()) / 13
      const out = dir
        .clone()
        .addScaledVector(side, (j % 2 ? 1 : -1) * (1 - 0.5 * t))
        .normalize()
      w.oval(
        from.clone().addScaledVector(dir, l * t),
        out,
        V(w.jit(0.6), 1, w.jit(0.6)).normalize(),
        0.052 * (1.2 - 0.5 * t),
        0.0125,
        mix(deep, fresh, t * (0.35 + 0.6 * w.rnd())),
        0.15 + 0.85 * t,
        0.25 * t,
      )
    }
  }
}
// Ivy or creeper on a wall that faces +z: leaves overlap like tiles, hang
// from their stalks and leave gaps. 60 cm high.
function ivy(w: Weave) {
  const dark: Rgb = [0.045, 0.08, 0.03],
    fresh: Rgb = [0.17, 0.225, 0.095]
  for (let k = 0; k < 4; k++) {
    const path = shoot(w, V(w.jit(0.16), 0, 0.01), V(w.jit(0.35), 1, 0.02), 0.6, 5, 0.3, 0)
    for (const p of path) p.z = Math.max(0.01, p.z * 0.35)
    if (w.coarse < 3) w.stem(path, 0.004, 0.002, [0.1, 0.08, 0.05], 0.5, 0.05)
    for (let i = 0; i < 15; i++) {
      if (!w.keep()) continue
      const t = (i + w.rnd()) / 15
      const { p } = along(path, t)
      const at = p.clone().add(V(w.jit(0.085), w.jit(0.03), 0.02 + 0.06 * w.rnd()))
      const young = w.rnd()
      w.disc(
        at,
        V(w.jit(0.6), -1, 0.35).normalize(),
        V(w.jit(0.45), 0.45 + w.jit(0.3), 1).normalize(),
        0.024 + 0.019 * w.rnd(),
        mix(dark, fresh, young * young),
        0.4 + 0.6 * smooth((at.z - 0.02) / 0.06),
        0.25,
        { rim: 10, lobes: 5, cup: -0.1, kind: Kind.leaf },
      )
    }
  }
}
// Marguerites: a ferny clump under open white flowers with yellow eyes.
function daisy(w: Weave) {
  const dark: Rgb = [0.07, 0.11, 0.04],
    fresh: Rgb = [0.24, 0.31, 0.13]
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996,
      r = 0.05 + 0.13 * w.rnd()
    const top = V(Math.cos(a) * r, 0.24 + 0.16 * w.rnd(), Math.sin(a) * r)
    const path = [
      V(Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03),
      top
        .clone()
        .multiplyScalar(0.55)
        .add(V(w.jit(0.02), 0.02, w.jit(0.02))),
      top,
    ]
    if (w.coarse < 9) w.stem(path, 0.0025, 0.0014, dark, 0.6, 0.4)
    for (let j = 0; j < 9; j++) {
      if (!w.keep()) continue
      const t = 0.1 + (0.8 * j) / 9,
        b = j * 2.4 + i
      const { p } = along(path, t)
      w.oval(
        p,
        V(Math.cos(b), 0.5, Math.sin(b)).normalize(),
        V(w.jit(0.6), 1, w.jit(0.6)).normalize(),
        0.055,
        0.013,
        mix(dark, fresh, w.rnd()),
        0.2 + 0.8 * smooth(p.y / 0.24),
        0.4,
      )
    }
    if (i % 2 || (w.coarse > 9 && i % 8)) continue
    const face = V(Math.cos(a) * 0.4 + w.jit(0.3), 1, Math.sin(a) * 0.4 + w.jit(0.3)).normalize()
    w.floret(top, face, 0.024, [0.95, 0.94, 0.9], 1, 0.7, 0.86)
    if (w.coarse < 9)
      w.floret(top.clone().addScaledVector(face, 0.007), face, 0.006, [0.8, 0.52, 0.08], 1, 0.7, 0.9)
  }
}

// Grass, on tiles 60 cm square. Every blade has a rank from 0 to 1, and the
// shader lets the blades down one by one as the visitor walks away, last rank
// first, while the others broaden to keep the same cover. A coarser level is
// the same tile without the blades that are down by then, so nothing changes
// when the levels do. The normal carries the side of the blade and its rank.
const swathe = { near: 1, middle: 0.21, far: 0.064 }
const share = (w: Weave) => (w.coarse > 9 ? swathe.far : w.coarse > 1 ? swathe.middle : swathe.near)

// Mown turf. It grows in tufts that lean together, some longer than others,
// with dry blades among the green (A47096S).
function sward(w: Weave) {
  w.low = 1
  const tufts = Array.from({ length: 46 }, () => ({
    x: w.jit(0.3),
    z: w.jit(0.3),
    lean: V(w.jit(0.016), 0, w.jit(0.016)),
    tall: 0.72 + 0.62 * w.rnd() ** 1.6,
    dry: w.rnd(),
  }))
  const shade: Rgb = [0.075, 0.085, 0.03]
  const count = 2100
  for (let i = 0; i < count * share(w); i++) {
    const rank = i / count
    const tuft = tufts[Math.floor(w.rnd() * tufts.length)]
    // A third stands between the tufts.
    const loose = w.rnd() < 0.34
    const reach = 0.075 * Math.sqrt(w.rnd()),
      way = w.rnd() * 6.3
    const inside = (v: number) => Math.min(0.31, Math.max(-0.31, v))
    const at = loose
      ? V(w.jit(0.31), -0.004, w.jit(0.31))
      : V(inside(tuft.x + reach * Math.cos(way)), -0.004, inside(tuft.z + reach * Math.sin(way)))
    const a = w.rnd() * 6.3,
      h = (0.024 + 0.018 * w.rnd() + 0.022 * w.rnd() ** 5) * (loose ? 0.8 : tuft.tall)
    const half = 1.4 * (0.0021 + 0.0013 * w.rnd())
    const side = V(Math.cos(a), 0, Math.sin(a))
    // Many lie over their neighbours, trodden or cut and fallen, and close the
    // turf. Upright blades alone look like a brush.
    const fallen = w.rnd() < 0.42 ? 0.35 + 0.65 * w.rnd() : 0
    const falls = w.rnd() * 6.3
    const tip = at
      .clone()
      .add(V(w.jit(0.017), h * (1 - 0.62 * fallen), w.jit(0.017)))
      .addScaledVector(tuft.lean, loose ? 0 : 1)
      .add(V(Math.cos(falls) * 0.045 * fallen, 0, Math.sin(falls) * 0.045 * fallen))
    const green = mix([0.235, 0.31, 0.135], [0.455, 0.535, 0.265], w.rnd())
    const c =
      w.rnd() < 0.03 + 0.07 * tuft.dry ? mix([0.44, 0.42, 0.22], [0.6, 0.56, 0.33], w.rnd()) : green
    const low = mix(c, shade, 0.22)
    const root = w.blade(at, side, -half, rank, low, 0.45, 0, 0)
    w.blade(at, side, half, rank, low, 0.45, 0, 0)
    w.blade(tip, side, 0, rank, c, 1, 0.1, 1)
    w.index.push(root, root + 1, root + 2)
  }
}

// Uncut grass on the same tiles. Blades arch over in tufts that lean together
// and a few stalks stand above them in seed (A45691).
function rough(w: Weave) {
  w.low = 0.8
  const tufts = Array.from({ length: 30 }, () => ({
    x: w.jit(0.3),
    z: w.jit(0.3),
    way: w.rnd() * 6.3,
    lean: 0.012 + 0.055 * w.rnd(),
    tall: 0.62 + 1.05 * w.rnd() ** 2,
    pale: w.rnd(),
  }))
  const shade: Rgb = [0.03, 0.045, 0.014]
  const blade = (at: T.Vector3, h: number, bend: T.Vector3, half: number, c: Rgb, rank: number) => {
    const a = Math.atan2(bend.x, bend.z) + w.jit(0.9)
    const side = V(Math.cos(a), 0, -Math.sin(a))
    const middle = at.clone().addScaledVector(bend, 0.3)
    middle.y += 0.66 * h
    const tip = at.clone().add(bend)
    tip.y += h
    const low = mix(c, shade, 0.65)
    const v = w.blade(at, side, -half, rank, low, 0.3, 0, 0)
    w.blade(at, side, half, rank, low, 0.3, 0, 0)
    w.blade(middle, side, -0.8 * half, rank, c, 0.8, 0.1, 0.5)
    w.blade(middle, side, 0.8 * half, rank, c, 0.8, 0.1, 0.5)
    w.blade(tip, side, 0, rank, mix(c, [0.5, 0.52, 0.26], 0.3), 1, 0.3, 1)
    w.index.push(v, v + 1, v + 2, v + 2, v + 1, v + 3, v + 2, v + 3, v + 4)
  }
  const inside = (v: number) => Math.min(0.31, Math.max(-0.31, v))
  const count = 1150
  for (let i = 0; i < count * share(w); i++) {
    const tuft = tufts[Math.floor(w.rnd() * tufts.length)]
    const loose = w.rnd() < 0.3
    const reach = 0.085 * Math.sqrt(w.rnd()),
      way = w.rnd() * 6.3
    const at = loose
      ? V(w.jit(0.31), -0.006, w.jit(0.31))
      : V(inside(tuft.x + reach * Math.cos(way)), -0.006, inside(tuft.z + reach * Math.sin(way)))
    const h = (0.045 + 0.045 * w.rnd()) * (loose ? 0.75 : tuft.tall)
    const bend = V(Math.cos(tuft.way), 0, Math.sin(tuft.way))
      .multiplyScalar(loose ? 0.006 : tuft.lean)
      .add(V(w.jit(0.024), 0, w.jit(0.024)))
    const c =
      w.rnd() < 0.05
        ? mix([0.36, 0.34, 0.17], [0.52, 0.48, 0.28], w.rnd())
        : mix([0.085, 0.115, 0.045], [0.36, 0.39, 0.19], 0.45 * w.rnd() + 0.55 * tuft.pale ** 1.5)
    blade(at, h, bend, 0.0017 + 0.0011 * w.rnd(), c, i / count)
  }
  // Seed heads, a loose spindle on a thin stalk.
  if (w.coarse > 1) return
  for (let i = 0; i < 7; i++) {
    const at = V(w.jit(0.3), 0, w.jit(0.3)),
      h = 0.11 + 0.09 * w.rnd()
    const bend = V(w.jit(0.05), 0, w.jit(0.05))
    blade(at, h, bend, 0.0009, [0.36, 0.37, 0.18], 0.4)
    for (let k = 0; k < 7; k++) {
      const t = 0.72 + 0.045 * k
      const seed = at.clone().addScaledVector(bend, t * t)
      seed.y += h * t
      blade(seed, 0.016, V(w.jit(0.012), 0, w.jit(0.012)), 0.0011, [0.42, 0.38, 0.22], 0.4)
    }
  }
}

const olive: Habit = {
  height: 3.7,
  spread: 1.5,
  leaders: 15,
  shoots: 42,
  leaves: 21,
  length: 0.088,
  width: 0.034,
  dark: [0.11, 0.135, 0.07],
  fresh: [0.3, 0.33, 0.19],
  bare: 0.1,
  upright: 0.8,
  depth: 0.45,
}
const species = {
  pelargonium: { grow: (w: Weave) => pelargonium(w), near: 13, coarse: 4.5, forms: 2 },
  leggy: { grow: leggy, near: 14, coarse: 3, forms: 5 },
  // Between flushes, and the fringe that hangs over a rim.
  foliage: { grow: (w: Weave) => pelargonium(w, 1), near: 13, coarse: 4.5, forms: 2 },
  // The pale-leaved carpet of A45549S, seen from the kerb.
  carpet: { grow: (w: Weave) => pelargonium(w, 1, 1), near: 11, coarse: 4.5, forms: 2 },
  daisy: { grow: daisy, near: 11, coarse: 3, forms: 2 },
  box: { grow: box, near: 2.5, coarse: 4.5, forms: 3 },
  yew: { grow: yew, near: 8, coarse: 3, forms: 3 },
  ivy: { grow: ivy, near: 9, coarse: 3.4, forms: 3 },
  olive: { grow: (w: Weave) => shrub(w, olive), near: 13, coarse: 3.4, forms: 2 },
  // The same loose habit with bronze young growth.
  bronze: {
    grow: (w: Weave) =>
      shrub(w, {
        ...olive,
        height: 3.9,
        length: 0.09,
        width: 0.037,
        dark: [0.095, 0.11, 0.055],
        fresh: [0.24, 0.24, 0.12],
        tip: [0.24, 0.17, 0.1],
      }),
    near: 13,
    coarse: 3.4,
    forms: 2,
  },
  // Dark evergreen thicket, laurel or aucuba by its long glossy leaves.
  laurel: {
    grow: (w: Weave) =>
      shrub(w, {
        height: 2.3,
        spread: 0.95,
        leaders: 13,
        shoots: 20,
        leaves: 13,
        length: 0.1,
        width: 0.036,
        dark: [0.03, 0.055, 0.024],
        fresh: [0.11, 0.155, 0.06],
        bare: 0.08,
        upright: 0.85,
      }),
    near: 13,
    coarse: 2.6,
    forms: 2,
  },
  // Small round leaves on wiry shoots that spring out of the mass.
  privet: {
    grow: (w: Weave) =>
      shrub(w, {
        height: 0.92,
        spread: 1.05,
        leaders: 17,
        shoots: 20,
        leaves: 17,
        length: 0.036,
        width: 0.021,
        dark: [0.1, 0.13, 0.06],
        fresh: [0.31, 0.355, 0.17],
        bare: 0.03,
        upright: 0.5,
        sag: 0.04,
      }),
    near: 13,
    coarse: 3.4,
    forms: 2,
  },
  // Low, with orange and white flowers at the foot of the front shaft.
  bedding: {
    grow: (w: Weave) =>
      shrub(w, {
        height: 0.62,
        spread: 0.55,
        leaders: 11,
        shoots: 11,
        leaves: 11,
        length: 0.058,
        width: 0.026,
        dark: [0.06, 0.09, 0.03],
        fresh: [0.2, 0.25, 0.08],
        tip: [0.24, 0.25, 0.1],
        bloom: 0.14,
      }),
    near: 13,
    coarse: 2.6,
    forms: 2,
  },
  // Climbing rose: a few long arching canes, dark leaves in threes and fives,
  // and open flowers near the ends. A45489, along the gallery roofs.
  rose: {
    grow: (w: Weave) =>
      shrub(w, {
        height: 0.85,
        spread: 0.75,
        leaders: 5,
        shoots: 9,
        leaves: 9,
        length: 0.052,
        width: 0.032,
        dark: [0.045, 0.075, 0.03],
        fresh: [0.17, 0.22, 0.09],
        tip: [0.2, 0.17, 0.08],
        bare: 0.15,
        sag: 0.09,
        upright: 0.45,
        bloom: 0.3,
        flower: 0.036,
      }),
    near: 13,
    coarse: 2.6,
    forms: 3,
  },
  hollyhock: { grow: hollyhock, near: 16, coarse: 2, forms: 3 },
  nasturtium: { grow: nasturtium, near: 14, coarse: 3, forms: 3 },
  sward: { grow: sward, near: 4, coarse: 4, forms: 2 },
  rough: { grow: rough, near: 4, coarse: 4, forms: 3 },
  cypress: { grow: cypress, near: 15, coarse: 3, forms: 2 },
  quickset: { grow: quickset, near: 15, coarse: 3, forms: 4 },
  spruce: { grow: spruce, near: 15, coarse: 3, forms: 3 },
  bamboo: { grow: bamboo, near: 13, coarse: 3, forms: 3 },
}
export type Species = keyof typeof species
// Grass is drawn only around the visitor, near and middling.
const grasses = new Set<Species>(['sward', 'rough'])

export type Seedling = {
  x: number
  y: number
  z: number
  size?: number
  height?: number
  turn?: number
  tilt?: T.Vector3
  // Petals only.
  colour?: number
  // Light lost to neighbours, from 0 in the open to 1.
  shade?: number
}
// Seen one by one, so neighbours must differ. Elsewhere a plot repeats one form.
const singles = new Set<Species>([
  'olive',
  'bronze',
  'hollyhock',
  'cypress',
  'rose',
  'leggy',
  'spruce',
  'bamboo',
])
// Too small to be missed in a window or beyond a hundred metres.
const small = new Set<Species>([
  'box',
  'yew',
  'ivy',
  'foliage',
  'carpet',
  'daisy',
  'privet',
  'bedding',
  'nasturtium',
  'rose',
])
const sown: { species: Species; plants: Required<Seedling>[] }[] = []
export const seedlings = (): readonly { species: Species; plants: readonly Required<Seedling>[] }[] =>
  sown

// Place plants in the current group. They are drawn by plantBedding.
export function grow(kind: Species, plants: Seedling[]) {
  if (!plants.length) return
  const place = placement(),
    e = place.elements
  const bearing = Math.atan2(e[8], e[10])
  const p = new T.Vector3()
  sown.push({
    species: kind,
    plants: plants.map(
      ({ x, y, z, size = 1, height = size, turn = 0, tilt = up, colour = 0xffffff, shade = 0 }) => {
        p.set(x, y, z).applyMatrix4(place)
        return {
          x: p.x,
          y: p.y,
          z: p.z,
          size,
          height,
          turn: turn + bearing,
          tilt: tilt.clone().transformDirection(place),
          colour,
          shade,
        }
      },
    ),
  })
}

const rose = [0xf1dfe5, 0xf6eced, 0xeccfd9, 0xf4e6e8, 0xe8c4d0],
  red = [0x9c2b22, 0x8c2220, 0xb04030]
const seeded = (x: number, z: number) =>
  random(
    Math.imul(Math.round(x * 100) ^ 0x5bd1e995, 0x9e3779b1) ^ Math.imul(Math.round(z * 100), 0x85ebca6b),
  )

// A tub heaped with pelargoniums. `y` is the soil and `rim` the lip. They
// stand highest off centre and trail over some stretches of the rim, while
// others leave it bare. A47096S.
export function pelargoniumTub(
  x: number,
  z: number,
  radius: number,
  { y, rim, colours = rose }: { y: number; rim: number; colours?: number[] },
) {
  const r = seeded(x, z)
  const plants: Seedling[] = [],
    fringe: Seedling[] = []
  const n = Math.round(46 * radius * radius)
  const crest = r() * 6.3
  for (let i = 0; i < n; i++) {
    const t = Math.sqrt((i + 0.5) / n),
      a = i * 2.39996 + 0.5 * (r() - 0.5)
    const lean = 0.62 * t ** 3
    const lump = 1 + 0.16 * Math.sin(2 * a + crest) + 0.1 * Math.sin(3 * a - 2 * crest)
    plants.push({
      x: x + Math.cos(a) * radius * 0.92 * t,
      y: y - 0.01,
      z: z + Math.sin(a) * radius * 0.92 * t,
      size: 0.95 + 0.2 * r(),
      height: Math.min(1.34, (1.3 - 0.3 * t * t) * lump * (0.92 + 0.2 * r())),
      turn: r() * 6.3,
      tilt: V(
        Math.cos(a) * lean + 0.16 * (r() - 0.5),
        1,
        Math.sin(a) * lean + 0.16 * (r() - 0.5),
      ).normalize(),
      colour: colours[Math.floor(r() * colours.length)],
      shade: 0.12 * (1 - t),
    })
  }
  const m = Math.round(24 * radius)
  for (let i = 0; i < m; i++) {
    const a = ((i + 0.6 * r()) / m) * 2 * Math.PI
    const hang = 0.5 + 0.5 * Math.sin(2 * a + crest + 1) * Math.sin(3 * a + 0.5) + 0.35 * (r() - 0.5)
    fringe.push({
      x: x + Math.cos(a) * radius * 0.92,
      y: rim - 0.02,
      z: z + Math.sin(a) * radius * 0.92,
      size: 0.72 + 0.22 * r(),
      height: 0.7 + 0.35 * hang,
      turn: r() * 6.3,
      tilt: V(Math.cos(a), 0.72 - 1.05 * hang, Math.sin(a)).normalize(),
      colour: colours[Math.floor(r() * colours.length)],
    })
  }
  // Leafy young shoots close the ground behind the rim.
  const length = Math.round(17 * radius)
  const young: Seedling[] = Array.from({ length }, (_, i) => {
    const a = ((i + r()) / length) * 2 * Math.PI,
      d = radius * (0.68 + 0.2 * r())
    return {
      x: x + Math.cos(a) * d,
      y: y - 0.01,
      z: z + Math.sin(a) * d,
      size: 0.9 + 0.2 * r(),
      height: 0.6 + 0.3 * r(),
      turn: r() * 6.3,
      tilt: V(Math.cos(a) * 0.45, 1, Math.sin(a) * 0.45).normalize(),
      colour: colours[Math.floor(r() * colours.length)],
      shade: 0.15,
    }
  })
  grow('foliage', young)
  // A few plants are always between flushes.
  grow(
    'pelargonium',
    plants.filter((_, i) => (i % 7) % 3),
  )
  grow(
    'foliage',
    plants.filter((_, i) => (i % 7) % 3 === 0),
  )
  grow(
    'pelargonium',
    fringe.filter((_, i) => i % 2 === 0),
  )
  grow(
    'foliage',
    fringe.filter((_, i) => i % 2),
  )
}

// One red pelargonium for each pot of a stand. `y` is the soil in the pot
// and `radius` that of its mouth. The furniture places the pots.
export function pottedPelargoniums(
  pots: { x: number; y: number; z: number; radius: number }[],
  colours = red,
) {
  const plants = pots.map(({ x, y, z, radius }) => {
    const r = seeded(x + 3 * y, z)
    const size = Math.max(0.62, radius * 7.2) * (0.85 + 0.3 * r())
    return {
      x,
      y: y - 0.01,
      z,
      size,
      height: size * (0.9 + 0.3 * r()),
      turn: r() * 6.3,
      tilt: V(0.35 * (r() - 0.5), 1, 0.35 * (r() - 0.5)).normalize(),
      colour: colours[Math.floor(r() * colours.length)],
    }
  })
  grow('pelargonium', plants)
}

// Loose shrubs along a line, unevenly spaced, no two of a height.
export function thicket(
  kind: Species,
  from: [number, number],
  to: [number, number],
  count: number,
  { y = 0, size = 1, depth = 0.4, uneven = 0.3, shade = 0, colours = [0xffffff] as number[] } = {},
) {
  const r = seeded(from[0] + to[0], from[1] + to[1] + count)
  grow(
    kind,
    Array.from({ length: count }, (_, i) => {
      const t = (i + 0.5 + 0.7 * (r() - 0.5)) / count
      const dx = to[0] - from[0],
        dz = to[1] - from[1],
        l = Math.hypot(dx, dz) || 1
      const off = depth * (r() - 0.5)
      const s = size * (1 + uneven * (2 * r() - 1))
      return {
        x: from[0] + dx * t - (dz / l) * off,
        y,
        z: from[1] + dz * t + (dx / l) * off,
        size: s * (0.9 + 0.25 * r()),
        height: s,
        turn: r() * 6.3,
        shade,
        tilt: V(0.18 * (r() - 0.5), 1, 0.18 * (r() - 0.5)).normalize(),
        colour: colours[Math.floor(r() * colours.length)],
      }
    }),
  )
}

// Mown grass is never level. Tufts a hand across stand above thin, dark
// hollows, in the same places at every distance. The pattern repeats every
// eight metres. x is the height from 0 to 1, yz the way the ground falls.
// Pass the ground under one pixel, in metres.
export const tuftLOD = (metres: string) =>
  `#define TUFT_LOD(s) max(0.,log2(${metres}*${tuftPixels}./(s)))\n`
export const tussockGLSL = `
  uniform sampler2D tussocks;
  // Height, the way the ground falls, and how lush the grass is, all from 0 to
  // 1 but the fall. Turned layers of unlike sizes hide the repeat.
  vec4 tussock(vec2 p){
    vec4 a=textureLod(tussocks,p/8.,TUFT_LOD(8.));
    vec4 b=textureLod(tussocks,mat2(.8,.6,-.6,.8)*p/11.3+.37,TUFT_LOD(11.3));
    float wide=textureLod(tussocks,mat2(.6,-.8,.8,.6)*p/67.,TUFT_LOD(67.)).x;
    float broad=textureLod(tussocks,mat2(.28,.96,-.96,.28)*p/211.+.61,TUFT_LOD(211.)).x;
    vec4 t=mix(a,b,smoothstep(.25,.75,wide));
    return vec4(t.x,t.yz-128./255.,.5*wide+.5*broad);
  }
  // The short shoots that close the turf between the blades: how much light
  // each catches, evening out where they are too fine to see.
  const float SHOOTS=.68;
  // Sampled along the slant of the view, or it would blur a few metres away.
  float shoots(vec2 p,vec2 dx,vec2 dy){
    const mat2 turn=mat2(.8,.6,-.6,.8);
    float a=textureGrad(tussocks,p/.62,dx/.62,dy/.62).w;
    float b=textureGrad(tussocks,turn*p/.9+.21,turn*dx/.9,turn*dy/.9).w;
    return .5+.95*smoothstep(.12,.78,.5*max(a,b)+.25*(a+b));
  }
  // The colour plates show greyer, quieter grass than one expects, with blue at
  // 0.8 to 0.9 of green (A47096S, A45691). Go part of the way, since the plates
  // veil colour.
  vec3 muted(vec3 c){ return mix(vec3(dot(c,vec3(.3,.6,.1))),c,vec3(.9,.9,.76)); }
  // Thin, dry places and fresh ones, and shaded hollows.
  vec3 grassTone(vec4 t,float amount){
    return mix(vec3(1.),mix(vec3(1.05,1.01,.9),vec3(.88,.96,.9),t.w)*mix(.9,1.07,t.x),amount);
  }
`
const tuftPixels = 512
let tufts: T.DataTexture | undefined
export function tussocks() {
  if (tufts) return tufts
  const n = tuftPixels
  const noise = (cells: number, seed: number) => {
    const r = random(seed)
    const h = Float32Array.from({ length: cells * cells }, r)
    return (u: number, v: number) => {
      const x = u * cells,
        y = v * cells,
        i = Math.floor(x),
        j = Math.floor(y)
      const s = smooth(x - i),
        t = smooth(y - j)
      const at = (a: number, b: number) => h[((b + cells) % cells) * cells + ((a + cells) % cells)]
      return (
        (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) +
        (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t
      )
    }
  }
  const broad = noise(17, 5),
    tuft = noise(45, 11),
    fine = noise(104, 23)
  // The heaps are broad, so half the pixels do.
  const half = n / 2
  const heaps = new Float32Array(half * half)
  for (let j = 0; j < half; j++)
    for (let i = 0; i < half; i++) {
      // Bend the grid so that its rows never show.
      const u = i / half + 0.006 * Math.sin((2 * Math.PI * 11 * j) / half),
        v = j / half + 0.006 * Math.sin((2 * Math.PI * 9 * i) / half)
      const h = 0.5 * tuft(u, v) + 0.32 * broad(u, v) + 0.18 * fine(u, v)
      heaps[j * half + i] = smooth((h - 0.2) / 0.6)
    }
  const height = new Float32Array(n * n)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const a = i >> 1,
        b = j >> 1,
        c = ((i + 1) >> 1) % half,
        d = ((j + 1) >> 1) % half
      height[j * n + i] =
        (heaps[b * half + a] + heaps[b * half + c] + heaps[d * half + a] + heaps[d * half + c]) / 4
    }
  // Short blades fallen across each other, the last ones on top. Drawn from
  // root to tip, dark at the root. Each is about 2 cm long at the size used.
  const lying = new Float32Array(n * n).fill(0.1)
  const r = random(41)
  for (let k = 0; k < 9600; k++) {
    const [x, y, way, bright] = [r() * n, r() * n, r() * 6.3, 0.35 + 0.65 * r()]
    const long = 16 + 24 * r(),
      bend = (r() - 0.5) * 0.045,
      top = 0.35 + (0.65 * k) / 9600
    for (let t = 0; t < long; t += 0.7) {
      const a = way + bend * t
      const i = Math.round(x + t * Math.cos(a)) & (n - 1),
        j = (Math.round(y + t * Math.sin(a)) & (n - 1)) * n
      const light = top * bright * (0.35 + (0.65 * t) / long)
      lying[j + i] = light
      if (t < 0.6 * long) lying[j + ((i + 1) & (n - 1))] = light
    }
  }
  const data = new Uint8Array(4 * n * n)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const h = height[j * n + i]
      const fall = (a: number, b: number) =>
        128 + 127 * Math.max(-1, Math.min(1, h - height[(b % n) * n + (a % n)]))
      data.set(
        [255 * h, fall(i + n / 128, j), fall(i, j + n / 128), 255 * lying[j * n + i]],
        4 * (j * n + i),
      )
    }
  tufts = new T.DataTexture(data, n, n)
  tufts.wrapS = tufts.wrapT = T.RepeatWrapping
  tufts.magFilter = T.LinearFilter
  tufts.minFilter = T.LinearMipmapLinearFilter
  tufts.generateMipmaps = true
  tufts.anisotropy = 4
  tufts.needsUpdate = true
  return tufts
}

function beddingMaterial(clock: { value: number }) {
  const m = new T.MeshStandardMaterial({ roughness: 0.58, side: T.DoubleSide })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.summerTime = clock
    shader.uniforms.tussocks = { value: tussocks() }
    shader.uniforms.cityPlan = { value: groundPicture.value ?? tussocks() }
    shader.vertexShader =
      `attribute vec4 tone, data; attribute float dim; uniform float summerTime;
       varying vec3 vTone; varying vec3 vPlant; varying vec2 vStrand;\n` +
      '#define TUFT_LOD(s) 0.\nuniform sampler2D cityPlan;\n' +
      tussockGLSL +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>
        vec4 tuft=vec4(.5,0.,0.,.5);
        float stand=1.,broad=1.,away=0.;
        vec2 grove=vec2(.79,1.);
        if(data.w>.5) {
          vec4 root=modelMatrix*instanceMatrix*vec4(position,1.);
          tuft=tussock(root.xz);
          away=distance(cameraPosition,root.xyz);
          // The share of the blades that stands at this distance.
          float cover=away<4. ? pow(min(1.,2.4/away),3.1) : .205*pow(min(1.,9./away),1.25);
          float rank=normal.y, wide=min(15.,pow(cover,-.87));
          // The palace gardens, the only grass that travels, follow the city's
          // ground picture: grass in green, tree shade in red.
          if(dot(abs(modelMatrix[3].xz),vec2(1.))>.5) {
            grove=textureLod(cityPlan,(root.xz+vec2(1950.,1650.))/vec2(3900.,3000.),0.).rg;
            cover=cover*smoothstep(.5,.72,grove.g+.18*(tuft.x-.5))-.004;
            // Below the trees it grows thin and long in turn (A47191S).
            cover*=mix(1.,mix(.45,1.,smoothstep(.3,.55,tuft.w)),smoothstep(.85,.5,grove.r));
          }
          stand=cover>0. ? 1.-smoothstep(.78*cover,cover,rank) : 0.;
          // At the far end they sink in no order, into the turf.
          float last=29.+11.*fract(rank*618.034);
          stand*=1.-smoothstep(last-7.,last,away);
          broad=stand*wide;
          // Tufts are lit as rounded heaps.
          objectNormal=normalize(vec3(0.,1.,0.)+vec3(tuft.y,0.,tuft.z)*mat3(instanceMatrix)*1.2);
        }`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
        vStrand=vec2(0.,1.);
        vPlant=vec3(data.x*(1.-.8*dim),floor(data.z*3.+.5),tone.w);
        vTone=tone.rgb*tone.rgb;
        if(data.w>.5) {
          float mown=step(.9,data.w);
          // The two sides of a blade follow each other in the buffer.
          vStrand=vec2(length(normal.xz)>.5?float(gl_VertexID%2)*2.-1.:0.,broad);
          transformed.xz+=normal.xz*.0038*(broad-1.)*(1.-tone.w);
          transformed.y*=mix(mix(.8,1.35,tuft.x),mix(.74,1.5,tuft.x),mown)*mix(.8,1.2,tuft.w)*mix(mix(.6,1.5,smoothstep(.3,.7,tuft.w)),1.,smoothstep(.5,.85,grove.r))*stand;
          transformed.y-=.012*(1.-stand);
          transformed.xz+=.03*tone.w*tuft.yz;
          // Roots and hollows see little sky.
          vPlant.x*=mix(1.,mix(.85,1.,tuft.x)*mix(.78,1.,tone.w),mix(.4,1.,mown));
          // One blade is only a glint at a distance. Close in on the mean.
          vec3 mean=mix(vec3(.17,.2,.09),vec3(.33,.385,.17),mown)*mix(.72,1.08,tone.w);
          vTone=mix(vTone,mean,.75*smoothstep(5.,26.,away));
          vTone*=mix(.34,1.12,grove.r);
          vTone=muted(vTone*grassTone(tuft,mix(.5,1.,mown)));
        }
        if(vPlant.y>2.5) vTone*=instanceColor;
        else if(data.w<.5) {
          // Plants differ in vigour.
          float vigour=fract(dot(instanceMatrix[3].xz,vec2(3.71,7.13)));
          vTone*=vec3(.86+.3*vigour,.9+.2*vigour,.92+.12*vigour);
        }
        if(summerTime>0.){
          vec3 world=(instanceMatrix*vec4(transformed,1.)).xyz;
          float phase=dot(world.xz,vec2(.16,-.07))+.74*summerTime;
          float gust=.16+.84*smoothstep(.35,1.45,sin(phase)+.52*sin(phase*1.43+world.z*.08));
          float own=world.x*9.+world.z*7.;
          vec3 drift=smoothstep(0.,.7,summerTime)*data.y*gust*(vec3(-.93,.12,.36)*(.02+.01*sin(phase*2.7+own))
            +.004*vec3(sin(5.1*summerTime+own),cos(4.3*summerTime+own*1.7),sin(4.7*summerTime+own*1.3)));
          mat3 place=mat3(instanceMatrix);
          transformed+=(drift*place)/vec3(dot(place[0],place[0]),dot(place[1],place[1]),dot(place[2],place[2]));
        }`,
        )
        .replace('#include <color_vertex>', '')
    shader.fragmentShader =
      'varying vec3 vTone; varying vec3 vPlant; varying vec2 vStrand;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
          float petal=step(2.5,vPlant.y), blade=1.-step(1.5,vPlant.y);
          // Thin blades overshoot between samples, which showed as white sparks.
          vec3 tissue=clamp(vTone,0.,1.);
          // The horseshoe of a zonal leaf, a paler rim and heart.
          float zone=smoothstep(.34,.5,vPlant.z)*(1.-smoothstep(.62,.8,vPlant.z));
          if(abs(vPlant.y-1.)<.5) tissue*=1.-.34*zone;
          tissue*=1.+blade*(.16*vPlant.z-.08);
          // Far off one broad blade stands for several. Draw them side by side,
          // each with a tip of its own and shade between.
          if(vStrand.y>1.4) {
            float many=clamp(floor(vStrand.y+.5),2.,5.), at=(vStrand.x*.5+.5)*many;
            float own=fract(sin(floor(at)*12.99+floor(vStrand.y*9.))*43.7);
            float edge=1.-abs(fract(at)*2.-1.), thin=fwidth(at)*2.;
            float drawn=smoothstep(-thin,thin,edge-.25-.55*vPlant.z*own);
            tissue*=mix(.5,1.12,mix(drawn,.62,smoothstep(.5,1.6,thin)))*mix(.86,1.14,own);
          }
          // Undersides are paler and duller.
          if(!gl_FrontFacing) tissue=mix(tissue,tissue*vec3(1.2,1.15,1.35)+.012,blade);
          diffuseColor.rgb=tissue;`,
        )
        .replace('#include <color_fragment>', '')
        // Blades and stalks are too thin to have a dark side.
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\n if(abs(vPlant.y-2.)<.5) normal*=faceDirection;',
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          float open=clamp(vPlant.x,0.,1.);
          #if NUM_DIR_LIGHTS > 0
            float beam=mix(.12,1.,smoothstep(.1,.62,open));
            float facing=dot(normal,directLight.direction);
            float glow=pow(max(0.,-dot(geometryViewDir,directLight.direction)),3.);
            vec3 passing=mix(diffuseColor.rgb*vec3(1.08,1.2,.6),diffuseColor.rgb*.75,petal);
            reflectedLight.directDiffuse*=beam;
            float stalk=step(1.5,vPlant.y)*(1.-petal);
            reflectedLight.directSpecular*=beam*(1.-.7*petal)*mix(.7,.22,stalk);
            reflectedLight.directDiffuse+=(1.-stalk)*passing*RECIPROCAL_PI*directLight.color*beam*(max(0.,-facing)*.9+.12+glow);
          #endif
          float turf=step(1.5,vPlant.y)*(1.-petal);
          float sky=mix(.09,1.,open*open);
          reflectedLight.indirectDiffuse*=mix(sky*mix(vec3(.88,1.05,.7),vec3(1.),open),vec3(1.36,1.2,.96),turf);
          reflectedLight.indirectSpecular*=mix(sky*sky*.5,.06,turf);`,
        )
        // The bounced light of the site replaces the ambient light above, so
        // the shade between blades of grass has to come after it.
        .replace(
          '#include <aomap_fragment>',
          `#include <aomap_fragment>
          reflectedLight.indirectDiffuse*=mix(1.,mix(.3,1.,open*open),turf);`,
        )
  }
  m.customProgramCacheKey = () => 'bedding'
  return m
}

// Leaf by leaf, then a few larger leaves for each group, then two sketches.
const shapes = new Map<string, T.BufferGeometry>()
function shape(kind: Species, form: number, level: number) {
  const key = kind + form + level
  if (!shapes.has(key)) {
    const { coarse } = species[kind]
    const w = new Weave(
      form * 7919 + kind.length * 131 + 17,
      [1, coarse, Math.max(10, 4 * coarse), Math.max(24, 9 * coarse)][level],
    )
    species[kind].grow(w)
    shapes.set(key, w.geometry('Bedding · ' + kind))
  }
  return shapes.get(key)!
}
// Every plant the grounds can ask for, for the workshop to grow ahead.
export const nursery = (Object.keys(species) as Species[]).flatMap((kind) =>
  Array.from({ length: species[kind].forms }, (_, form) =>
    (grasses.has(kind) ? [0, 1, 2] : [0, 1, 2, 3]).map((level) => ({ kind, form, level })),
  ).flat(),
)
export const raisePlants = () => nursery.map(({ kind, form, level }) => shape(kind, form, level))
export const keepPlants = (grown: T.BufferGeometry[]) =>
  nursery.forEach(({ kind, form, level }, i) => shapes.set(kind + form + level, grown[i]))

// Draw everything sown so far. Returns the per-frame choice of detail.
export function plantBedding(scene: T.Scene, clock: { value: number }) {
  const material = beddingMaterial(clock)
  const plots = new Map<string, { kind: Species; form: number; plants: Required<Seedling>[] }>()
  let count = 0
  for (const { species: kind, plants } of sown)
    for (const p of plants) {
      // Turf comes and goes with the visitor, so its plots are smaller.
      const wide = kind === 'box' ? 3.5 : grasses.has(kind) ? 6 : 11
      const form =
        (singles.has(kind) ? count++ : Math.abs(Math.floor(p.x / wide) + 2 * Math.floor(p.z / wide))) %
        species[kind].forms
      const key = [kind, form, Math.floor(p.x / wide), Math.floor(p.z / wide)].join()
      const plot = plots.get(key)
      if (plot) plot.plants.push(p)
      else plots.set(key, { kind, form, plants: [p] })
    }
  sown.length = 0
  const drawn: { levels: T.InstancedMesh[]; swap: number; end: number }[] = []
  const matrix = new T.Matrix4(),
    turn = new T.Quaternion(),
    lean = new T.Quaternion(),
    at = V(0, 0, 0),
    size = V(0, 0, 0),
    colour = new T.Color()
  const raise = (kind: Species, form: number, plants: Required<Seedling>[]) => {
    // Instances carry their own light, so each plot has its own shell
    // around the shared buffers.
    const levels = (grasses.has(kind) ? [0, 1, 2] : [0, 1, 2, 3]).map((level) => {
      const g = new T.BufferGeometry(),
        whole = shape(kind, form, level)
      g.boundingSphere = whole.boundingSphere
      for (const [k, a] of Object.entries(whole.attributes)) g.setAttribute(k, a)
      g.setIndex(whole.index)
      return new T.InstancedMesh(g, material, plants.length)
    })
    const [near] = levels
    const dim = new T.InstancedBufferAttribute(new Uint8Array(plants.map((p) => 255 * p.shade)), 1, true)
    plants.forEach((p, i) => {
      turn.setFromAxisAngle(up, p.turn).premultiply(lean.setFromUnitVectors(up, p.tilt))
      near.setMatrixAt(
        i,
        matrix.compose(at.set(p.x, p.y, p.z), turn, size.set(p.size, p.height, p.size)),
      )
      near.setColorAt(i, colour.setHex(p.colour))
    })
    near.computeBoundingSphere()
    near.boundingSphere!.radius += 0.05
    for (const [i, mesh] of levels.entries()) {
      mesh.instanceMatrix = near.instanceMatrix
      mesh.instanceColor = near.instanceColor
      mesh.boundingSphere = near.boundingSphere
      mesh.geometry.setAttribute('dim', dim)
      mesh.receiveShadow = true
      mesh.userData.customFinish = true
      // The offline bakes see the coarse level alone. Frames choose their own.
      mesh.visible = i === levels.length - 1
      mesh.layers.set(closeCity)
      mesh.name = 'Bedding · ' + kind + ['', ' · middle', ' · distant', ' · far'][i]
    }
    return levels
  }
  for (const { kind, form, plants } of plots.values()) {
    const levels = raise(kind, form, plants)
    scene.add(...levels)
    // The sun and the mirrors only need the lightest plant.
    if (levels[3]) {
      // Clipped tiles lie on a core that already casts.
      levels[2].castShadow = kind !== 'box' && kind !== 'yew'
      if (!small.has(kind)) levels[3].layers.enable(reflectedCity)
      levels[2].layers.enable(lampShadow)
    }
    drawn.push({ levels, swap: species[kind].near, end: small.has(kind) ? 120 : 180 })
  }
  // By these distances the shader has let down the blades a level lacks.
  const grassLevel = (distance: number) => (distance < 4 ? 0 : distance < 23 ? 1 : distance < 40 ? 2 : 3)
  const tiles = 11
  const roam = meadow(
    scene,
    raise(
      'sward',
      0,
      Array.from({ length: tiles * tiles }, (_, k) => ({
        x: ((k % tiles) + 0.5) * (cell / tiles),
        y: 0,
        z: (Math.floor(k / tiles) + 0.5) * (cell / tiles),
        size: 0.94,
        height: 1.25,
        turn: ((k * 7) % 4) * (Math.PI / 2),
        tilt: up,
        colour: 0xffffff,
        shade: 0.15,
      })),
    ),
    grassLevel,
  )
  return (eye: T.Vector3) => {
    roam(eye)
    for (const { levels, swap, end } of drawn) {
      const { center, radius } = levels[0].boundingSphere!
      const distance = eye.distanceTo(center) - radius
      if (!levels[3]) {
        const level = grassLevel(distance)
        for (const [i, mesh] of levels.entries()) mesh.visible = i === level
        continue
      }
      const level = distance < swap ? 0 : distance < 24 ? 1 : distance < 50 ? 2 : 3
      levels[0].visible = level === 0
      levels[1].visible = level === 1
      // The sketches also serve the sun and the mirrors.
      for (const i of [2, 3]) {
        levels[i].visible = distance < end
        if (level === i) levels[i].layers.enable(closeCity)
        else levels[i].layers.disable(closeCity)
      }
    }
  }
}
