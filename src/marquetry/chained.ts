import * as T from 'three'
import { writeHead, type Piece } from './file.ts'
import { standIn, type About } from './ready.ts'
import { sheetOf } from './sheet.ts'

// A shape whose simpler steps are known to whoever made it, such as the leaves of a crown and the
// clumps of them (clumps.ts), as a shape in pieces like any other. Each step has things, a leaf or a
// clump, and each thing stands for some of the finer step. So the pieces of a step can be parted along
// the one above it: whatever a piece stands for is drawn in its place and nothing else.
//
// Its pieces are made when they are asked for. Only the tree of pieces is worked out ahead, so a crown
// of half a million triangles takes little more room than the list of its leaves.

/** One step, the finest first: how many things it has, of how many triangles and vertices each, and how far off it is. */
export type Rung = {
  things: number
  triangles: number
  vertices: number
  error: number
  /** For each thing the middle, and how far it reaches from there however it is turned. */
  middle: Float32Array
  /** For each thing the one of the next step that stands for it. */
  parent?: ArrayLike<number>
}
/** The geometry of some things of a step, one behind the other. */
export type Makes = (rung: number, things: Uint32Array) => T.BufferGeometry

/** The most triangles and vertices of a piece. */
const [triangles, vertices] = [85, 255]

/** Which things lie in each piece, and what a head tells of them. */
export function pieced(rungs: readonly Rung[]) {
  type Made = { rung: number; things: number[]; ball: number[]; step: number }
  type Step = { ball: number[]; error: number; from: Made[]; depth: number }
  const steps: Step[] = []
  const last = rungs.length - 1
  // For each thing of a step those that it stands for, one behind the other.
  const under = rungs.map(({ things }, r) => {
    const begin = new Uint32Array(things + 1)
    if (!r) return { begin, list: new Uint32Array(0) }
    const { parent, things: many } = rungs[r - 1]
    if (!parent) throw Error('A step of a chain does not say what stands for it')
    for (let i = 0; i < many; i++) begin[parent[i] + 1]++
    for (let i = 0; i < things; i++) begin[i + 1] += begin[i]
    const next = begin.slice(),
      list = new Uint32Array(many)
    for (let i = 0; i < many; i++) list[next[parent[i]]++] = i
    return { begin, list }
  })
  /** Halves a list along its longest side until each part is small enough. */
  function parted(r: number, list: number[], out: number[][] = []) {
    const { middle, triangles: each, vertices: corners } = rungs[r]
    const most = Math.max(1, Math.floor(Math.min(triangles / each, vertices / corners)))
    if (list.length <= most) {
      if (list.length) out.push(list)
      return out
    }
    let side = 0,
      long = -1
    for (let k = 0; k < 3; k++) {
      let [low, high] = [Infinity, -Infinity]
      for (const i of list) {
        const v = middle[4 * i + k]
        if (v < low) low = v
        if (v > high) high = v
      }
      if (high - low > long) [side, long] = [k, high - low]
    }
    const sorted = [...list].sort((a, b) => middle[4 * a + side] - middle[4 * b + side])
    // Full pieces, as far as they go.
    const half = most * Math.ceil(Math.ceil(sorted.length / most) / 2)
    parted(r, sorted.slice(0, half), out)
    return parted(r, sorted.slice(half), out)
  }
  /** A ball round balls. */
  function around(balls: ArrayLike<number>[]) {
    const low = [Infinity, Infinity, Infinity],
      high = [-Infinity, -Infinity, -Infinity]
    for (const one of balls)
      for (let k = 0; k < 3; k++) {
        low[k] = Math.min(low[k], one[k] - one[3])
        high[k] = Math.max(high[k], one[k] + one[3])
      }
    const [x, y, z] = low.map((v, k) => (v + high[k]) / 2)
    let far = 0
    for (const b of balls) far = Math.max(far, Math.hypot(x - b[0], y - b[1], z - b[2]) + b[3])
    return [x, y, z, far]
  }
  /** Lays a piece down with all that lies under it, and tells the ball that holds both. */
  function lay(r: number, things: number[], depth: number): { piece: Made; whole: number[] } {
    const { middle } = rungs[r]
    const ball = around(things.map((i) => middle.subarray(4 * i, 4 * i + 4)))
    const piece: Made = { rung: r, things, ball, step: -1 }
    if (!r) return { piece, whole: ball }
    const { begin, list } = under[r]
    const all: number[] = []
    for (const i of things) for (let k = begin[i]; k < begin[i + 1]; k++) all.push(list[k])
    const step: Step = { ball, error: rungs[r].error, from: [], depth }
    piece.step = steps.push(step) - 1
    const finer = parted(r - 1, all).map((part) => lay(r - 1, part, depth + 1))
    // A step is asked for by its ball, so that has to hold those of all finer ones.
    step.ball = around([ball, ...finer.map(({ whole }) => whole)])
    step.from = finer.map(({ piece }) => piece)
    return { piece, whole: step.ball }
  }
  const every = Array.from({ length: rungs[last].things }, (_, i) => i)
  const pieces = parted(last, every).map((part) => lay(last, part, 0).piece)
  // The simplest come first, then those that replace them, neighbours together.
  const order = steps.map((_, s) => s).sort((a, b) => steps[a].depth - steps[b].depth || a - b)
  const now = new Int32Array(steps.length)
  order.forEach((s, i) => (now[s] = i))
  const begin = [pieces.length]
  for (const s of order) {
    for (const piece of steps[s].from) pieces.push(piece)
    begin.push(pieces.length)
  }
  const first = new Uint32Array(pieces.length + 1)
  pieces.forEach(({ things }, i) => (first[i + 1] = first[i] + things.length))
  const things = new Uint32Array(first[pieces.length])
  pieces.forEach((piece, i) => things.set(piece.things, first[i]))
  return {
    /** The step of the chain that each piece is of, and its things from `first` on. */
    rung: Uint8Array.from(pieces, ({ rung }) => rung),
    first,
    things,
    begin: Uint32Array.from(begin),
    count: Uint32Array.from(pieces, ({ rung, things }) => 3 * rungs[rung].triangles * things.length),
    vertices: Uint32Array.from(pieces, ({ rung, things }) => rungs[rung].vertices * things.length),
    step: Int32Array.from(pieces, ({ step }) => (step < 0 ? -1 : now[step])),
    ball: Float32Array.from(pieces.flatMap(({ ball }) => ball)),
    steps: Float32Array.from(order.flatMap((s) => [...steps[s].ball, steps[s].error])),
  }
}

