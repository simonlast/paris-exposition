import * as T from 'three'

// Shapes that a build makes in advance. Wrap a builder that takes more than a few
// milliseconds: `made('empty shop 12', () => ({ shapes: [walls, boards] }))`. The
// build puts the whole fair together once, keeps whatever passed through here and
// ships it (tools/shapes.mjs), so the visitor's browser only unpacks it. Without
// the file, or while developing, the builder runs in place.
//
// The key must name everything the result depends on. The builder must return new
// shapes, use no seeded chance from kit.ts, and leave nothing behind for others.
// `rest` may carry plain data. Every key is asked for once. A megabyte takes a visitor
// 80 ms, so leave out what is large and quickly made, such as the limbs of trees.
export type Made<R = unknown> = { shapes: T.BufferGeometry[]; rest?: R }
type Tiers = { shape: T.BufferGeometry; size: T.Vector3; shapes: T.BufferGeometry[] }
export type Recorded = {
  made: Map<string, Made>
  // Reliefs of kit.ts by name, with the shape as it stands in the scene.
  reliefs: Map<string, { shape: T.BufferGeometry; copy: T.BufferGeometry }>
  tiers: Tiers[]
}
const kept = new Map<string, Made>()
let record: Recorded | undefined

export const keepMade = (key: string, found: Made) => void kept.set(key, found)
export const recordShapes = (): Recorded => (record = { made: new Map(), reliefs: new Map(), tiers: [] })

export function made<R = undefined>(key: string, build: () => Made<R>) {
  const found = kept.get(key) as Made<R> | undefined
  if (found) {
    kept.delete(key)
    return found
  }
  const own = build()
  if (record) {
    if (record.made.has(key)) throw Error('Made twice: ' + key)
    // Whoever asked may change its shapes.
    record.made.set(key, { ...own, shapes: own.shapes.map((g) => g.clone()) })
  }
  return own
}
export const recordRelief = (key: string, shape: T.BufferGeometry) =>
  record?.reliefs.set(key, { shape, copy: shape.clone() })
export const recordTiers = (shape: T.BufferGeometry, size: T.Vector3, shapes: T.BufferGeometry[]) =>
  record?.tiers.push({ shape, size: size.clone(), shapes })
