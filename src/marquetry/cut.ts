// A shape cut into small pieces, each with simpler stand-ins, so that every
// part of it can be drawn at the detail its distance needs. Neighbouring
// pieces are joined and simplified together, with the rim of the joined part
// kept, then cut again. Any mix of steps chosen by `cut` therefore closes
// without a gap. After Karis, Stubbe and Wihlidal, "Nanite: A Deep Dive",
// SIGGRAPH 2021, with meshoptimizer doing the cutting and simplifying.
import { exposed } from './exposed.ts'
import { unlike } from './likeness.ts'
import { MeshoptClusterizer, MeshoptSimplifier } from 'meshoptimizer'

export const ready = Promise.all([MeshoptClusterizer.ready, MeshoptSimplifier.ready])

const triangles = 512
const together = 4
// A shape is not simplified below this.
const least = 48
// Two corners look alike if their light and colour are no further apart, squared.
const alike = 0.06
// A step that is off by less than this, as a share of how far it reaches, needs no comparing.
const slight = 0.02
// What twice the error costs beside how unlike the shape a step is.
const dear = 0.03
// How far off a step may be, as a share of how large the shape is, before it counts as rough. A
// rough one is right for a handful of dots, but it also stands there while finer ones are on
// their way. So it has to look like the shape and may not reach beyond it.
const likeness = 0.1
// In a mass of leaves each step counts as this much further off than those below it, or many
// steps would share one error and be taken at once. What they are really off is measured.
const rung = 1.12
// What growing adds to the error in such a mass, beside what it adds elsewhere.
const blot = 0.5
// Steps are compared with what they stand for from this many triangles down.
const plenty = 2048
// A plant far away covers a handful of dots, and there may be a hundred thousand of them. How
// far off its steps are is measured in pictures (measure.ts), so it may go on to this.
export const fewest = 6

export type Clusters = {
  /** Corners of all pieces of all steps, into the vertices given. */
  index: Uint32Array
  /** First corner and number of corners of each piece. */
  first: Uint32Array
  count: Uint32Array
  /** Ball around each piece, for hiding: x, y, z, radius. */
  ball: Float32Array
  /** The step that made each piece, or -1 for the pieces of the whole shape. */
  step: Int32Array
  /** Ball and error of each step: x, y, z, radius, error. */
  steps: Float32Array
  /** Of each step the largest parts that go with it: x, y, z and how long each is, and how far off it is at most without. */
  goes?: number[][]
  /** Pieces that each step replaces: where they begin in `from`, one more than there are steps. */
  begin: Uint32Array
  from: Uint32Array
  /** The simplest pieces, which nothing replaces. */
  top: Uint32Array
  /** Vertices beyond those given: which one each is like, and where it stands. */
  like: Uint32Array
  stand: Float32Array
  /** Their further numbers. */
  looks: Float32Array
}

type Piece = { index: Uint32Array; ball: number[]; step: number; replaced: boolean }
type Step = { ball: number[]; error: number; goes: number[]; from: Piece[] }

// The vertices of a shape and those that its simpler steps add.
class Vertices {
  position: Float32Array
  extra: Float32Array
  place: Uint32Array
  count: number
  readonly given: number
  readonly size: number
  readonly like: number[] = []
  // Which given vertex each of them stood on at first, and which vertex it was made from.
  readonly home: number[] = []
  readonly made: number[] = []
  /** Of a mass of leaves, how much of its part shows from anywhere, for each given vertex. */
  shows?: Float32Array
  constructor(position: Float32Array, extra: Float32Array, size: number) {
    this.position = position
    this.extra = extra
    this.size = size
    this.given = this.count = position.length / 3
    this.place = MeshoptSimplifier.generatePositionRemap(position, 3)
  }
  private grow() {
    const wider = <A extends Float32Array | Uint32Array>(old: A): A => {
      const list = new (old.constructor as new (n: number) => A)(2 * old.length)
      list.set(old)
      return list
    }
    this.position = wider(this.position)
    this.extra = wider(this.extra)
    this.place = wider(this.place)
  }
  showing(v: number) {
    // Close by, somebody may look between the leaves from where nobody looked here.
    return Math.max(0.02, this.shows?.[v < this.given ? v : this.like[v - this.given]] ?? 1)
  }
  /** How far off growing has taken the corners of some triangles, step after step, as an error. */
  drift(index: Uint32Array) {
    const { position, given, home } = this
    let far = 0
    for (const v of index) {
      if (v < given) continue
      const from = home[v - given]
      let sum = 0
      for (let k = 0; k < 3; k++) sum += (position[3 * v + k] - position[3 * from + k]) ** 2
      far = Math.max(far, sum)
    }
    // A part grows to both sides, see `growth`.
    return Math.sqrt(far) / (0.5 * apart * (Math.SQRT2 - 1))
  }
  /** One like `v`, further from the middle of its part, or only from its `axis`. */
  add(v: number, middle: number[], by: number, places: Map<number, number>, axis?: number[]) {
    if (3 * this.count >= this.position.length) this.grow()
    const { position, extra, size } = this
    const to = this.count++
    const off = middle.map((m, k) => position[3 * v + k] - m)
    const along = axis ? axis.reduce((sum, a, k) => sum + a * off[k], 0) : 0
    for (let k = 0; k < 3; k++) {
      const on = axis ? along * axis[k] : 0
      position[3 * to + k] = middle[k] + on + (axis ? by * by : by) * (off[k] - on)
    }
    extra.copyWithin(size * to, size * v, size * (v + 1))
    const at = this.place[v]
    if (!places.has(at)) places.set(at, to)
    this.place[to] = places.get(at)!
    this.like.push(v < this.given ? v : this.like[v - this.given])
    this.home.push(v < this.given ? v : this.home[v - this.given])
    this.made.push(v)
    return to
  }
  /** One that stands where `v` does and looks like another. */
  dressed(v: number, as: number) {
    const to = this.add(v, [0, 0, 0], 1, new Map([[this.place[v], this.place[v]]]))
    const { extra, size, given } = this
    extra.copyWithin(size * to, size * as, size * (as + 1))
    this.like[to - given] = as < given ? as : this.like[as - given]
    return to
  }
}

// The usual length of a side, measured where most of the surface is.
function side(index: Uint32Array, p: Float32Array) {
  let sum = 0,
    all = 0
  for (let t = 0; t < index.length; t += 3)
    for (let k = 0; k < 3; k++) {
      const a = 3 * index[t + k],
        b = 3 * index[t + ((k + 1) % 3)]
      const d = (p[a] - p[b]) ** 2 + (p[a + 1] - p[b + 1]) ** 2 + (p[a + 2] - p[b + 2]) ** 2
      sum += d
      all += Math.sqrt(d)
    }
  return all ? sum / all : 0
}

// The smallest ball found quickly around some balls.
function around(balls: number[][]): number[] {
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity]
  for (const b of balls)
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], b[k] - b[3])
      hi[k] = Math.max(hi[k], b[k] + b[3])
    }
  const c = [0, 1, 2].map((k) => (lo[k] + hi[k]) / 2)
  let r = 0
  for (const b of balls) r = Math.max(r, Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2]) + b[3])
  return [...c, r]
}

function ballOf(index: Uint32Array, p: Float32Array): number[] {
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity]
  for (const v of index)
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], p[3 * v + k])
      hi[k] = Math.max(hi[k], p[3 * v + k])
    }
  const c = [0, 1, 2].map((k) => (lo[k] + hi[k]) / 2)
  let r = 0
  for (const v of index)
    r = Math.max(r, Math.hypot(p[3 * v] - c[0], p[3 * v + 1] - c[1], p[3 * v + 2] - c[2]))
  return [...c, r]
}

