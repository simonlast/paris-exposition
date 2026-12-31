import * as T from 'three'
import { chained, type Rung } from '../marquetry/chained.ts'
import { clumps, corners, shown } from '../marquetry/clumps.ts'
import { leafShape, speciesOf, type Blade } from './crownNumbers.ts'
import type { Tree } from './treeMesh.ts'

// A crown as one shape with a chain of steps: its leaves in fewer and fewer triangles, then clumps of
// leaves (clumps.ts). The card draws whatever part of each step is right for the place of the eye, in
// view as in a mirror.

/**
 * The leaves of each step, and how far off each looks, in metres. Measured, for a chestnut's leaf of 28 cm:
 * how far the outline lies from that of a full leaf in the mean, over all ways it can be turned, and a third more.
 * The simplest cover more than a full leaf does, so they are `size` times as large.
 */
const leaves: { blade: Blade; whole?: boolean; error: number; size: number }[] = [
  { blade: 'fan', whole: true, error: 0, size: 1 },
  { blade: 'hand', error: 0.0105, size: 0.98 },
  { blade: 'chip', error: 0.0133, size: 0.985 },
  { blade: 'pair', error: 0.0207, size: 0.91 },
]
/** The smallest cell of clumps, and how many steps are left out between two that are kept. */
const finest = 0.252,
  between = 2

/** The crowns that are drawn this way, by form. */
export const chains = new Map<number, T.BufferGeometry>()

