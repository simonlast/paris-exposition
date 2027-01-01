import * as T from 'three'
import { emptied, keepKnown, keepTold } from '../../marquetry/apart.ts'
import { fineRough } from '../../renderer/quality.ts'
import { comesLater, type Note } from '../../renderer/later.ts'

// Geometry on its way between threads. Attributes keep their identity, so two
// shapes that shared one buffer still share it on arrival.
// Half floats lie in an array of whole numbers, so they have to say what they are.
type Plain = {
  array: T.TypedArray
  size: number
  normalized: boolean
  half?: boolean
  /**
   * Its numbers stayed behind (src/marquetry/apart.ts): how many entries it had, if none is
   * beyond 1, and if every fourth is 1.
   */
  empty?: [count: number, fits: boolean, full?: boolean]
}
/** A shape of these lists that is drawn from pieces, and where those lie in the library. */
export type PackedPieces = {
  lists: [string, number][]
  /** Lists that are written in other numbers on the way. */
  turned?: Record<string, string>
  /** What the lists come to that it gets on the way. */
  added?: Record<string, string>
  index: number
  from: number
  count: number
  scale: number
  /** Its place in `ways`. */
  way: number
  where: number[]
}
export type PackedShape = {
  name: string
  attributes: [string, number][]
  index: number
  groups: T.BufferGeometry['groups']
  range: [number, number]
  sphere?: [number, number, number, number]
  box?: number[]
  /** Is as fine as plants and carvings. See `fineRough` in src/renderer/quality.ts. */
  fine?: true
  // This is only a light version. See src/renderer/later.ts.
  later?: Note
}
export type Pack = {
  arrays: Plain[]
  shapes: PackedShape[]
  pieces?: PackedPieces[]
  ways?: string[]
  /** How a picture lies on shapes whose numbers stayed behind: position, corners, uv. See `stretches` in src/renderer/keep.ts. */
  laid?: [position: number, index: number, uv: number, told: number[]][]
  /** The large faces of such shapes, for src/renderer/cover.ts: position, corners, and which list has them, or -1 if there are none. */
  walls?: [position: number, index: number, corners: number][]
}

// Only plain data survives the journey, and that a shape is fine: how fine, the page says, as one
// pack serves every version of it. The caller keeps anything else.
export function portable(g: T.BufferGeometry) {
  if (g instanceof T.BoxGeometry || g instanceof T.PlaneGeometry) return false
  if (Object.keys(g.userData).some((key) => key !== 'rough') || Object.keys(g.morphAttributes).length)
    return false
  return Object.values(g.attributes).every(
    (a) => a instanceof T.BufferAttribute && !(a instanceof T.InstancedBufferAttribute),
  )
}

export class Packer {
  readonly pack: Pack = { arrays: [], shapes: [] }
  private readonly attributes = new Map<T.BufferAttribute, number>()
  private readonly shapes = new Map<T.BufferGeometry, number>()
  private attribute(a: T.BufferAttribute) {
    let id = this.attributes.get(a)
    if (id === undefined) {
      const half = a instanceof T.Float16BufferAttribute || undefined
      id =
        this.pack.arrays.push({ array: a.array, size: a.itemSize, normalized: a.normalized, half }) - 1
      this.attributes.set(a, id)
    }
    return id
  }
  add(g: T.BufferGeometry) {
    const known = this.shapes.get(g)
    if (known !== undefined) return known
    const s = g.boundingSphere,
      b = g.boundingBox
    const id =
      this.pack.shapes.push({
        name: g.name,
        attributes: Object.entries(g.attributes).map(([key, a]) => [
          key,
          this.attribute(a as T.BufferAttribute),
        ]),
        index: g.index ? this.attribute(g.index) : -1,
        groups: g.groups,
        range: [g.drawRange.start, g.drawRange.count],
        sphere: s ? [...s.center.toArray(), s.radius] : undefined,
        box: b ? [...b.min.toArray(), ...b.max.toArray()] : undefined,
        fine: 'rough' in g.userData || undefined,
      }) - 1
    this.shapes.set(g, id)
    return id
  }
  // Every backing store once. Sending moves them instead of copying.
  buffers() {
    return [...new Set(this.pack.arrays.map((a) => a.array.buffer as ArrayBuffer))]
  }
}

/** The full shape, if it is here already. */
export type Whole = (note: Note) => T.BufferGeometry | undefined
export function unpack(
  { arrays, shapes, pieces = [], ways = [], laid = [], walls = [] }: Pack,
  whole?: Whole,
) {
  const attributes = arrays.map((a) => {
    const list = a.half
      ? new T.Float16BufferAttribute(a.array as Uint16Array, a.size, a.normalized)
      : new T.BufferAttribute(a.array, a.size, a.normalized)
    return a.empty ? emptied(list, ...a.empty) : list
  })
  for (const { lists, index, way, ...rest } of pieces)
    keepKnown({
      ...rest,
      lists: Object.fromEntries(lists.map(([name, id]) => [name, attributes[id]])),
      index: attributes[index],
      way: ways[way],
    })
  for (const [position, index, uv, told] of laid)
    keepTold(attributes[position], { index: attributes[index], by: attributes[uv], told })
  for (const [position, index, corners] of walls)
    keepTold(attributes[position], {
      index: attributes[index],
      by: attributes[position],
      told: arrays[corners]?.array ?? [],
    })
  return shapes.map((s) => {
    const full = s.later && whole?.(s.later)
    if (full) return full
    const g = new T.BufferGeometry()
    g.name = s.name
    for (const [key, id] of s.attributes) g.setAttribute(key, attributes[id])
    if (s.index >= 0) g.setIndex(attributes[s.index])
    g.groups = s.groups
    g.setDrawRange(...s.range)
    if (s.sphere) {
      const [x, y, z, r] = s.sphere
      g.boundingSphere = new T.Sphere(new T.Vector3(x, y, z), r)
    }
    if (s.box)
      g.boundingBox = new T.Box3(new T.Vector3(...s.box.slice(0, 3)), new T.Vector3(...s.box.slice(3)))
    if (s.fine) g.userData.rough = fineRough
    if (s.later) comesLater(g, s.later)
    return g
  })
}
