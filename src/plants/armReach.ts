import * as T from 'three'
import { readPieces } from '../marquetry/file.ts'
import type { Grown } from '../marquetry/grown.ts'
import { leafGrowth } from './neighbours.ts'
import type { Tree } from './treeMesh.ts'

// Every leaf of a tree in full detail would be seven million triangles, but an eye among the boughs
// is close to a few hundred. Those are listed one by one, and again when the eye has moved a hand's
// breadth. The crown leaves them out (treeCrown.ts).

/** The way treeHabit bends a tree, for a single point. */
export function bender(habit: number) {
  if (habit <= 0) return (p: T.Vector3) => p
  const [a, b, c, d] = [7.13, 13.71, 29.3, 53.9].map((k) => 6.283 * ((habit * k) % 1))
  const [cosC, sinC, cosD, sinD] = [Math.cos(c), Math.sin(c), Math.cos(d), Math.sin(d)]
  return (p: T.Vector3) => {
    const { x, y, z } = p
    const up = T.MathUtils.smoothstep(y, 1.5, 6),
      r = Math.sqrt(x * x + z * z),
      q = Math.max(r, 0.001)
    const [ox, oz] = [x / q, z / q],
      [tx, tz] = [ox * ox - oz * oz, 2 * ox * oz],
      [hx, hz] = [tx * ox - tz * oz, tx * oz + tz * ox]
    const lobe =
      (-0.06 +
        0.15 * (tx * Math.cos(a + 0.35 * y) + tz * Math.sin(a + 0.35 * y)) +
        0.11 * (hx * Math.cos(b - 0.5 * y) + hz * Math.sin(b - 0.5 * y))) *
      T.MathUtils.smoothstep(r, 0.3, 2.6)
    p.x += x * lobe + up * 0.4 * Math.sin(0.5 * y + c)
    p.z += z * lobe + up * 0.4 * Math.sin(0.43 * y + d)
    p.y +=
      T.MathUtils.smoothstep(r, 0.8, 4.5) *
      (0.6 * (ox * cosC + oz * sinC) + 0.4 * (tx * cosD + tz * sinD))
    return p
  }
}

/** Within this reach every leaf is drawn in full. */
export const armLength = 5
export const armTrees = 4,
  armLeaves = 1800
/** In the wind leaves go a little further than their tree is bent. */
export const swings = 0.1

export type Stand = {
  matrix: T.Matrix4
  box: T.Box3
  habit: number
  /** The block that says what its neighbours leave of it, with the share (blockWithShare), or 0. */
  block: number
  /** The same leaves on a small plant are small, so it is judged as if near. */
  size: number
}
/** The leaves that are drawn one by one, and the balls they stay in. */
export type Picked = {
  /** The trees they belong to, nearest first, and how near a leaf of theirs must be. */
  close: number[]
  long: number[]
  /** For each leaf which of those trees it hangs on, and which it is. */
  tree: Uint8Array
  leaves: Uint16Array
  balls: Float32Array
}
/** Where the leaves of a tree close by are once it is bent, and how large they are. */
type Bent = { at: Float32Array; balls: Float32Array; ready: Uint8Array }

/**
 * Picks leaves of the trees of one form. `blocks` say what neighbours leave of each tree, and `widest`
 * how far a leaf of unit size reaches from its bud in the finest shape.
 */
