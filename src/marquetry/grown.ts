import type { Piece } from './file.ts'
import { readPieces } from './file.ts'

// A shape made of thousands of parts that are all alike, such as the leaves of a tree or the blades
// of a lawn, knows better than any cutter how it gets simpler: each part takes a plainer outline,
// and further off a few larger parts stand for all. Such a shape brings its own levels. This
// divides them into pieces that lie close together and says which take the place of which, as the
// head of any other shape does (file.ts). The pieces themselves are only made when they are asked for, so there is
// no file, and nothing but the parts has to be kept.
//
// The parts come in such an order that the first of them stand for all, however many one takes.

export type Level = {
  /**
   * The corners of a single part, two triangles by two as `twoByTwo` lays them (pairs.ts) or, in a shape that is
   * `loose`, as `loosely` does (loosely.ts), and its vertices.
   */
  corners: number
  vertices: number
  /** So many of them lie in a piece at most. As many as there is room for if it isn't told. */
  holds?: number
  /** How many of the first parts are drawn. Never more than on the level before. */
  parts: number
  /** How many times larger a part reaches there than its ball says. 1 if it isn't told. */
  reach?: number
  /** How far this level is off, in the units of the shape. More than the level before. */
  error: number
}
export type Growing = {
  /** Of each part a point and how far it reaches from there, whatever its level: x, y, z, reach. */
  balls: Float32Array
  /** From the finest to the simplest. The finest is not off at all. */
  levels: Level[]
  /** The bytes of a vertex: whole texels of 16. */
  stride: number
}
export type Grown = {
  head: Uint32Array<ArrayBuffer>
  /** The level of each piece. */
  level: Uint8Array
  /** Where the parts of each piece begin in `parts`, and where the last ones end. */
  from: Uint32Array
  parts: Uint32Array
  /** The pieces that each step replaces, as in the head. */
  begin: Uint32Array
  stride: number
}

/** So many triangles a piece holds at most. Smaller ones are hidden sooner, larger ones are fewer to choose from. */
const most = 256
/** A number in a list of corners has 16 bits, and what shares corners looks at so many (pairs.ts). */
const mostVertices = 1024

type Node = { from: number; to: number }

