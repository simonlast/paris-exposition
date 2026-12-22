import * as T from 'three'
import { atlas, chart, spot, type Tile } from './atlas.ts'
import { bay, blade, field, pieces, tie } from './scrolls.ts'
import { dice } from '../southKit.ts'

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
      a.fromArray(n, v * 3).normalize().toArray(n, v * 3)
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
    for (let k = 0; k < old.length; ) {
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
        b.fromArray(n, v * 3).lerp(flat, share).normalize()
        n.push(b.x, b.y, b.z)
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
    side([[x[0], v[0], z[1]], [x[1], v[0], z[1]], [x[1], v[1], z[1]], [x[0], v[1], z[1]]], 1)
    side([[x[1], v[0], z[1]], [x[1], v[0], z[0]], [x[1], v[1], z[0]], [x[1], v[1], z[1]]], 0.85)
    side([[x[0], v[0], z[0]], [x[0], v[0], z[1]], [x[0], v[1], z[1]], [x[0], v[1], z[0]]], 0.85)
    side([[x[0], v[1], z[1]], [x[1], v[1], z[1]], [x[1], v[1], z[0]], [x[0], v[1], z[0]]], 1)
    side([[x[0], v[0], z[0]], [x[1], v[0], z[0]], [x[1], v[0], z[1]], [x[0], v[0], z[1]]], 0.7)
  }
  build(name: string) {
    this.smooth()
    const g = new T.BufferGeometry()
    g.name = name
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    g.setAttribute('normal', new T.BufferAttribute(new Int8Array(this.pad(this.n, 127)), 4, true))
    g.setAttribute('color', new T.BufferAttribute(new Uint8Array(this.pad(this.c, 255)), 4, true))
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
const weathered = 0xbfc0c0,
  trellis = 0x9d9b96
// The chart alone, for any stretch of the front. Far bays need no more.
export function drawn(k: Carver, from: number, to: number) {
  for (let u = from; u < to - 1e-6; ) {
    const v = Math.min(to, (Math.floor(u / bay + 1e-6) + 1) * bay)
    const { low, high } = field
    const n: P = [0, 0, 1]
    k.face(
      ...([[u, low], [v, low], [v, high], [u, high]] as const).map(([a, b]) =>
        k.vertex([a, b, 0], chart(a, b), weathered, 1, n),
      ),
    )
    u = v
  }
}
// The same drawing raised off its trellis. Every normal faces out, since the
// slope map already shades each bead and leaf.
export function raised(k: Carver, from: number, to: number) {
  const n: P = [0, 0, 1]
  // Pieces that hang below the drawing take their colour from the vertices.
  let loose = false
  // Each piece keeps its own tone, darker where it is seated.
  let tone = weathered,
    index = 0
  const at = (u: number, y: number, d: number) =>
    loose
      ? k.vertex([u, y, d], spot('petal', 0.5, 0.75), 0x9c9688, 1, n)
      : k.vertex([u, y, d], chart(u, y), tone, 1, n)
  // Bare trellis behind. Tiles start on a stud and a rod.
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
  const { level } = tie
  k.face(at(from, tie.low, level), at(to, tie.low, level), at(to, tie.high, level), at(from, tie.high, level))
  const dark: P[] = [[0, 1, 0], [0, -1, 0]]
  for (const [j, y] of [tie.high, tie.low].entries()) {
    const uv = chart(0.6 * bay, (tie.low + tie.high) / 2)
    const e = (u: number, d: number) => k.vertex([u, y, d], uv, weathered, 1, dark[j])
    if (j) k.face(e(from, 0), e(to, 0), e(to, level), e(from, level))
    else k.face(e(from, level), e(to, level), e(to, 0), e(from, 0))
  }
  let last: number[] | undefined,
    before = 0
  const all = pieces()
  for (const shift of [-bay, 0, bay])
    for (const p of all) {
      const q = 0.5 + 0.5 * Math.sin(++index * 12.9898) * Math.cos(index * 4.1)
      tone = new T.Color(weathered).multiplyScalar(p.kind === 'stem' ? 1 : 0.68 + 0.42 * q).lerp(new T.Color(0x9a8f7c), 0.25 * (1 - q)).getHex()
      const u = p.u + shift
      if (u < from || u > to) {
        last = undefined
        continue
      }
      loose = p.kind !== 'stem' && Math.min(p.y, p.y + (p.kind === 'leaf' ? p.dy * p.length : -p.width)) < field.low + 0.01
      if (p.kind === 'stem') {
        const e = (s: number, d: number) => at(u - p.dy * s * p.width, p.y + p.du * s * p.width, d)
        const row = [e(-1, p.rise * 0.5), e(-0.4, p.rise), e(0.4, p.rise), e(1, p.rise * 0.5)]
        if (last && p.length > before)
          for (let j = 0; j < 3; j++) k.face(last[j], row[j], row[j + 1], last[j + 1])
        last = row
        before = p.length
      } else if (p.kind === 'bead') {
        const top = at(u, p.y, p.seat + p.rise)
        const ring = [0, 1, 2, 3, 4, 5].map((j) => {
          const a = (j * Math.PI) / 3,
            c = Math.cos(a) * p.length,
            s = Math.sin(a) * p.width
          return at(u + p.du * c - p.dy * s, p.y + p.dy * c + p.du * s, p.seat + p.rise * 0.25)
        })
        for (let j = 0; j < 6; j++) k.face(top, ring[j], ring[(j + 1) % 6])
      } else {
        const e = (t: number, s: number, d: number) => {
          const x = t * p.length,
            v = s * 0.5 * p.width * blade(Math.min(t, 0.985))
          return at(u + p.du * x - p.dy * v, p.y + p.dy * x + p.du * v, p.seat + p.rise * d)
        }
        const spine = [e(0, 0, 0.5), e(0.5, 0, 1), e(1, 0, 0.5)]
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
}

// Carved flowers. Each petal is a separate cupped sheet with a dark root, so
// the edges stay cut however close the visitor stands.
const turnTo = (axis: T.Vector3, spin: number) => {
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), axis.clone().normalize())
  return q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), spin))
}
const v = new T.Vector3()
export class Florist {
  k: Carver
  color: number
  // Colour in the hollows, and how fine the forms are cut.
  deep: number
  fine: boolean
  private roll = dice(47099)
  constructor(k: Carver, color: number, deep: number, fine = true) {
    this.k = k
    this.color = color
    this.deep = deep
    this.fine = fine
  }
  private cut() {
    if (this.fine) this.k.chisel(0.8, this.roll)
    else this.k.smooth()
  }
  private put(at: T.Vector3, q: T.Quaternion, x: number, y: number, z: number, uv: [number, number], depth: number) {
    v.set(x, y, z).applyQuaternion(q).add(at)
    // Depth runs from 0 in a hollow to 1 on a lip.
    const mix = tint.setHex(this.deep).lerp(new T.Color(this.color), depth).getHex()
    return this.k.vertex([v.x, v.y, v.z], uv, mix)
  }
  petal(at: T.Vector3, q: T.Quaternion, a: number, r0: number, r1: number, half: number, lift: number, curl: number) {
    const k = this.k,
      c = Math.cos(a),
      s = Math.sin(a)
    const rows = this.fine ? [0, 0.45, 0.8, 1] : [0, 0.6, 1]
    const cols = this.fine ? [-1, 0, 1] : [-1, 1]
    let last: number[] = []
    for (const t of rows) {
      const r = r0 + (r1 - r0) * t,
        w = half * Math.sin(Math.PI * (0.22 + 0.62 * t)) ** 0.7
      const row = cols.map((e) => {
        const x = r - Math.abs(e) * (t === 1 ? 0.18 * (r1 - r0) : 0),
          y = e * w
        const z = lift * Math.sin(t * Math.PI * 0.62) - curl * t * t + 0.25 * w * Math.abs(e)
        return this.put(at, q, x * c - y * s, x * s + y * c, z, spot('petal', (e + 1) / 2, t), 0.25 + 0.75 * t)
      })
      if (last.length)
        for (let j = 1; j < row.length; j++) k.face(last[j - 1], row[j - 1], row[j], last[j])
      last = row
    }
    this.cut()
  }
  // A full bloom: two or three tiers round a small domed heart.
  bloom(at: T.Vector3, axis: T.Vector3, r: number, petals: number, spin: number, tiers = 3) {
    const q = turnTo(axis, spin)
    for (let j = 0; j < tiers; j++) {
      const n = Math.max(4, petals - j * 2),
        R = r * (1 - j * 0.27),
        up = r * 0.1 * j
      const c = at.clone().addScaledVector(axis, up)
      for (let i = 0; i < n; i++)
        this.petal(c, q, ((i + j * 0.5) * 2 * Math.PI) / n, r * 0.1, R, (R * 1.12 * Math.PI) / n, r * (0.24 + 0.12 * j), r * (0.2 - 0.12 * j))
    }
    this.dome(at.clone().addScaledVector(axis, r * 0.12 * tiers), q, r * 0.2, r * 0.2)
  }
  dome(at: T.Vector3, q: T.Quaternion, r: number, h: number) {
    const n = this.fine ? 7 : 5,
      uv = spot('plain', 0.5, 0.5)
    const top = this.put(at, q, 0, 0, h, uv, 1)
    let last: number[] = []
    for (const a of [0.55, 0])
      {
        const ring = [...Array(n)].map((_, i) => {
          const t = (i * 2 * Math.PI) / n,
            c = Math.cos(a * 1.57)
          return this.put(at, q, r * c * Math.cos(t), r * c * Math.sin(t), h * Math.sin(a * 1.57), uv, a ? 0.95 : 0.3)
        })
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          if (last.length) this.k.face(last[i], ring[i], ring[j], last[j])
          else this.k.face(top, ring[i], ring[j])
        }
        last = ring
      }
    this.cut()
  }
  // A plump petal, half an almond lying along `way`: the rounded shape that all
  // the carving takes in the close plates.
  pod(at: T.Vector3, way: T.Vector3, up: T.Vector3, long: number, wide: number, high: number) {
    const dir = way.clone().normalize(),
      side = up.clone().cross(dir).normalize(),
      out = dir.clone().cross(side).normalize()
    const rows = this.fine ? [0, 0.16, 0.45, 0.75, 0.93, 1] : [0, 0.45, 1],
      cols = this.fine ? [0, 0.22, 0.5, 0.78, 1] : [0, 0.5, 1]
    let last: number[] = []
    for (const t of rows) {
      const full = Math.sqrt(Math.max(0, 1 - (2 * (t ** 0.8) - 1) ** 2))
      const row = cols.map((e) => {
        const a = Math.PI * e
        v.copy(at)
          .addScaledVector(dir, t * long)
          .addScaledVector(side, -wide * 0.5 * full * Math.cos(a))
          .addScaledVector(out, high * (full * Math.sin(a) + 0.35 * t))
        const mix = tint.setHex(this.deep).lerp(new T.Color(this.color), 0.12 + 0.88 * Math.sin(a) ** 0.6 * Math.min(1, 0.35 + t * 1.3)).getHex()
        return this.k.vertex([v.x, v.y, v.z], spot('petal', e, t), mix)
      })
      if (last.length) for (let j = 1; j < row.length; j++) this.k.face(last[j - 1], row[j - 1], row[j], last[j])
      last = row
    }
    this.cut()
  }
  gourd(at: T.Vector3, axis: T.Vector3, r: number) {
    const q = turnTo(axis, 0.4),
      n = this.fine ? 28 : 16,
      rows = this.fine ? 6 : 4,
      uv = spot('plain', 0.5, 0.5)
    let last: number[] = []
    for (let j = 0; j <= rows; j++) {
      const a = (j / rows) * Math.PI * 0.56
      const row = [...Array(n + 1)].map((_, i) => {
        const b = (i * 2 * Math.PI) / n,
          rib = this.fine ? Math.abs(Math.cos(b * 3.5)) ** 0.6 : 0.8,
          R = r * Math.sin(a) * (0.86 + 0.14 * rib)
        return this.put(at, q, R * Math.cos(b), R * Math.sin(b), r * (Math.cos(a) * 0.95 - 0.16 * Math.exp(-a * 5)), uv, 0.35 + 0.65 * rib)
      })
      if (last.length) for (let i = 1; i <= n; i++) this.k.face(last[i - 1], row[i - 1], row[i], last[i])
      last = row
    }
    this.cut()
  }
  // A full rosette of plump petals, tier on tier.
  rose(at: T.Vector3, axis: T.Vector3, r: number, petals: number, spin: number, tiers = 3) {
    const q = turnTo(axis, spin)
    for (let j = 0; j < tiers; j++) {
      const n = Math.max(4, petals - 2 * j),
        R = r * (1 - 0.3 * j)
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5 * j) * 2 * Math.PI) / n
        const way = new T.Vector3(Math.cos(a), Math.sin(a), 0.12 + 0.3 * j).applyQuaternion(q)
        const root = at.clone().addScaledVector(axis, r * 0.13 * j).addScaledVector(way, R * 0.12)
        this.pod(root, way, axis, R * 0.92, (R * 2.5 * Math.PI) / n * 0.92, r * 0.2)
      }
    }
    this.dome(at.clone().addScaledVector(axis, r * 0.15 * tiers), q, r * 0.2, r * 0.17)
  }
  // A pointed leaf folded on its rib. The tip falls by `drop`.
  leaf(at: T.Vector3, to: T.Vector3, up: T.Vector3, width: number, drop: number) {
    const dir = to.clone().sub(at),
      length = dir.length()
    dir.normalize()
    const side = up.clone().cross(dir).normalize(),
      out = dir.clone().cross(side).normalize()
    const k = this.k,
      rows = this.fine ? [0, 0.3, 0.6, 0.85, 1] : [0, 0.45, 1]
    let last: number[] = []
    for (const t of rows) {
      const w = width * 0.5 * Math.sin(Math.PI * Math.min(0.97, 0.12 + 0.88 * t)) ** 0.75 * (t === 1 ? 0 : 1)
      const row = [-1, 0, 1].map((e) => {
        v.copy(at)
          .addScaledVector(dir, t * length)
          .addScaledVector(side, e * w)
          .addScaledVector(out, width * 0.3 * Math.sin(Math.PI * t) + (e ? -0.22 * w : 0) - drop * t * t)
        const mix = tint.setHex(this.deep).lerp(new T.Color(this.color), 0.3 + 0.7 * Math.min(1, t * 1.6) * (e ? 1 : 0.86)).getHex()
        return k.vertex([v.x, v.y, v.z], spot('petal', (e + 1) / 2, t), mix)
      })
      if (last.length) for (let j = 1; j < 3; j++) k.face(last[j - 1], row[j - 1], row[j], last[j])
      last = row
    }
    this.cut()
  }
}
const V = (u: number, y: number, d: number) => new T.Vector3(u, y, d)
// Weathered whitewash over gilding: A47099 shows it greyer than the sunlit walls.
const cream = 0xb4b1a8,
  creamDeep = 0x3f362b,
  leafGold = 0xb3ad9b,
  goldDeep = 0x352b1e
