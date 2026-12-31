import * as T from 'three'
import { chain, type Rung } from '../marquetry/chained.ts'
import { clumps, corners, shown } from '../marquetry/clumps.ts'
import { flatter, leafShape, speciesOf, stalkOf, type Blade } from './crownNumbers.ts'
import type { Tree } from './treeMesh.ts'

// A crown as one shape with a chain of steps: its leaves in fewer and fewer triangles, then clumps of
// leaves (clumps.ts). The card draws whatever part of each step is right for the place of the eye, in
// view as in a mirror.

/**
 * The leaves of each step, and how far off each looks, in metres. Measured, for a chestnut's leaf of 28 cm:
 * how far the outline lies from that of a full leaf in the mean, over all ways it can be turned, and a third more.
 * The simplest cover more than a full leaf does, so they are `size` times as large.
 */
const blades: { blade: Blade; whole?: boolean; error: number; size: number }[] = [
  { blade: 'star', error: 0, size: 1 },
  { blade: 'fan', whole: true, error: 0.0032, size: 1 },
  { blade: 'hand', error: 0.0105, size: 0.98 },
  { blade: 'chip', error: 0.0133, size: 0.985 },
  { blade: 'pair', error: 0.0207, size: 0.91 },
]
/** The smallest cell of clumps, and how many steps lie from one that is kept to the next. */
const finest = 0.252,
  between = 2

type Lists = ReturnType<typeof lists>
/** Room for so many vertices, as the finish wants them (treeCrown.ts). */
const lists = (vertices: number) => ({
  position: new Float32Array(3 * vertices),
  normal: new Int8Array(4 * vertices),
  leaf: new Uint8Array(4 * vertices),
  beam: new Uint8Array(4 * vertices),
  // Of a clump how its leaves spread, how alike they face, which corner this is, how much leaf there is,
  // and how wide its cell is. Of a leaf the foot of its stalk, and nought for the cell.
  clumpA: new Uint16Array(4 * vertices),
  clumpB: new Uint16Array(4 * vertices),
  clumpC: new Uint16Array(2 * vertices),
})
function shapeOf(all: Lists, index: Uint32Array) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(all.position, 3))
  g.setAttribute('normal', new T.BufferAttribute(all.normal, 4, true))
  g.setAttribute('leaf', new T.BufferAttribute(all.leaf, 4, true))
  g.setAttribute('beam', new T.BufferAttribute(all.beam, 4, true))
  g.setAttribute('clumpA', new T.Float16BufferAttribute(all.clumpA, 4))
  g.setAttribute('clumpB', new T.Float16BufferAttribute(all.clumpB, 4))
  g.setAttribute('clumpC', new T.Float16BufferAttribute(all.clumpC, 2))
  g.setIndex(new T.BufferAttribute(index, 1))
  return g
}
const half = T.DataUtils.toHalfFloat