/** How the parts divide into pieces, and those into steps. */
export function grow({ balls, levels, stride }: Growing): Grown {
  const last = levels.length - 1
  const all = levels[0].parts
  const holds = levels.map(({ corners, vertices, holds = Infinity }) =>
    Math.max(1, Math.min(holds, Math.floor((3 * most) / corners), Math.floor(mostVertices / vertices))),
  )
  // A group of parts goes from one level to the next as a whole. It has to be large enough for a
  // full piece afterwards and for two before. And a piece that comes out of a group may not reach into
  // two groups of the step after it, so those are never smaller: all are parts of one tree.
  const depth: number[] = []
  for (let k = last - 1, least = 0; k >= 0; k--) {
    const fits = Math.min(levels[k + 1].parts / holds[k + 1], levels[k].parts / (2 * holds[k]))
    least = Math.max(least, Math.floor(Math.log2(Math.max(1, fits))))
    depth[k] = least
  }
  // Each half gets as many of those parts that are left on the simplest level that is divided there,
  // so none is ever empty.
  const keys = Uint32Array.from({ length: all }, (_, i) => i)
  const rows: Node[][] = [[{ from: 0, to: all }]]
  const sides = new Uint8Array(all)
  for (let d = 0; d < (depth[0] ?? 0); d++) {
    let k = last - 1
    while (depth[k] <= d) k--
    const kept = levels[k + 1].parts
    rows.push(rows[d].flatMap(({ from, to }) => halves(balls, keys, from, to, kept, sides)))
  }

  const pieces: { level: number; parts: Uint32Array; step: number; ball: number[] }[] = []
  /** The parts of a level in a stretch, in pieces. */
  const divide = (level: number, from: number, to: number, step: number) => {
    const own = firstOf(keys, from, to, levels[level].parts)
    // Those of one piece lie together too.
    const cut = (a: number, z: number) => {
      const many = Math.ceil((z - a) / holds[level])
      if (many > 1) {
        const at = a + Math.min(z - a - 1, Math.floor(many / 2) * holds[level])
        sortAt(balls, own, a, z, at)
        cut(a, at)
        cut(at, z)
      } else if (z > a) {
        const parts = own.slice(a, z)
        pieces.push({ level, parts, step, ball: ballOf(balls, parts, () => levels[level].reach ?? 1) })
      }
    }
    cut(0, own.length)
  }
  /**
   * The balls of the steps from each level to the next. Each holds its parts on both levels and the balls of
   * the finer steps inside it, so that none of those is asked for before it.
   */
  const wrap = () => {
    const steps: number[][][] = []
    for (let k = 0; k < last; k++) {
      const finer = k ? 2 ** (depth[k - 1] - depth[k]) : 0
      const large = levels.slice(0, k + 2)
      const reach = (key: number) =>
        large.reduce((most, { parts, reach = 1 }) => (key < parts ? Math.max(most, reach) : most), 1)
      steps[k] = rows[depth[k]].map(({ from, to }, g) => {
        const [x, y, z, r] = ballOf(balls, keys.subarray(from, to), reach)
        const inside = finer ? steps[k - 1].slice(g * finer, (g + 1) * finer) : []
        const far = inside.map((b) => Math.hypot(b[0] - x, b[1] - y, b[2] - z) + b[3])
        return [x, y, z, Math.max(r, ...far) * (1 + 1e-6)]
      })
    }
    return steps
  }
  // The simplest first, then what each step replaces, from the last step to the first.
  const steps: number[] = [],
    begin: number[] = []
  const first: number[] = []
  for (let k = last - 1, s = 0; k >= 0; k--) {
    first[k] = s
    s += rows[depth[k]].length
  }
  /** The step that leaves the pieces of a level in this group. */
  if (last)
    rows[depth[last - 1]].forEach(({ from, to }, g) => divide(last, from, to, first[last - 1] + g))
  else divide(0, 0, all, -1)
  begin.push(pieces.length)
  const wrapped = wrap()
  for (let k = last - 1; k >= 0; k--)
    rows[depth[k]].forEach((_, g) => {
      // A group of this step holds one or more of the step before it.
      const finer = k ? 2 ** (depth[k - 1] - depth[k]) : 0
      if (finer)
        for (let i = g * finer; i < (g + 1) * finer; i++) {
          const { from, to } = rows[depth[k - 1]][i]
          divide(k, from, to, first[k - 1] + i)
        }
      else divide(0, rows[depth[k]][g].from, rows[depth[k]][g].to, -1)
      begin.push(pieces.length)
      steps.push(...wrapped[k][g], levels[k + 1].error)
    })
  const from = new Uint32Array(pieces.length + 1)
  pieces.forEach(({ parts }, i) => (from[i + 1] = from[i] + parts.length))
  const parts = new Uint32Array(from[pieces.length])
  pieces.forEach((piece, i) => parts.set(piece.parts, from[i]))
  return {
    head: headFrom(
      stride,
      begin,
      pieces.map(({ level, parts, step, ball }) => ({
        count: levels[level].corners * parts.length,
        vertices: levels[level].vertices * parts.length,
        step,
        ball,
      })),
      steps,
    ),
    level: Uint8Array.from(pieces, ({ level }) => level),
    from,
    parts,
    begin: Uint32Array.from(begin),
    stride,
  }
}

/** Writes the parts of a piece: their vertices one behind the other, and which three make each triangle. */
export type Writer = (level: number, parts: Uint32Array, rows: ArrayBuffer, corner: Uint16Array) => void
/** What a step replaces, or with -1 the simplest pieces of all. */
export function piecesOf(grown: Grown, step: number, write: Writer): Piece[] {
  const { head, level, from, parts, begin } = grown
  const { count, vertices, stride } = (shapes.get(grown) ?? remember(grown, head))!
  const list: Piece[] = []
  for (let i = step < 0 ? 0 : begin[step]; i < begin[step + 1]; i++) {
    const own = vertices[i] * stride
    const buffer = new ArrayBuffer(16 * Math.ceil((own + 2 * count[i]) / 16))
    const corner = new Uint16Array(buffer, own, count[i])
    write(level[i], parts.subarray(from[i], from[i + 1]), buffer, corner)
    list.push({ rows: new Uint8Array(buffer, 0, own), corner })
  }
  return list
}
const shapes = new WeakMap<Grown, ReturnType<typeof readPieces>>()
function remember(grown: Grown, head: Uint32Array<ArrayBuffer>) {
  const read = readPieces(head)
  shapes.set(grown, read)
  return read
}

