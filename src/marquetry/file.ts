import { MeshoptDecoder } from 'meshoptimizer/decoder'
import type { Clusters, ofTheirOwn } from './cut.ts'
import { inOrder, twoByTwo } from './pairs.ts'

// Shapes in pieces, as a file. Every piece brings its own vertices, so any of them
// can come before the others. The head says where each one is, how large it is and
// which it replaces. In the body the simplest pieces come first, then those that
// replace them, neighbours together. So the start of a body is a whole shape, only
// coarser, and the rest can be fetched by what is near and in view.
//
// A simpler piece keeps about half of the vertices of those that it stands for. They are
// written there only. The finer ones say which they are, so reading a step takes the
// pieces that it replaces, which are always there before it.

/**
 * Numbers that need not be kept to their last bit, `size` of them from byte `at` of every
 * vertex. They are written as how many times `step` they are, which packs into about half.
 * A number is rounded the same way in whatever piece it lies, so pieces still meet.
 */
export type Grain = { at: number; size: number; step: number; real: boolean }

/** What a head tells. */
export type Pieces = Omit<Clusters, 'index' | 'first' | 'like' | 'stand' | 'looks'> & {
  /** Bytes for one vertex. */
  stride: number
  grains: Grain[]
  /** How many vertices each piece has. */
  vertices: Uint32Array
  /** Where each piece begins in the body, one more than there are pieces. */
  at: Uint32Array
}
export const ready = MeshoptDecoder.ready
type Encoder = {
  encodeVertexBuffer(source: Uint8Array, count: number, size: number): Uint8Array
  encodeIndexBuffer(source: Uint8Array, count: number, size: number): Uint8Array
  encodeIndexSequence(source: Uint8Array, count: number, size: number): Uint8Array
}
const words = 5
const lists = (rows: Uint8Array) =>
  [
    new Float32Array(rows.buffer, rows.byteOffset, rows.length >> 2),
    new Int32Array(rows.buffer, rows.byteOffset, rows.length >> 2),
    new Int16Array(rows.buffer, rows.byteOffset, rows.length >> 1),
  ] as const
// Turn the numbers of every vertex into steps, in place.
function round(rows: Uint8Array, stride: number, grains: Grain[]) {
  const [reals, whole, short] = lists(rows)
  return grains.filter(({ at, size, step, real }) => {
    const first = at / (real ? 4 : 2),
      next = stride / (real ? 4 : 2)
    const all = function* () {
      for (let i = first; i < (real ? reals : short).length; i += next)
        for (let k = 0; k < size; k++) yield i + k
    }
    if (!real) {
      const most = Math.floor(32767 / step)
      for (const i of all()) short[i] = Math.min(most, Math.max(-most, Math.round(short[i] / step)))
      return true
    }
    // What is too large for such steps stays as it is.
    for (const i of all()) if (!(Math.abs(reals[i]) < step * 2 ** 24)) return false
    for (const i of all()) whole[i] = Math.round(reals[i] / step)
    return true
  })
}
function back(rows: Uint8Array, stride: number, grains: Grain[]) {
  const [reals, whole, short] = lists(rows)
  for (const { at, size, step, real } of grains) {
    const to = real ? reals : short,
      from = real ? whole : short,
      next = stride / (real ? 4 : 2)
    for (let i = at / (real ? 4 : 2); i < to.length; i += next)
      for (let k = i; k < i + size; k++) to[k] = from[k] * step
  }
}

/**
 * Write one shape. `rows` holds its vertices as `ofTheirOwn` counts them, `stride`
 * bytes each, and is changed where there are `grains`. The encoder is only needed here,
 * not on the page.
 */
