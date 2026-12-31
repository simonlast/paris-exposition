import * as T from 'three'
import { bunch } from './crownNumbers.ts'
import { between, hiddenBelow, showing, type Openness } from './hiddenBoughs.ts'
import { leafGrowth } from './neighbours.ts'

// What has to be worked out about trees while somebody walks, and what nobody can see come a
// picture or two late. A worker does it beside the page (crowns.worker.ts). Where there is none,
// the page does it itself with the same result. After a leap it sorts the nearest trees in haste.

/** What is known of the trees of one form, all in plain lists. */
export type FormFacts = {
  /** Its number in trees.bin. */
  form: number
  /** As in trees.bin, 20 bytes a leaf. */
  leaves: DataView
  count: number
  radius: number
  top: number
  base: number
  /** The leaves by clusters, and by bunches shown far off. */
  order: Uint16Array
  far: Uint16Array
  /** How much larger the leaves of such a bunch are at most, and to which bunch that goes. */
  swells: [until: number, swell: number][]
  /** A ball round each cluster of the tree as grown. */
  balls: Float32Array
  many: number
  thick: number
  /** How much of each bunch shows from around, once a worker has looked (hiddenBoughs.ts). */
  open?: Openness
  /** Up to which distance each level goes. The last one is for what hides. */
  levels: number[]
  /** For each tree its matrix, then habit, size and reach, its box, and the number of its block. */
  sites: Float64Array
  /** What neighbours leave of each tree (neighbours.ts), the same list for all forms. */
  blocks: Uint8Array
  /** How far a leaf of unit size reaches from its bud in the finest shape. */
  widest: number
}
export const siteLong = 26
/** The clusters of a tree by level, one level after the other. */
export type Sorted = {
  bunches: Float32Array
  from: Uint16Array
  /** Whether clusters are among them that neighbours have left nothing of. They cost, but don't show. */
  hasty?: boolean
}
/** The leaves that are drawn one by one, and the balls they stay in. */
export type Picked = {
  /** The trees they belong to, nearest first, and how near a leaf of theirs must be. */
  close: number[]
  long: number[]
  leaves: Float32Array
  balls: Float32Array
}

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