/** Those of a stretch that are among the first `many` of all. */
function firstOf(keys: Uint32Array, from: number, to: number, many: number) {
  let n = 0
  for (let i = from; i < to; i++) if (keys[i] < many) n++
  const some = new Uint32Array(n)
  n = 0
  for (let i = from; i < to; i++) if (keys[i] < many) some[n++] = keys[i]
  return some
}
function sidesOf(balls: Float32Array, keys: Uint32Array, from: number, to: number) {
  let [ax, ay, az, bx, by, bz] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  for (let i = from; i < to; i++) {
    const k = 4 * keys[i],
      x = balls[k],
      y = balls[k + 1],
      z = balls[k + 2]
    if (x < ax) ax = x
    if (x > bx) bx = x
    if (y < ay) ay = y
    if (y > by) by = y
    if (z < az) az = z
    if (z > bz) bz = z
  }
  return { low: [ax, ay, az], high: [bx, by, bz] }
}
/** Which way a stretch is longest. */
function longest(balls: Float32Array, keys: Uint32Array, from: number, to: number) {
  const { low, high } = sidesOf(balls, keys, from, to)
  const wide = high.map((v, c) => v - low[c])
  return wide.indexOf(Math.max(...wide))
}
function sortAt(balls: Float32Array, keys: Uint32Array, from: number, to: number, at: number) {
  const c = longest(balls, keys, from, to)
  put(keys, from, to, at, (i) => balls[4 * i + c])
}
/** Swaps numbers until those before `at` are all at most as large as those from there on. */
function put(keys: Uint32Array, from: number, to: number, at: number, of: (key: number) => number) {
  let low = from,
    high = to - 1
  while (low < high) {
    const middle = of(keys[(low + high) >> 1])
    let i = low,
      k = high
    while (i <= k) {
      while (of(keys[i]) < middle) i++
      while (of(keys[k]) > middle) k--
      if (i > k) break
      const key = keys[i]
      keys[i++] = keys[k]
      keys[k--] = key
    }
    if (at <= k) high = k
    else if (at >= i) low = i
    else return
  }
}
/** Divides a stretch so that each half has as many of the first `kept` parts. */
function halves(
  balls: Float32Array,
  keys: Uint32Array,
  from: number,
  to: number,
  kept: number,
  /** Room for a number of each part, all nought. */
  sides: Uint8Array,
): Node[] {
  const c = longest(balls, keys, from, to)
  const some = firstOf(keys, from, to, kept)
  const half = some.length >> 1
  put(some, 0, some.length, half, (i) => balls[4 * i + c])
  const edge = balls[4 * some[half] + c]
  // Those just at the edge stand on their own side, whatever is as far as they are.
  for (let i = 0; i < some.length; i++) sides[some[i]] = i < half ? 1 : 2
  const out = new Uint32Array(to - from)
  let a = 0,
    z = out.length
  for (let i = from; i < to; i++) {
    const key = keys[i],
      side = sides[key]
    if (side === 1 || (!side && balls[4 * key + c] < edge)) out[a++] = key
    else out[--z] = key
  }
  for (const key of some) sides[key] = 0
  keys.set(out, from)
  return [
    { from, to: from + a },
    { from: from + a, to },
  ]
}
function ballOf(balls: Float32Array, keys: Uint32Array, reach: (key: number) => number) {
  const { low, high } = sidesOf(balls, keys, 0, keys.length)
  const at = low.map((v, c) => (v + high[c]) / 2)
  const [x, y, z] = at
  let r = 0
  for (let i = 0; i < keys.length; i++) {
    const k = 4 * keys[i],
      dx = balls[k] - x,
      dy = balls[k + 1] - y,
      dz = balls[k + 2] - z
    r = Math.max(r, Math.sqrt(dx * dx + dy * dy + dz * dz) + balls[k + 3] * reach(keys[i]))
  }
  return [...at, r]
}
/** A head for pieces whose bodies nobody wrote. As `headOf` in file.ts has it. */
function headFrom(
  stride: number,
  begin: number[],
  pieces: { count: number; vertices: number; step: number; ball: number[] }[],
  steps: number[],
) {
  const rest = [
    ...new Array(pieces.length + 1).fill(0),
    ...begin,
    ...pieces.map(({ count }) => count),
    ...pieces.map(({ vertices }) => vertices),
    ...pieces.map(({ step }) => step + 1),
  ]
  const words = [pieces.length, begin.length - 1, begin[0], stride, 0, ...rest]
  const floats = [...pieces.flatMap(({ ball }) => ball), ...steps]
  const head = new Uint32Array(words.length + floats.length)
  head.set(words)
  new Float32Array(head.buffer).set(floats, words.length)
  return head
}