/** The leaves of a crown in any of their shapes. */
function foliage({ leaves: data, count }: Tree, species: number, foot: T.Vector3, droop: number) {
  const steps = blades.map(({ blade, whole, size }) => {
    const shape = leafShape(blade, species, whole)
    // A ball that holds the leaf however wide it is spread.
    const box = new T.Box3(),
      p = new T.Vector3()
    for (let i = 0; i < shape.position.length; i += 3)
      for (const wide of [0, 1.2])
        box.expandByPoint(p.fromArray(shape.position, i).setZ(wide * shape.position[i + 2]))
    const ball = box.getBoundingSphere(new T.Sphere())
    return { ...shape, size, ball }
  })
  const x = new T.Vector3(),
    y = new T.Vector3(),
    z = new T.Vector3(),
    at = new T.Vector3()
  /** Where leaf `i` hangs, how it is turned, and its size. */
  function hangs(i: number) {
    const o = 20 * i
    const byte = (k: number) => data.getInt8(o + k)
    at.set(data.getInt16(o, true), data.getInt16(o + 2, true), data.getInt16(o + 4, true))
    at.divideScalar(2000)
    y.set(byte(8), byte(9), byte(10)).normalize()
    z.set(byte(12), byte(13), byte(14)).normalize()
    x.crossVectors(y, z)
    return data.getUint16(o + 6, true) / 10000
  }
  const place = (out: Float32Array, to: number, size: number, a: number, b: number, c: number) => {
    out[to] = at.x + size * (x.x * a + y.x * b + z.x * c)
    out[to + 1] = at.y + size * (x.y * a + y.y * b + z.y * c)
    out[to + 2] = at.z + size * (x.z * a + y.z * b + z.z * c)
  }
  const stalk = new Float32Array(3)
  return {
    steps,
    /** For each leaf the middle and how far it reaches. */
    middle(step: number) {
      const { ball, size } = steps[step]
      const out = new Float32Array(4 * count)
      // Leaves are turned on their stalks, so what lies aside of it may be anywhere round it.
      const aside = Math.hypot(ball.center.x, ball.center.z)
      for (let i = 0; i < count; i++) {
        const long = size * hangs(i)
        place(out, 4 * i, long, 0, ball.center.y, 0)
        out[4 * i + 3] = 1.001 * long * (ball.radius + aside)
      }
      return out
    },
    make(step: number, things: ArrayLike<number>) {
      const { position, normal, rib, along, index, size } = steps[step]
      const corners = rib.length
      const all = lists(corners * things.length)
      const list = new Uint32Array(index.length * things.length)
      for (let n = 0; n < things.length; n++) {
        const i = things[n],
          o = 20 * i
        const long = size * hangs(i)
        // Some leaves are spread almost flat, others hang half closed, and each is turned a little on
        // its stalk.
        const rank = (i + 0.5) / count
        const poise = T.MathUtils.lerp(0.3, 1.2, (rank * 631.7) % 1) * droop,
          turn = 0.9 * (((rank * 379.3) % 1) - 0.5)
        const cos = Math.cos(turn),
          sin = Math.sin(turn)
        place(stalk, 0, long, foot.x, foot.y, foot.z)
        const [a, b, c] = [half(stalk[0]), half(stalk[1]), half(stalk[2])]
        const open = data.getUint8(o + 11),
          tone = data.getUint8(o + 15),
          beams = data.getUint32(o + 16, true)
        const words = new DataView(all.beam.buffer)
        for (let k = 0; k < corners; k++) {
          const v = 3 * k,
            q = corners * n + k
          let px = position[v],
            pz = position[v + 2]
          if (rib[k] < 1.5) {
            pz *= poise
            ;[px, pz] = [cos * px - sin * pz, sin * px + cos * pz]
          }
          place(all.position, 3 * q, long, px, position[v + 1], pz)
          const nx = droop * normal[v],
            ny = droop * normal[v + 1],
            nz = normal[v + 2]
          const by = 127 / Math.hypot(nx, ny, nz)
          all.normal[4 * q] = Math.round(by * (x.x * nx + y.x * ny + z.x * nz))
          all.normal[4 * q + 1] = Math.round(by * (x.y * nx + y.y * ny + z.y * nz))
          all.normal[4 * q + 2] = Math.round(by * (x.z * nx + y.z * ny + z.z * nz))
          all.leaf[4 * q] = open
          all.leaf[4 * q + 1] = 64 + 60 * rib[k]
          all.leaf[4 * q + 2] = 255 * along[k]
          all.leaf[4 * q + 3] = tone
          words.setUint32(4 * q, beams, true)
          all.clumpA[4 * q] = a
          all.clumpA[4 * q + 1] = b
          all.clumpA[4 * q + 2] = c
        }
        for (let k = 0; k < index.length; k++) list[index.length * n + k] = corners * n + index[k]
      }
      return shapeOf(all, list)
    },
  }
}

/** The clumps that stand for all leaves of a crown, step by step. */
function clumped(leaves: T.BufferGeometry, whole: number, dots: number) {
  const { position, normal, leaf, beam } = leaves.attributes
  const index = leaves.index!.array
  const vertices = position.count
  const each = (from: ArrayLike<number>, places: number[], one: number) =>
    Float32Array.from(
      { length: vertices * places.length },
      (_, i) => from[4 * Math.floor(i / places.length) + places[i % places.length]] / one,
    )
  const spread = {
    position: position.array,
    normal: each(normal.array, [0, 1, 2], 127),
    index,
    whole,
  }
  const see = shown(spread, dots)
  // How open it hangs and its tone, then how much sun it has from four sides.
  const colour = new Float32Array(6 * vertices)
  for (let i = 0; i < vertices; i++) {
    colour[6 * i] = leaf.array[4 * i]
    colour[6 * i + 1] = leaf.array[4 * i + 3]
    for (let k = 0; k < 4; k++) colour[6 * i + 2 + k] = beam.array[4 * i + k]
  }
  return clumps({ ...spread, colour, sky: new Float32Array(vertices) }, finest, 1, see)
}