export function writePieces(
  shape: Clusters,
  { from, begin, corner }: ReturnType<typeof ofTheirOwn>,
  rows: Uint8Array,
  stride: number,
  { encodeVertexBuffer, encodeIndexBuffer, encodeIndexSequence }: Encoder,
  grains: Grain[] = [],
) {
  const rounded = round(rows, stride, grains)
  const many = shape.first.length,
    steps = shape.begin.length - 1
  // The step that takes each piece in.
  const taker = new Int32Array(many).fill(-1)
  for (let s = 0; s < steps; s++)
    for (let k = shape.begin[s]; k < shape.begin[s + 1]; k++) taker[shape.from[k]] = s
  // How many steps lie between each and the simplest shape. Later ones are simpler.
  const depth = new Uint32Array(steps)
  const made: number[][] = Array.from({ length: steps }, () => [])
  shape.step.forEach((s, i) => s >= 0 && made[s].push(i))
  for (let s = steps - 1; s >= 0; s--)
    for (const i of made[s]) if (taker[i] >= 0) depth[s] = Math.max(depth[s], depth[taker[i]] + 1)
  const lo = [0, 1, 2].map((k) =>
    shape.steps.reduce((n, v, i) => (i % 5 === k ? Math.min(n, v) : n), 1e9),
  )
  const size = shape.steps.reduce((n, v, i) => (i % 5 < 3 ? Math.max(n, v - lo[i % 5]) : n), 1e-9)
  const near = Float64Array.from({ length: steps }, (_, s) => {
    let sum = 0
    for (let bit = 9; bit >= 0; bit--)
      for (let k = 0; k < 3; k++)
        sum = 2 * sum + ((Math.floor((1023 * (shape.steps[5 * s + k] - lo[k])) / size) >> bit) & 1)
    return sum
  })
  const order = [...depth.keys()].sort((a, b) => depth[a] - depth[b] || near[a] - near[b])
  const pieces = [...shape.top]
  const starts = [pieces.length]
  for (const s of order) {
    pieces.push(...shape.from.subarray(shape.begin[s], shape.begin[s + 1]))
    starts.push(pieces.length)
  }
  const now = new Int32Array(steps)
  order.forEach((s, i) => (now[s] = i))

  const body: Uint8Array[] = []
  const at = [0]
  // The corners of each piece two by two, and its vertices in the order in which they come there,
  // as that packs best.
  const lists = pieces.map((i) => {
    const list = twoByTwo(corner.subarray(shape.first[i], shape.first[i] + shape.count[i]))
    const places = new Map<number, number>()
    const now = list.map((v) => {
      if (!places.has(v)) places.set(v, places.size)
      return places.get(v)!
    })
    return { corners: now, vertices: Uint32Array.from(places.keys(), (v) => begin[i] + v) }
  })
  const sizes = lists.map(({ vertices }) => vertices.length)
  // Where the vertices that each step leaves are, in the order in which its pieces come.
  const left = made.map(() => new Map<number, number>())
  const ends = new Uint32Array(steps)
  pieces.forEach((i, n) => {
    const s = shape.step[i]
    if (s < 0) return
    for (let k = 0; k < sizes[n]; k++) {
      const v = from[lists[n].vertices[k]]
      if (!left[s].has(v)) left[s].set(v, ends[s] + k)
    }
    ends[s] += sizes[n]
  })
  pieces.forEach((i, n) => {
    const { corners, vertices } = lists[n]
    const known = taker[i] < 0 ? undefined : left[taker[i]]
    const flags = new Uint8Array(known ? Math.ceil(sizes[n] / 8) : 0)
    const links: number[] = [],
      own: number[] = []
    for (let k = 0; k < sizes[n]; k++) {
      const link = known?.get(from[vertices[k]])
      if (link === undefined) own.push(vertices[k])
      else {
        flags[k >> 3] |= 1 << (k & 7)
        links.push(link)
      }
    }
    const some = new Uint8Array(own.length * stride)
    own.forEach((v, k) => some.set(rows.subarray(v * stride, (v + 1) * stride), k * stride))
    const parts = [
      encodeIndexBuffer(new Uint8Array(corners.buffer), corners.length, 2),
      flags,
      links.length
        ? encodeIndexSequence(new Uint8Array(Uint32Array.from(links).buffer), links.length, 4)
        : new Uint8Array(0),
      own.length ? encodeVertexBuffer(some, own.length, stride) : new Uint8Array(0),
    ]
    const one = new Uint8Array(8 + parts.reduce((sum, { length }) => sum + length, 0))
    const view = new DataView(one.buffer)
    view.setUint32(0, parts[0].length, true)
    view.setUint32(4, parts[2].length, true)
    let to = 8
    for (const part of parts) {
      one.set(part, to)
      to += part.length
    }
    body.push(one)
    at.push(at[n] + one.length)
  })
  const head = headOf({
    stride,
    grains: rounded,
    at: Uint32Array.from(at),
    begin: Uint32Array.from(starts),
    count: Uint32Array.from(lists, ({ corners }) => corners.length),
    vertices: Uint32Array.from(sizes),
    step: Int32Array.from(pieces, (i) => (shape.step[i] < 0 ? -1 : now[shape.step[i]])),
    ball: Float32Array.from(
      { length: 4 * pieces.length },
      (_, k) => shape.ball[4 * pieces[k >> 2] + (k & 3)],
    ),
    steps: Float32Array.from(order.flatMap((s) => [...shape.steps.subarray(5 * s, 5 * s + 5)])),
    lines: shape.lines && Uint8Array.from(order, (s) => shape.lines![s]),
  })
  const all = new Uint8Array(at[pieces.length])
  body.forEach((one, n) => all.set(one, at[n]))
  return { head, body: all }
}

