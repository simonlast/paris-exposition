import * as T from 'three'

export type V = T.Vector3
export const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
export const up = V(0, 1, 0)
export type Rgb = readonly [number, number, number]
export const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]

export function random(seed: number) {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// What a surface is, for shading: how it takes the sun and which parts of
// the pattern it carries. A leaf has one midrib and side veins, a palmate or
// zoned one has veins that fan out from its stalk.
export const Kind = { leaf: 0, zoned: 1, stem: 2, petal: 3, turf: 4, palmate: 5 }
// Where a vertex lies on its own leaf or petal, from -1 to 1. Leaves with one
// midrib and petals run from -1 to 1 along y, fans have their heart at 0.
export type Mark = readonly [across: number, along: number]

export class Weave {
  position: number[] = []
  normal: number[] = []
  tone: number[] = []
  // Sky access, swing and kind. The fourth number, with the fourth of tone,
  // is the place on the leaf. Turf keeps there how far it sinks.
  data: number[] = []
  // Set for turf, which sinks into the ground with distance. 1 is mown, and
  // long grass, which already has its own swells, is 0.8.
  low = 0
  index: number[] = []
  rnd: () => number
  // `coarse` draws one leaf for several, larger. Sizes grow to match.
  coarse: number
  // For plants within arm's reach: scalloped leaves and separate petals.
  fine: boolean
  // For plants a few steps off: every petal and leaf in its place, but flat.
  plain = false
  // Thin stalks keep their bends until a level thins the plant out.
  limp = false
  // A few long runners keep every bend where they are seen close.
  supple = false
  seed: number
  // Where each vertex's own leaf is rooted, and the rank of that leaf from 0 to
  // 1, for plants that lose their leaves one by one with distance. Stalks have
  // rank 0. Below 0 a part keeps its size at any distance.
  steady = false
  // Each leaf as a disc of its area, with its first vertex.
  discs: { c: V; n: V; r2: number; swing: number; first: number }[] = []
  // Needles or scales, which are drawn as sprigs up close.
  needled = false
  // Metres of bare stalk between the twig and the foot of the next leaf.
  stalk = 0
  seat: number[] = []
  root: V = V(0, 0, 0)
  rank = -1
  constructor(seed: number, coarse: number, fine = false) {
    this.rnd = random(seed)
    this.seed = seed
    this.coarse = coarse
    this.fine = fine
  }
  // Start a part of the plant afresh, so that every level of detail puts it
  // in the same place and a lighter plant is a thinned copy, not another one.
  // Returns the rank of the part: a level keeps those below 1 / coarse.
  part(...key: number[]) {
    let h = this.seed
    for (const k of key) h = Math.imul(h ^ (k + 0x9e3779b9), 0x85ebca6b) ^ (h >>> 13)
    this.rnd = random(h)
    return this.rnd() * this.coarse
  }
  jit(d: number) {
    return (this.rnd() - 0.5) * 2 * d
  }
  // Whether to draw the next leaf. Steady plants go through the motions for
  // every leaf, so that whatever comes later falls in the same place.
  keep() {
    if (!this.steady) return this.rnd() * this.coarse < 1
    this.rank = this.rnd()
    return true
  }
  get missing() {
    return this.steady && this.rank * this.coarse >= 1
  }
  get grown() {
    return this.coarse > 1 && !(this.steady && this.rank < 0) ? Math.pow(this.coarse, 0.46) : 1
  }
  vertex(p: V, n: V, c: Rgb, access: number, swing: number, kind: number, mark: Mark | number) {
    this.position.push(p.x, p.y, p.z)
    this.seat.push(this.root.x, this.root.y, this.root.z, this.steady ? this.rank * this.coarse : -1)
    this.normal.push(n.x * 127, n.y * 127, n.z * 127, 0)
    // Square root keeps the dark greens apart in eight bits.
    for (const k of c) this.tone.push(255 * Math.sqrt(Math.min(1, Math.max(0, k))))
    const [x, y] = typeof mark === 'number' ? [mark, 0] : mark
    this.tone.push(127.5 + 127.5 * x)
    this.data.push(
      255 * Math.min(1, access),
      255 * swing,
      32 * (this.low ? Kind.turf : kind),
      this.low ? 255 * this.low : 127.5 + 127.5 * y,
    )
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
  // Leaves shade each other. The sky that reaches a leaf past its neighbours
  // makes the top of a shoot bright and the hollow under it dark.
  hollow(known?: Float32Array) {
    const { discs } = this
    const n = discs.length
    const open = known?.length === n ? known : n < 40 ? new Float32Array(n).fill(1) : this.openness()
    let sum = 0,
      moving = 0
    for (let i = 0; i < n; i++) if (discs[i].swing) ((sum += open[i]), moving++)
    // The plant as a whole keeps its light.
    for (const [i, { first, swing }] of discs.entries()) {
      if (!swing) continue
      const gain = 0.35 + (0.65 * open[i] * moving) / sum
      const last = discs[i + 1]?.first ?? this.position.length / 3
      // Wood and flowers drawn after a leaf have roots of their own.
      const same = (v: number) =>
        [0, 1, 3].every((k) => this.seat[4 * v + k] === this.seat[4 * first + k])
      for (let v = first; v < last && same(v); v++)
        this.data[4 * v] = Math.min(255, this.data[4 * v] * gain)
    }
    return open
  }
  private openness() {
    const { discs } = this
    const n = discs.length,
      wide = 0.08,
      reach = 0.45
    const flat = new Float32Array(7 * n)
    const low = [Infinity, Infinity, Infinity],
      high = [-Infinity, -Infinity, -Infinity]
    discs.forEach(({ c, n: up, r2 }, i) => {
      flat.set([c.x, c.y, c.z, up.x, up.y, up.z, r2], 7 * i)
      const r = Math.sqrt(r2)
      for (const [k, v] of [c.x, c.y, c.z].entries()) {
        low[k] = Math.min(low[k], v - r)
        high[k] = Math.max(high[k], v + r)
      }
    })
    // Every cell lists the leaves that reach into it, one list after another.
    const [nx, ny, nz] = low.map((v, k) => Math.floor((high[k] - v) / wide) + 1)
    const start = new Int32Array(nx * ny * nz + 1)
    const each = (i: number, visit: (cell: number) => void) => {
      const r = Math.sqrt(flat[7 * i + 6])
      const [x0, y0, z0, x1, y1, z1] = [-r, r].flatMap((e) =>
        low.map((v, k) => Math.floor((flat[7 * i + k] + e - v) / wide)),
      )
      for (let y = Math.max(0, y0); y <= Math.min(ny - 1, y1); y++)
        for (let z = Math.max(0, z0); z <= Math.min(nz - 1, z1); z++)
          for (let x = Math.max(0, x0); x <= Math.min(nx - 1, x1); x++) visit((y * nz + z) * nx + x)
    }
    for (let i = 0; i < n; i++) each(i, (cell) => start[cell + 1]++)
    for (let k = 0; k < start.length - 1; k++) start[k + 1] += start[k]
    const list = new Int32Array(start[start.length - 1]),
      fill = start.slice()
    for (let i = 0; i < n; i++) each(i, (cell) => (list[fill[cell]++] = i))
    const rays = 10
    const met = new Int32Array(n).fill(-1)
    const open = new Float32Array(n).fill(1)
    for (let own = 0; own < n; own++) {
      if (!discs[own].swing) continue
      const [cx, cy, cz] = [flat[7 * own], flat[7 * own + 1], flat[7 * own + 2]]
      let sum = 0
      for (let q = 0; q < rays; q++) {
        const dy = Math.sqrt((q + 0.7) / 10.4),
          level = Math.sqrt(1 - dy * dy),
          dx = level * Math.cos(q * 2.39996),
          dz = level * Math.sin(q * 2.39996)
        const mark = own * rays + q
        let light = 1,
          seen = -1
        for (let t = 0.02; t < reach && light > 0.03; t += 0.05) {
          const x = Math.floor((cx + dx * t - low[0]) / wide),
            y = Math.floor((cy + dy * t - low[1]) / wide),
            z = Math.floor((cz + dz * t - low[2]) / wide)
          if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) break
          const cell = (y * nz + z) * nx + x
          if (cell === seen) continue
          seen = cell
          for (let k = start[cell]; k < start[cell + 1]; k++) {
            const i = list[k]
            if (i === own || met[i] === mark) continue
            const o = 7 * i
            const slope = dx * flat[o + 3] + dy * flat[o + 4] + dz * flat[o + 5]
            if (Math.abs(slope) < 0.02) continue
            const ax = flat[o] - cx,
              ay = flat[o + 1] - cy,
              az = flat[o + 2] - cz
            const s = (ax * flat[o + 3] + ay * flat[o + 4] + az * flat[o + 5]) / slope
            if (s < 0.004 || s > reach) continue
            const u = dx * s - ax,
              v = dy * s - ay,
              w = dz * s - az
            if (u * u + v * v + w * w > flat[o + 6]) continue
            met[i] = mark
            light *= 0.18
          }
        }
        sum += light
      }
      open[own] = sum / rays
    }
    return open
  }
  // A sprig of needles or scales with the area of a simple leaf. Only its frame
  // is stored: the foot, both sides and the tip. sprigs.ts grows the needles.
  sprig(at: V, along: V, side: V, n: V, l: number, w: number, c: Rgb, access: number, swing: number) {
    // Every sprig sways a little, which tells it from what only backs the gaps.
    const put = (p: V) => this.vertex(p, n, c, access, Math.max(swing, 1.01 / 255), Kind.leaf, 0)
    const foot = put(at.clone())
    put(at.clone().addScaledVector(side, -w))
    put(at.clone().addScaledVector(side, w))
    put(
      at
        .clone()
        .addScaledVector(along, l)
        .addScaledVector(n, -0.16 * l),
    )
    this.index.push(foot, foot + 2, foot + 3, foot, foot + 3, foot + 1)
  }
  // The same leaf for someone within reach: a rounded outline on a short stalk,
  // folded along the midrib, bent over towards the tip and never quite flat.
  // Its area is that of the simpler outlines.
  curved(at: V, along: V, side: V, n: V, l: number, w: number, c: Rgb, access: number, swing: number) {
    // Every leaf bends its own way. Its place decides, which leaves the order
    // of the random numbers alone.
    const own = (k: number) => {
      const v = Math.sin(at.x * 917.3 + at.y * 613.7 + at.z * 431.9 + 12.9898 * k) * 43758.5453
      return 2 * (v - Math.floor(v)) - 1
    }
    const bend = 0.22 + 0.2 * own(1),
      fold = 0.36 + 0.24 * own(2),
      sway = 0.09 * own(3),
      twist = 0.5 * own(4),
      // Browned leaves are old ones, in the shade inside.
      worn = Math.max(0, 6 * own(12) - 5) * (this.stalk ? 1 - smooth(1.6 * access - 0.3) : 1)
    const rows = [
      // It thins towards the twig, so a long stalk starts wider.
      [0.1, this.stalk ? 0.1 : 0.045],
      [0.17, 0.36],
      [0.28, 0.76],
      [0.42, 1.08],
      [0.57, 1.17],
      [0.71, 0.97],
      [0.84, 0.52],
      [0.94, 0.17],
    ]
    const point = (t: number, across: number) =>
      at
        .clone()
        .addScaledVector(along, t * l * (1 - 0.25 * bend * t))
        .addScaledVector(side, across * w + sway * l * t * t)
        .addScaledVector(n, fold * Math.abs(across) * w + twist * across * w * t - bend * l * t * t)
    const put = (t: number, across: number, x: number) =>
      this.vertex(
        t ? point(t, across) : at.clone().addScaledVector(along, -this.stalk),
        n
          .clone()
          .addScaledVector(along, 2 * bend * t)
          .addScaledVector(side, -x * fold * 1.2 - twist * t)
          .normalize(),
        // The stalk is paler. A few leaves are browned at the tip or the rim.
        t < 0.12
          ? mix(c, [0.3, 0.32, 0.16], 0.35)
          : mix(c, [0.2, 0.13, 0.06], 0.8 * worn * smooth(1.25 * t - 0.45 + 0.2 * Math.abs(x)) ** 2),
        access * (t < 0.12 ? 0.8 : 1),
        swing,
        Kind.leaf,
        [x, 2 * t - 1],
      )
    const root = put(0, 0, 0)
    let last: number[] | undefined
    for (const [i, [t, half]] of rows.entries()) {
      const wave = 0.07 * own(5 + i)
      const row = [put(t, -half * (1 + wave), -1), put(t, 0, 0), put(t, half * (1 - wave), 1)]
      if (last)
        this.index.push(
          last[1],
          last[2],
          row[2],
          last[1],
          row[2],
          row[1],
          last[1],
          row[1],
          row[0],
          last[1],
          row[0],
          last[0],
        )
      else this.index.push(root, row[2], row[1], root, row[1], row[0])
      last = row
    }
    const tip = put(1, 0, 0)
    this.index.push(last![1], last![2], tip, last![1], tip, last![0])
  }
  // A leaf folded along its midrib. `along` leads from the stalk to the tip.
  oval(at: V, along: V, face: V, length: number, width: number, c: Rgb, access: number, swing: number) {
    if (this.missing) return
    this.root = this.stalk ? at.clone().addScaledVector(along, -this.stalk) : at
    const side = V(0, 0, 0).crossVectors(along, face).normalize()
    const n = V(0, 0, 0).crossVectors(side, along).normalize()
    const l = length * this.grown,
      // The simple outline below fills less of its length and width.
      broad = width > 0.42 * length,
      // Needles stay simple, and so do leaves deep in the shade of a shrub.
      round = this.steady && access > 0.2 && width > Math.max(0.01, 0.3 * length),
      w =
        width *
        this.grown *
        0.5 *
        (this.steady && this.coarse > 1 ? (broad ? (length < 0.05 ? 1.35 : 1.25) : round ? 1.25 : 1) : 1)
    const drop = 0.16 * l
    if (this.steady)
      this.discs.push({
        c: at.clone().addScaledVector(along, 0.45 * l),
        n,
        r2: (0.75 * l * w * 2) / Math.PI,
        swing,
        first: this.position.length / 3,
      })
    if (this.fine && this.needled && swing) return this.sprig(at, along, side, n, l, w, c, access, swing)
    // What never sways only darkens the gaps behind the leaves.
    // A blade as narrow as an oleander's loses more to its pointed ends.
    if (this.fine && this.steady && swing)
      return this.curved(
        at,
        along,
        side,
        n,
        l,
        (broad ? 1.035 : width < 0.18 * length ? 1.05 : 0.975) * w,
        c,
        access,
        swing,
      )
    if (round && this.coarse === 1) {
      if (!broad) {
        const ring = [this.vertex(at, n, c, access * 0.8, swing, Kind.leaf, [0, -1])]
        const corner = (hand: number, t: number) =>
          ring.push(
            this.vertex(
              at
                .clone()
                .addScaledVector(along, t * l)
                .addScaledVector(side, 0.92 * hand * w)
                .addScaledVector(n, 0.26 * w - drop * t * t),
              n
                .clone()
                .addScaledVector(side, -0.34 * hand)
                .addScaledVector(along, 0.3 * t)
                .normalize(),
              c,
              access,
              swing,
              Kind.leaf,
              [hand, 2 * t - 1],
            ),
          )
        corner(1, 0.28)
        corner(1, 0.68)
        ring.push(
          this.vertex(
            at.clone().addScaledVector(along, l).addScaledVector(n, -drop),
            n.clone().addScaledVector(along, 0.3).normalize(),
            c,
            access,
            swing,
            Kind.leaf,
            [0, 1],
          ),
        )
        corner(-1, 0.68)
        corner(-1, 0.28)
        const [root, a, b, tip, d, e] = ring
        this.index.push(root, a, b, root, b, tip, root, tip, d, root, d, e)
        return
      }
    }
    // Broad leaves round out where they are seen close.
    if (this.coarse === 1 && (this.plain || width > 0.42 * length)) {
      if (length < 0.05) {
        const spine = this.vertex(at, n, c, access * 0.8, swing, Kind.leaf, [0, -1])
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
              [hand, 2 * t - 1],
            )
        const end = this.vertex(
          at.clone().addScaledVector(along, l).addScaledVector(n, -drop),
          n,
          c,
          access,
          swing,
          Kind.leaf,
          [0, 1],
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
      const spine = this.vertex(at, n, c, access * 0.8, swing, Kind.leaf, [0, -1])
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
            [hand, 2 * t - 1],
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
        [0, 1],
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
        [0, 0],
      )
      const ring = [spine, spine + 4, spine + 5, spine + 6, end, spine + 3, spine + 2, spine + 1]
      for (let i = 0; i < 8; i++) this.index.push(heart, ring[i], ring[(i + 1) % 8])
      return
    }
    if (this.coarse > 1 && swing && !this.needled) {
      // As much as the outline that it takes over from: up close a slim leaf, as an oleander's, is fuller
      // than the others (tests/steady).
      const wide = (!this.steady || broad || round ? 1.36 : width < 0.13 * length ? 2.1 : width < 0.18 * length ? 1.75 : 1.57) * w
      return this.spray(at, along, side, n, l, wide, c, access, swing, [-0.42, 0.55])
    }
    const mid = at.clone().addScaledVector(along, 0.46 * l)
    const a = this.vertex(at, n, c, access * 0.8, swing, Kind.leaf, [0, -1])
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
      [-1, -0.08],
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
      [1, -0.08],
    )
    const e = this.vertex(
      at.clone().addScaledVector(along, l).addScaledVector(n, -drop),
      n.clone().addScaledVector(along, 0.3).normalize(),
      c,
      access,
      swing,
      Kind.leaf,
      [0, 1],
    )
    this.index.push(a, d, e, a, e, b)
  }
  // From afar one leaf stands for several and grows to cover for them. Drawn as one it looks cut from
  // paper, so it opens into slim leaves on the same stalk, a triangle each, that cover as much.
  spray(
    at: V,
    along: V,
    side: V,
    n: V,
    long: number,
    wide: number,
    c: Rgb,
    access: number,
    swing: number,
    turns: number[],
    kind: number = Kind.leaf,
  ) {
    const root = this.vertex(at, n, c, access * 0.8, swing, kind, [0, -0.6])
    turns.forEach((turn, i) => {
      const hand = turn < 0 ? -1 : 1,
        l = long * (i % 2 ? 0.7 : 0.84),
        lift = i % 2 ? 0.2 : -0.12
      const out = along.clone().multiplyScalar(Math.cos(turn)).addScaledVector(side, Math.sin(turn))
      const across = side.clone().multiplyScalar(Math.cos(turn)).addScaledVector(along, -Math.sin(turn))
      const tone = [0, 1, 2].map((k) => c[k] * (i % 2 ? 0.92 : 1.06)) as unknown as Rgb
      const up = n
        .clone()
        .addScaledVector(out, -lift)
        .addScaledVector(across, -0.2 * hand)
        .normalize()
      const edge = at
        .clone()
        .addScaledVector(out, 0.45 * l)
        .addScaledVector(across, hand * wide)
        .addScaledVector(n, 0.25 * wide + 0.45 * lift * l)
      const tip = at
        .clone()
        .addScaledVector(out, l)
        .addScaledVector(n, (lift - 0.12) * l)
      const b = this.vertex(edge, up, tone, access, swing, kind, [hand * 0.8, -0.08])
      const e = this.vertex(tip, up, tone, access, swing, kind, [0, 0.9])
      if (hand > 0) this.index.push(root, b, e)
      else this.index.push(root, e, b)
    })
  }
  // A round leaf, cupped and waved, with a notch where the stalk joins. Lobes
  // are folded along their veins, and close up their edge is scalloped.
  disc(
    at: V,
    along: V,
    face: V,
    radius: number,
    c: Rgb,
    access: number,
    swing: number,
    {
      rim = 11,
      lobes = 0,
      cup = 0.25,
      kind = Kind.zoned as number,
      cut = 0.1,
      whole = false,
      margin = c,
    } = {},
  ) {
    const n = face.clone().addScaledVector(along, -face.dot(along)).normalize()
    const side = V(0, 0, 0).crossVectors(along, n)
    const r = radius * this.grown
    // Too few corners to follow the lobes would make a star of the leaf.
    if (this.coarse > 1) {
      rim = this.coarse > 9 ? 5 : 9
      lobes = 0
      cut *= 0.5
    }
    const trumpet = kind === Kind.petal && lobes > 0
    if (this.fine) rim = lobes ? (trumpet ? 6 : 4) * lobes : Math.round(1.6 * rim)
    const phase = this.rnd() * 6.3
    if (this.coarse > 9 && swing && kind !== Kind.petal)
      return this.spray(
        at,
        along,
        side,
        n,
        1.5 * r,
        0.79 * r,
        c,
        access,
        swing,
        [-2, -0.65, 0.6, 1.9],
        kind,
      )
    const heart = this.vertex(at, n, c, access * 0.85, swing, kind, trumpet ? [0, -1] : [0, 0])
    const first = heart + 1
    for (let i = 0; i <= rim; i++) {
      // A leaf has a wedge open towards the stalk, and a trumpet has none.
      const gap = whole || kind === Kind.petal ? 0 : 0.22
      const a = -Math.PI + gap + (2 * (Math.PI - gap) * i) / rim
      const lobe = lobes ? Math.abs(Math.cos((lobes * a) / 2)) : 1
      const scallop = this.fine && !whole ? 0.035 * (i % 2 ? 1 : -1) : 0
      const reach =
        r *
        ((1 - cut) * (1 + 0.05 * Math.sin(2 * a + phase)) +
          cut * (lobes ? Math.sqrt(lobe) : 0.5 * Math.sin(5 * a + phase)) +
          scallop)
      const out = along.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a))
      const wave =
        cup +
        (whole ? 0.4 : 1) * (0.16 * Math.sin(3 * a + phase) + 0.1 * Math.sin(5 * a - phase)) +
        (lobes ? 0.1 * (0.6 - lobe) : 0)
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
        margin,
        access,
        swing,
        kind,
        // The lines of a trumpet run out from its throat, fold by fold.
        trumpet
          ? [1 - 2 * Math.abs((((lobes * a) / Math.PI + 40) % 2) - 1), 1]
          : [Math.sin(a), Math.cos(a)],
      )
      if (i) this.index.push(heart, first + i, first + i - 1)
    }
  }
  // Three-sided stem through the given points.
  stem(path: V[], from: number, to: number, c: Rgb, access: number, swing = 0) {
    this.rank = 0
    // Beyond the bed's edge a stalk is thinner than a pixel, and a trunk is
    // three points.
    if (this.coarse > 9) {
      if (from < 0.006) return
      if (path.length > 3) path = [path[0], path[path.length >> 1], path[path.length - 1]]
    }
    // Only the closest plants show that a stalk is round and bent.
    // A flat one vanishes from the side, and its flower would float.
    const wood = this.steady && this.coarse === 1
    const sides =
      this.coarse > 1 || (from < (this.limp ? 0.0017 : 0.0032) && !this.fine)
        ? 2
        : wood && this.fine && from > 0.007
          ? 7
          : 3
    let run = 0
    if (
      from < 0.0032 &&
      !this.fine &&
      path.length > 2 &&
      !(this.supple && this.coarse === 1 && !this.plain && from > 0.002)
    ) {
      const last = path.length - 1
      path =
        this.limp && this.coarse === 1
          ? (this.plain || last < 4 ? [0, 0.5, 1] : [0, 0.3, 0.65, 1]).map(
              (t) => path[Math.round(t * last)],
            )
          : [path[0], path[last]]
    }
    if (sides > 3) path = eased(path)
    for (const [i, p] of path.entries()) {
      const t = i / (path.length - 1)
      if (i) run += p.distanceTo(path[i - 1])
      const d = (path[i + 1] ?? p)
        .clone()
        .sub(path[i - 1] ?? p)
        .normalize()
      const u = V(d.z + 0.01, 0, -d.x).normalize(),
        w = V(0, 0, 0).crossVectors(d, u)
      const r = (from + (to - from) * t) * this.grown
      this.root = p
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
          // Woody stems carry their bark: the way round, and below 0 the way
          // up, five metres to the unit.
          wood ? [(2 * k) / (sides - 1) - 1, Math.max(-1, -0.1 - 0.18 * run)] : 0.5,
        )
      }
      if (!i) continue
      const b = this.position.length / 3 - sides
      if (sides < 3) this.index.push(b - 2, b - 1, b, b, b - 1, b + 1)
      else
        for (let k = 0; k < sides; k++) {
          const q = (k + 1) % sides
          this.index.push(b - sides + k, b - sides + q, b + k, b + k, b - sides + q, b + q)
        }
    }
  }
  // One petal, narrow at its claw and blunt at the end. `out` leads away from
  // the middle of the flower and `face` is the way the flower looks.
  petal(
    at: V,
    out: V,
    face: V,
    length: number,
    width: number,
    c: Rgb,
    access: number,
    swing: number,
    curl = 0.2,
  ) {
    const side = V(0, 0, 0).crossVectors(face, out).normalize()
    const heart = this.vertex(at, face, c, access * 0.7, swing, Kind.petal, [0, -1])
    const l = length * this.grown,
      w = 0.5 * width * this.grown
    const edge = (s: number, t: number, wide: number) =>
      this.vertex(
        at
          .clone()
          .addScaledVector(out, t * l)
          .addScaledVector(side, s * wide * w)
          .addScaledVector(face, curl * l * (0.9 * t - 1.1 * t * t) + 0.05 * l * wide),
        face
          .clone()
          .addScaledVector(out, curl * (2.2 * t - 0.9))
          .addScaledVector(side, -0.3 * s)
          .normalize(),
        c,
        access,
        swing,
        Kind.petal,
        [s, 2 * t - 1],
      )
    if (this.fine && length > 0.021) {
      // A large petal held close: a round, slightly ragged end, and a hollow
      // along its middle.
      const rag = () => this.jit(0.035)
      const ring = [
        edge(-1, 0.34, 0.6),
        edge(-1, 0.64 + rag(), 0.98),
        edge(-0.78, 0.87 + rag(), 1),
        edge(-0.34, 0.99 + rag(), 1),
        edge(0.34, 0.99 + rag(), 1),
        edge(0.78, 0.87 + rag(), 1),
        edge(1, 0.64 + rag(), 0.98),
        edge(1, 0.34, 0.6),
      ]
      const middle = edge(0, 0.6, 0.1)
      ring.forEach((v, i) => this.index.push(middle, v, ring[i + 1] ?? heart))
      this.index.push(middle, heart, ring[0])
    } else if (this.fine) {
      edge(-1, 0.58, 0.96)
      edge(-0.6, 0.97, 0.98)
      edge(0.6, 0.97, 0.98)
      edge(1, 0.58, 0.96)
      this.index.push(
        heart,
        heart + 1,
        heart + 2,
        heart,
        heart + 2,
        heart + 3,
        heart,
        heart + 3,
        heart + 4,
      )
    } else {
      edge(-1, 0.82, 0.9)
      edge(1, 0.82, 0.9)
      this.index.push(heart, heart + 1, heart + 2)
    }
  }
  // An open flower of a few petals. From more than a few metres only its
  // outline counts, and then it is one patch.
  floret(
    at: V,
    face: V,
    radius: number,
    c: Rgb,
    access: number,
    swing: number,
    { petals = 5, wide = 1.05, curl = 0.2, cleft = 0.68 } = {},
  ) {
    if (this.missing) return void this.rnd()
    this.root = at
    const u = V(face.z + 0.013, 0.02, -face.x).normalize(),
      w = V(0, 0, 0).crossVectors(face, u)
    const turn = this.rnd() * 6.3
    const way = (a: number) => u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a))
    if (this.fine) {
      // On a shrub the petals fill what its flat flower fills a few steps away.
      if (this.steady) wide *= 0.82
      for (let i = 0; i < petals; i++) {
        const out = way(turn + (i * 2 * Math.PI) / petals + this.jit(0.08))
        const own = face.clone().addScaledVector(out, this.jit(0.25)).normalize()
        this.petal(
          at,
          out,
          own,
          radius * (0.94 + 0.12 * this.rnd()),
          radius * wide,
          c,
          access,
          swing,
          curl,
        )
      }
      return
    }
    // Four corners reach further, to cover what six did.
    const r = radius * this.grown * (!this.steady ? 1 : this.coarse > 9 ? 1.14 : this.fine ? 1 : 1.08)
    const heart = this.vertex(at, face, c, access * 0.8, swing, Kind.petal, [0, -1])
    // Uneven without a roll of the dice, or a coarser plant would grow otherwise.
    const uneven = (i: number) => (Math.abs(Math.sin(12.9898 * i + 78.233 * turn)) * 43758.5453) % 1
    // A large flower a few steps away still shows the notches between its petals.
    if (this.coarse === 1 && petals < 9 && (radius > 0.016 || cleft < 0.6)) {
      for (let i = 0; i < 3 * petals; i++) {
        const side = [-0.29, 0.29, 0.5][i % 3]
        const out = way(turn + (2 * Math.PI * (Math.floor(i / 3) + side)) / petals)
        const reach = side === 0.5 ? cleft * r : r * (0.95 + 0.1 * uneven(i))
        this.vertex(
          at
            .clone()
            .addScaledVector(out, reach)
            .addScaledVector(face, curl * reach * (side === 0.5 ? 0.6 : 1)),
          face.clone().addScaledVector(out, -0.2).normalize(),
          c,
          access,
          swing,
          Kind.petal,
          [side === 0.5 ? 1 : 2.7 * side, side === 0.5 ? 0.4 : 1],
        )
        this.index.push(heart, heart + 1 + i, heart + 1 + ((i + 1) % (3 * petals)))
      }
      return
    }
    const ragged = this.coarse > 1 && this.coarse < 4 && radius > 0.013
    const n = this.coarse > 9 ? 4 : ragged ? 10 : this.coarse > 1 ? 6 : 2 * petals
    for (let i = 0; i < n; i++) {
      // Pairs of corners make the blunt end of a petal.
      const a =
        turn +
        (this.coarse > 1
          ? (i * 2 * Math.PI) / n
          : (2 * Math.PI * (Math.floor(i / 2) + (i % 2 ? 0.31 : -0.31))) / petals)
      const out = way(a)
      // Many narrow petals leave notches between their tips.
      const reach = ragged
        ? r * (0.76 + 0.3 * uneven(i))
        : petals > 8 && this.coarse <= 1 && i % 2
          ? 0.8 * r
          : r
      this.vertex(
        at
          .clone()
          .addScaledVector(out, reach)
          .addScaledVector(face, curl * r * (i % 4 ? 0.8 : 1.3)),
        face.clone().addScaledVector(out, -0.2).normalize(),
        c,
        access,
        swing,
        Kind.petal,
        [this.coarse > 1 ? 0 : i % 2 ? 0.8 : -0.8, 1],
      )
      this.index.push(heart, heart + 1 + i, heart + 1 + ((i + 1) % n))
    }
  }
  // Grow every petal and leaf about its own middle, to make up for those that a
  // lighter level leaves out.
  swell(petals: number, leaves: number) {
    if (petals === 1 && leaves === 1) return
    const n = this.position.length / 3
    const chief = Array.from({ length: n }, (_, i) => i)
    const find = (i: number): number => (chief[i] === i ? i : (chief[i] = find(chief[i])))
    for (let i = 0; i < this.index.length; i += 3)
      for (const k of [1, 2]) chief[find(this.index[i + k])] = find(this.index[i])
    const middles = new Map<number, [x: number, y: number, z: number, count: number]>()
    for (let i = 0; i < n; i++) {
      const m = middles.get(find(i)) ?? [0, 0, 0, 0]
      for (let k = 0; k < 3; k++) m[k] += this.position[3 * i + k]
      m[3]++
      middles.set(find(i), m)
    }
    for (let i = 0; i < n; i++) {
      const kind = Math.round(this.data[4 * i + 2] / 32)
      if (kind === Kind.stem) continue
      const by = kind === Kind.petal ? petals : leaves,
        m = middles.get(find(i))!
      for (let k = 0; k < 3; k++)
        this.position[3 * i + k] = m[k] / m[3] + by * (this.position[3 * i + k] - m[k] / m[3])
    }
  }
  geometry(name: string) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.position, 3))
    g.setAttribute('normal', new T.BufferAttribute(new Int8Array(this.normal), 4, true))
    g.setAttribute('tone', new T.BufferAttribute(new Uint8Array(this.tone), 4, true))
    g.setAttribute('data', new T.BufferAttribute(new Uint8Array(this.data), 4, true))
    // Fifths of a millimetre, for plants of up to 6.5 metres.
    const seat = new Int16Array(this.seat.length)
    for (let i = 0; i < seat.length; i++)
      seat[i] = Math.round(Math.max(-32767, Math.min(32767, (i % 4 < 3 ? 5000 : 32767) * this.seat[i])))
    g.setAttribute('seat', new T.BufferAttribute(seat, 4, true))
    if (this.steady) {
      // In order of rank, so that a lighter plant is a shorter run of the same.
      // The triangles of one leaf stay together, which leaves few to sort.
      const { index, seat } = this
      const runs: [number, number, number][] = []
      for (let i = 0; i < index.length; i += 3) {
        const rank = seat[4 * index[i] + 3],
          last = runs[runs.length - 1]
        if (last?.[0] === rank) last[2] = i + 3
        else runs.push([rank, i, i + 3])
      }
      runs.sort((a, b) => a[0] - b[0] || a[1] - b[1])
      this.index = runs.flatMap(([, from, to]) => index.slice(from, to))
    }
    g.setIndex(this.index)
    g.computeBoundingSphere()
    g.name = name
    return g
  }
}

