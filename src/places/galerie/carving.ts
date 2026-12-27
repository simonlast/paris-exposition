import * as T from 'three'
import { atlas, chart, spot, type Tile } from './atlas.ts'
import { bay, blade, field, gilding, pieces, tie } from './scrolls.ts'
import { dice } from '../../kit/southKit.ts'

// Local axes throughout: u south along the front, y up from the gallery floor,
// d out toward the garden from the face of the piers.
export type P = [u: number, y: number, d: number]
const tint = new T.Color()

export class Carver {
  p: number[] = []
  n: number[] = []
  t: number[] = []
  c: number[] = []
  i: number[] = []
  // How far each vertex takes its slope from the chart instead of its own shape.
  s: number[] = []
  slope = 1
  private open = 0
  get size() {
    return this.p.length / 3
  }
  vertex(p: P, uv: [number, number], color = 0xffffff, gain = 1, normal?: P) {
    this.p.push(...p)
    this.t.push(...uv)
    tint.setHex(color)
    this.c.push(Math.min(1, tint.r * gain), Math.min(1, tint.g * gain), Math.min(1, tint.b * gain))
    this.n.push(...(normal ?? [0, 0, 0]))
    this.s.push(this.slope)
    return this.size - 1
  }
  face(...ids: number[]) {
    for (let k = 2; k < ids.length; k++) this.i.push(ids[0], ids[k - 1], ids[k])
  }
  // Everything since the last call shares smooth normals wherever a vertex does.
  smooth() {
    const { p, n, i, open } = this
    const a = new T.Vector3(),
      b = new T.Vector3(),
      c = new T.Vector3()
    for (let k = 0; k < i.length; k += 3) {
      if (i[k] < open) continue
      const [x, y, z] = [i[k], i[k + 1], i[k + 2]]
      a.fromArray(p, x * 3)
      b.fromArray(p, y * 3).sub(a)
      c.fromArray(p, z * 3).sub(a)
      b.cross(c)
      for (const v of [x, y, z]) for (let q = 0; q < 3; q++) n[v * 3 + q] += b.getComponent(q)
    }
    for (let v = open; v < this.size; v++) {
      a.fromArray(n, v * 3)
        .normalize()
        .toArray(n, v * 3)
    }
    this.open = this.size
  }
  // The same stretch as the knife leaves it: every facet stands alone, tilted
  // most of the way to its own plane, and no two take quite the same tone.
  chisel(share: number, roll: () => number) {
    const { p, n, t, c, i, open } = this
    this.smooth()
    const start = i.findIndex((v) => v >= open)
    if (start < 0) return
    const old = i.splice(start),
      count = this.size
    const a = new T.Vector3(),
      b = new T.Vector3(),
      o = new T.Vector3()
    for (let k = 0; k < old.length;) {
      const quad = old[k + 3] === old[k] && old[k + 4] === old[k + 2]
      const ids = quad ? [old[k], old[k + 1], old[k + 2], old[k + 5]] : [old[k], old[k + 1], old[k + 2]]
      k += quad ? 6 : 3
      const far = ids[ids.length - 1] * 3
      o.fromArray(p, ids[0] * 3)
      if (quad) {
        // Across both diagonals, for a bent face.
        a.fromArray(p, ids[2] * 3).sub(o)
        b.fromArray(p, far).sub(o.fromArray(p, ids[1] * 3))
      } else {
        a.fromArray(p, ids[1] * 3).sub(o)
        b.fromArray(p, far).sub(o)
      }
      const flat = a.cross(b).normalize()
      const tone = 0.76 + 0.3 * roll()
      const fresh = ids.map((v) => {
        p.push(p[v * 3], p[v * 3 + 1], p[v * 3 + 2])
        t.push(t[v * 2], t[v * 2 + 1])
        for (let q = 0; q < 3; q++) c.push(Math.min(1, c[v * 3 + q] * tone))
        b.fromArray(n, v * 3)
          .lerp(flat, share)
          .normalize()
        n.push(b.x, b.y, b.z)
        this.s.push(this.s[v])
        return this.size - 1
      })
      this.face(...fresh)
    }
    // Drop the shared vertices that nothing uses any more.
    const gone = count - open
    p.splice(open * 3, gone * 3)
    n.splice(open * 3, gone * 3)
    c.splice(open * 3, gone * 3)
    t.splice(open * 2, gone * 2)
    this.s.splice(open, gone)
    for (let k = start; k < i.length; k++) i[k] -= gone
    this.open = this.size
  }
  // A flat board facing one way, showing part of a tile.
  board(a: P, b: P, c: P, d: P, tile: Tile, color = 0xffffff, from = [0, 0], to = [1, 1]) {
    const ids = [
      this.vertex(a, spot(tile, from[0], from[1]), color),
      this.vertex(b, spot(tile, to[0], from[1]), color),
      this.vertex(c, spot(tile, to[0], to[1]), color),
      this.vertex(d, spot(tile, from[0], to[1]), color),
    ]
    this.face(...ids)
    this.smooth()
  }
  block(u: number, y: number, d: number, w: number, h: number, depth: number, color: number, gain = 1) {
    const x = [u - w / 2, u + w / 2],
      z = [d - depth / 2, d + depth / 2],
      v = [y, y + h]
    const uv = spot('plain', 0.5, 0.5)
    const side = (q: P[], shade: number) => {
      this.face(...q.map((p) => this.vertex(p, uv, color, gain * shade)))
      this.smooth()
    }
    side(
      [
        [x[0], v[0], z[1]],
        [x[1], v[0], z[1]],
        [x[1], v[1], z[1]],
        [x[0], v[1], z[1]],
      ],
      1,
    )
    side(
      [
        [x[1], v[0], z[1]],
        [x[1], v[0], z[0]],
        [x[1], v[1], z[0]],
        [x[1], v[1], z[1]],
      ],
      0.85,
    )
    side(
      [
        [x[0], v[0], z[0]],
        [x[0], v[0], z[1]],
        [x[0], v[1], z[1]],
        [x[0], v[1], z[0]],
      ],
      0.85,
    )
    side(
      [
        [x[0], v[1], z[1]],
        [x[1], v[1], z[1]],
        [x[1], v[1], z[0]],
        [x[0], v[1], z[0]],
      ],
      1,
    )
    side(
      [
        [x[0], v[0], z[0]],
        [x[1], v[0], z[0]],
        [x[1], v[0], z[1]],
        [x[0], v[0], z[1]],
      ],
      0.7,
    )
  }
  build(name: string) {
    this.smooth()
    const g = new T.BufferGeometry()
    g.name = name
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    g.setAttribute('normal', new T.BufferAttribute(new Int8Array(this.pad(this.n, 127)), 4, true))
    g.setAttribute(
      'color',
      new T.BufferAttribute(
        new Uint8Array(this.pad(this.c, 255).map((v, i) => (i % 4 === 3 ? this.s[i >> 2] * 255 : v))),
        4,
        true,
      ),
    )
    g.setAttribute('uv', new T.Float32BufferAttribute(this.t, 2))
    g.setIndex(this.i)
    return g
  }
  private pad(a: number[], s: number) {
    const o: number[] = []
    for (let i = 0; i < a.length; i += 3) o.push(a[i] * s, a[i + 1] * s, a[i + 2] * s, s)
    return o
  }
}