function headOf(it: Omit<Pieces, 'from' | 'top'>): Uint32Array<ArrayBuffer> {
  const { stride, grains, at, begin, count, vertices, step, ball, steps, lines } = it
  const many = count.length
  const head = new Uint32Array(words + 4 * grains.length + 8 * many + 6 * begin.length - 4)
  const floats = new Float32Array(head.buffer)
  head.set([many, begin.length - 1, begin[0], stride, grains.length])
  let to = words
  const put = (list: ArrayLike<number>) => (head.set(list, to), (to += list.length))
  for (const { at, size, step, real } of grains) {
    put([at, size, +real])
    floats[to++] = step
  }
  // One more, so that 0 stands for the whole shape.
  for (const list of [at, begin, count, vertices, step.map((s) => s + 1)]) put(list)
  floats.set(ball, to)
  // An error that is that of lines has a minus.
  floats.set(
    steps.map((v, i) => (i % 5 === 4 && lines?.[(i - 4) / 5] ? -v : v)),
    to + ball.length,
  )
  return head
}

/** Read a head. */
// (Whatever stands below this line changes no file, see tools/pieces.mjs.)
export type { Encoder }
/** How a head begins: how many pieces and steps it has, and where the lists of them start. */
export const startOf = (head: Uint32Array) => ({
  many: head[0],
  steps: head[1],
  from: words + 4 * head[4],
})
/** How many words the whole head has, as told by how it begins. */
export function headSize(head: Uint32Array) {
  const { many, steps, from } = startOf(head)
  return from + 8 * many + 6 * steps + 2
}
/** What a head tells, read. */
export function readPieces(head: Uint32Array<ArrayBuffer>): Pieces {
  const [many, steps, simplest, stride, rounded] = head
  let from = words
  const take = (n: number) => head.subarray(from, (from += n))
  const grains = Array.from({ length: rounded }, (): Grain => {
    const [at, size, real, step] = take(4)
    return { at, size, real: !!real, step: new Float32Array(Uint32Array.of(step).buffer)[0] }
  })
  const at = take(many + 1),
    begin = take(steps + 1),
    count = take(many),
    vertices = take(many),
    step = Int32Array.from(take(many), (s) => s - 1)
  const real = (n: number) => {
    const list = take(n)
    return new Float32Array(list.buffer, list.byteOffset, n)
  }
  const ball = real(4 * many),
    told = real(5 * steps)
  return {
    at,
    count,
    vertices,
    step,
    stride,
    grains,
    ball,
    steps: told.map((v, i) => (i % 5 === 4 ? Math.abs(v) : v)),
    lines: Uint8Array.from({ length: steps }, (_, s) => +(told[5 * s + 4] < 0)),
    // Pieces are in the order in which steps take them in.
    begin,
    from: Uint32Array.from({ length: many }, (_, i) => i),
    top: Uint32Array.from({ length: simplest }, (_, i) => i),
  }
}

