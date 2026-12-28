import * as T from 'three'

// Shapes that a build makes in advance. Wrap a builder that takes more than a few
// milliseconds: `made('garden 12', () => ({ shapes: [leaves, stems] }))`. The
// build puts the whole fair together once, keeps whatever passed through here and
// ships it (tools/shapes.mjs), so the visitor's browser only unpacks it. Without
// the file, or while developing, the builder runs in place.
//
// The key must name everything the result depends on. The builder must return new
// shapes, use no seeded chance from kit.ts, and leave nothing behind for others.
// `rest` may carry plain data. A megabyte takes a visitor
// 80 ms, so leave out what is large and quickly made, unless its numbers can stay behind
// (arrivals.ts), as those of the limbs of trees do.
export type Made<R = unknown> = { shapes: T.BufferGeometry[]; rest?: R }
type Tiers = {
  shape: T.BufferGeometry
  size: T.Vector3
  shapes: T.BufferGeometry[]
  // They came with their shape, so nobody made them here.
  came: boolean
}
export type Recorded = {
  // With the shapes as they stand in the scene.
  made: Map<string, Made & { stand: T.BufferGeometry[] }>
  // Reliefs of kit.ts by name, with the shape as it stands in the scene.
  reliefs: Map<string, { shape: T.BufferGeometry; copy: T.BufferGeometry }>
  tiers: Tiers[]
}
const kept = new Map<string, Made>()
let record: Recorded | undefined

const waiting = new Map<string, () => void>()
export function keepMade(key: string, found: Made) {
  kept.set(key, found)
  waiting.get(key)?.()
  waiting.delete(key)
}
/** Settles once a shape has come under this name, which may be never. */
export const cameMade = (key: string) =>
  new Promise<void>((resolve) => (kept.has(key) ? resolve() : void waiting.set(key, resolve)))
export const hasMade = (key: string) => kept.has(key)
export const recordShapes = (): Recorded => (record = { made: new Map(), reliefs: new Map(), tiers: [] })

/** The same for shapes that no builder makes: nothing if they did not come. */
export function takeMade<R>(key: string) {
  const found = kept.get(key) as Made<R> | undefined
  kept.delete(key)
  return found
}

export function made<R = undefined>(key: string, build: () => Made<R>) {
  const found = kept.get(key) as Made<R> | undefined
  if (found) {
    kept.delete(key)
    return found
  }
  const own = build()
  // Whoever asks may change the shapes, so the first one to ask gets them, and
  // another builds its own.
  if (record && !record.made.has(key)) {
    record.made.set(key, { ...own, shapes: own.shapes.map((g) => g.clone()), stand: own.shapes })
  }
  return own
}
export const recordRelief = (key: string, shape: T.BufferGeometry) =>
  record?.reliefs.set(key, { shape, copy: shape.clone() })
export const recordTiers = (
  shape: T.BufferGeometry,
  size: T.Vector3,
  shapes: T.BufferGeometry[],
  came = false,
) => record?.tiers.push({ shape, size: size.clone(), shapes, came })