// The chest is half an octagon under the spray, wider at its lip.
export const chest = { low: 3.31, high: 3.65 }
export function chestRing(y: number): [number, number][] {
  const t = (y - chest.low) / (chest.high - chest.low),
    w = 0.33 + 0.06 * t,
    d = 0.33 + 0.07 * t
  return [[-w, 0], [-w, d * 0.45], [-w * 0.52, d], [w * 0.52, d], [w, d * 0.45], [w, 0]]
}
// The spray over the chest, from A47099 and the frontal plate enlarged side by
// side: a pyramid of blooms rising against the trellis, broad leaves breaking
// over the lip, and three hanging clusters. Which flower is which is inferred.
export function spray(k: Carver, fine: boolean, color = cream, deep = creamDeep) {
  const f = new Florist(k, color, deep, fine),
    roll = dice(1925)
  // Profile of the heap: half width and reach at a height.
  const reach = (y: number) => {
    const t = Math.max(0, Math.min(1.25, (4.27 - y) / 0.58))
    return { w: 0.05 + 0.42 * t ** 0.62, d: 0.08 + 0.33 * t ** 0.62 }
  }
  const on = (y: number, a: number) => {
    const { w, d } = reach(y)
    return V(w * Math.sin(a), y, 0.02 + d * Math.cos(a) ** 0.75)
  }
  const out = (y: number, a: number) => V(Math.sin(a) * 0.9, 0.55, Math.cos(a)).normalize()
  // A dark core keeps the gaps between flowers deep.
  let last: number[] = []
  const uv = spot('plain', 0.5, 0.5)
  for (const y of [3.62, 3.8, 4.0, 4.17]) {
    const row = [-1.5, -0.8, 0, 0.8, 1.5].map((a) => {
      const p = on(y, a).multiply(V(0.78, 0.985, 0.7))
      return k.vertex([p.x, p.y, p.z], uv, new T.Color(color).lerp(new T.Color(deep), 0.55).getHex())
    })
    if (last.length) for (let j = 1; j < 5; j++) k.face(last[j - 1], last[j], row[j], row[j - 1])
    last = row
  }
  k.smooth()
  // Named blooms, read off the frontal plate.
  const blooms: [y: number, a: number, r: number, n: number, tiers: number][] = [
    [4.15, 0.1, 0.07, 6, 2],
    [4.07, -0.7, 0.085, 7, 3],
    [4.05, 0.75, 0.085, 8, 3],
    [4.02, 0.05, 0.095, 8, 3],
    [3.93, -0.42, 0.115, 9, 3],
    [3.92, 0.5, 0.125, 13, 3],
    [3.91, -1.15, 0.1, 7, 3],
    [3.9, 1.2, 0.1, 7, 3],
    [3.81, 0.02, 0.115, 9, 3],
    [3.8, -0.75, 0.11, 8, 3],
    [3.8, 0.88, 0.11, 8, 3],
    [3.76, -0.36, 0.085, 7, 2],
    [3.75, 0.42, 0.085, 7, 2],
    [3.76, -1.36, 0.09, 7, 2],
    [3.75, 1.36, 0.09, 7, 2],
  ]
  for (const [y, a, r, n, tiers] of blooms) {
    // The plates carry the heap well down over the front of the chest.
    const low = 4.2 - (4.2 - y) * 1.28
    if (y < 3.85) f.rose(on(low, a), out(low, a), r * 0.9, n, roll() * 6, fine ? tiers : 2)
  }
  // Knobs of fruit piled to a peak, each bedded against the next.
  const knobs = fine ? 132 : 46
  for (let i = 0; i < knobs; i++) {
    const t = (i + 0.5) / knobs,
      y = 4.27 - 0.52 * t ** 0.8,
      a = -1.5 + 3 * ((i * 0.618 + 0.06 * roll()) % 1)
    const w = (fine ? 0.042 : 0.06) * (0.75 + 0.6 * roll())
    f.dome(on(y, a).addScaledVector(out(y, a), -0.35 * w), turnTo(out(y, a).add(V(0.4 * (roll() - 0.5), 0.3 * roll(), 0)), roll() * 6), w, w * 1.15)
  }
  // Two ribbed gourds and a small one bedded in the heap. A47099.
  for (const [y, a, r] of [[3.93, 0.78, 0.125], [3.84, -0.16, 0.115], [3.82, -1.15, 0.085]]) {
    const o = V(Math.sin(a), 0.2, Math.cos(a)).normalize()
    f.gourd(on(y, a).addScaledVector(o, -0.35 * r), o, r)
  }
  // Plump leaves packed between, all sweeping down and out.
  const many = fine ? 60 : 18
  for (let i = 0; i < many; i++) {
    const y = 4.17 - 0.58 * ((i * 0.7549) % 1),
      a = -1.5 + 3 * ((i * 0.5698 + 0.13) % 1)
    const root = on(y + 0.03, a).add(out(y, a).multiplyScalar(-0.006))
    const l = 0.09 + 0.06 * roll()
    const way = V(Math.sin(a) * 0.75 + (roll() - 0.5) * 0.9, -0.85, Math.cos(a) * 0.55)
    f.pod(root, way, out(y, a), l, l * (0.5 + 0.2 * roll()), 0.032)
  }
  // Buds along the crest.
  for (let i = 0; i < (fine ? 11 : 4); i++) {
    const a = -1.3 + (2.6 * i) / 10
    const p = on(4.19 - 0.24 * Math.abs(a) ** 0.8, a)
    f.dome(p, turnTo(V(Math.sin(a), 0.9, 0.5), 0), 0.026 + 0.01 * roll(), 0.036)
  }
  // Clusters over the lip: a pair at the angles, a shorter one left of centre.
  const strands: [u: number, d: number, top: number, end: number, wide: number][] = [
    [-0.44, 0.19, 3.76, 3.36, 0.115],
    [-0.35, 0.3, 3.74, 3.47, 0.09],
    [0.02, 0.41, 3.68, 3.5, 0.08],
    [0.44, 0.21, 3.76, 3.31, 0.125],
    [0.33, 0.33, 3.74, 3.42, 0.1],
  ]
  for (const [u, d, top, end, wide] of strands) {
    // Named as cubes in print. The plates show them worn round, like berries.
    const n = Math.round((top - end) / (fine ? 0.0135 : 0.035))
    for (let i = 0; i < n; i++) {
      const t = i / n,
        a = i * 2.4,
        r = wide * (1 - t) ** 0.6
      const w = (fine ? 0.033 : 0.044) * (1.08 - 0.25 * t)
      const c = V(u + r * Math.cos(a), top + 0.03 - (top - end) * t, d + r * Math.sin(a) * 0.8)
      const way = V(Math.cos(a) * 0.8 + u * 0.8, 0.15, Math.max(0.1, Math.sin(a)) + 0.6)
      f.dome(c, turnTo(way, i), w, w * 1.2)
    }
    // Leaves lap over the berries like scales, ending in a point.
    if (fine)
      for (let i = 0; i < 15; i++) {
        const t = (i + 0.5) / 15,
          a = i * 2.4 + u * 9,
          q = wide * 0.95 * (1 - t) ** 0.55
        const e = V(u + q * Math.cos(a), top + 0.05 - (top - end) * t, d + 0.02 + Math.abs(q * Math.sin(a)) * 0.9)
        f.pod(e, V(Math.cos(a) * 0.35, -1, 0.12), V(Math.cos(a) * 0.8, 0.25, 0.7), 0.085 - 0.02 * t, 0.062 - 0.015 * t, 0.026)
      }
    for (const s of [-1, 1])
      f.pod(V(u + s * 0.02, top + 0.04, d + 0.03), V(s * 0.4, -1, 0.15), V(s * 0.3, 0.2, 1), 0.17, 0.075, 0.035)
  }
}
// The niche on the face of a pier: a grille of four openings by five between
// fluted margins, with carved flowers below and above. The one toward the
// shops is bright red.
export const niche = { half: 0.37, low: 1.28, high: 3.25, depth: 0.16 }
export function panel(k: Carver, fine: boolean, color = leafGold, deep = goldDeep, flowers = true) {
  const back = -niche.depth,
    face = back + 0.085
  const { half } = niche
  const f = new Florist(k, color, deep, fine),
    roll = dice(577)
  // Bars and margins.
  const inner = 0.225,
    low = 1.86,
    high = 2.8
  for (let j = 0; j <= 4; j++) k.block(-inner + (j * 2 * inner) / 4, low, face, 0.026, high - low, 0.04, color, 0.95)
  for (let j = 0; j <= 5; j++) k.block(0, low + (j * (high - low)) / 5 - 0.012, face + 0.004, 2 * inner, 0.024, 0.04, color)
  for (const s of [-1, 1]) {
    const u = s * (half + inner + 0.013) * 0.5
    k.block(u, 1.8, face - 0.006, half - inner - 0.013, 1.06, 0.05, color, 0.8)
    for (const e of [-0.042, -0.014, 0.014, 0.042]) k.block(u + e, 1.8, face + 0.022, 0.016, 1.05, 0.012, color, 0.95)
  }
  if (!flowers) return
  // Ground of either cluster.
  k.block(0, niche.low, back + 0.03, 2 * half - 0.01, 0.56, 0.05, deep, 0.7)
  k.block(0, 2.8, back + 0.03, 2 * half - 0.01, niche.high - 2.8, 0.05, deep, 0.7)
  const lie = back + 0.07
  const axis = (a = 0, b = 0) => V(a, b, 1).normalize()
  const blooms: [u: number, y: number, r: number, n: number, tiers: number][] = [
    // Above: two open cups and a rosette in the shade of the chest.
    [0.12, 2.98, 0.13, 6, 2],
    [-0.19, 2.94, 0.12, 6, 2],
    [-0.09, 3.13, 0.13, 12, 3],
    [0.27, 3.14, 0.075, 7, 2],
    [0.15, 3.19, 0.055, 6, 2],
    [-0.29, 3.12, 0.06, 7, 2],
    // Below: one broad flower, three smaller, a striped one at the foot.
    [-0.03, 1.72, 0.17, 8, 2],
    [-0.2, 1.55, 0.095, 8, 3],
    [0.17, 1.54, 0.09, 7, 3],
    [-0.17, 1.4, 0.075, 7, 3],
    [0.03, 1.39, 0.095, 11, 3],
    [0.27, 1.42, 0.06, 7, 2],
    [-0.3, 1.66, 0.05, 6, 2],
    [0.28, 1.7, 0.055, 6, 2],
  ]
  for (const [u, y, r, n, tiers] of blooms)
    f.rose(V(u, y, lie + 0.012), axis((roll() - 0.5) * 0.5, 0.15 + 0.2 * roll()), r * 1.18, r > 0.11 ? n + 4 : n, roll() * 6, fine ? 3 : tiers - 1)
  const n = fine ? 190 : 26
  for (let i = 0; i < n; i++) {
    const upper = i % 2 === 0
    const u = (((i * 0.7549) % 1) - 0.5) * 2 * (half - 0.03),
      y = upper ? 2.72 + 0.5 * ((i * 0.5698) % 1) : 1.31 + 0.6 * ((i * 0.5698) % 1)
    const a = roll() * 6.3,
      l = 0.075 + 0.04 * roll()
    const du = l * Math.cos(a)
    f.pod(V(Math.abs(u + du) > half ? u - du : u, y, lie - 0.022), V(du, l * Math.sin(a), 0.01), V(0, 0, 1), l, l * 0.62, 0.032)
  }
  for (let i = 0; i < (fine ? 26 : 6); i++) {
    const side = i % 2 ? 1 : -1,
      upper = i % 4 < 2
    const y = upper ? 2.76 + 0.3 * roll() : 1.32 + 0.5 * roll()
    f.dome(V(side * (half - 0.03 - 0.1 * roll()), y, lie - 0.005), turnTo(axis(), 0), 0.03, 0.036)
  }
}
export { V }
export const tileMetres = atlas.square[2] / atlas.square[4]