let head = new Int32Array(0)
// Cut by place alone: hard edges and separate leaves do not end a piece early.
// A mass of leaves is cut into bunches of whole leaves, small enough that other plants hide many of
// them. Halved again and again across its longest side.
const bunch = 128
function bunches(index: Uint32Array, p: Float32Array, place: Uint32Array): Uint32Array[] {
  if (index.length <= 3 * bunch) return [index]
  const parent = new Map<number, number>()
  const find = (v: number) => {
    let at = v
    while (parent.get(at) !== at) at = parent.get(at)!
    while (parent.get(v) !== at) {
      const next = parent.get(v)!
      parent.set(v, at)
      v = next
    }
    return at
  }
  for (const v of index) if (!parent.has(place[v])) parent.set(place[v], place[v])
  for (let t = 0; t < index.length; t += 3)
    for (const v of [index[t + 1], index[t + 2]]) parent.set(find(place[v]), find(place[index[t]]))
  const parts = new Map<number, { from: number[]; middle: number[] }>()
  for (let t = 0; t < index.length; t += 3) {
    const at = find(place[index[t]])
    let part = parts.get(at)
    if (!part) parts.set(at, (part = { from: [], middle: [0, 0, 0] }))
    part.from.push(t)
    for (let j = 0; j < 9; j++) part.middle[j % 3] += p[3 * index[t + Math.floor(j / 3)] + (j % 3)]
  }
  const cornersOf = (from: number[]) =>
    Uint32Array.from(from.flatMap((t) => [index[t], index[t + 1], index[t + 2]]))
  const out: Uint32Array[] = []
  const small: { from: number[]; middle: number[] }[] = []
  for (const { from, middle } of parts.values())
    // A long branch is cut like any other surface.
    if (from.length > bunch) out.push(...split(cornersOf(from), p, place, bunch))
    else small.push({ from, middle: middle.map((v) => v / (3 * from.length)) })
  // What lies near each other in space also comes together in a bunch, sixteen triangles at a time,
  // as the card draws them.
  const halve = (some: typeof small, most: number): (typeof small)[] => {
    const all = some.reduce((n, { from }) => n + from.length, 0)
    if (all <= most || some.length < 2) return some.length ? [some] : []
    const wide = [0, 1, 2].map((k) => {
      const at = some.map(({ middle }) => middle[k])
      return Math.max(...at) - Math.min(...at)
    })
    const k = wide.indexOf(Math.max(...wide))
    some.sort((a, b) => a.middle[k] - b.middle[k])
    // Full bunches on one side, whatever is left over on the other.
    const goal = Math.ceil(all / 2 / most) * most
    let sum = 0,
      cut = 0
    while (cut < some.length - 1 && (!cut || sum + some[cut].from.length <= goal))
      sum += some[cut++].from.length
    return [...halve(some.slice(0, cut), most), ...halve(some.slice(cut), most)]
  }
  for (const some of halve(small, bunch))
    out.push(
      cornersOf(
        halve(some, 16)
          .flat()
          .flatMap(({ from }) => from),
      ),
    )
  return out
}
function split(
  index: Uint32Array,
  p: Float32Array,
  place: Uint32Array,
  most = triangles,
): Uint32Array[] {
  if (index.length <= 3 * most) return [index]
  const welded = index.map((v) => place[v])
  const {
    meshlets,
    vertices,
    triangles: corners,
    meshletCount,
  } = MeshoptClusterizer.buildMeshletsFlex(welded, p, 3, 255, most / 4, most, 0, 2)
  // The cutter answers in places. Find the corners each triangle came from, by
  // its lowest place, which few triangles share.
  if (head.length < place.length) head = new Int32Array(2 * place.length)
  const next = new Int32Array(index.length / 3)
  const low = (a: number, b: number, c: number) => Math.min(a, b, c)
  for (let i = 0; i < index.length; i += 3) head[low(welded[i], welded[i + 1], welded[i + 2])] = -1
  for (let i = 0; i < index.length; i += 3) {
    const at = low(welded[i], welded[i + 1], welded[i + 2])
    next[i / 3] = head[at]
    head[at] = i / 3
  }
  const pieces: Uint32Array[] = []
  for (let m = 0; m < meshletCount; m++) {
    const v0 = meshlets[4 * m],
      t0 = meshlets[4 * m + 1],
      n = meshlets[4 * m + 3]
    const piece = new Uint32Array(3 * n)
    for (let t = 0; t < n; t++) {
      const a = vertices[v0 + corners[t0 + 3 * t]],
        b = vertices[v0 + corners[t0 + 3 * t + 1]],
        c = vertices[v0 + corners[t0 + 3 * t + 2]]
      const at = low(a, b, c)
      for (let last = -1, k = head[at]; ; last = k, k = next[k]) {
        const [x, y, z] = [welded[3 * k], welded[3 * k + 1], welded[3 * k + 2]]
        if (!(
          (x === a && y === b && z === c) ||
          (x === b && y === c && z === a) ||
          (x === c && y === a && z === b)
        ))
          continue
        if (last < 0) head[at] = next[k]
        else next[last] = next[k]
        for (let j = 0; j < 3; j++) piece[3 * t + j] = index[3 * k + j]
        break
      }
    }
    pieces.push(piece)
  }
  return pieces
}

// Neighbours that share the most rim go together. Loose parts join what is near.
function groups(pieces: Piece[], place: Uint32Array): number[][] {
  const rim = new Map<number, number[]>()
  const span = place.length
  pieces.forEach(({ index }, i) => {
    const seen = new Map<number, number>()
    for (let t = 0; t < index.length; t += 3)
      for (let k = 0; k < 3; k++) {
        const a = place[index[t + k]],
          b = place[index[t + ((k + 1) % 3)]]
        const e = Math.min(a, b) * span + Math.max(a, b)
        seen.set(e, (seen.get(e) ?? 0) + 1)
      }
    for (const [e, n] of seen)
      if (n === 1) {
        const at = rim.get(e)
        if (at) at.push(i)
        else rim.set(e, [i])
      }
  })
  const beside = pieces.map(() => new Map<number, number>())
  for (const at of rim.values())
    for (const a of at) for (const b of at) if (a !== b) beside[a].set(b, (beside[a].get(b) ?? 0) + 1)
  const free = new Set(pieces.keys())
  const found: number[][] = []
  for (const start of pieces.keys()) {
    if (!free.delete(start)) continue
    const group = [start]
    while (group.length < together && free.size) {
      const score = new Map<number, number>()
      for (const g of group)
        for (const [b, n] of beside[g]) if (free.has(b)) score.set(b, (score.get(b) ?? 0) + n)
      let best = -1,
        most = 0
      for (const [b, n] of score) if (n > most) [best, most] = [b, n]
      if (best < 0) {
        const [x, y, z, r] = pieces[start].ball
        let near = 4 * r
        for (const b of free) {
          const o = pieces[b].ball
          const d = Math.hypot(o[0] - x, o[1] - y, o[2] - z)
          if (d < near) [best, near] = [b, d]
        }
      }
      if (best < 0) break
      free.delete(best)
      group.push(best)
    }
    found.push(group)
  }
  return found
}

// Places on the rim of a sheet with a front and a back. Both lie in one plane, so
// moving the rim along it looks free of error, though the sheet would fray.
function rims(index: Uint32Array, p: Float32Array, place: Uint32Array) {
  const found = new Uint8Array(place.length)
  const span = place.length
  const faces = new Map<number, number[][]>()
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [3 * index[t], 3 * index[t + 1], 3 * index[t + 2]]
    const [ux, uy, uz] = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]]
    const [vx, vy, vz] = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]]
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
    const long = Math.hypot(...n)
    if (!long) continue
    for (let k = 0; k < 3; k++) n[k] /= long
    for (let k = 0; k < 3; k++) {
      const [v, w] = [place[index[t + k]], place[index[t + ((k + 1) % 3)]]]
      const e = Math.min(v, w) * span + Math.max(v, w)
      const others = faces.get(e)
      if (!others) {
        faces.set(e, [n])
        continue
      }
      others.push(n)
    }
  }
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  for (const [e, all] of faces) {
    if (all.length !== 2 || dot(all[0], all[1]) > -0.9) continue
    found[e % span] = found[Math.floor(e / span)] = 1
  }
  return found
}

function areaOf(index: Uint32Array, t: number, p: Float32Array) {
  const [a, b, c] = [3 * index[t], 3 * index[t + 1], 3 * index[t + 2]]
  const [ux, uy, uz] = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]]
  const [vx, vy, vz] = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]]
  return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2
}

// Leaves, petals, beads and bars that touch nothing else cannot be simplified by
// moving their corners: each needs a few triangles, however small it is. So once
// they are too small to be told apart, some are left out at random and the others
// grow, so that they cover as much as all did before. After Cook, Halstead, Planck
// and Ryu, "Stochastic Simplification of Aggregate Detail", SIGGRAPH 2007.
//
// A part this many times longer than an error that shows may be left out.
const apart = 8
// In a mass of leaves nobody can tell which one went, or that the others grew, as long as
// each stays about as small as a dot. The error is this share of how wide a leaf is by its
// surface, and of how far it grew. Checked against whole plants with 64 samples a dot:
// about as far off as four samples a dot are by themselves.
const leaf = 0.55,
  grown = 0.25
