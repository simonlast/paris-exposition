import type * as T from 'three'
import { unlaced } from '../../marquetry/unlaced.ts'
import { probe } from '../../renderer/profiling.ts'
import { cameMade, hasMade, type Made, takeMade } from './made.ts'

// Shapes that lie in a file of their own, such as statues and the goods of a shop. The build
// that cuts the library takes them in like those of the workshop. From then on they come from
// there, without the numbers that nobody needs once their pieces are cut, and the file stays
// where it is.
let ready: Promise<void> | undefined

/** From now on such shapes come from the workshop, once `unpacked` is through. */
export const expectShapes = (unpacked: Promise<void>) => void (ready = unpacked)

export const expectsShapes = () => !!ready

/** Whether the workshop has brought shapes under this name, for a builder that takes them later. */
export async function bringsShapes(key: string) {
  if (!ready) return false
  // Once all have come it is known that this one is not among them.
  await Promise.race([cameMade(key), ready])
  return hasMade(key)
}

/** What the workshop brought under this name, if it is asked to bring shapes at all. */
export async function broughtShapes<R>(key: string) {
  return (await bringsShapes(key)) ? takeMade<R>(key) : undefined
}

/** Hands shapes to a build that keeps their numbers apart (tools/makeLibrary.mjs). */
export function handShapes({ shapes, rest }: Made, key: string) {
  const made = [{ key, shapes: shapes.map((_, i) => i), rest }]
  probe?.unpacked?.(
    { job: Infinity },
    { kind: 'made', pack: { arrays: [], shapes: [] }, reliefs: [], made },
    shapes,
  )
}

/** Shapes from the workshop, or else from their own file. */
export async function shapesOf<R = undefined>(key: string, load: () => Promise<Made<R>>) {
  const brought = await broughtShapes<R>(key)
  if (brought) return brought
  const own = await load()
  // Lists that lie between others can't be told apart in a file.
  if (probe?.unpacked) {
    own.shapes = own.shapes.map((g: T.BufferGeometry) => unlaced(g))
    handShapes(own, key)
  }
  return own
}