export async function crownChain(tree: Tree, form: number, foot: T.Vector3, droop = 1, dots = 900) {
  const { count } = tree,
    data = tree.leaves
  const species = speciesOf(form)
  const shapes = leaves.map(({ blade, whole }) => leafShape(blade, species, whole))
  const x = new T.Vector3(),
    y = new T.Vector3(),
    z = new T.Vector3(),
    at = new T.Vector3()
  /** Each triangle of the leaves of one step, corner by corner. */
  function of(shape: (typeof shapes)[number], step: number) {
    const corners = shape.index.length,
      many = count * corners
    const position = new Float32Array(3 * many),
      normal = new Int8Array(4 * many),
      leaf = new Uint8Array(4 * many),
      beam = new Uint8Array(4 * many),
      bud = new Float32Array(3 * count)
    for (let i = 0; i < count; i++) {
      const o = 20 * i
      const byte = (k: number) => data.getInt8(o + k)
      at.set(data.getInt16(o, true), data.getInt16(o + 2, true), data.getInt16(o + 4, true))
      at.divideScalar(2000)
      y.set(byte(8), byte(9), byte(10)).normalize()
      z.set(byte(12), byte(13), byte(14)).normalize()
      x.crossVectors(y, z)
      const size = (leaves[step].size * data.getUint16(o + 6, true)) / 10000
      // Some leaves are spread almost flat, others hang half closed, and each is turned a little on
      // its stalk.
      const rank = (i + 0.5) / count
      const poise = T.MathUtils.lerp(0.3, 1.2, (rank * 631.7) % 1) * droop,
        turn = 0.9 * (((rank * 379.3) % 1) - 0.5)
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
      const stalk = foot.x + foot.y + foot.z ? foot : new T.Vector3()
      at.toArray(bud, 3 * i)
      for (let c = 0; c < 3; c++)
        bud[3 * i + c] +=
          size *
          (x.getComponent(c) * stalk.x + y.getComponent(c) * stalk.y + z.getComponent(c) * stalk.z)
      for (let k = 0; k < corners; k++) {
        const v = 3 * shape.index[k],
          q = corners * i + k
        let [px, , pz] = shape.position.slice(v, v + 3)
        const py = shape.position[v + 1]
        if (shape.rib[v / 3] < 1.5) {
          pz *= poise
          ;[px, pz] = [cos * px - sin * pz, sin * px + cos * pz]
        }
        for (let c = 0; c < 3; c++) {
          const [a, b, d] = [x, y, z].map((way) => way.getComponent(c))
          const n = shape.normal
          position[3 * q + c] = at.getComponent(c) + size * (a * px + b * py + d * pz)
          normal[4 * q + c] = Math.round(
            (127 * (droop * (a * n[v] + b * n[v + 1]) + d * n[v + 2])) /
              Math.hypot(droop * n[v], droop * n[v + 1], n[v + 2]),
          )
        }
        leaf.set(
          [
            data.getUint8(o + 11),
            64 + 60 * shape.rib[v / 3],
            255 * shape.along[v / 3],
            data.getUint8(o + 15),
          ],
          4 * q,
        )
        for (let c = 0; c < 4; c++) beam[4 * q + c] = data.getUint8(o + 16 + c)
      }
    }
    return { position, normal, leaf, beam, bud, triangles: many / 3 }
  }
  const drawn = shapes.map(of)
  const simplest = drawn[drawn.length - 1]
  const corner = 3 * simplest.triangles
  const index = Uint32Array.from({ length: corner }, (_, i) => i)
  const each = (from: Uint8Array, places: number[]) =>
    Float32Array.from(
      { length: corner * places.length },
      (_, i) => from[4 * Math.floor(i / places.length) + places[i % places.length]] / 255,
    )
  const spread = {
    position: simplest.position,
    normal: Float32Array.from({ length: 3 * corner }, (_, i) => {
      return simplest.normal[4 * Math.floor(i / 3) + (i % 3)] / 127
    }),
    index,
  }
  const see = shown(spread, dots)
  // What a leaf tells the finish is more than a colour, so it takes two goes.
  const told = clumps(
    { ...spread, colour: each(simplest.leaf, [0, 3, 0]), sky: each(simplest.leaf, [0]) },
    finest,
    1,
    see,
  )
  const lit = clumps(
    { ...spread, colour: each(simplest.beam, [0, 1, 2]), sky: each(simplest.beam, [3]) },
    finest,
    1,
    see,
  )
  const kept = told.map((_, i) => i).filter((i) => i % between === 0)
  const steps = [...drawn.map(({ triangles }) => triangles), ...kept.map((i) => told[i].count)]
  const all = steps.reduce((sum, n) => sum + n, 0)
  const position = new Float32Array(9 * all),
    normal = new Int8Array(12 * all),
    leaf = new Uint8Array(12 * all),
    beam = new Uint8Array(12 * all),
    // How the leaves of a clump spread, how alike they face, which corner this is, how much leaf there is, and
    // how wide its cell is: nought for a leaf.
    clumpA = new Uint16Array(12 * all),
    clumpB = new Uint16Array(12 * all),
    clumpC = new Uint16Array(6 * all),
    middle = new Float32Array(4 * all)
  const vertex = Uint32Array.from({ length: 3 * all }, (_, i) => i)
  const half = T.DataUtils.toHalfFloat
  let from = 0
  const rungs: Rung[] = []
  drawn.forEach(({ triangles, bud, ...own }, r) => {
    const each = shapes[r].index.length / 3
    position.set(own.position, 9 * from)
    normal.set(own.normal, 12 * from)
    leaf.set(own.leaf, 12 * from)
    beam.set(own.beam, 12 * from)
    for (let t = 0; t < triangles; t++) {
      const p = own.position.subarray(9 * t, 9 * t + 9)
      const m = [0, 1, 2].map((k) => (p[k] + p[3 + k] + p[6 + k]) / 3)
      const far = Math.max(...[0, 3, 6].map((v) => Math.hypot(...m.map((c, k) => p[v + k] - c))))
      middle.set([...m, far], 4 * (from + t))
      // Where the stalk begins.
      const leaf = 3 * Math.floor(t / each)
      const at = Array.from(bud.subarray(leaf, leaf + 3), half)
      for (let j = 0; j < 3; j++) clumpA.set(at, 4 * (3 * (from + t) + j))
    }
    // Triangles of a leaf share its vertices.
    const { index } = shapes[r]
    const first = index.map((v) => index.indexOf(v))
    for (let k = 0; k < 3 * triangles; k++)
      vertex[3 * from + k] = 3 * from + k - (k % index.length) + first[k % index.length]
    const next = shapes[r + 1]
    const { of: clump } = told[0]
    // A leaf goes over into the same leaf, and the simplest one into a clump.
    const parent = next
      ? Int32Array.from({ length: triangles }, (_, t) => {
          return Math.floor(t / each) * (next.index.length / 3) + ((t % each) % (next.index.length / 3))
        })
      : clump!
    rungs.push({ from, count: triangles, error: leaves[r].error, parent })
    from += triangles
  })
  for (const [n, i] of kept.entries()) {
    const c = told[i],
      l = lit[i]
    for (let k = 0; k < c.count; k++) {
      const own = Array.from(c.middle.subarray(3 * k, 3 * k + 3)),
        s = c.spread.subarray(6 * k, 6 * k + 6)
      // Either side of a clump is seen. The one that faces the sky is its front, as with most leaves.
      const up = c.normal[3 * k + 1] < 0 ? -127 : 127
      // From three sides, with some to spare.
      let far = 0
      for (const [r, u, d] of [
        [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ],
        [
          [0, 0, 1],
          [0, 1, 0],
          [1, 0, 0],
        ],
        [
          [1, 0, 0],
          [0, 0, 1],
          [0, 1, 0],
        ],
      ])
        for (const p of corners(c, k, r, u, d))
          far = Math.max(far, Math.hypot(...p.map((v, j) => v - own[j])))
      middle.set([...own, 1.2 * far], 4 * (from + k))
      for (let j = 0; j < 3; j++) {
        const q = 3 * (from + k) + j
        position.set(own, 3 * q)
        for (let w = 0; w < 3; w++) normal[4 * q + w] = Math.round(up * c.normal[3 * k + w])
        leaf.set([255 * c.colour[3 * k], 94, 128, 255 * c.colour[3 * k + 1]].map(Math.round), 4 * q)
        beam.set(
          [...l.colour.subarray(3 * k, 3 * k + 3), l.sky[k]].map((v) => Math.round(255 * v)),
          4 * q,
        )
        clumpA.set([s[0], s[1], s[2], s[3]].map(half), 4 * q)
        clumpB.set([s[4], s[5], c.flat[k], j].map(half), 4 * q)
        clumpC.set([c.leaf[k], c.cell].map(half), 2 * q)
      }
    }
    const above = kept[n + 1]
    let parent: Int32Array | undefined
    if (above) {
      parent = c.parent
      for (let j = i + 1; j < above; j++) {
        const { parent: next } = told[j]
        parent = parent.map((v) => next[v])
      }
    }
    rungs.push({ from, count: c.count, error: c.error, parent })
    from += c.count
  }
  const g = new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(vertex, 1))
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setAttribute('normal', new T.BufferAttribute(normal, 4, true))
  g.setAttribute('leaf', new T.BufferAttribute(leaf, 4, true))
  g.setAttribute('beam', new T.BufferAttribute(beam, 4, true))
  g.setAttribute('clumpA', new T.Float16BufferAttribute(clumpA, 4))
  g.setAttribute('clumpB', new T.Float16BufferAttribute(clumpB, 4))
  g.setAttribute('clumpC', new T.Float16BufferAttribute(clumpC, 2))
  const made = await chained(g, rungs, middle)
  made.name = `Crown ${form}`
  return { geometry: made, steps: rungs.map(({ count, error }) => ({ count, error })) }
}