// How far off a part is once it has grown. A leaf may grow a little unseen, but the end
// of a long bar goes far. Where half of all leaves go, the others grow by the root of
// two, which is taken for the same error.
const growth = (long: number, by: number) => (long * (by - 1)) / (apart * (Math.SQRT2 - 1))
type Bit = {
  from: number[]
  lo: number[]
  hi: number[]
  area: number
  stays: boolean
  /** Leaf, petal or stem, if the maker says so. */
  sort: number
  /** How much of it shows from anywhere, as a share. */
  shown: number
}
// The parts of a shape that do not touch, and which one a corner belongs to.
function bitsOf(index: Uint32Array, held: Uint8Array, vertices: Vertices, sorts?: ArrayLike<number>) {
  const { place, position: p, like } = vertices
  const parent = new Map<number, number>()
  const find = (i: number) => {
    let at = i
    while (parent.get(at) !== at) at = parent.get(at)!
    while (parent.get(i) !== at) {
      const next = parent.get(i)!
      parent.set(i, at)
      i = next
    }
    return at
  }
  for (const v of index) if (!parent.has(place[v])) parent.set(place[v], place[v])
  for (let t = 0; t < index.length; t += 3) {
    const a = find(place[index[t]])
    parent.set(find(place[index[t + 1]]), a)
    parent.set(find(place[index[t + 2]]), a)
  }
  const bits = new Map<number, Bit>()
  for (let t = 0; t < index.length; t += 3) {
    const at = find(place[index[t]])
    let bit = bits.get(at)
    if (!bit) {
      const lo = [Infinity, Infinity, Infinity],
        hi = [-Infinity, -Infinity, -Infinity]
      const v = index[t]
      const sort = sorts?.[v < sorts.length ? v : like[v - sorts.length]] ?? 0
      bits.set(at, (bit = { from: [], lo, hi, area: 0, stays: false, sort, shown: vertices.showing(v) }))
    }
    bit.from.push(t)
    bit.area += areaOf(index, t, p)
    for (let j = 0; j < 3; j++) {
      const v = index[t + j]
      if (held[v]) bit.stays = true
      for (let k = 0; k < 3; k++) {
        bit.lo[k] = Math.min(bit.lo[k], p[3 * v + k])
        bit.hi[k] = Math.max(bit.hi[k], p[3 * v + k])
      }
    }
  }
  return { bits, of: (v: number) => bits.get(find(place[v]))! }
}
type Bits = ReturnType<typeof bitsOf>
type Simpler = { index: Uint32Array; error: number; of?: Bits }
// Parts of so many triangles can hardly be simplified.
const few = 8
// The parts of a few triangles, and the others.
function parted(all: Bits, index: Uint32Array, which = ({ from }: Bit) => from.length <= few) {
  return [true, false].map((small) => {
    const bits = new Map<number, Bit>(),
      out: number[] = []
    for (const [at, bit] of all.bits) {
      if (which(bit) !== small) continue
      const from = bit.from.map((t) => {
        out.push(index[t], index[t + 1], index[t + 2])
        return out.length - 3
      })
      bits.set(at, { ...bit, from })
    }
    // A part is found by its corners, so the copy must answer as the first does.
    const copy = new Map([...bits].map(([at, bit]) => [all.bits.get(at)!, bit]))
    return { index: new Uint32Array(out), bits: { bits, of: (v: number) => copy.get(all.of(v))! } }
  })
}
function areas({ of }: Bits, index: Uint32Array, p: Float32Array) {
  const found = new Map<Bit, number>()
  for (let t = 0; t < index.length; t += 3) {
    const bit = of(index[t])
    found.set(bit, (found.get(bit) ?? 0) + areaOf(index, t, p))
  }
  return found
}
// A leaf of fewer corners is smaller, since they lie on its outline. It grows until
// it covers as much as before.
const swells = ({ stays, from, area }: Bit, now: number) =>
  !stays && from.length <= 32 && now >= 0.3 * area && now < 0.98 * area
/**
 * By how much each part grows, and how far off a mass of leaves is then. Petals that went
 * are made up for by other petals, never by leaves, or a bed in flower turns green far off.
 */
function balance(all: Bits, now: Map<Bit, number>, massed: boolean) {
  const by = new Map<Bit, number>()
  // Anything larger is a branch, which would not stay where it is.
  const most = 256
  let error = 0
  for (const [bit, area] of now) if (swells(bit, area)) by.set(bit, Math.sqrt(bit.area / area))
  if (!massed) return { by, error }
  const sorts = new Map<number, { all: number; fixed: number; free: number }>()
  for (const bit of all.bits.values()) {
    let sum = sorts.get(bit.sort)
    if (!sum) sorts.set(bit.sort, (sum = { all: 0, fixed: 0, free: 0 }))
    const area = bit.shown * (now.get(bit) ?? 0)
    sum.all += bit.shown * bit.area
    if (!area) error = Math.max(error, leaf * Math.sqrt(bit.shown * bit.area))
    else if (bit.stays || bit.from.length > most) sum.fixed += area
    else sum.free += area * (by.get(bit) ?? 1) ** 2
  }
  const more = new Map<number, number>()
  for (const [sort, { all, fixed, free }] of sorts) {
    const lost = all - fixed - free
    if (lost < 0.01 * all) continue
    const wide = free ? Math.min(2, Math.sqrt(1 + lost / free)) : 1
    more.set(sort, wide)
    const left = lost - free * (wide ** 2 - 1)
    if (left > 0.02 * all) error = Math.max(error, Math.sqrt(left))
  }
  for (const bit of now.keys())
    if (!bit.stays && bit.from.length <= most && more.has(bit.sort))
      by.set(bit, (by.get(bit) ?? 1) * more.get(bit.sort)!)
  for (const [bit, wide] of by) error = Math.max(error, grown * long(bit) * (wide - 1))
  return { by, error }
}
// The way a stalk runs. It covers as much by growing thicker, while a longer one sticks out
// of the plant like a spike. Nothing for a leaf.
function axisOf({ from, area }: Bit, middle: number[], index: Uint32Array, p: Float32Array) {
  let far = 0,
    axis = [0, 0, 0]
  for (const t of from)
    for (let j = 0; j < 3; j++) {
      const off = middle.map((m, k) => p[3 * index[t + j] + k] - m)
      const d = Math.hypot(...off)
      if (d > far) ((far = d), (axis = off.map((v) => v / d)))
    }
  return area < 0.6 * far * far ? axis : undefined
}
// `whole` is what the parts were found in, `index` what is left of it.
function swell(all: Bits, whole: Uint32Array, index: Uint32Array, vertices: Vertices, massed: boolean) {
  const now = areas(all, index, vertices.position)
  const { by } = balance(all, now, massed)
  const made = new Map<number, number>()
  const places = new Map<Bit, Map<number, number>>()
  const axes = new Map<Bit, number[] | undefined>()
  return index.map((v) => {
    const bit = all.of(v)
    const wide = by.get(bit)
    if (!wide) return v
    let to = made.get(v)
    if (to === undefined) {
      if (!places.has(bit)) places.set(bit, new Map())
      const middle = bit.lo.map((n, k) => (n + bit.hi[k]) / 2)
      if (massed && !axes.has(bit)) axes.set(bit, axisOf(bit, middle, whole, vertices.position))
      made.set(v, (to = vertices.add(v, middle, wide, places.get(bit)!, axes.get(bit))))
    }
    return to
  })
}
// How much surface went with loose parts that lost most of theirs. Moving corners
// makes a leaf vanish as soon as its width no longer shows. One leaf is not missed,
// but a lawn or a hedge goes bald.
function lost(all: Bits, less: Uint32Array, p: Float32Array, grow: boolean, massed: boolean) {
  const { bits } = all
  const left = areas(all, less, p)
  if (massed && grow) return balance(all, left, true).error
  let sum = 0,
    whole = 0,
    thinner = 0,
    wider = 0
  for (const bit of bits.values()) {
    const now = left.get(bit) ?? 0
    whole += bit.area
    if (grow && swells(bit, now)) {
      wider = Math.max(wider, growth(long(bit), Math.sqrt(bit.area / now)))
      continue
    }
    if (now < 0.25 * bit.area || (now < 0.6 * bit.area && bit.from.length <= few)) sum += bit.area - now
    // A stem that turns from a tube into a band is only a little narrower.
    else if (now < 0.6 * bit.area) thinner = Math.max(thinner, (bit.area - now) / long(bit))
  }
  // What is missing shows like one hole of that size.
  return Math.max(thinner, wider, whole && sum / whole > 0.02 ? Math.sqrt(sum) : 0)
}
const long = ({ lo, hi }: Bit) => Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2])
// How wide the parts are, by their surface. A wrong tone on a stem shows only once
// its width does, however long its triangles are.
function width({ bits }: Bits) {
  let sum = 0,
    all = 0
  for (const bit of bits.values()) {
    if (!bit.area) continue
    all += bit.area
    sum += bit.area ** 2 / long(bit)
  }
  return all ? sum / all : 0
}
function thin(
  index: Uint32Array,
  goal: number,
  { bits }: Bits,
  vertices: Vertices,
  worst: number,
  massed: boolean,
) {
  // Parts of about one size stand in for each other, the smallest first.
  const loose = [...bits.values()].filter(({ stays }) => !stays).sort((a, b) => long(a) - long(b))
  // Eight at a time, of which every other one goes. Petals only stand in for petals.
  const eights: Bit[][] = []
  const open = new Map<number, Bit[]>()
  for (const bit of loose) {
    let some = open.get(bit.sort)
    if (!some || some.length === 8) {
      open.set(bit.sort, (some = []))
      eights.push(some)
    }
    some.push(bit)
  }
  const out: number[] = []
  let left = index.length,
    error = 0
  const gone = new Set<Bit>(),
    larger = new Map<Bit, number>()
  for (const [i, some] of eights.entries()) {
    if (left <= goal) break
    if (some.length < 2) continue
    const most = long(some[some.length - 1])
    // Leaves should not wait for the stem they stand on. It can go in a later step.
    // Of anything but leaves each part counts, like a letter of a sign. One that
    // goes leaves a hole of its own size.
    const shows = (some: Bit[]) => some.reduce((sum, { area, shown }) => sum + area * shown, 0)
    some.sort((a, b) => a.from[0] - b.from[0])
    const half = some.filter((_, k) => (k + i) % 2)
    // In a mass of leaves those stay that show most.
    const stay = vertices.shows
      ? some
          .map((bit) => ({ bit, worth: bit.shown * (half.includes(bit) ? 1.15 : 1) }))
          .sort((a, b) => b.worth - a.worth)
          .slice(0, half.length)
          .map(({ bit }) => bit)
      : half
    const goes = some.filter((bit) => !stay.includes(bit))
    const wide = Math.sqrt(
      Math.max(...(vertices.shows ? goes : some).map(({ area, shown }) => area * shown)),
    )
    const hole = massed ? leaf * wide : wide
    if (left < 0.75 * index.length && hole > 1.5 * error) break
    const all = shows(some),
      kept = shows(stay)
    if (!kept) continue
    const by = Math.sqrt(all / kept)
    // One that would grow out of proportion shows.
    if (by > 2) continue
    for (const bit of some)
      if (stay.includes(bit)) larger.set(bit, by)
      else {
        gone.add(bit)
        left -= 3 * bit.from.length
      }
    // Those that grow may show more than those that went.
    const widest = leaf * Math.sqrt(Math.max(...stay.map(({ area }) => area))) * by
    const off = by > 1.02 ? Math.max(hole, widest) : hole
    error = Math.max(error, massed ? off : Math.max(hole, growth(most, by)))
    if (error >= worst) return
  }
  if (!gone.size) return
  for (const bit of bits.values()) {
    if (gone.has(bit)) continue
    const by = larger.get(bit)
    const middle = bit.lo.map((n, k) => (n + bit.hi[k]) / 2)
    const axis = by && massed ? axisOf(bit, middle, index, vertices.position) : undefined
    const made = new Map<number, number>(),
      places = new Map<number, number>()
    for (const t of bit.from)
      for (let j = 0; j < 3; j++) {
        const v = index[t + j]
        if (!by) {
          out.push(v)
          continue
        }
        let to = made.get(v)
        if (to === undefined) made.set(v, (to = vertices.add(v, middle, by, places, axis)))
        out.push(to)
      }
  }
  return { index: new Uint32Array(out), error }
}