export const smooth = (t: number) => {
  const x = Math.min(1, Math.max(0, t))
  return x * x * (3 - 2 * x)
}
// The same path with a joint between every two, on a smooth curve through all.
const eased = (path: V[]) => {
  const at = (i: number) => path[Math.min(path.length - 1, Math.max(0, i))]
  return path.flatMap((p, i) =>
    i
      ? [
          at(i - 1)
            .clone()
            .add(p)
            .multiplyScalar(0.5625)
            .addScaledVector(at(i - 2), -0.0625)
            .addScaledVector(at(i + 1), -0.0625),
          p,
        ]
      : [p],
  )
}
// A gently curved shoot from one point in a direction, bending with `sag`.
export function shoot(
  w: Weave,
  from: V,
  dir: V,
  length: number,
  steps: number,
  wander: number,
  sag: number,
) {
  const path = [from.clone()]
  const d = dir.clone().normalize()
  for (let i = 0; i < steps; i++) {
    d.add(V(w.jit(wander), w.jit(wander) - sag, w.jit(wander))).normalize()
    path.push(path[i].clone().addScaledVector(d, length / steps))
  }
  return path
}
export const along = (path: V[], t: number) => {
  const s = Math.min(path.length - 1.001, Math.max(0, t * (path.length - 1))),
    i = Math.floor(s)
  return {
    p: path[i].clone().lerp(path[i + 1], s - i),
    d: path[i + 1].clone().sub(path[i]).normalize(),
  }
}