export function reacher(
  { leaves, radius }: Tree,
  { head, level, from, parts }: Grown,
  sites: Stand[],
  blocks: Uint8Array,
  widest: number,
) {
  // The pieces of the finest level hold every leaf once.
  const first = level.indexOf(0)
  const clustered = readPieces(head).ball.subarray(4 * first)
  const many = level.length - first
  const p = new T.Vector3()
  const readLeaf = (q: number) =>
    p
      .set(leaves.getInt16(q, true), leaves.getInt16(q + 2, true), leaves.getInt16(q + 4, true))
      .divideScalar(2000)
  // Worked out a cluster at a time, when it first comes within reach, and kept while the tree is close.
  const kept = new Map<number, Bent>()
  function bendCluster({ matrix, habit, block }: Stand, { at, balls, ready }: Bent, c: number) {
    const bend = bender(habit),
      scale = matrix.getMaxScaleOnAxis()
    const { x, y, z } = bend(p.fromArray(clustered, 4 * c)).applyMatrix4(matrix)
    balls.set([x, y, z], 4 * c)
    let reach = 0
    for (let n = from[first + c]; n < from[first + c + 1]; n++) {
      const o = 20 * parts[n],
        to = 4 * (n - from[first])
      const { x: px, y: py, z: pz } = readLeaf(o)
      const left = block ? leafGrowth(blocks, block, radius, px, py, pz) : 1
      bend(p).applyMatrix4(matrix).toArray(at, to)
      at[to + 3] = (leaves.getUint16(o + 6, true) / 10000) * scale * left
      reach = Math.max(reach, Math.hypot(at[to] - x, at[to + 1] - y, at[to + 2] - z))
    }
    balls[4 * c + 3] = reach + 0.001
    ready[c] = 1
  }
  return (eye: T.Vector3): Picked => {
    const close: { row: number; far: number }[] = []
    sites.forEach(({ box, size }, row) => {
      const far = box.distanceToPoint(eye) / (armLength * size)
      if (far < 1) close.push({ row, far })
    })
    close.sort((a, b) => a.far - b.far)
    close.length = Math.min(close.length, armTrees)
    for (const row of kept.keys()) if (!close.some((one) => one.row === row)) kept.delete(row)
    // How far each leaf within reach is, and which it is.
    const found: number[] = [],
      which: number[] = []
    close.forEach(({ row }, k) => {
      const site = sites[row],
        m = site.matrix.elements
      const long = armLength * site.size,
        end = 1.01 * long
      const local = p.copy(eye).applyMatrix4(site.matrix.clone().invert()).clone()
      // A slender tree is a broad one made narrow, so a step across it is a long way in its own
      // measure. A leaf missed here is gone, as the crown leaves out all within reach.
      const slimmest = Math.min(...[0, 4, 8].map((c) => Math.hypot(m[c], m[c + 1], m[c + 2])))
      const loose = (long + 1.8 * m[5]) / slimmest
      let one = kept.get(row)
      if (!one) {
        one = {
          at: new Float32Array(4 * (from[first + many] - from[first])),
          balls: new Float32Array(4 * many),
          ready: new Uint8Array(many),
        }
        kept.set(row, one)
      }
      const { at, balls, ready } = one
      for (let c = 0; c < many; c++) {
        const b = 4 * c
        if (!ready[c]) {
          const most = loose + clustered[b + 3]
          if (
            Math.abs(clustered[b] - local.x) > most ||
            Math.abs(clustered[b + 1] - local.y) > most ||
            Math.abs(clustered[b + 2] - local.z) > most
          )
            continue
          bendCluster(site, one, c)
        }
        const dx = balls[b] - eye.x,
          dy = balls[b + 1] - eye.y,
          dz = balls[b + 2] - eye.z
        const most = end + balls[b + 3]
        if (dx * dx + dy * dy + dz * dz > most * most) continue
        for (let n = from[first + c] - from[first]; n < from[first + c + 1] - from[first]; n++) {
          const o = 4 * n
          // Neighbours have left nothing of it.
          if (!at[o + 3]) continue
          const lx = at[o] - eye.x,
            ly = at[o + 1] - eye.y,
            lz = at[o + 2] - eye.z
          const far = Math.sqrt(lx * lx + ly * ly + lz * lz)
          if (far >= end) continue
          found.push(far / long)
          which.push(k * 65536 + n)
        }
      }
    })
    // Only the nearest are drawn. Thousands may be within reach.
    const crowded = found.length > armLeaves
    const last = crowded ? Float64Array.from(found).sort()[armLeaves - 1] : Infinity
    const most = crowded ? last - 0.01 : 1
    const some = Math.min(found.length, armLeaves)
    const tree = new Uint8Array(some),
      picked = new Uint16Array(some),
      balls = new Float32Array(4 * some)
    let count = 0
    for (let i = 0; i < found.length && count < some; i++) {
      if (found[i] > last) continue
      const n = which[i] % 65536,
        k = (which[i] - n) / 65536
      const { at } = kept.get(close[k].row)!
      tree[count] = k
      picked[count] = parts[from[first] + n]
      balls.set(at.subarray(4 * n, 4 * n + 3), 4 * count)
      balls[4 * count + 3] = 0.05 + widest * at[4 * n + 3]
      count++
    }
    return {
      close: close.map(({ row }) => row),
      long: close.map(({ row }) => Math.fround(most * armLength * sites[row].size)),
      tree,
      leaves: picked,
      balls,
    }
  }
}