// Whether something stays within the box of what it stands for, but for a little.
function inside(whole: Uint32Array, index: Uint32Array, position: Float32Array) {
  const boxOf = (index: Uint32Array) => {
    const box = [Infinity, Infinity, Infinity, Infinity, Infinity, Infinity]
    for (const v of index)
      for (let k = 0; k < 3; k++) {
        box[k] = Math.min(box[k], position[3 * v + k])
        box[k + 3] = Math.min(box[k + 3], -position[3 * v + k])
      }
    return box
  }
  const box = boxOf(whole),
    other = boxOf(index)
  const most = 0.03 * Math.hypot(box[0] + box[3], box[1] + box[4], box[2] + box[5])
  return other.every((n, k) => n > box[k] - most)
}

// Without the parts that show least for each triangle they take. The others stay as they are.
function without(whole: Uint32Array, goal: number, { bits }: Bits): Simpler {
  const worth = ({ area, from }: Bit) => area / from.length
  const loose = [...bits.values()].filter(({ stays }) => !stays).sort((a, b) => worth(a) - worth(b))
  const gone = new Set<Bit>()
  let left = whole.length,
    hole = 0
  for (const bit of loose) {
    if (left <= goal) break
    if (left === 3 * bit.from.length) break
    gone.add(bit)
    left -= 3 * bit.from.length
    hole = Math.max(hole, bit.area)
  }
  const out = [...bits.values()].flatMap((bit) =>
    gone.has(bit) ? [] : bit.from.flatMap((t) => [...whole.subarray(t, t + 3)]),
  )
  return { index: new Uint32Array(out), error: Math.sqrt(hole) }
}

// Whether what stands for some triangles has the same edges: towards its neighbours, and where the
// shape itself is open. A dome is often made of open shells laid against each other, and gaps
// would open between them if one drew back.
function sameEdge(whole: Uint32Array, less: Uint32Array, place: Uint32Array) {
  // How often each edge is passed one way more than the other.
  const edges = new Map<number, number>()
  const count = (index: Uint32Array, by: number) => {
    for (let t = 0; t < index.length; t += 3)
      for (let k = 0; k < 3; k++) {
        const from = place[index[t + k]],
          to = place[index[t + ((k + 1) % 3)]]
        const edge = Math.min(from, to) * place.length + Math.max(from, to)
        edges.set(edge, (edges.get(edge) ?? 0) + (from < to ? by : -by))
      }
  }
  count(whole, 1)
  count(less, -1)
  return [...edges.values()].every((n) => !n)
}

/** Simpler by moving all corners of a cell to one of them. That keeps the bulk of a shape. */
function gathered(whole: Uint32Array, goal: number, held: Uint8Array, position: Float32Array) {
  const own = new Map<number, number>()
  const index = whole.map((v) => {
    if (!own.has(v)) own.set(v, own.size)
    return own.get(v)!
  })
  const from = [...own.keys()]
  const places = new Float32Array(3 * from.length)
  from.forEach((v, i) => places.set(position.subarray(3 * v, 3 * v + 3), 3 * i))
  const [less, error] = MeshoptSimplifier.simplifySloppy(
    index,
    places,
    3,
    Uint8Array.from(from, (v) => held[v]),
    goal,
    1,
  )
  const simpler: Simpler = {
    index: Uint32Array.from(less, (i) => from[i]),
    error: error * MeshoptSimplifier.getScale(places, 3),
  }
  return simpler
}

/**
 * The corners of simpler triangles, each looking like the surface it stands for. The simplifier
 * may give a wall the corner of the roof beside it, and the light would run from one to the other.
 * `looks` are the numbers of light and colour.
 */
function dress(whole: Uint32Array, less: Uint32Array, vertices: Vertices, looks: number[]) {
  const { size, place } = vertices
  let { position: p, extra } = vertices
  const n = whole.length / 3
  const u = [0, 0, 0],
    v = [0, 0, 0]
  const face = (list: Uint32Array, t: number, to: Float32Array, at: number) => {
    const a = 3 * list[t],
      b = 3 * list[t + 1],
      c = 3 * list[t + 2]
    for (let k = 0; k < 3; k++) {
      u[k] = p[b + k] - p[a + k]
      v[k] = p[c + k] - p[a + k]
    }
    const x = u[1] * v[2] - u[2] * v[1],
      y = u[2] * v[0] - u[0] * v[2],
      z = u[0] * v[1] - u[1] * v[0]
    const long = Math.hypot(x, y, z) || 1
    to[at] = x / long
    to[at + 1] = y / long
    to[at + 2] = z / long
  }
  // Which way each triangle faces, and all of them around each corner, summed up.
  const faces = new Float32Array(3 * n)
  const number = new Map<number, number>()
  for (const v of whole) if (!number.has(v)) number.set(v, number.size)
  const ways = new Float32Array(3 * number.size)
  const beside = new Map<number, number[]>()
  for (const v of number.keys()) {
    const some = beside.get(place[v])
    if (some) some.push(v)
    else beside.set(place[v], [v])
  }
  for (let t = 0; t < n; t++) {
    face(whole, 3 * t, faces, 3 * t)
    for (let j = 0; j < 3; j++) {
      const at = 3 * number.get(whole[3 * t + j])!
      for (let k = 0; k < 3; k++) ways[at + k] += faces[3 * t + k]
    }
  }
  const f = new Float32Array(3)
  const fits = (v: number) => {
    const at = number.get(v)
    if (at === undefined) return -1
    const x = ways[3 * at],
      y = ways[3 * at + 1],
      z = ways[3 * at + 2]
    return (x * f[0] + y * f[1] + z * f[2]) / (Math.hypot(x, y, z) || 1)
  }
  const unlikely = (a: number, b: number) => {
    let sum = 0
    for (const k of looks) sum += (extra[size * a + k] - extra[size * b + k]) ** 2
    return sum
  }
  // Where each triangle has its middle, and how far it reaches from there. Few shapes need it.
  let middle: Float32Array | undefined
  const reach = () => {
    const out = new Float32Array(4 * n)
    for (let t = 0; t < n; t++) {
      for (let k = 0; k < 3; k++)
        for (let j = 0; j < 3; j++) out[4 * t + k] += p[3 * whole[3 * t + j] + k] / 3
      for (let j = 0; j < 3; j++) {
        let far = 0
        for (let k = 0; k < 3; k++) far += (p[3 * whole[3 * t + j] + k] - out[4 * t + k]) ** 2
        out[4 * t + 3] = Math.max(out[4 * t + 3], Math.sqrt(far))
      }
    }
    return out
  }
  /** The triangle nearest to a simpler one. One that faces elsewhere counts as further away. */
  const nearest = (t: number) => {
    middle ??= reach()
    const m = [0, 0, 0]
    for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) m[k] += p[3 * less[t + j] + k] / 3
    let long = 0
    for (let k = 0; k < 3; k++)
      for (let j = 0; j < 3; j++) long = Math.max(long, Math.abs(p[3 * less[t + j] + k] - m[k]))
    let best = Infinity,
      at = 0
    for (let s = 0; s < n; s++) {
      const x = middle[4 * s] - m[0],
        y = middle[4 * s + 1] - m[1],
        z = middle[4 * s + 2] - m[2]
      const most = best + middle[4 * s + 3]
      if (x * x + y * y + z * z >= most * most) continue
      const turned = 1 - f[0] * faces[3 * s] - f[1] * faces[3 * s + 1] - f[2] * faces[3 * s + 2]
      const far = Math.max(0, Math.sqrt(x * x + y * y + z * z) - middle[4 * s + 3]) + 2 * turned * long
      if (far < best) {
        best = far
        at = s
      }
    }
    return at
  }
  const made = new Map<string, number>()
  const out = less.slice()
  for (let t = 0; t < less.length; t += 3) {
    face(less, t, f, 0)
    let near = -1
    for (let j = 0; j < 3; j++) {
      const v = less[t + j]
      // One that stood beside triangles that face this way keeps its looks. On a round surface
      // that is itself, at an edge it may be another one in the same place.
      const all = beside.get(place[v]) ?? [v]
      let most = -1
      for (const w of all) most = Math.max(most, fits(w))
      if (all.length === 1 && most >= 0.5) continue
      if (near < 0) near = nearest(t)
      // The corner of that triangle that is nearest to this one.
      let as = 0,
        short = Infinity
      for (let k = 0; k < 3; k++) {
        const s = whole[3 * near + k]
        const far = Math.hypot(
          p[3 * s] - p[3 * v],
          p[3 * s + 1] - p[3 * v + 1],
          p[3 * s + 2] - p[3 * v + 2],
        )
        if (far < short) {
          short = far
          as = s
        }
      }
      if (most >= 0.5) {
        let off = Infinity
        for (const w of all) {
          if (fits(w) < most - 0.15) continue
          const by = unlikely(w, as)
          if (by < off || (by === off && w === v)) {
            off = by
            out[t + j] = w
          }
        }
      } else if (unlikely(v, as) > alike) {
        const name = v + ' ' + as
        if (!made.has(name)) {
          made.set(name, vertices.dressed(v, as))
          ;({ position: p, extra } = vertices)
        }
        out[t + j] = made.get(name)!
      }
    }
  }
  return out
}