/** The vertices and corners of a piece, one behind the other in one buffer of whole texels. */
export type Piece = {
  corner: Uint16Array<ArrayBuffer>
  rows: Uint8Array<ArrayBuffer>
}

/**
 * One piece. `body` begins at byte `skip` of the whole, and `simpler` has the vertices of
 * all pieces that the step which replaces it leaves (`together`). The simplest need none.
 */
export function readPiece(
  { at, count, vertices, stride, grains }: Pieces,
  i: number,
  body: Uint8Array,
  skip = 0,
  simpler?: Uint32Array,
): Piece {
  const from = at[i] - skip
  const view = new DataView(body.buffer, body.byteOffset + from, 8)
  const n = vertices[i]
  let to = from + 8
  const take = (length: number) => body.subarray(to, (to += length))
  const buffer = new ArrayBuffer(16 * Math.ceil((n * stride + 2 * count[i]) / 16))
  const rows = new Uint8Array(buffer, 0, n * stride)
  const corner = new Uint16Array(buffer, n * stride, count[i])
  MeshoptDecoder.decodeIndexBuffer(
    new Uint8Array(buffer, n * stride, 2 * count[i]),
    count[i],
    2,
    take(view.getUint32(0, true)),
  )
  inOrder(corner)
  const flags = simpler?.length ? take(Math.ceil(n / 8)) : undefined
  let links = 0
  for (let k = 0; flags && k < n; k++) links += (flags[k >> 3] >> (k & 7)) & 1
  const link = new Uint32Array(links)
  const packed = take(view.getUint32(4, true))
  if (links) MeshoptDecoder.decodeIndexSequence(new Uint8Array(link.buffer), links, 4, packed)
  const own = links ? new Uint8Array((n - links) * stride) : rows
  if (n > links)
    MeshoptDecoder.decodeVertexBuffer(own, n - links, stride, body.subarray(to, at[i + 1] - skip))
  back(own, stride, grains)
  if (!links) return { corner, rows }
  // Its vertices keep their order, so those of its own and the others take turns.
  const out = new Uint32Array(buffer),
    mine = new Uint32Array(own.buffer)
  const wide = stride / 4
  for (let k = 0, a = 0, b = 0, to = 0; k < n; k++) {
    const other = (flags![k >> 3] >> (k & 7)) & 1
    const list = other ? simpler! : mine
    let v = other ? link[b++] * wide : a
    if (!other) a += wide
    // Four words at a time, as a vertex is made of whole texels.
    for (const end = to + wide; to < end; to += 4, v += 4) {
      out[to] = list[v]
      out[to + 1] = list[v + 1]
      out[to + 2] = list[v + 2]
      out[to + 3] = list[v + 3]
    }
  }
  return { corner, rows }
}

/**
 * Writes a piece so that it can be read without any other one (`readAlone`): how long its corners and
 * its vertices are, then both.
 */
export function alone(
  { corner, rows }: Piece,
  { stride, grains }: Pick<Pieces, 'stride' | 'grains'>,
  { encodeIndexBuffer, encodeVertexBuffer }: Encoder,
) {
  const whole = rows.slice()
  round(whole, stride, grains)
  const parts = [
    encodeIndexBuffer(new Uint8Array(corner.slice().buffer), corner.length, 2),
    encodeVertexBuffer(whole, rows.length / stride, stride),
  ]
  const out = new Uint8Array(8 + parts[0].length + parts[1].length)
  const view = new DataView(out.buffer)
  parts.forEach(({ length }, i) => view.setUint32(4 * i, length, true))
  out.set(parts[0], 8)
  out.set(parts[1], 8 + parts[0].length)
  return out
}
/** Reads pieces that were written alone, one behind the other from byte `from` on. */
export function readAlone(
  { count, vertices, stride, grains }: Pick<Pieces, 'count' | 'vertices' | 'stride' | 'grains'>,
  which: ArrayLike<number>,
  body: Uint8Array,
  from = 0,
): Piece[] {
  const view = new DataView(body.buffer, body.byteOffset, body.length)
  return Array.from(which, (i) => {
    const n = vertices[i],
      corners = count[i]
    const long = [view.getUint32(from, true), view.getUint32(from + 4, true)]
    const take = (length: number) => body.subarray(from, (from += length))
    from += 8
    const buffer = new ArrayBuffer(16 * Math.ceil((n * stride + 2 * corners) / 16))
    const rows = new Uint8Array(buffer, 0, n * stride)
    MeshoptDecoder.decodeIndexBuffer(
      new Uint8Array(buffer, n * stride, 2 * corners),
      corners,
      2,
      take(long[0]),
    )
    const corner = inOrder(new Uint16Array(buffer, n * stride, corners))
    MeshoptDecoder.decodeVertexBuffer(rows, n, stride, take(long[1]))
    back(rows, stride, grains)
    return { corner, rows }
  })
}

