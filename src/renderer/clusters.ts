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

export type Clusters = {
  /** Corners of all pieces of all steps, into the vertices given. */
  index: Uint32Array
  /** First corner and number of corners of each piece. */
  first: Uint32Array
  count: Uint32Array
  /** Ball around each piece, for hiding: x, y, z, radius. */
  ball: Float32Array
  /** Ball and error of the simplifying that made the piece: x, y, z, radius, error. */
  own: Float32Array
  /** The same for the simplifying that replaces it. The error is infinite at the top. */
  next: Float32Array
}

type Piece = { index: Uint32Array; own: number[]; next: number[]; ball: number[] }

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
  // The cutter answers in places. Find the corners each triangle came from.
  const key = (a: number, b: number, c: number) =>
    a < b && a < c ? `${a},${b},${c}` : b < c ? `${b},${c},${a}` : `${c},${a},${b}`
  const from = new Map<string, number[]>()
  for (let i = 0; i < index.length; i += 3) {
    const k = key(welded[i], welded[i + 1], welded[i + 2])
    const same = from.get(k)
    if (same) same.push(i)
    else from.set(k, [i])
  }
  const pieces: Uint32Array[] = []
  for (let m = 0; m < meshletCount; m++) {
    const [v0, t0, , n] = meshlets.subarray(4 * m, 4 * m + 4)
    const piece = new Uint32Array(3 * n)
    for (let t = 0; t < n; t++) {
      const at = (k: number) => vertices[v0 + corners[t0 + 3 * t + k]]
      const i = from.get(key(at(0), at(1), at(2)))!.pop()!
      piece.set(index.subarray(i, i + 3), 3 * t)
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

/**
 * Pieces and simpler steps of a shape. `extra` holds `size` further numbers a
 * vertex, such as normal and colour, and `weights` says how much each may
 * change, in metres per unit.
 */
export function clusters(
  position: Float32Array,
  index: Uint32Array,
  extra: Float32Array,
  weights: number[],
): Clusters {
  const place = MeshoptSimplifier.generatePositionRemap(position, 3)
  const top = [0, 0, 0, 0, Infinity]
  let level: Piece[] = split(index, position, place).map((index) => {
    const ball = ballOf(index, position)
    return { index, ball, own: [...ball, 0], next: top }
  })
  const all = [...level]
  const owner = new Int32Array(position.length / 3)
  while (level.length > 1) {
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
    for (let v = 0; v < held.length; v++) held[v] = owner[place[v]] === -2 ? 1 : 0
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
        weights,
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
      if (less.length > 0.85 * whole.length) {
        // Try again beside other neighbours, or its rim would open.
        kept.push(...parts)
        continue
      }
      // Errors add up from step to step, so a simpler step never claims to be better.
      const made = [
        ...around(parts.map(({ own }) => own)),
        Math.max(...parts.map(({ own }) => own[4])) + error,
      ]
      for (const part of parts) part.next = made
      if (!less.length) continue
      for (const index of split(new Uint32Array(less), position, place))
        above.push({ index, ball: ballOf(index, position), own: made, next: top })
    }
    if (kept.length === level.length) break
    all.push(...above)
    level = [...above, ...kept]
  }
  const out: Clusters = {
    index: new Uint32Array(all.reduce((n, { index }) => n + index.length, 0)),
    first: new Uint32Array(all.length),
    count: new Uint32Array(all.length),
    ball: new Float32Array(4 * all.length),
    own: new Float32Array(5 * all.length),
    next: new Float32Array(5 * all.length),
  }
  let at = 0
  all.forEach(({ index, ball, own, next }, i) => {
    out.index.set(index, at)
    out.first[i] = at
    out.count[i] = index.length
    out.ball.set(ball, 4 * i)
    out.own.set(own, 5 * i)
    out.next.set(next, 5 * i)
    at += index.length
  })
  return out
}

/**
 * The pieces to draw from `eye`, in the shape's own space. `slope` is the
 * size, as a share of its distance, below which an error cannot be seen.
 */
export function cut(c: Clusters, eye: ArrayLike<number>, slope: number, take: (i: number) => void) {
  const seen = (a: Float32Array, i: number) => {
    const d = Math.hypot(a[i] - eye[0], a[i + 1] - eye[1], a[i + 2] - eye[2]) - a[i + 3]
    return a[i + 4] > slope * Math.max(d, 0)
  }
  for (let i = 0; i < c.first.length; i++) if (!seen(c.own, 5 * i) && seen(c.next, 5 * i)) take(i)
}
