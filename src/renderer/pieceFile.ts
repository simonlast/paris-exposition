import { MeshoptDecoder } from 'meshoptimizer/decoder'
import type { Clusters, ofTheirOwn } from './clusters.ts'

// Shapes in pieces, as a file. Every piece brings its own vertices, so any of them
// can come before the others. The head says where each one is, how large it is and
// which it replaces. In the body the simplest pieces come first, then those that
// replace them, neighbours together. So the start of a body is a whole shape, only
// coarser, and the rest can be fetched by what is near and in view.

/** A shape of which some pieces may not have come yet. */
export type Pieces = Omit<Clusters, 'index' | 'first' | 'like' | 'stand'> & {
  /** Bytes for one vertex. */
  stride: number
  /** How many vertices each piece has. */
  vertices: Uint32Array
  /** Where each piece begins in the body, one more than there are pieces. */
  at: Uint32Array
  /** Whether the pieces that a step replaces may be drawn. */
  here: Uint8Array
  /** Which pieces have come. */
  came: Uint8Array
}
export const ready = MeshoptDecoder.ready
type Encoder = {
  encodeVertexBuffer(source: Uint8Array, count: number, size: number): Uint8Array
  encodeIndexBuffer(source: Uint8Array, count: number, size: number): Uint8Array
}
const words = 5

/**
 * Write one shape. `rows` holds its vertices as `ofTheirOwn` counts them, `stride`
 * bytes each. The encoder is only needed here, not on the page.
 */
export function writePieces(
  shape: Clusters,
  { from, begin, corner }: ReturnType<typeof ofTheirOwn>,
  rows: Uint8Array,
  stride: number,
  { encodeVertexBuffer, encodeIndexBuffer }: Encoder,
) {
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
  const sizes = pieces.map((i) => (i + 1 < many ? begin[i + 1] : from.length) - begin[i])
  pieces.forEach((i, n) => {
    const corners = corner.slice(shape.first[i], shape.first[i] + shape.count[i])
    const a = encodeIndexBuffer(new Uint8Array(corners.buffer), corners.length, 2)
    const b = encodeVertexBuffer(
      rows.subarray(begin[i] * stride, (begin[i] + sizes[n]) * stride),
      sizes[n],
      stride,
    )
    const one = new Uint8Array(4 + a.length + b.length)
    new DataView(one.buffer).setUint32(0, a.length, true)
    one.set(a, 4)
    one.set(b, 4 + a.length)
    body.push(one)
    at.push(at[n] + one.length)
  })
  const head = new Uint32Array(words + 8 * pieces.length + 6 * steps + 2)
  const real = new Float32Array(head.buffer)
  head.set([pieces.length, steps, shape.top.length, stride, 0])
  let to = words
  const put = (list: ArrayLike<number>) => (head.set(list, to), (to += list.length))
  put(at)
  put(starts)
  put(pieces.map((i) => shape.count[i]))
  put(sizes)
  // One more, so that 0 stands for the whole shape.
  put(pieces.map((i) => (shape.step[i] < 0 ? 0 : now[shape.step[i]] + 1)))
  for (const i of pieces) for (let k = 0; k < 4; k++) real[to++] = shape.ball[4 * i + k]
  for (const s of order) for (let k = 0; k < 5; k++) real[to++] = shape.steps[5 * s + k]
  const all = new Uint8Array(at[pieces.length])
  body.forEach((one, n) => all.set(one, at[n]))
  return { head, body: all }
}

/** Read a head. No piece has come yet. */
export function readPieces(head: Uint32Array<ArrayBuffer>): Pieces {
  const [many, steps, simplest, stride] = head
  let from = words
  const take = (n: number) => head.subarray(from, (from += n))
  const at = take(many + 1),
    begin = take(steps + 1),
    count = take(many),
    vertices = take(many),
    step = Int32Array.from(take(many), (s) => s - 1)
  const real = (n: number) => {
    const list = take(n)
    return new Float32Array(list.buffer, list.byteOffset, n)
  }
  return {
    at,
    count,
    vertices,
    step,
    stride,
    ball: real(4 * many),
    steps: real(5 * steps),
    // Pieces are in the order in which steps take them in.
    begin,
    from: Uint32Array.from({ length: many }, (_, i) => i),
    top: Uint32Array.from({ length: simplest }, (_, i) => i),
    here: new Uint8Array(steps),
    came: new Uint8Array(many),
  }
}

/**
 * Say that pieces have come. A step is only taken when all that it replaces is
 * there and the simpler steps beside it can be taken too, or pieces would overlap.
 */
export function arrive(shape: Pieces, first: number, end: number) {
  const { here, came, step, begin } = shape
  came.fill(1, first, end)
  here.fill(1)
  // Coarse to fine, so that each step is settled before those that depend on it.
  for (let s = 0; s < here.length; s++) {
    for (let i = begin[s]; i < begin[s + 1]; i++) if (!came[i]) here[s] = 0
    if (here[s]) continue
    for (let i = begin[s]; i < begin[s + 1]; i++) if (step[i] >= 0) here[step[i]] = 0
  }
}

/** The vertices and corners of one piece. `body` begins at byte `skip` of the whole. */
export function readPiece(
  { at, count, vertices, stride }: Pieces,
  i: number,
  body: Uint8Array,
  skip = 0,
) {
  const from = at[i] - skip
  const long = new DataView(body.buffer, body.byteOffset + from, 4).getUint32(0, true)
  const corner = new Uint16Array(count[i])
  MeshoptDecoder.decodeIndexBuffer(
    new Uint8Array(corner.buffer),
    count[i],
    2,
    body.subarray(from + 4, from + 4 + long),
  )
  const rows = new Uint8Array(vertices[i] * stride)
  MeshoptDecoder.decodeVertexBuffer(
    rows,
    vertices[i],
    stride,
    body.subarray(from + 4 + long, at[i + 1] - skip),
  )
  return { corner, rows }
}