export type CrownWork = ReturnType<typeof crownWork>
export function crownWork(forms: FormFacts[]) {
  const matrixOf = ({ sites }: FormFacts, row: number, to = new T.Matrix4()) =>
    to.fromArray(sites, siteLong * row)
  const p = new T.Vector3(),
    back = new T.Matrix4(),
    placed = new T.Matrix4(),
    extent = new T.Box3(),
    bent = new Float32Array(3 * bunch),
    sizes = new Uint16Array(bunch)
  const readLeaf = (leaves: DataView, q: number) =>
    p
      .set(leaves.getInt16(q, true), leaves.getInt16(q + 2, true), leaves.getInt16(q + 4, true))
      .divideScalar(2000)

  /** How much of a leaf its neighbours leave it, from 0 to 1. */
  function grows({ leaves, radius, sites, blocks }: FormFacts, row: number, leaf: number) {
    const block = sites[siteLong * row + 25]
    if (!block) return 1
    const { x, y, z } = readLeaf(leaves, 20 * leaf)
    return leafGrowth(blocks, block, radius, x, y, z)
  }
  // The clusters of each tree of which nothing is left, told once.
  const gone = forms.map(() => new Map<number, Uint8Array>())
  function goneOf(form: number, row: number) {
    const facts = forms[form]
    if (!facts.sites[siteLong * row + 25]) return
    let bare = gone[form].get(row)
    if (!bare) {
      bare = new Uint8Array(facts.many).fill(1)
      for (let b = 0; b < facts.many; b++)
        for (let k = 0; bare[b] && k < bunch; k++)
          if (grows(facts, row, facts.order[b * bunch + k])) bare[b] = 0
      gone[form].set(row, bare)
    }
    return bare
  }

  /**
   * The smallest balls round some bunches of a tree, four numbers each. One that has no leaves left
   * has a ball of no size.
   */
  function fit({ form, row, far: isFar, begin, end }: Fit) {
    const facts = forms[form]
    const { leaves, order, far, swells, sites } = facts
    const list = isFar ? far : order
    const matrix = matrixOf(facts, row, placed)
    const bend = bender(sites[siteLong * row + 16]),
      scale = matrix.getMaxScaleOnAxis() / 7000
    const to = new Float32Array(4 * (end - begin))
    let layer = 0
    for (let b = begin; b < end; b++) {
      while (isFar && swells[layer][0] <= b) layer++
      const swell = isFar ? swells[layer][1] : 1
      extent.makeEmpty()
      let left = 0
      for (let k = 0; k < bunch; k++) {
        const leaf = list[b * bunch + k]
        if (!grows(facts, row, leaf)) continue
        extent.expandByPoint(bend(readLeaf(leaves, 20 * leaf)).applyMatrix4(matrix))
        p.toArray(bent, 3 * left)
        sizes[left++] = leaves.getUint16(20 * leaf + 6, true)
      }
      if (!left) continue
      const o = 4 * (b - begin)
      extent.getCenter(p).toArray(to, o)
      let reach = 0
      for (let k = 0; k < left; k++) {
        const [dx, dy, dz] = [bent[3 * k] - p.x, bent[3 * k + 1] - p.y, bent[3 * k + 2] - p.z]
        const size = swell * scale * sizes[k]
        reach = Math.max(reach, Math.sqrt(dx * dx + dy * dy + dz * dz) + size)
      }
      to[o + 3] = reach + swings
    }
    return to
  }

  /**
   * The level of every cluster of a tree, each from its own distance. Leaves behind others count
   * as further away, by how much of the crown lies between. To find the clusters of which nothing
   * is left takes ten times as long as the rest, so in `haste` they stay in.
   */
  function sort(form: number, row: number, eye: T.Vector3, zoom: number, haste = false): Sorted {
    const { radius, top, base, balls, many, thick, levels, sites, open } = forms[form]
    const m = sites.subarray(siteLong * row, siteLong * (row + 1))
    const size = m[17],
      scale = m[18] / radius
    p.copy(eye).applyMatrix4(back.fromArray(m).invert())
    const { x: ex, y: ey, z: ez } = p
    const hasty = haste && !!m[25] && !gone[form].has(row)
    const bare = hasty ? undefined : goneOf(form, row)
    const from = new Uint16Array(levels.length + 1),
      level = new Uint8Array(many)
    const ways = open && between(ex, ey - open.low, ez)
    const wide = 1.1 * radius,
      tall = 0.55 * (top - base),
      middle = 0.5 * (top + base)
    for (let b = 0; b < many; b++) {
      if (bare?.[b]) continue
      const x = balls[4 * b],
        y = balls[4 * b + 1],
        z = balls[4 * b + 2]
      const wx = m[0] * x + m[4] * y + m[8] * z + m[12],
        wy = m[1] * x + m[5] * y + m[9] * z + m[13],
        wz = m[2] * x + m[6] * y + m[10] * z + m[14]
      const far = Math.sqrt((eye.x - wx) ** 2 + (eye.y - wy) ** 2 + (eye.z - wz) ** 2)
      // How much of the way to the eye runs inside the crown.
      const px = x / wide,
        py = (y - middle) / tall,
        pz = z / wide,
        dx = (ex - x) / wide,
        dy = (ey - y) / tall,
        dz = (ez - z) / wide
      const a = dx * dx + dy * dy + dz * dz,
        h = px * dx + py * dy + pz * dz,
        c = px * px + py * py + pz * pz - 1
      const inside = c > 0 ? 0 : Math.min(1, (Math.sqrt(h * h - a * c) - h) / a)
      const behind = Math.min(1.9, 1 + thick * Math.max(0, inside * far - 1))
      // A crown bends by up to half a metre, and a cluster is as near as its edge.
      const distance = (Math.max(0, far - scale * balls[4 * b + 3] - 0.5) * zoom * behind) / size
      let i = 0
      while (distance > levels[i]) i++
      if (ways && showing(open, ways, b) < hiddenBelow((far * zoom) / size)) i = levels.length - 1
      level[b] = i
      from[i + 1]++
    }
    for (let i = 1; i < from.length; i++) from[i] += from[i - 1]
    const next = from.slice(),
      bunches = new Float32Array(from[levels.length])
    for (let b = 0; b < many; b++) if (!bare?.[b]) bunches[next[level[b]]++] = 4096 * row + 2048 + b
    return { bunches, from, hasty }
  }

  // Where the leaves of trees close by are once their tree is bent, and how large they are. Worked
  // out a cluster at a time, when it first comes within reach, and kept while the tree is close.
  type Bent = { at: Float32Array; balls: Float32Array; ready: Uint8Array }
  const kept = forms.map(() => new Map<number, Bent>())
  function bendCluster(
    facts: FormFacts,
    row: number,
    matrix: T.Matrix4,
    habit: number,
    { at, balls, ready }: Bent,
    c: number,
  ) {
    const { leaves, order, count, balls: clustered } = facts
    const bend = bender(habit),
      scale = matrix.getMaxScaleOnAxis()
    const end = Math.min(count, (c + 1) * bunch)
    const { x, y, z } = bend(p.fromArray(clustered, 4 * c)).applyMatrix4(matrix)
    balls.set([x, y, z], 4 * c)
    let reach = 0
    // The last cluster repeats a leaf to be full.
    for (let n = c * bunch; n < end; n++) {
      const o = 20 * order[n]
      bend(readLeaf(leaves, o))
        .applyMatrix4(matrix)
        .toArray(at, 4 * n)
      at[4 * n + 3] = (leaves.getUint16(o + 6, true) / 10000) * scale * grows(facts, row, order[n])
      reach = Math.max(reach, Math.hypot(at[4 * n] - x, at[4 * n + 1] - y, at[4 * n + 2] - z))
    }
    balls[4 * c + 3] = reach + 0.001
    ready[c] = 1
  }
  /** The leaves within arm's reach of the eye. */
  function pick(form: number, eye: T.Vector3): Picked {
    const facts = forms[form]
    const { sites, balls: clustered, many, count, order, widest } = facts
    const close: { row: number; far: number }[] = []
    for (let o = 0, row = 0; o < sites.length; o += siteLong, row++) {
      const [dx, dy, dz] = [eye.x, eye.y, eye.z].map((v, c) =>
        Math.max(0, sites[o + 19 + c] - v, v - sites[o + 22 + c]),
      )
      const far = Math.sqrt(dx * dx + dy * dy + dz * dz) / (armLength * sites[o + 17])
      if (far < 1) close.push({ row, far })
    }
    close.sort((a, b) => a.far - b.far)
    close.length = Math.min(close.length, armTrees)
    const own = kept[form]
    for (const row of own.keys()) if (!close.some((one) => one.row === row)) own.delete(row)
    // How far each leaf within reach is, and which it is.
    const found: number[] = [],
      which: number[] = []
    close.forEach(({ row }, k) => {
      const matrix = matrixOf(facts, row),
        m = matrix.elements
      const long = armLength * sites[siteLong * row + 17],
        end = 1.01 * long
      const local = eye.clone().applyMatrix4(matrix.clone().invert())
      // A slender tree is a broad one made narrow, so a step across it is a long way in its own
      // measure. A leaf missed here is gone, as the crown leaves out all within reach.
      const slimmest = Math.min(...[0, 4, 8].map((c) => Math.hypot(m[c], m[c + 1], m[c + 2])))
      const loose = (long + 1.8 * m[5]) / slimmest
      let one = own.get(row)
      if (!one) {
        one = {
          at: new Float32Array(4 * many * bunch),
          balls: new Float32Array(4 * many),
          ready: new Uint8Array(many),
        }
        own.set(row, one)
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
          bendCluster(facts, row, matrix, sites[siteLong * row + 16], one, c)
        }
        const dx = balls[b] - eye.x,
          dy = balls[b + 1] - eye.y,
          dz = balls[b + 2] - eye.z
        const most = end + balls[b + 3]
        if (dx * dx + dy * dy + dz * dz > most * most) continue
        for (let n = c * bunch; n < Math.min(count, (c + 1) * bunch); n++) {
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
    const leaves = new Float32Array(some),
      balls = new Float32Array(4 * some)
    let count_ = 0
    for (let i = 0; i < found.length && count_ < some; i++) {
      if (found[i] > last) continue
      const n = which[i] % 65536,
        k = (which[i] - n) / 65536
      const { at } = own.get(close[k].row)!
      leaves[count_] = k * 32768 + order[n]
      balls.set(at.subarray(4 * n, 4 * n + 3), 4 * count_)
      balls[4 * count_ + 3] = 0.05 + widest * at[4 * n + 3]
      count_++
    }
    return {
      close: close.map(({ row }) => row),
      long: close.map(({ row }) => Math.fround(most * armLength * sites[siteLong * row + 17])),
      leaves,
      balls,
    }
  }
  return { fit, sort, pick }
}

// ------------------------------------------------------------------ beside the page
type Place = [x: number, y: number, z: number]
/** Some bunches of a tree, by clusters or as shown far off. */
export type Fit = { form: number; row: number; far: boolean; begin: number; end: number }
/** Everything one picture asks for, in one message. */
export type CrownAsk = {
  sorts: { form: number; row: number; eye: Place; zoom: number }[]
  fits: Fit[]
  picks: { form: number; eye: Place }[]
}
export type CrownAnswer = { sorts: Sorted[]; fits: Float32Array[]; picks: Picked[] }
export function answer({ fit, sort, pick }: CrownWork, ask: CrownAsk): CrownAnswer {
  const eye = new T.Vector3()
  return {
    // What a leaf looks like comes first, and what only spares the card last.
    picks: ask.picks.map((one) => pick(one.form, eye.fromArray(one.eye))),
    sorts: ask.sorts.map((one) => sort(one.form, one.row, eye.fromArray(one.eye), one.zoom)),
    fits: ask.fits.map(fit),
  }
}
/** What a worker finds out by itself, between two answers. */
export type CrownNews = { form: number; open: Openness }
export const listsOf = ({ picks, sorts, fits }: CrownAnswer) =>
  [
    ...picks.flatMap((p) => [p.leaves, p.balls]),
    ...sorts.flatMap((s) => [s.bunches, s.from]),
    ...fits,
  ].map(({ buffer }) => buffer as ArrayBuffer)