function surface(index: Uint32Array, p: Float32Array) {
  let sum = 0
  for (let t = 0; t < index.length; t += 3) {
    const a = 3 * index[t],
      b = 3 * index[t + 1],
      c = 3 * index[t + 2]
    const ux = p[b] - p[a],
      uy = p[b + 1] - p[a + 1],
      uz = p[b + 2] - p[a + 2],
      vx = p[c] - p[a],
      vy = p[c + 1] - p[a + 1],
      vz = p[c + 2] - p[a + 2]
    sum += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx)
  }
  return sum
}

/** How far it is through a part from one end to the other, along its sides, give or take a little. */
function reachOf({ from }: Bit, index: Uint32Array, { position: p, place }: Vertices) {
  const beside = new Map<number, number[]>()
  for (const t of from)
    for (let j = 0; j < 3; j++) {
      const a = place[index[t + j]],
        b = place[index[t + ((j + 1) % 3)]]
      for (const [v, w] of [
        [a, b],
        [b, a],
      ]) {
        const some = beside.get(v)
        if (some) some.push(w)
        else beside.set(v, [w])
      }
    }
  // From anywhere to the far end, and from there to the other.
  let at = place[index[from[0]]],
    far = 0
  for (let k = 0; k < 2; k++) {
    const away = new Map([[at, 0]])
    let line = [at]
    while (line.length) {
      const next = new Set<number>()
      for (const v of line)
        for (const w of beside.get(v)!) {
          const long =
            away.get(v)! +
            Math.hypot(p[3 * v] - p[3 * w], p[3 * v + 1] - p[3 * w + 1], p[3 * v + 2] - p[3 * w + 2])
          if (long >= (away.get(w) ?? Infinity) * (1 - 1e-6)) continue
          away.set(w, long)
          next.add(w)
        }
      line = [...next]
    }
    far = 0
    for (const [v, long] of away) if (long > far) ((far = long), (at = v))
  }
  return far
}
/**
 * How far off thin lines are: wires, strokes of letters, rails. One that moves by half its width no longer
 * lies where it did, sinks into what it lies on and has gaps, long before the same shift would show on a wall.
 * So for a line a shift counts up to three times. `error` is how far off all of it is.
 */
function lines(all: Bits, whole: Uint32Array, less: Uint32Array, vertices: Vertices, error: number) {
  const left = new Map<Bit, number[]>()
  for (let t = 0; t < less.length; t += 3) {
    // A step may have added its corners.
    let v = less[t],
      bit = all.of(v)
    while (!bit && v >= vertices.given) bit = all.of((v = vertices.made[v - vertices.given]))
    if (!bit) continue
    const some = left.get(bit)
    if (some) some.push(t)
    else left.set(bit, [t])
  }
  const cornersOf = (from: number[], of: Uint32Array) =>
    Uint32Array.from(from.flatMap((t) => [of[t], of[t + 1], of[t + 2]]))
  let most = error
  for (const bit of all.bits.values()) {
    // Both sides of it count, so this is never too narrow. It may run to and fro, though.
    if (!bit.area || error < 0.02 * (bit.area / (2 * long(bit)))) continue
    const reach = reachOf(bit, whole, vertices),
      wide = bit.area / (2 * reach)
    // Nothing that is wide is off by more than it was told.
    if (Math.min(1.5 * wide, 3 * error) <= most || error < 0.05 * wide) continue
    const own = left.get(bit)
    const off = own
      ? Math.min(wide, strays(cornersOf(bit.from, whole), cornersOf(own, less), vertices.position))
      : wide
    // Thinner than a dot hardly anybody misses it, where a shape may be a dot and a half off.
    const counts = Math.min(1.5 * wide, off * (1 + 2 * Math.min(1, (2 * off) / wide)))
    most = Math.max(most, counts)
  }
  return most
}

const mostParts = 12
/**
 * The largest parts that are no longer there, or hardly. A stud of a clock or a stroke of a letter is next to
 * nothing of all that a picture of the shape shows, and still one looks for it. So whoever judges a step looks there
 * (measure.ts). Thinner than two thirds of a dot nobody misses it.
 */
function goes(all: Bits, less: Uint32Array, p: Float32Array) {
  const left = areas(all, less, p)
  const found: number[][] = []
  for (const bit of all.bits.values()) {
    if (!bit.area || (left.get(bit) ?? 0) >= 0.75 * bit.area) continue
    found.push([...bit.lo.map((v, k) => (v + bit.hi[k]) / 2), long(bit), (0.75 * bit.area) / long(bit)])
  }
  return found
    .sort((a, b) => b[4] - a[4])
    .slice(0, mostParts)
    .flat()
}

/** How far the corners of a shape lie from a simpler one at most, by some two hundred of them. */
function strays(whole: Uint32Array, less: Uint32Array, p: Float32Array) {
  const from = [...new Set(whole)]
  const by = Math.max(1, Math.floor(from.length / 200))
  const a = new Corner(),
    b = new Corner(),
    c = new Corner()
  let most = 0
  for (let i = 0; i < from.length; i += by) {
    const x = p[3 * from[i]],
      y = p[3 * from[i] + 1],
      z = p[3 * from[i] + 2]
    let near = Infinity
    for (let t = 0; t < less.length && near > most; t += 3) {
      a.at(p, less[t], x, y, z)
      b.at(p, less[t + 1], x, y, z)
      c.at(p, less[t + 2], x, y, z)
      near = Math.min(near, toTriangle(a, b, c))
    }
    most = Math.max(most, near)
  }
  return Math.sqrt(most)
}
class Corner {
  x = 0
  y = 0
  z = 0
  at(p: Float32Array, v: number, x: number, y: number, z: number) {
    this.x = p[3 * v] - x
    this.y = p[3 * v + 1] - y
    this.z = p[3 * v + 2] - z
  }
}
/** The square of how far a triangle lies from the middle of all, after Ericson. */
function toTriangle(a: Corner, b: Corner, c: Corner) {
  const abx = b.x - a.x,
    aby = b.y - a.y,
    abz = b.z - a.z,
    acx = c.x - a.x,
    acy = c.y - a.y,
    acz = c.z - a.z
  const at = (v: number, w: number) =>
    (a.x + v * abx + w * acx) ** 2 + (a.y + v * aby + w * acy) ** 2 + (a.z + v * abz + w * acz) ** 2
  const d1 = -(abx * a.x + aby * a.y + abz * a.z),
    d2 = -(acx * a.x + acy * a.y + acz * a.z)
  if (d1 <= 0 && d2 <= 0) return at(0, 0)
  const d3 = -(abx * b.x + aby * b.y + abz * b.z),
    d4 = -(acx * b.x + acy * b.y + acz * b.z)
  if (d3 >= 0 && d4 <= d3) return at(1, 0)
  const vc = d1 * d4 - d3 * d2
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(d1 / (d1 - d3 || 1), 0)
  const d5 = -(abx * c.x + aby * c.y + abz * c.z),
    d6 = -(acx * c.x + acy * c.y + acz * c.z)
  if (d6 >= 0 && d5 <= d6) return at(0, 1)
  const vb = d5 * d2 - d1 * d6
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(0, d2 / (d2 - d6 || 1))
  const va = d3 * d6 - d5 * d4
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6) || 1)
    return at(1 - w, w)
  }
  const all = va + vb + vc || 1
  return at(vb / all, vc / all)
}

