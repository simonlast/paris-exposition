// A shape cut into small pieces, each with simpler stand-ins, so that every
// part of it can be drawn at the detail its distance needs. Neighbouring
// pieces are joined and simplified together, with the rim of the joined part
// kept, then cut again. Any mix of steps chosen by `cut` therefore closes
// without a gap. After Karis, Stubbe and Wihlidal, "Nanite: A Deep Dive",
// SIGGRAPH 2021, with meshoptimizer doing the cutting and simplifying.
import { MeshoptClusterizer, MeshoptSimplifier } from 'meshoptimizer'

export const ready = Promise.all([MeshoptClusterizer.ready, MeshoptSimplifier.ready])

const triangles = 512
const together = 4
// A shape is not simplified below this.
const least = 48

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
  /** Pieces that each step replaces: where they begin in `from`, one more than there are steps. */
  begin: Uint32Array
  from: Uint32Array
  /** The simplest pieces, which nothing replaces. */
  top: Uint32Array
}

type Piece = { index: Uint32Array; ball: number[]; step: number; replaced: boolean }
type Step = { ball: number[]; error: number; from: Piece[] }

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
function split(index: Uint32Array, p: Float32Array, place: Uint32Array): Uint32Array[] {
  if (index.length <= 3 * triangles) return [index]
  const welded = index.map((v) => place[v])
  const {
    meshlets,
    vertices,
    triangles: corners,
    meshletCount,
  } = MeshoptClusterizer.buildMeshletsFlex(welded, p, 3, 255, triangles / 4, triangles, 0, 2)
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

/**
 * Pieces and simpler steps of a shape. `extra` holds `size` further numbers a
 * vertex, such as normal and colour. `weights` says what a change of one is
 * worth in metres, and `shades` what it is worth in lengths of the triangles it
 * spreads over: a wrong tone shows only where it covers a pixel.
 */
export function clusters(
  position: Float32Array,
  index: Uint32Array,
  extra: Float32Array,
  weights: number[],
  shades: number[] = weights.map(() => 0),
): Clusters {
  const place = MeshoptSimplifier.generatePositionRemap(position, 3)
  const rim = rims(index, position, place)
  const steps: Step[] = []
  let level: Piece[] = split(index, position, place).map((index) => ({
    index,
    ball: ballOf(index, position),
    step: -1,
    replaced: false,
  }))
  const all = [...level]
  const owner = new Int32Array(position.length / 3)
  while (level.length > 1 || level[0].index.length > 3 * least) {
    const joined = groups(level, place)
    // A place used by two groups must stay where it is.
    owner.fill(-1)
    joined.forEach((group, g) => {
      for (const i of group)
        for (const v of level[i].index) {
          const at = place[v]
          owner[at] = owner[at] === -1 || owner[at] === g ? g : -2
        }
    })
    const held = new Uint8Array(owner.length)
    for (let v = 0; v < held.length; v++) held[v] = owner[place[v]] === -2 || rim[place[v]] ? 1 : 0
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
      const [less, error] = MeshoptSimplifier.simplifyWithAttributes(
        whole,
        position,
        3,
        extra,
        weights.length,
        weights.map((w, i) => w + shades[i] * side(whole, position)),
        held,
        3 * Math.floor(whole.length / 6),
        1e9,
        // Small loose parts may vanish, but not one that closes a neighbour's rim.
        [
          'Sparse',
          'ErrorAbsolute',
          'Permissive',
          ...(whole.some((v) => held[v]) ? [] : ['Prune' as const]),
        ],
      )
      const parted =
        less.length && less.length <= 0.85 * whole.length
          ? split(new Uint32Array(less), position, place)
          : []
      // Never more pieces than before, so a list for the finest is always long enough.
      if (!parted.length || parted.length > parts.length) {
        // Try again beside other neighbours, or its rim would open.
        kept.push(...parts)
        continue
      }
      // Errors add up from step to step, so a simpler step never claims to be better.
      const before = parts.map(({ step }) => steps[step])
      const made = steps.push({
        ball: around(parts.map(({ ball }, i) => before[i]?.ball ?? ball)),
        error: error + Math.max(...before.map((step) => step?.error ?? 0)),
        from: parts,
      })
      for (const part of parts) part.replaced = true
      for (const index of parted)
        above.push({ index, ball: ballOf(index, position), step: made - 1, replaced: false })
    }
    if (kept.length === level.length || !above.length) break
    all.push(...above)
    level = [...above, ...kept]
  }
  const number = new Map(all.map((piece, i) => [piece, i]))
  const out: Clusters = {
    index: new Uint32Array(all.reduce((n, { index }) => n + index.length, 0)),
    first: new Uint32Array(all.length),
    count: new Uint32Array(all.length),
    ball: Float32Array.from(all.flatMap(({ ball }) => ball)),
    step: Int32Array.from(all, ({ step }) => step),
    steps: Float32Array.from(steps.flatMap(({ ball, error }) => [...ball, error])),
    begin: new Uint32Array(steps.length + 1),
    from: Uint32Array.from(steps.flatMap(({ from }) => from.map((piece) => number.get(piece)!))),
    top: Uint32Array.from(all.keys()).filter((i) => !all[i].replaced),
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

/** How much of a shape is loose bits such as leaves, which cannot be simplified this way. */
export function loose(position: Float32Array, index: Uint32Array) {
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
  for (const n of size) if (n <= 12) bits += n
  return (3 * bits) / index.length
}

const stack: number[] = []
let seen = new Uint32Array(1024),
  turn = 0
/**
 * The pieces to draw from a place in the shape's own space. `slope` is the
 * size, as a share of its distance, below which an error cannot be seen.
 * Starts at the simplest pieces, so the work follows what is drawn.
 */
export function cut(
  { step, steps, begin, from, top }: Clusters,
  x: number,
  y: number,
  z: number,
  slope: number,
  take: (i: number) => void,
) {
  if (seen.length < begin.length) seen = new Uint32Array(2 * begin.length)
  turn++
  stack.length = 0
  for (const i of top) stack.push(i)
  while (stack.length) {
    const i = stack.pop()!
    const s = step[i]
    if (s >= 0) {
      const a = 5 * s
      const u = steps[a] - x,
        v = steps[a + 1] - y,
        w = steps[a + 2] - z
      // Seen if the error is larger than the slope at the near side of the ball.
      const reach = steps[a + 4] / slope + steps[a + 3]
      if (u * u + v * v + w * w < reach * reach) {
        if (seen[s] === turn) continue
        seen[s] = turn
        for (let k = begin[s]; k < begin[s + 1]; k++) stack.push(from[k])
        continue
      }
    }
    take(i)
  }
}