// The front hangs in the same haze as the walls: silvery, never white. A47099.
export const weathered = 0xe8e6e0
const trellis = 0xbdb9b0
// The chart alone, for any stretch of the front. Far bays need no more.
export function drawn(k: Carver, from: number, to: number) {
  for (let u = from; u < to - 1e-6;) {
    const v = Math.min(to, (Math.floor(u / bay + 1e-6) + 1) * bay)
    const { low, high } = field
    const n: P = [0, 0, 1]
    k.face(
      ...(
        [
          [u, low],
          [v, low],
          [v, high],
          [u, high],
        ] as const
      ).map(([a, b]) => k.vertex([a, b, 0], chart(a, b), weathered, 1, n)),
    )
    u = v
  }
}
// Bare trellis behind the carving. Tiles start on a stud and a rod.
export function lattice(k: Carver, from: number, to: number) {
  const n: P = [0, 0, 1]
  const { low, high } = field,
    w = (bay / 72) * 9,
    h = 0.0665 * 15
  for (let u = Math.floor(from / w) * w; u < to - 1e-6; u += w)
    for (let y = low; y < high - 1e-6; y += h) {
      const a = Math.max(from, u),
        b = Math.min(to, u + w),
        top = Math.min(high, y + h)
      const q = (x: number, v: number) =>
        k.vertex([x, v, 0], spot('strip', (x - u) / w, (v - y) / h), trellis, 1, n)
      k.face(q(a, y), q(b, y), q(b, top), q(a, top))
    }
}
// The same drawing raised off its trellis, each bead and leaf in the round.
// `far` keeps every piece and gives it fewer facets.
export function raised(k: Carver, from: number, to: number, far = false) {
  k.smooth()
  k.slope = 0
  // Pieces that hang below the drawing take their colour from the vertices.
  let loose = false
  // Each piece keeps its own tone, darker where it is seated.
  let tone = weathered,
    index = 0
  const at = (u: number, y: number, d: number) =>
    loose
      ? k.vertex([u, y, d], spot('petal', 0.5, 0.75), 0xb8a478)
      : k.vertex([u, y, d], chart(u, y), tone)
  const { level } = tie
  k.face(
    at(from, tie.low, level),
    at(to, tie.low, level),
    at(to, tie.high, level),
    at(from, tie.high, level),
  )
  for (const [j, y] of [tie.high, tie.low].entries()) {
    const uv = chart(0.6 * bay, (tie.low + tie.high) / 2)
    const e = (u: number, d: number) => k.vertex([u, y, d], uv, weathered)
    if (j) k.face(e(from, 0), e(to, 0), e(to, level), e(from, level))
    else k.face(e(from, level), e(to, level), e(to, 0), e(from, 0))
  }
  k.smooth()
  let last: number[] | undefined,
    before = 0,
    skip = false
  const all = pieces()
  for (const shift of [-bay, 0, bay])
    for (const p of all) {
      const q = 0.5 + 0.5 * Math.sin(++index * 12.9898) * Math.cos(index * 4.1)
      tone = new T.Color(weathered).multiplyScalar(p.kind === 'stem' ? 1 : 0.88 + 0.17 * q).getHex()
      const u = p.u + shift
      if (u < from || u > to) {
        last = undefined
        continue
      }
      loose = p.kind === 'bead' && Math.min(p.y, p.y + -p.width) < field.low + 0.01
      if (p.kind === 'stem') {
        const e = (s: number, d: number) => at(u - p.dy * s * p.width, p.y + p.du * s * p.width, d)
        // From afar every second ring of a stem will do.
        skip = far && !!last && p.length > before && !skip
        if (skip) continue
        const row = far
          ? [e(-1, p.rise * 0.4), e(0, p.rise), e(1, p.rise * 0.4)]
          : [e(-1, p.rise * 0.5), e(-0.4, p.rise), e(0.4, p.rise), e(1, p.rise * 0.5)]
        if (last && p.length > before)
          for (let j = 0; j < row.length - 1; j++) k.face(last[j], row[j], row[j + 1], last[j + 1])
        last = row
        before = p.length
      } else if (p.kind === 'bead') {
        const top = at(u, p.y, p.seat + p.rise)
        const sides = far ? 4 : 6
        const ring = Array.from({ length: sides }, (_, j) => {
          const a = (j * 2 * Math.PI) / sides,
            c = Math.cos(a) * p.length,
            s = Math.sin(a) * p.width
          return at(u + p.du * c - p.dy * s, p.y + p.dy * c + p.du * s, p.seat + p.rise * 0.25)
        })
        for (let j = 0; j < sides; j++) k.face(top, ring[j], ring[(j + 1) % sides])
      } else {
        const gold = new T.Color().setRGB(...(gilding(p).vein as [number, number, number]))
        const e = (t: number, s: number, d: number) => {
          const x = t * p.length,
            v = s * 0.5 * p.width * blade(Math.min(t, 0.985))
          k.slope = 1
          const id = k.vertex(
            [u + p.du * x - p.dy * v, p.y + p.dy * x + p.du * v, p.seat + p.rise * d],
            spot('leaf', 0.5 + s / 2, t),
            gold.getHex(),
            // Dark where it is seated under the beads.
            0.3 + 0.7 * T.MathUtils.smoothstep(t, -0.05, 0.4),
          )
          k.slope = 0
          return id
        }
        if (far) {
          const [root, back, tip] = [e(0, 0, 0.5), e(0.5, 0, 1), e(1, 0, 0.75)]
          for (const side of [-1, 1]) {
            const edge = e(0.55, side, 0.4)
            for (const [a, b] of [
              [root, edge],
              [edge, tip],
            ])
              side < 0 ? k.face(a, b, back) : k.face(b, a, back)
          }
          continue
        }
        const spine = [e(0, 0, 0.5), e(0.5, 0, 1), e(1, 0, 0.75)]
        const right = [e(0, -1, 0.2), e(0.5, -1, 0.45), e(0.86, -1, 0.35)]
        const left = [e(0, 1, 0.2), e(0.5, 1, 0.45), e(0.86, 1, 0.35)]
        for (let j = 0; j < 2; j++) {
          k.face(right[j], right[j + 1], spine[j + 1], spine[j])
          k.face(spine[j], spine[j + 1], left[j + 1], left[j])
        }
        k.face(right[2], spine[2], spine[1])
        k.face(spine[1], spine[2], left[2])
      }
    }
  k.smooth()
  k.slope = 1
}