/** What there is to know of such a shape ahead, and how to get the pieces of a step. Works beside the page too. */
export function chain(rungs: readonly Rung[], makes: Makes) {
  const { rung, first, things, ...told } = pieced(rungs)
  const { begin, vertices, count } = told
  const some = makes(rungs.length - 1, Uint32Array.of(0))
  const stride = 16 * sheetOf(some).layout.texels
  const at = new Uint32Array(rung.length + 1)
  for (let i = 0; i < rung.length; i++) at[i + 1] = at[i] + vertices[i] * stride + 2 * count[i]
  function piece(i: number): Piece {
    const g = makes(rung[i], things.subarray(first[i], first[i + 1]))
    const { data } = sheetOf(g)
    const buffer = new ArrayBuffer(16 * Math.ceil((vertices[i] * stride + 2 * count[i]) / 16))
    const rows = new Uint8Array(buffer, 0, vertices[i] * stride)
    rows.set(new Uint8Array(data.buffer, data.byteOffset, rows.length))
    const corner = new Uint16Array(buffer, rows.length, count[i])
    corner.set(g.index!.array)
    return { corner, rows }
  }
  const box = new T.Box3(),
    point = new T.Vector3()
  for (const { middle } of rungs)
    for (let i = 0; i < middle.length; i += 4)
      for (const way of [-1, 1])
        box.expandByPoint(point.fromArray(middle, i).addScalar(way * middle[i + 3]))
  const about: About = {
    lists: Object.entries(some.attributes as Record<string, T.BufferAttribute>).map(([name, a]) => ({
      name,
      kind: a.array.constructor.name as About['lists'][number]['kind'],
      size: a.itemSize,
      normalized: a.normalized,
      half: a instanceof T.Float16BufferAttribute,
    })),
    box: [...box.min.toArray(), ...box.max.toArray()],
    triangles: rungs[0].things * rungs[0].triangles,
  }
  return {
    about,
    head: writeHead({ stride, grains: [], at, ...told }),
    /** What a step puts in, or with -1 the simplest pieces. */
    step(s: number) {
      const [from, to] = s < 0 ? [0, begin[0]] : [begin[s], begin[s + 1]]
      return Array.from({ length: to - from }, (_, k) => piece(from + k))
    },
  }
}
export type Chain = Pick<ReturnType<typeof chain>, 'about' | 'head'>

/** The geometry that stands for a chain whose pieces `step` brings, now or from somewhere else. */
export function chained({ about, head }: Chain, step: (s: number) => Piece[] | Promise<Piece[]>) {
  const none = () => {
    throw Error('A chain has no bytes')
  }
  const source = Object.assign(none, { made: true, steps: async (s: number) => step(s) })
  return standIn(about, { head, source })
}
