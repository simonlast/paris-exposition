import * as T from 'three'
import type { Layout } from './sheet.ts'

// Lists whose numbers stayed behind when the site was built, because only the pieces cut
// from them are drawn. They know their kind and length, so whoever builds a scene finds
// them as usual, but there is no number in them. What is known instead is where the pieces
// lie in the library. That hangs on the lists and not on a shape: any shape made of the
// same lists has the same pieces.

/** One shape that was cut: its lists by name, which corners, and where its pieces are. */
export type Known = {
  lists: Record<string, T.BufferAttribute>
  /** Lists that were written in other numbers on the way, and in which. See `turned`. */
  turned?: Record<string, string>
  /** Lists that it was given on the way, such as white where it had no colour. See `gistOf`. */
  added?: Record<string, string>
  index?: T.BufferAttribute
  from: number
  count: number
  scale: number
  /** See `wayOf`. */
  way: string
  where: number[]
}
const known = new WeakMap<object, Known[]>()

type Listed = T.BufferAttribute | T.InterleavedBufferAttribute
const sources = new WeakMap<object, Listed>()
const sourceOf = <A extends object>(a: A) => (sources.get(a) as A | undefined) ?? a
/**
 * `to` says what `from` says, written in other numbers. So it needs none if `from` has none. A list
 * may be written anew more than once, and it is the first one that the pieces were cut from.
 */
export const turned = (to: T.BufferAttribute, from: Listed) => void sources.set(to, sourceOf(from))
/** The kind of numbers of a list. */
export const mannerOf = ({ array, size }: { array: object; size: number }) =>
  array.constructor.name + size
const manner = (a: Listed) => (sources.has(a) ? mannerOf({ array: a.array, size: a.itemSize }) : '')
const short = new WeakSet<object>()
const opaque = new WeakSet<object>()

/** What besides its numbers makes two cuts of a shape differ. */
export const wayOf = (massed: unknown, layout: Layout) => JSON.stringify([massed ?? 0, layout])

/** What a list comes to in a few thousand of its numbers. */
export function gistOf({ array, size }: { array: ArrayLike<number>; size: number }) {
  let sum = 0x811c9dc5
  const step = Math.max(1, array.length / 4096)
  for (let i = 0; i < array.length; i += step)
    sum = Math.imul(sum ^ Math.round(array[Math.floor(i)] * 1e4), 0x01000193)
  return [size, array.length, sum >>> 0].join()
}
const gists = new WeakMap<object, string>()
function gist(a: T.BufferAttribute | T.InterleavedBufferAttribute | undefined) {
  if (!a?.array) return
  let known = gists.get(a)
  if (known === undefined) gists.set(a, (known = gistOf({ array: a.array, size: a.itemSize })))
  return known
}

/**
 * A list of `count` entries without its numbers. `fits` says that none is beyond 1,
 * and `full` that every fourth is 1.
 */
export function emptied(a: T.BufferAttribute, count: number, fits = false, full = false) {
  Object.assign(a, { count })
  // Nobody should ever draw it.
  a.onUpload(() => console.error(`${count} entries were drawn whose numbers stayed behind`))
  if (fits) short.add(a)
  if (full) opaque.add(a)
  return a
}
export const isEmptied = (a: T.BufferAttribute) => !a.array.length && !!a.count
export const isOpaque = (a: T.BufferAttribute) => opaque.has(a)
export const fitsOne = (a: T.BufferAttribute) => short.has(a)

export function keepKnown(one: Known) {
  const { position } = one.lists
  const some = known.get(position)
  if (some) some.push(one)
  else known.set(position, [one])
}

/**
 * Where the pieces of a shape lie whose numbers stayed behind. Its size only says how finely its numbers
 * were rounded, and which size is asked for hangs on what else shares the finish. So if it was not cut
 * for this one, the pieces for the closest size do.
 */
export function whereOf(
  g: T.BufferGeometry,
  from: number,
  count: number,
  scale: number,
  layout: Layout,
): number[] | undefined {
  const some = known.get(sourceOf(g.attributes.position))
  if (!some) return
  const way = wayOf(g.userData.massed, layout)
  const fit = some.filter(
    (one) =>
      one.from === from &&
      one.count === count &&
      one.index === (g.index ?? undefined) &&
      one.way === way &&
      Object.entries(one.lists).every(([name, a]) => {
        const own = g.attributes[name]
        return own && sourceOf(own) === a && manner(own) === (one.turned?.[name] ?? '')
      }) &&
      Object.entries(one.added ?? {}).every(
        ([name, known]) => gist(g.attributes[name] as T.BufferAttribute) === known,
      ),
  )
  const off = (one: Known) => Math.abs(Math.log(one.scale / scale))
  return fit.length ? fit.reduce((a, b) => (off(b) < off(a) ? b : a)).where : undefined
}

/**
 * What was found out from the numbers of these lists before they stayed behind: how a picture
 * lies on them (`by` is its uv), or which large faces there are (`by` is the position itself).
 */
type Told = { index?: T.BufferAttribute; by: T.BufferAttribute; told: ArrayLike<number> }
const found = new WeakMap<object, Told[]>()
export function keepTold(position: T.BufferAttribute, one: Told) {
  const some = found.get(position)
  if (some) some.push(one)
  else found.set(position, [one])
}
export const toldOf = (position: object, index: unknown, by: object) =>
  found
    .get(sourceOf(position))
    ?.find((one) => one.by === sourceOf(by) && one.index === (index ?? undefined))?.told