// The mean of some numbers over the surface, for each loose part and for all of one sort.
function meansOf({ bits }: Bits, index: Uint32Array, { position, extra, size }: Vertices) {
  const own = new Map<Bit, Float64Array>()
  const sorts = new Map<number, { parts: number; area: number; sum: Float64Array }>()
  for (const bit of bits.values()) {
    if (bit.stays || bit.from.length > 256) continue
    const mean = new Float64Array(size)
    let area = 0
    for (const t of bit.from) {
      const a = areaOf(index, t, position)
      area += a
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < size; k++) mean[k] += (a / 3) * extra[size * index[t + j] + k]
    }
    if (!area) continue
    let all = sorts.get(bit.sort)
    if (!all) sorts.set(bit.sort, (all = { parts: 0, area: 0, sum: new Float64Array(size) }))
    all.parts++
    // The mean is that of what shows.
    all.area += bit.shown * area
    for (let k = 0; k < size; k++) {
      all.sum[k] += bit.shown * mean[k]
      mean[k] /= area
    }
    own.set(bit, mean)
  }
  return { own, sorts }
}
/**
 * One leaf that stands for several has the look of all of them. From far away many leaves
 * share a dot and their mean is seen. Fewer and larger ones with looks of their own would
 * be as motley as a handful, so they come nearer to the mean, by the root of how many are
 * left as chance would have it (after Cook and others, Stochastic Simplification of
 * Aggregate Detail, 2007). `mixes` says which numbers of a vertex are such looks.
 */
function blend(
  before: Bits,
  whole: Uint32Array,
  less: Uint32Array,
  shared: Uint8Array,
  vertices: Vertices,
  mixes: readonly boolean[],
  sorts?: ArrayLike<number>,
) {
  const after = bitsOf(less, shared, vertices, sorts)
  const then = meansOf(before, whole, vertices),
    now = meansOf(after, less, vertices)
  const out = less.slice()
  for (const [bit, mean] of now.own) {
    const all = now.sorts.get(bit.sort)!,
      was = then.sorts.get(bit.sort)
    if (!was || all.parts > 0.95 * was.parts) continue
    const calm = Math.sqrt(all.parts / was.parts)
    const by = Array.from(mean, (m, k) =>
      mixes[k] ? was.sum[k] / was.area + calm * (m - all.sum[k] / all.area) - m : 0,
    )
    const made = new Map<number, number>(),
      places = new Map<number, number>()
    for (const t of bit.from)
      for (let j = 0; j < 3; j++) {
        const v = less[t + j]
        let to = made.get(v)
        if (to === undefined) {
          made.set(v, (to = vertices.add(v, [0, 0, 0], 1, places)))
          const { extra, size } = vertices
          by.forEach((d, k) => d && (extra[size * to! + k] = Math.min(1, extra[size * to! + k] + d)))
        }
        out[t + j] = to
      }
  }
  return out
}

const slack = 0.003, // So little may they stick out, as a share of the size of the whole.
  mostShrunk = 0.2 // One that is far too large for the whole shape would leave it bald.
/**
 * Loose parts that grew until they stick out of the whole shape go back in, whole as they are: a few large leaves that
 * stand for a bush else make a star of it. Gives nothing if that can't be.
 */
function drawnIn(form: Form, index: Uint32Array, shared: Uint8Array, vertices: Vertices) {
  let out: Uint32Array | undefined
  for (const { from, stays, lo, hi } of bitsOf(index, shared, vertices).bits.values()) {
    if (stays) continue
    const reach = extentOf(
      from.flatMap((t) => [...index.subarray(t, t + 3)]),
      vertices.position,
    )
    if (reach.every((far, k) => far <= form.reach[k] + slack * form.size)) continue
    const middle = lo.map((n, k) => (n + hi[k]) / 2)
    const corners = new Map<number, number[]>()
    for (const t of from)
      for (const v of index.subarray(t, t + 3))
        corners.set(
          v,
          [0, 1, 2].map((k) => vertices.position[3 * v + k] - middle[k]),
        )
    // One that is larger than the whole shape one way, as a tall leaf of a flat patch, gets as large as that, and wider
    // the other ways, or the patch goes bald. If it is too large that way as well, all of it gets smaller.
    for (const even of [false, true]) {
      ways.forEach((way, k) => (reach[k] = Math.max(...[...corners.values()].map((p) => dot(way, p)))))
      const fit = ways.map((_, k) => wideOf(form.reach, k) / (wideOf(reach, k) || 1))
      const fits = Math.min(1, ...fit)
      if (fits < mostShrunk) return
      const way = ways[fit.indexOf(fits)]
      if (fits < 1)
        for (const [v, p] of corners) {
          const far = even ? 0 : dot(way, p)
          corners.set(
            v,
            p.map((n, k) => (even ? n * fits : (n - far * way[k]) / fits + far * fits * way[k])),
          )
        }
    }
    ways.forEach((way, k) => {
      reach[k] = dot(way, middle) + Math.max(...[...corners.values()].map((p) => dot(way, p)))
    })
    const by = [0, 0, 0]
    // What is pushed in from one side may come out at another, so it goes round a few times.
    for (let n = 0; n < 12; n++) {
      let most = 0,
        way = ways[0]
      ways.forEach((one, k) => {
        const far = reach[k] + dot(one, by) - form.reach[k]
        if (far > most) ((most = far), (way = one))
      })
      if (most < slack * form.size) break
      for (let k = 0; k < 3; k++) by[k] -= most * way[k]
    }
    out ??= index.slice()
    const made = new Map<number, number>(),
      places = new Map<number, number>()
    for (const t of from)
      for (let j = t; j < t + 3; j++) {
        let to = made.get(index[j])
        if (to === undefined) {
          made.set(index[j], (to = vertices.add(index[j], middle, 1, places)))
          const p = corners.get(index[j])!
          for (let k = 0; k < 3; k++) vertices.position[3 * to + k] = middle[k] + p[k] + by[k]
        }
        out[j] = to
      }
  }
  return out ?? index
}
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

/**
 * Pieces and simpler steps of a shape. `extra` holds `size` further numbers a
 * vertex, such as normal and colour. `weights` says what a change of one is
 * worth in metres, and `shades` what it is worth in lengths of the triangles it
 * spreads over: a wrong tone shows only where it covers a pixel. In a shape that is
 * `massed`, all leaves, nobody can tell which one has grown. `sorts` then tells leaves from
 * petals, by a number for each vertex, and `mixes` which numbers a leaf shares with those it
 * stands for. It ends with no more than `until` triangles, if it can.
 */