const sides = [
  [0, 1, 2],
  [2, 1, 0],
  [0, 2, 1],
].map((order) => order.map((k) => [0, 1, 2].map((c) => +(c === k))))

export function crownChain(tree: Tree, form: number, dots = 900) {
  const { count } = tree
  const leaves = foliage(tree, speciesOf(form), stalkOf(form), 1 + (flatter[form] ?? 0))
  const { steps } = leaves
  const simplest = steps.length - 1
  const everyone = Uint32Array.from({ length: count }, (_, i) => i)
  const whole = steps[simplest].index.length / 3
  const told = clumped(leaves.make(simplest, everyone), whole, dots)
  const kept = told.map((_, i) => i).filter((i) => i % between === 0)
  const rungs: Rung[] = steps.map(({ index, rib }, step) => ({
    things: count,
    triangles: index.length / 3,
    vertices: rib.length,
    error: blades[step].error,
    middle: leaves.middle(step),
    parent: step < simplest ? everyone : everyone.map((i) => told[0].of![whole * i]),
  }))
  kept.forEach((i, n) => {
    const c = told[i]
    const middle = new Float32Array(4 * c.count)
    for (let k = 0; k < c.count; k++) {
      const own = c.middle.subarray(3 * k, 3 * k + 3)
      let far = 0
      // From three sides, with some to spare.
      for (const [r, u, d] of sides)
        for (const [x, y, z] of corners(c, k, r, u, d))
          far = Math.max(far, Math.hypot(x - own[0], y - own[1], z - own[2]))
      middle.set(own, 4 * k)
      middle[4 * k + 3] = 1.2 * far
    }
    let parent: Int32Array | undefined
    if (n + 1 < kept.length)
      for (let j = i; j < kept[n + 1]; j++) {
        const next = told[j].parent
        parent = parent ? parent.map((v) => next[v]) : next
      }
    rungs.push({ things: c.count, triangles: 1, vertices: 3, error: c.error, middle, parent })
  })
  function make(step: number, things: ArrayLike<number>) {
    const c = told[kept[step]]
    const all = lists(3 * things.length)
    for (let n = 0; n < things.length; n++) {
      const k = things[n]
      // Either side of a clump is seen. The one that faces the sky is its front, as with most leaves.
      const up = c.normal[3 * k + 1] < 0 ? -127 : 127
      const s = c.spread.subarray(6 * k, 6 * k + 6)
      for (let j = 0; j < 3; j++) {
        const q = 3 * n + j
        for (let w = 0; w < 3; w++) {
          all.position[3 * q + w] = c.middle[3 * k + w]
          all.normal[4 * q + w] = Math.round(up * c.normal[3 * k + w])
        }
        for (let w = 0; w < 4; w++) all.beam[4 * q + w] = Math.round(c.colour[6 * k + 2 + w])
        all.leaf.set([Math.round(c.colour[6 * k]), 94, 128, Math.round(c.colour[6 * k + 1])], 4 * q)
        all.clumpA.set([half(s[0]), half(s[1]), half(s[2]), half(s[3])], 4 * q)
        all.clumpB.set([half(s[4]), half(s[5]), half(c.flat[k]), half(j)], 4 * q)
        all.clumpC.set([half(c.leaf[k]), half(c.cell)], 2 * q)
      }
    }
    return shapeOf(
      all,
      Uint32Array.from({ length: 3 * things.length }, (_, i) => i),
    )
  }
  const own = chain(rungs, (rung, things) =>
    rung < steps.length ? leaves.make(rung, things) : make(rung - steps.length, things),
  )
  return {
    ...own,
    steps: rungs.map(({ things, triangles, error }) => ({ count: things * triangles, error })),
  }
}
