import { BufferAttribute, StaticDrawUsage, type Mesh, type Object3D } from 'three'
import { emptied, fitsOne, isEmptied, turned } from '../marquetry/apart.ts'
import { probe } from './profiling.ts'

/**
 * Store the directions of every finished shape in whole numbers of two bytes, half the room of
 * fractions. The renderer rounds them the same way when it joins shapes, so the picture stays.
 * Shapes that share a list still share it. Lists that change later, or that hold something longer
 * than a direction, stay as they are.
 *
 * A list whose numbers stayed behind when the site was built is only noted as written in two
 * bytes. The build itself must not count this as reading, or the page would be sent numbers
 * that it only rounds and never draws.
 */
export function packScene(scene: Object3D) {
  const known = new Map<BufferAttribute, BufferAttribute | undefined>()
  scene.traverse((o) => {
    const g = (o as Mesh).geometry
    const n = g?.attributes.normal
    if (!(n instanceof BufferAttribute) || !(n.array instanceof Float32Array)) return
    if (!known.has(n)) known.set(n, packed(n))
    const short = known.get(n)
    if (short) g.setAttribute('normal', short)
  })
}
const aside = <R>(read: () => R) => (probe?.aside ? probe.aside(read) : read())
function packed(a: BufferAttribute) {
  const { itemSize, normalized, usage, count } = a
  if (itemSize !== 3 || normalized || usage !== StaticDrawUsage || !count) return
  const short = aside(() => {
    if (isEmptied(a))
      return fitsOne(a) ? emptied(new BufferAttribute(new Int16Array(0), 3, true), count) : undefined
    const numbers = rounded(a.array)
    return numbers && new BufferAttribute(numbers, 3, true)
  })
  if (!short) return
  turned(short, a)
  probe?.turned?.(a, short)
  return short
}
function rounded(array: ArrayLike<number>) {
  const short = new Int16Array(array.length)
  for (let i = 0; i < array.length; i++) {
    // Rounding leaves some a hair longer than one.
    if (!(Math.abs(array[i]) < 1.0001)) return
    short[i] = Math.round(Math.max(-1, Math.min(1, array[i])) * 32767)
  }
  return short
}
