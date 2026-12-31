import * as T from 'three'
import { MeshoptEncoder } from 'meshoptimizer/encoder'
import { ofTheirOwn, type Clusters } from './cut.ts'
import { writePieces } from './file.ts'
import { standIn, type About } from './ready.ts'
import { sheetOf } from './sheet.ts'

// A shape whose simpler steps were made by whoever knows it best, such as the clumps of a plant
// (clumps.ts), as a shape in pieces like any other. Each step is finer triangles that stand for one
// coarser one. So the pieces of a step can be parted along the one above it: whatever a piece stands
// for is drawn in its place and nothing else, and what is right for one part of the shape never
// hangs on another part.

/** One step: which triangles of the geometry, how far off it is, and for each of them the one that stands for it. */
export type Rung = { from: number; count: number; error: number; parent?: ArrayLike<number> }

/** Triangles of a piece, each with three corners of its own. A piece has 255 of those at most. */
const most = 85

/**
 * The pieces of all steps. The first step is the shape itself, and each has a larger error than the one before.
 * `corner` holds the three vertices of each triangle, which are its own if left out.
 * `middle` holds the middle of each triangle and how far it reaches from there however it is turned.
 */
export function pieced(
  rungs: readonly Rung[],
  middle: Float32Array,
  corner?: ArrayLike<number>,
): Clusters {
  const index: number[] = [],
    first: number[] = [],
    count: number[] = [],
    ball: number[] = [],
    step: number[] = [],
    steps: number[] = [],
    begin: number[] = [0],
    from: number[] = []
  const last = rungs.length - 1
  // For each triangle of a step those that it stands for.
  const under = rungs.map((rung, r) => {
    const lists: number[][] = Array.from({ length: rung.count }, () => [])
    const { parent, count } = r ? rungs[r - 1] : { parent: undefined, count: 0 }
    if (r && !parent) throw Error('A step of a chain does not say what stands for it')
    for (let i = 0; i < count; i++) lists[parent![i]].push(i)
    return lists
  })
  const placeOf = (r: number, i: number, k: number) => middle[4 * (rungs[r].from + i) + k]
  /** Halves a list along its longest side until each part is small enough. */
  function* parted(r: number, list: number[]): Generator<number[]> {
    if (list.length <= most) return void (list.length && (yield list))
    let side = 0,
      long = -1
    for (let k = 0; k < 3; k++) {
      let [low, high] = [Infinity, -Infinity]
      for (const i of list) {
        const v = placeOf(r, i, k)
        low = Math.min(low, v)
        high = Math.max(high, v)
      }
      if (high - low > long) [side, long] = [k, high - low]
    }
    const sorted = [...list].sort((a, b) => placeOf(r, a, side) - placeOf(r, b, side))
    const half = Math.ceil(sorted.length / 2)
    yield* parted(r, sorted.slice(0, half))
    yield* parted(r, sorted.slice(half))
  }
  /** A ball round balls. */
  function around(balls: readonly (readonly number[])[]) {
    const low = [Infinity, Infinity, Infinity],
      high = [-Infinity, -Infinity, -Infinity]
    for (const one of balls)
      for (let k = 0; k < 3; k++) {
        low[k] = Math.min(low[k], one[k] - one[3])
        high[k] = Math.max(high[k], one[k] + one[3])
      }
    const at = low.map((v, k) => (v + high[k]) / 2)
    return [...at, Math.max(...balls.map((b) => Math.hypot(...at.map((v, k) => v - b[k])) + b[3]))]
  }
  /** Lays a piece down with all that lies under it, and tells the ball that holds both. */
  function lay(r: number, list: number[]): { piece: number; ball: number[] } {
    const piece = first.length
    first.push(index.length)
    count.push(3 * list.length)
    for (const i of list)
      for (let k = 0; k < 3; k++) {
        const at = 3 * (rungs[r].from + i) + k
        index.push(corner ? corner[at] : at)
      }
    const own = around(
      list.map((i) => Array.from(middle.subarray(4 * (rungs[r].from + i), 4 * (rungs[r].from + i) + 4))),
    )
    ball.push(...own)
    step.push(-1)
    if (!r) return { piece, ball: own }
    const finer: { piece: number; ball: number[] }[] = []
    for (const part of parted(
      r - 1,
      list.flatMap((i) => under[r][i]),
    ))
      finer.push(lay(r - 1, part))
    // A step is asked for by its ball, so that has to hold those of all finer ones.
    const all = around([own, ...finer.map(({ ball }) => ball)])
    step[piece] = begin.length - 1
    steps.push(...all, rungs[r].error)
    from.push(...finer.map(({ piece }) => piece))
    begin.push(from.length)
    return { piece, ball: all }
  }
  const whole = Array.from({ length: rungs[last].count }, (_, i) => i)
  const top = [...parted(last, whole)].map((part) => lay(last, part).piece)
  return {
    index: Uint32Array.from(index),
    first: Uint32Array.from(first),
    count: Uint32Array.from(count),
    ball: Float32Array.from(ball),
    step: Int32Array.from(step),
    steps: Float32Array.from(steps),
    begin: Uint32Array.from(begin),
    from: Uint32Array.from(from),
    top: Uint32Array.from(top),
    like: new Uint32Array(0),
    stand: new Float32Array(0),
    looks: new Float32Array(0),
  }
}

/** The geometry that stands for such a shape. Triangles without an index have
 * three vertices of their own. */
export async function chained(g: T.BufferGeometry, rungs: readonly Rung[], middle: Float32Array) {
  await MeshoptEncoder.ready
  const shape = pieced(rungs, middle, g.index?.array)
  const own = ofTheirOwn(shape)
  const { layout, data } = sheetOf(g)
  const stride = 16 * layout.texels
  const all = new Uint8Array(data.buffer),
    rows = new Uint8Array(own.from.length * stride)
  own.from.forEach((v, i) => rows.set(all.subarray(v * stride, (v + 1) * stride), i * stride))
  const { head, body } = writePieces(shape, own, rows, stride, MeshoptEncoder)
  const box = new T.Box3(),
    at = new T.Vector3()
  for (let i = 0; i < middle.length; i += 4)
    for (const way of [-1, 1]) box.expandByPoint(at.fromArray(middle, i).addScalar(way * middle[i + 3]))
  const about: About = {
    lists: Object.entries(g.attributes as Record<string, T.BufferAttribute>).map(([name, a]) => ({
      name,
      kind: a.array.constructor.name as About['lists'][number]['kind'],
      size: a.itemSize,
      normalized: a.normalized,
      half: a instanceof T.Float16BufferAttribute,
    })),
    box: [...box.min.toArray(), ...box.max.toArray()],
    triangles: rungs[0].count,
  }
  return standIn(about, { head, source: (from, to) => body.subarray(from, to) })
}