export function clusters(
  position: Float32Array,
  index: Uint32Array,
  extra: Float32Array,
  weights: number[],
  shades: number[] = weights.map(() => 0),
  mayThin = true,
  massed = false,
  sorts?: ArrayLike<number>,
  mixes?: readonly boolean[],
  until = least,
): Clusters {
  const vertices = new Vertices(position, extra, weights.length)
  let { place } = vertices
  const rim = rims(index, position, place)
  // Whether its steps are held against pictures, and so may be chosen by what shows.
  const judged = massed && until < least
  if (judged) {
    const bits = bitsOf(index, new Uint8Array(place.length), vertices)
    const first = new Map<Bit, number>()
    vertices.shows = exposed(position, index, (v) => {
      const bit = bits.of(v)
      if (!first.has(bit)) first.set(bit, v)
      return first.get(bit)!
    })
  }
  const form = formOf(index, position)
  const steps: Step[] = []
  const cutUp = judged ? bunches : split
  let level: Piece[] = cutUp(index, position, place).map((index) => ({
    index,
    ball: ballOf(index, position),
    step: -1,
    replaced: false,
  }))
  const all = [...level]
  // Leaves are too many for anyone to follow one, and are measured in pictures.
  const looks = shades.flatMap((n, k) => (n ? [k] : []))
  const rough = massed ? Infinity : likeness * around(level.map(({ ball }) => ball))[3]
  let loose = false
  while (level.length > 1 || level[0].index.length > 3 * until) {
    const joined = groups(level, place)
    // A place used by two groups must stay where it is.
    ;({ position, extra, place } = vertices)
    const owner = new Int32Array(vertices.count).fill(-1)
    joined.forEach((group, g) => {
      for (const i of group)
        for (const v of level[i].index) {
          const at = place[v]
          owner[at] = owner[at] === -1 || owner[at] === g ? g : -2
        }
    })
    const held = new Uint8Array(owner.length),
      shared = new Uint8Array(owner.length)
    for (let v = 0; v < held.length; v++) {
      shared[v] = owner[place[v]] === -2 ? 1 : 0
      held[v] = shared[v] || (!loose && rim[place[v]]) ? 1 : 0
    }
    const sofar = vertices.count
    const above: Piece[] = []
    const kept: Piece[] = []
    for (const group of joined) {
      const parts = group.map((i) => level[i])
      const whole = new Uint32Array(parts.reduce((n, { index }) => n + index.length, 0))
      let at = 0
      for (const { index } of parts) {
        whole.set(index, at)
        at += index.length
      }
      const goal = 3 * Math.floor(whole.length / 6)
      const bits = bitsOf(whole, shared, vertices, sorts)
      const simplify = (some: Uint32Array, bits: Bits, goal: number): Simpler => {
        const across = Math.min(side(some, position), width(bits))
        // Only its own vertices, since all that is handed over gets copied.
        const own = new Map<number, number>()
        const index = some.map((v) => {
          if (!own.has(v)) own.set(v, own.size)
          return own.get(v)!
        })
        const from = [...own.keys()]
        const size = weights.length
        const places = new Float32Array(3 * from.length),
          others = new Float32Array(size * from.length)
        from.forEach((v, i) => {
          for (let k = 0; k < 3; k++) places[3 * i + k] = position[3 * v + k]
          for (let k = 0; k < size; k++) others[size * i + k] = extra[size * v + k]
        })
        const moved = MeshoptSimplifier.simplifyWithAttributes(
          index,
          places,
          3,
          others,
          size,
          weights.map((w, i) => w + shades[i] * across),
          Uint8Array.from(from, (v) => held[v]),
          goal,
          1e9,
          // A wrong tone is no worse than a hole of the same size. Small loose parts
          // may vanish, but not one that closes a neighbour's rim.
          [
            'ErrorAbsolute',
            'ErrorClamped',
            'Permissive',
            ...(mayThin || whole.some((v) => held[v]) ? [] : ['Prune' as const]),
          ],
        )
        const less = Uint32Array.from(moved[0], (i) => from[i])
        return {
          index: less,
          error: Math.max(moved[1], lost(bits, less, position, mayThin, massed)),
          of: bits,
        }
      }
      const enough = ({ index }: Simpler) => index.length > 0 && index.length <= 0.85 * whole.length
      const plain = simplify(whole, bits, goal)
      let best = plain
      if (mayThin && (!enough(best) || best.error > 0)) {
        const limit = () => (enough(best) ? best.error : Infinity)
        const other = thin(whole, goal, bits, vertices, limit(), massed)
        if (other && enough(other)) best = other
        // Leaves of a few triangles can only thin out, while what they stand on can
        // only be simplified. Each by itself does better than either for both.
        const [small, rest] = parted(bits, whole)
        if (small.index.length > 0.15 * whole.length && rest.index.length > 0.15 * whole.length) {
          const half = (n: number) => 3 * Math.floor(n / 6)
          const a = simplify(rest.index, rest.bits, half(rest.index.length))
          const b =
            a.error < limit() &&
            thin(small.index, half(small.index.length), small.bits, vertices, limit(), massed)
          if (b) {
            const index = new Uint32Array(a.index.length + b.index.length)
            index.set(swell(rest.bits, rest.index, a.index, vertices, massed))
            index.set(b.index, a.index.length)
            const both = { index, error: Math.max(a.error, b.error) }
            if (enough(both)) best = both
          }
        }
      }
      if (mayThin && (!enough(best) || best.error > 0)) {
        // Told to halve many leaves at once, the simplifier folds some away and leaves
        // the others as they are. So each is halved by itself.
        const limit = enough(best) ? best.error : Infinity
        const [bent, rest] = parted(
          bits,
          whole,
          (bit) => !bit.stays && bit.from.length > 2 && bit.from.length <= (massed ? 256 : 32),
        )
        if (bent.index.length > 0.4 * whole.length) {
          const out: number[] = []
          let error = 0
          for (const [at, bit] of bent.bits.bits) {
            const from = bit.from.map((_, i) => 3 * i)
            const alone: Bits = { bits: new Map([[at, { ...bit, from }]]), of: () => undefined! }
            const one = { ...bit, from }
            alone.bits.set(at, one)
            alone.of = () => one
            const own = new Uint32Array(bit.from.flatMap((t) => [...bent.index.subarray(t, t + 3)]))
            const less = simplify(own, alone, 3 * Math.ceil(own.length / 6))
            error = Math.max(error, less.error)
            if (error >= limit) break
            for (const v of less.index.length ? swell(alone, own, less.index, vertices, massed) : own)
              out.push(v)
          }
          if (error < limit) {
            const index = new Uint32Array(out.length + rest.index.length)
            index.set(out)
            index.set(rest.index, out.length)
            if (enough({ index, error })) best = { index, error }
          }
        }
      }
      const small = !massed && whole.length <= 3 * plenty
      if (
        enough(best) &&
        (best.error > rough || (small && best.error > slight * around(parts.map(({ ball }) => ball))[3]))
      ) {
        const cells = gathered(whole, goal, held, position)
        const grown = best.of ? swell(best.of, whole, best.index, vertices, massed) : best.index
        const among = [
          { ...best, index: grown },
          plain,
          { ...cells, error: Math.max(cells.error, strays(whole, cells.index, position)) },
          without(whole, goal, bits),
        ].filter(
          (one, i) =>
            enough(one) &&
            // Parts that grew too far are larger by now than any that was there.
            (i !== 0 || (best.error <= rough && inside(whole, grown, vertices.position))) &&
            (i !== 2 ||
              // Where it folds over itself there is more of it than before.
              (sameEdge(whole, cells.index, place) &&
                surface(cells.index, position) <= 1.001 * surface(whole, position))),
        )
        if (looks.length) for (const one of among) one.index = dress(whole, one.index, vertices, looks)
        const each = unlike(
          whole,
          vertices.position,
          among.map(({ index }) => index),
          { extra: vertices.extra, size: vertices.size, which: looks },
        )
        // One that is twice as far off is drawn with more triangles from everywhere, so it has to
        // look better by that much.
        const nearest = Math.min(...among.map(({ error }) => error)) || 1e-9
        among.forEach(({ error }, i) => (each[i] += dear * Math.log2(Math.max(error, 1e-9) / nearest)))
        const closest = Math.min(...each)
        // Without any it waits for other neighbours.
        best = { ...(among[each.indexOf(closest)] ?? { index: whole, error: 0 }), of: undefined }
      }
      if (mayThin && best.of && enough(best))
        best.index = swell(best.of, whole, best.index, vertices, massed)
      if (mixes && enough(best))
        best.index = blend(bits, whole, best.index, shared, vertices, mixes, sorts)
      const fitting = mayThin && enough(best) ? drawnIn(form, best.index, shared, vertices) : best.index
      if (fitting) best.index = fitting
      ;({ position, extra, place } = vertices)
      const { index: less } = best
      // Nobody can tell in a mass of leaves that one grew by a few dots, but one as large as its
      // plant is a blot.
      const moved =
        massed && !judged ? best.error : Math.max(best.error, (judged ? blot : 1) * vertices.drift(less))
      const error = massed || !enough(best) ? moved : lines(bits, whole, less, vertices, moved)
      // Whatever it is made of, it has to keep to the form of the whole shape.
      const holds = fitting && enough(best) && sticksOut(form, less, position) <= mostBeyond
      const found = holds ? cutUp(less, position, place) : []
      if (!found.length) {
        // Try again beside other neighbours, or its rim would open.
        kept.push(...parts)
        continue
      }
      // A simpler step never claims to be better than what it was made from.
      const before = parts.map(({ step }) => steps[step])
      const made = steps.push({
        ball: around(parts.map(({ ball }, i) => before[i]?.ball ?? ball)),
        error: Math.max(error, ...before.map((step) => (judged ? rung : 1) * (step?.error ?? 0))),
        goes: massed ? [] : goes(bits, less, position),
        from: parts,
      })
      for (const part of parts) part.replaced = true
      for (const index of found)
        above.push({ index, ball: ballOf(index, position), step: made - 1, replaced: false })
    }
    if (!above.length) {
      // With every edge in its place it gets no simpler: a grille is all edges. From afar those may go too.
      if (loose) break
      loose = true
      continue
    }
    all.push(...above)
    level = [...above, ...kept]
  }
  // The roughest of all stands for the whole shape alone. If there is too little of it, the one before does.
  for (; steps.length;) {
    const index = all.flatMap(({ replaced, index }) => (replaced ? [] : Array.from(index)))
    if (covered(form, index, position) >= leastCovered * form.covers) break
    for (const piece of steps.pop()!.from) piece.replaced = false
    while (all[all.length - 1].step === steps.length) all.pop()
  }
  const number = new Map(all.map((piece, i) => [piece, i]))
  const out: Clusters = {
    index: new Uint32Array(all.reduce((n, { index }) => n + index.length, 0)),
    first: new Uint32Array(all.length),
    count: new Uint32Array(all.length),
    ball: Float32Array.from(all.flatMap(({ ball }) => ball)),
    step: Int32Array.from(all, ({ step }) => step),
    steps: Float32Array.from(steps.flatMap(({ ball, error }) => [...ball, error])),
    goes: steps.map(({ goes }) => goes),
    begin: new Uint32Array(steps.length + 1),
    from: Uint32Array.from(steps.flatMap(({ from }) => from.map((piece) => number.get(piece)!))),
    top: Uint32Array.from(all.keys()).filter((i) => !all[i].replaced),
    like: Uint32Array.from(vertices.like),
    stand: vertices.position.slice(3 * vertices.given, 3 * vertices.count),
    looks: vertices.extra.slice(vertices.size * vertices.given, vertices.size * vertices.count),
  }
  let at = 0
  all.forEach(({ index }, i) => {
    out.index.set(index, at)
    out.first[i] = at
    out.count[i] = index.length
    at += index.length
  })
  steps.forEach(({ from }, i) => (out.begin[i + 1] = out.begin[i] + from.length))
  return out
}