// The chest is half an octagon under the spray, wider at its lip.
export const chest = { low: 3.31, high: 3.65 }
export function chestRing(y: number): [number, number][] {
  const t = (y - chest.low) / (chest.high - chest.low),
    w = 0.33 + 0.06 * t,
    d = 0.33 + 0.07 * t
  return [
    [-w, 0],
    [-w, d * 0.45],
    [-w * 0.52, d],
    [w * 0.52, d],
    [w, d * 0.45],
    [w, 0],
  ]
}
// The niche on the face of a pier: a grille of four openings by five between
// fluted margins, with carved flowers below and above. The one toward the
// shops is bright red.
export const niche = { half: 0.37, low: 1.28, high: 3.25, depth: 0.16 }
// Broad flat bars in cream, between margins that keep more of the gold. A47099.
export function panel(k: Carver, color = 0xbca776, bars = color) {
  const back = -niche.depth,
    face = back + 0.085
  const { half } = niche
  // Bars and margins.
  const inner = 0.225,
    low = 1.86,
    high = 2.8
  for (let j = 0; j <= 4; j++)
    k.block(-inner + (j * 2 * inner) / 4, low, face, 0.037, high - low, 0.04, bars, 0.97)
  for (let j = 0; j <= 5; j++)
    k.block(0, low + (j * (high - low)) / 5 - 0.02, face + 0.004, 2 * inner, 0.04, 0.04, bars)
  for (const s of [-1, 1]) {
    const u = s * (half + inner + 0.013) * 0.5
    k.block(u, 1.8, face - 0.006, half - inner - 0.013, 1.06, 0.05, color, 0.8)
    for (const e of [-0.042, -0.014, 0.014, 0.042])
      k.block(u + e, 1.8, face + 0.022, 0.016, 1.05, 0.012, color, 0.95)
  }
}
export const tileMetres = atlas.square[2] / atlas.square[4]
