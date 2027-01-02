import type { BufferGeometry } from 'three'
import type { Clusters } from './cut.ts'

// A shape whose maker knows how it gets simpler. No rule finds out that a tree a hundred metres off is
// a bole with a few boughs, and what is made of ten thousand thin tubes keeps most of its triangles
// however it is cut. So such a shape brings itself several times over, each time plainer. This divides
// all of them by the same planes, into pieces that lie close together, and says which take the place
// of which. A cell near by may be fine and the one behind it plain.
//
// What hangs together, such as the tube of one bough, is never divided between two cells: its plain form has its
// corners elsewhere, so where the two met there would be a hole. And all its forms belong to the same cell, or it would
// be missing on one side and there twice on the other.

/** One of them: its corners in the list, and how far off it is in the units of the shape. */
export type Layer = [from: number, count: number, error: number]

const most = 256
/** A cell holds that much on the plainer of its two levels, if there is so much. */
const full = 200

/** Tells that a shape holds itself several times over. Whoever does not cut it draws the finest. */
export function inLayers<G extends BufferGeometry>(shape: G, layers: Layer[]) {
  shape.userData.massed = { layers }
  shape.setDrawRange(layers[0][0], layers[0][1])
  return shape
}

type Cell = { some: Uint32Array[]; parts: Cell[]; ball?: number[] }