// Sideways, along edges and along corners.
const ways = [-1, 0, 1]
  .flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => [x, y, z])))
  .filter((way) => way.some(Boolean))
  .map((way) => way.map((n) => n / Math.hypot(...way)))
/** How far a shape reaches each way, how large it is, and how many dots it covers from three sides. */
export type Form = { reach: number[]; size: number; covers: number }
function extentOf(index: ArrayLike<number>, position: Float32Array) {
  const reach = ways.map(() => -Infinity)
  for (let i = 0; i < index.length; i++) {
    const at = 3 * index[i]
    for (let k = 0; k < ways.length; k++) {
      const [x, y, z] = ways[k]
      reach[k] = Math.max(reach[k], x * position[at] + y * position[at + 1] + z * position[at + 2])
    }
  }
  return reach
}
// From one side to the other. The opposite way stands as far from the end of the list.
const wideOf = (reach: number[], k: number) => reach[k] + reach[ways.length - 1 - k]
export function formOf(index: ArrayLike<number>, position: Float32Array): Form {
  const reach = extentOf(index, position)
  const straight = ways.flatMap((way, k) =>
    way.filter(Boolean).length === 1 && k < 13 ? [wideOf(reach, k)] : [],
  )
  const form = { reach, size: Math.hypot(...straight), covers: 0 }
  return { ...form, covers: covered(form, index, position) }
}
const across = 128 // Dots from one end of a shape to the other.
// Askew, so that a thin bar doesn't fall between two rows of dots.
const views = [
  [2, 2, 1],
  [-2, 1, 2],
  [1, -2, 2],
].map((way) => way.map((n) => n / 3))
/** How many dots some triangles cover in pictures of a shape from three sides. */
export function covered(form: Omit<Form, 'covers'>, index: ArrayLike<number>, p: Float32Array) {
  const middle = [0, 1, 2].map((c) => {
    const k = ways.findIndex((way) => way[c] === 1)
    return (form.reach[k] - form.reach[ways.length - 1 - k]) / 2
  })
  const scale = across / (form.size || 1)
  const at = Array.from(index, (v) => {
    const from = middle.map((n, c) => p[3 * v + c] - n)
    return views.map((way) => dot(way, from) * scale + across / 2 - 0.5)
  })
  let many = 0
  for (const [u, v] of [
    [0, 1],
    [2, 1],
    [0, 2],
  ]) {
    const on = new Uint8Array(across * across)
    for (let t = 0; t < index.length; t += 3) {
      const [ax, ay, bx, by, cx, cy] = [t, t + 1, t + 2].flatMap((i) => [at[i][u], at[i][v]])
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
      if (!area) continue
      const last = Math.min(across - 1, Math.max(ay, by, cy)),
        end = Math.min(across - 1, Math.max(ax, bx, cx))
      for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy))); y <= last; y++)
        for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); x <= end; x++) {
          const a = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / area,
            b = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / area
          if (a >= 0 && b >= 0 && a + b <= 1) on[y * across + x] = 1
        }
    }
    for (const one of on) many += one
  }
  return many
}
/**
 * A rough step stands there until finer ones come, from wherever it is seen. So no step of anything, be it a wall or a
 * tree, may stick out of the whole shape by more than this share of its size, and the roughest of all has to cover about
 * as much as that.
 */
export const mostBeyond = 0.05,
  leastCovered = 0.5
/** By what share of its size something sticks out of a shape. */
export const sticksOut = (form: Form, index: ArrayLike<number>, position: Float32Array) =>
  Math.max(0, ...extentOf(index, position).map((far, k) => far - form.reach[k])) / (form.size || 1)

/**
 * Every piece with vertices of its own, so that it can be kept or dropped alone:
 * where they come from, where those of each piece begin, and the corners by them.
 */
export function ofTheirOwn({ index, first, count }: Clusters) {
  const from: number[] = []
  const begin = new Uint32Array(first.length)
  const corner = new Uint16Array(index.length)
  const seen = new Map<number, number>()
  first.forEach((start, i) => {
    seen.clear()
    begin[i] = from.length
    for (let k = start; k < start + count[i]; k++) {
      const v = index[k]
      let own = seen.get(v)
      if (own === undefined) {
        seen.set(v, (own = seen.size))
        from.push(v)
      }
      corner[k] = own
    }
  })
  return { from, begin, corner }
}

/** How much of a shape is loose bits such as leaves, which cannot be simplified this way. */
export function loose(position: Float32Array, index: Uint32Array, most = 12) {
  const place = MeshoptSimplifier.generatePositionRemap(position, 3)
  const parent = Uint32Array.from(place)
  const find = (i: number) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]]
    return i
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = find(index[i])
    parent[find(index[i + 1])] = a
    parent[find(index[i + 2])] = a
  }
  const size = new Uint32Array(parent.length)
  for (let i = 0; i < index.length; i += 3) size[find(index[i])]++
  let bits = 0
  for (const n of size) if (n <= most) bits += n
  return (3 * bits) / index.length
}

const stack: number[] = []
let seen = new Uint32Array(1024),
  turn = 0
/** What `cut` needs of a shape. */
export type Steps = Pick<Clusters, 'step' | 'steps' | 'begin' | 'from' | 'top'> & {
  /** Whether what a step replaces is there, for a shape that comes and goes. */
  here?: Uint8Array
}
/**
 * The pieces to draw from a place in the shape's own space. `slope` is the
 * size, as a share of its distance, below which an error cannot be seen.
 * Starts at the simplest pieces, so the work follows what is drawn. Where finer
 * pieces are not there it takes the simpler ones and says which steps it misses,
 * the simplest first, with how many times too large their error is.
 */
export function cut(
  { step, steps, begin, from, top, here }: Steps,
  x: number,
  y: number,
  z: number,
  slope: number,
  take: (i: number) => void,
  miss?: (step: number, by: number) => void,
) {
  if (seen.length < begin.length) seen = new Uint32Array(2 * begin.length)
  turn++
  stack.length = 0
  for (const i of top) stack.push(i)
  // How many times an error is larger than what can be seen at the near side of its ball.
  const over = (s: number) => {
    const a = 5 * s
    const u = steps[a] - x,
      v = steps[a + 1] - y,
      w = steps[a + 2] - z
    const away = Math.sqrt(u * u + v * v + w * w) - steps[a + 3]
    return away > 0 ? steps[a + 4] / (slope * away) : steps[a + 4] > 0 ? 1e9 : 0
  }
  let ahead: number[] | undefined
  while (stack.length) {
    const i = stack.pop()!
    const s = step[i]
    if (s >= 0) {
      if (seen[s] === turn && (!here || here[s])) continue
      if (seen[s] !== turn) {
        const by = over(s)
        if (by > 1) {
          seen[s] = turn
          if (!here || here[s]) {
            for (let k = begin[s]; k < begin[s + 1]; k++) stack.push(from[k])
            continue
          }
          miss?.(s, by)
          if (miss) (ahead ??= []).push(s)
        }
      }
    }
    take(i)
  }
  // What will be missed next can come along.
  for (let k = 0; ahead && k < ahead.length; k++)
    for (let j = begin[ahead[k]]; j < begin[ahead[k] + 1]; j++) {
      const s = step[from[j]]
      if (s < 0 || seen[s] === turn) continue
      const by = over(s)
      if (by <= 1) continue
      seen[s] = turn
      miss!(s, by)
      ahead.push(s)
    }
}
/** By what share of its size any step of a shape sticks out of the whole, and how much of that its roughest form covers. */
export function keeps({ index, first, count, step, stand, top }: Clusters, position: Float32Array) {
  const at = new Float32Array(position.length + stand.length)
  at.set(position)
  at.set(stand, position.length)
  const of = (pieces: ArrayLike<number>) =>
    Array.from(pieces, (i) => Array.from(index.subarray(first[i], first[i] + count[i]))).flat()
  const all = Array.from(step, (_, i) => i)
  const form = formOf(of(all.filter((i) => step[i] < 0)), at)
  return {
    beyond: sticksOut(form, of(all.filter((i) => step[i] >= 0)), at),
    covers: covered(form, of(top), at) / (form.covers || 1),
  }
}