/** The vertices of some pieces, one after the other. */
export function together(pieces: Piece[]) {
  const all = new Uint8Array(pieces.reduce((sum, { rows }) => sum + rows.length, 0))
  let to = 0
  for (const { rows } of pieces) {
    all.set(rows, to)
    to += rows.length
  }
  return new Uint32Array(all.buffer)
}

type Soon<V> = V | Promise<V>
const then = <V, W>(value: Soon<V>, next: (value: V) => Soon<W>): Soon<W> =>
  value instanceof Promise ? value.then(next) : next(value)
const all = <V>(list: Soon<V>[]): Soon<V[]> =>
  list.some((one) => one instanceof Promise) ? Promise.all(list) : (list as V[])

/**
 * Reads whole steps. What was read stays for a while, up to `room` bytes, as finer steps
 * need the simpler ones.
 */
export function reader(room = 64e6) {
  const kept = new Map<string, { list: Soon<Piece[]>; size: number }>()
  let used = 0,
    shapes = 0
  const keep = (name: string, list: Piece[]) => {
    const one = kept.get(name)
    if (!one || one.size) return
    one.list = list
    for (const { rows } of list) one.size += rows.buffer.byteLength
    used += one.size
    for (const [other, { size }] of kept) {
      if (used <= room) break
      if (!size || other === name) continue
      kept.delete(other)
      used -= size
    }
  }
  /** Reads a shape. `bytes` gives those of its body from one place to another. */
  return (pieces: Pieces, bytes: (from: number, to: number) => Soon<Uint8Array>) => {
    const shape = shapes++
    const { at, begin, step, top } = pieces
    const steps = begin.length - 1
    // The step that takes each piece in, and the pieces that each step leaves.
    const left: number[][] = Array.from({ length: steps }, () => [])
    step.forEach((s, i) => s >= 0 && left[s].push(i))
    const taker = new Int32Array(step.length).fill(-1)
    for (let s = 0; s < steps; s++) taker.fill(s, begin[s], begin[s + 1])
    /** The pieces that a step replaces, or with -1 the simplest of all. */
    const read = (s: number): Soon<Piece[]> => {
      const name = shape + ' ' + s
      const found = kept.get(name)
      if (found) {
        // The last one used is the last to go.
        kept.delete(name)
        kept.set(name, found)
        return found.list
      }
      const from = s < 0 ? 0 : begin[s],
        to = s < 0 ? top.length : begin[s + 1]
      const simpler = s < 0 ? [] : left[s]
      const under = [...new Set(simpler.map((i) => taker[i]))]
      const list = then(all([bytes(at[from], at[to]), ...under.map(read)] as Soon<unknown>[]), (got) => {
        const [body, ...lists] = got as [Uint8Array, ...Piece[][]]
        const stand = together(
          simpler.map((i) => {
            const t = taker[i]
            return lists[under.indexOf(t)][i - (t < 0 ? 0 : begin[t])]
          }),
        )
        const list = Array.from({ length: to - from }, (_, k) =>
          readPiece(pieces, from + k, body, at[from], stand),
        )
        return list
      })
      kept.set(name, { list, size: 0 })
      if (list instanceof Promise)
        list.then(
          (list) => keep(name, list),
          () => kept.delete(name),
        )
      else keep(name, list)
      return list
    }
    return read
  }
}