/** `layers` goes from the finest, which is not off at all, to the plainest. */
export function layered(position: Float32Array, index: ArrayLike<number>, layers: Layer[]): Clusters {
  const last = layers.length - 1
  for (let k = 1; k <= last; k++)
    if (!(layers[k][2] > layers[k - 1][2]))
      throw Error('Each layer has to be further off than the one before')
  // The middle of each triangle, on each level, three times over.
  const middles = layers.map(([from, count]) => {
    const list = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const a = i - (i % 3)
      for (let c = 0; c < 3; c++) list[i] += position[3 * index[from + a + c] + (i % 3)]
    }
    return list
  })
  const places = placesOf(position, index, layers)
  /** The cell of each step from level k to the next is so many halvings deep. A finer one is never less deep. */
  const depth: number[] = []
  for (let k = last - 1, least = 0; k >= 0; k--) {
    const fits = Math.min(layers[k + 1][1] / 3 / full, layers[k][1] / 3 / most)
    least = Math.max(least, Math.floor(Math.log2(Math.max(1, fits))))
    depth[k] = least
  }
  const along = (at: Float32Array[], k: number, some: Uint32Array, c: number) =>
    Float32Array.from(some, (t) => at[k][3 * t + c]).sort()
  /** Two halves, or the cell itself if one of them would be empty on a level that is divided there. */
  function halves(cell: Cell, levels: number): Cell[] {
    const by = levels - 1
    const lists = [0, 1, 2].map((c) => along(places, by, cell.some[by], c))
    const wide = lists.map((list) => (list.at(-1) ?? 0) - (list[0] ?? 0))
    for (const c of [0, 1, 2].sort((a, b) => wide[b] - wide[a])) {
      const edge = lists[c][lists[c].length >> 1]
      const [low, high] = [true, false].map((lower) =>
        cell.some.map((some, k) => some.filter((t) => places[k][3 * t + c] < edge === lower)),
      )
      if ([low, high].every((half) => half.every((some) => some.length)))
        return [low, high].map((some) => ({ some, parts: [] }))
    }
    return [{ some: cell.some, parts: [] }]
  }
  const all: Cell = {
    some: layers.map(([, count]) => Uint32Array.from({ length: count / 3 }, (_, i) => i)),
    parts: [],
  }
  const rows: Cell[][] = [[all]]
  for (let d = 0; d < (depth[0] ?? 0); d++) {
    let k = last - 1
    while (depth[k] <= d) k--
    // Levels up to the plainer one of the last step that is divided here.
    rows.push(
      rows[d].flatMap(
        (cell) => (cell.parts = halves({ ...cell, some: cell.some.slice(0, k + 2) }, k + 2)),
      ),
    )
  }

  const corners: number[] = [],
    first: number[] = [],
    count: number[] = [],
    balls: number[] = [],
    step: number[] = []
  /** The triangles of a level in a cell, in pieces. */
  function divide(k: number, some: Uint32Array, made: number): number[] {
    if (some.length > most) {
      const lists = [0, 1, 2].map((c) => along(middles, k, some, c))
      const wide = lists.map((list) => list.at(-1)! - list[0])
      const c = wide.indexOf(Math.max(...wide))
      const by = Uint32Array.from(some).sort((a, b) => middles[k][3 * a + c] - middles[k][3 * b + c])
      const at = most * Math.floor(Math.ceil(some.length / most) / 2)
      return [...divide(k, by.subarray(0, at), made), ...divide(k, by.subarray(at), made)]
    }
    const from = layers[k][0]
    first.push(corners.length)
    count.push(3 * some.length)
    // As they were, so that neighbours share corners.
    for (const t of Uint32Array.from(some).sort())
      for (let c = 0; c < 3; c++) corners.push(index[from + 3 * t + c])
    balls.push(...ballOf(position, corners, first.at(-1)!))
    step.push(made)
    return [first.length - 1]
  }
  const steps: number[] = [],
    begin = [0],
    from: number[] = []
  /** The pieces of the level in question, by the cell of the step that made them. */
  let had = new Map<Cell, number[]>()
  const least = (cell: Cell, d: number): Cell[] =>
    d ? cell.parts.flatMap((one) => least(one, d - 1)) : [cell]
  for (let k = 0; k < last; k++) {
    const now = new Map<Cell, number[]>()
    const deeper = k ? depth[k - 1] - depth[k] : 0
    for (const cell of rows[depth[k]]) {
      const inside = k ? least(cell, deeper) : []
      const takes = k ? inside.flatMap((one) => had.get(one)!) : divide(0, cell.some[0], -1)
      const s = begin.length - 1
      // What it makes is divided as the next step takes it in: by cells that are no smaller.
      const makes = divide(k + 1, cell.some[k + 1], s)
      from.push(...takes)
      begin.push(from.length)
      cell.ball = around([
        ...takes.concat(makes).map((i) => balls.slice(4 * i, 4 * i + 4)),
        // None of the finer steps inside may be asked for before it.
        ...inside.map(({ ball }) => ball!),
      ])
      steps.push(...cell.ball, layers[k + 1][2])
      now.set(cell, makes)
    }
    had = now
  }
  const top = last ? [...had.values()].flat() : divide(0, all.some[0], -1)
  return {
    index: Uint32Array.from(corners),
    first: Uint32Array.from(first),
    count: Uint32Array.from(count),
    ball: Float32Array.from(balls),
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
/**
 * Where each triangle of each layer belongs: to the middle of what it hangs together with, as the finest layer has it.
 * A plainer form of that begins at about the same corner and is about as large.
 */
function placesOf(position: Float32Array, index: ArrayLike<number>, layers: Layer[]) {
  type Part = { begins: number[]; size: number; at: number[] }
  let finer: Part[] | undefined
  return layers.map(([from, count]) => {
    const up = new Map<number, number>()
    const head = (v: number) => {
      let to = v
      for (let next = up.get(to)!; next !== to; next = up.get(to)!) to = next
      for (let at = v; at !== to;) {
        const next = up.get(at)!
        up.set(at, to)
        at = next
      }
      return to
    }
    for (let i = from; i < from + count; i += 3) {
      for (let k = 0; k < 3; k++) if (!up.has(index[i + k])) up.set(index[i + k], index[i + k])
      // The first corner of all stands for it.
      for (let k = 1; k < 3; k++) {
        const [a, b] = [head(index[i]), head(index[i + k])]
        up.set(Math.max(a, b), Math.min(a, b))
      }
    }
    const spans = new Map<number, { lo: number[]; hi: number[] }>()
    for (const v of up.keys()) {
      const one = head(v)
      let span = spans.get(one)
      if (!span)
        spans.set(
          one,
          (span = { lo: [Infinity, Infinity, Infinity], hi: [-Infinity, -Infinity, -Infinity] }),
        )
      for (let c = 0; c < 3; c++) {
        span.lo[c] = Math.min(span.lo[c], position[3 * v + c])
        span.hi[c] = Math.max(span.hi[c], position[3 * v + c])
      }
    }
    const parts = new Map<number, Part>()
    for (const [v, { lo, hi }] of spans)
      parts.set(v, {
        begins: [...position.subarray(3 * v, 3 * v + 3)],
        size: Math.hypot(...lo.map((n, c) => hi[c] - n)),
        at: lo.map((n, c) => (n + hi[c]) / 2),
      })
    if (finer) {
      const row = finer.sort((a, b) => a.begins[0] - b.begins[0])
      for (const part of parts.values()) part.at = alike(part, row).at
    }
    finer = [...parts.values()]
    const places = new Float32Array(count)
    for (let i = 0; i < count; i += 3) places.set(parts.get(head(index[from + i]))!.at, i)
    return places
  })
  /** The one of a row, which goes along x, that begins nearest and is most as large. */
  function alike({ begins, size }: Part, row: Part[]) {
    let low = 0,
      high = row.length
    while (low < high) {
      const middle = (low + high) >> 1
      if (row[middle].begins[0] < begins[0]) low = middle + 1
      else high = middle
    }
    let best = row[Math.min(low, row.length - 1)],
      off = Infinity
    for (const way of [-1, 1])
      for (
        let i = way < 0 ? low - 1 : low;
        row[i] && Math.abs(row[i].begins[0] - begins[0]) < off;
        i += way
      ) {
        const other = row[i]
        const far =
          Math.hypot(...begins.map((n, c) => n - other.begins[c])) + Math.abs(other.size - size) / 4
        if (far < off) ((off = far), (best = other))
      }
    return best
  }
}
function ballOf(position: Float32Array, corners: number[], from: number) {
  const low = [Infinity, Infinity, Infinity],
    high = [-Infinity, -Infinity, -Infinity]
  for (let i = from; i < corners.length; i++)
    for (let c = 0; c < 3; c++) {
      const v = position[3 * corners[i] + c]
      low[c] = Math.min(low[c], v)
      high[c] = Math.max(high[c], v)
    }
  const at = low.map((v, c) => (v + high[c]) / 2)
  let far = 0
  for (let i = from; i < corners.length; i++)
    far = Math.max(far, Math.hypot(...at.map((v, c) => position[3 * corners[i] + c] - v)))
  return [...at, far]
}
function around(some: number[][]) {
  const at = [0, 1, 2].map((c) => {
    const low = Math.min(...some.map((b) => b[c] - b[3])),
      high = Math.max(...some.map((b) => b[c] + b[3]))
    return (low + high) / 2
  })
  const far = Math.max(...some.map((b) => Math.hypot(b[0] - at[0], b[1] - at[1], b[2] - at[2]) + b[3]))
  return [...at, far * (1 + 1e-6)]
}
