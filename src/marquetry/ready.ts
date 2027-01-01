import * as T from 'three'
import type { Source } from './store.ts'
import { jobOf } from './shape.ts'
import { sheetOf } from './sheet.ts'

// Shapes that were cut before the page opened. Such a shape has no vertices of its
// own on the page: only the head of its file and a way to get the rest, piece by
// piece. An empty geometry stands for it wherever a scene has a place for it.

const lists = {
  Float32Array,
  Uint32Array,
  Int16Array,
  Uint16Array,
  Int8Array,
  Uint8Array,
}
type Kind = keyof typeof lists
/** What has to be known of a shape besides its pieces. Can be kept as JSON. */
export type About = {
  lists: { name: string; kind: Kind; size: number; normalized: boolean; half: boolean }[]
  box: number[]
  triangles: number
}
export type Ready = {
  head: Uint32Array<ArrayBuffer>
  source: Source
  /** Gives the head of a shape that comes behind the first view, once it is there (halves.ts). */
  later?: () => Uint32Array<ArrayBuffer>
}
const files = new WeakMap<T.BufferGeometry, Ready>()
/** The pieces that a geometry stands for. */
export const readyIn = (g: T.BufferGeometry) => files.get(g)

/** The geometry that stands for a shape in pieces. */
export function standIn(about: About, ready?: Ready) {
  const g = new T.BufferGeometry()
  for (const { name, kind, size, normalized, half } of about.lists) {
    const Kind = half ? T.Float16BufferAttribute : T.BufferAttribute
    g.setAttribute(name, new Kind(new lists[kind](0), size, normalized))
  }
  g.setIndex(new T.BufferAttribute(new Uint32Array(0), 1))
  g.boundingBox = new T.Box3().setFromArray(about.box)
  g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere())
  if (ready) files.set(g, ready)
  return g
}

/** What has to be known of a geometry once it is in pieces. */
export function aboutOf(g: T.BufferGeometry, count = (g.index ?? g.attributes.position).count): About {
  if (!g.boundingBox) g.computeBoundingBox()
  const { min, max } = g.boundingBox!
  return {
    lists: Object.entries(g.attributes as Record<string, T.BufferAttribute>)
      .filter(([, a]) => !(a instanceof T.InstancedBufferAttribute))
      .map(([name, a]) => {
        const { array, itemSize, normalized } = a
        // As joined shapes have them: short directions, and never three short numbers.
        if (name === 'normal' && array instanceof Float32Array && itemSize === 3)
          return { name, kind: 'Int16Array', size: 4, normalized: true, half: false }
        return {
          name,
          kind: array.constructor.name as Kind,
          size: array.BYTES_PER_ELEMENT < 4 && itemSize === 3 ? 4 : itemSize,
          normalized,
          half: a instanceof T.Float16BufferAttribute,
        }
      }),
    box: [...min.toArray(), ...max.toArray()],
    triangles: count / 3,
  }
}

/**
 * What to hand to `cutShape` for a geometry, and what to keep beside its answer.
 * `scale` is the largest size at which the shape stands in the scene.
 */
export function prepare(g: T.BufferGeometry, scale = 1) {
  const from = Math.max(0, g.drawRange.start)
  const count = Math.min((g.index ?? g.attributes.position).count, from + g.drawRange.count) - from
  const about = aboutOf(g, count)
  return { about, job: jobOf(g, from, count, scale, sheetOf(standIn(about)).layout) }
}
