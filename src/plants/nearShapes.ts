import * as T from 'three'
import type { Species } from './bedding.ts'

// The leaves of a shrub one by one, for nearLeaves.ts. The site draws plants from their pieces
// and leaves their numbers out, 460 MB for all. A worker grows one again when a visitor comes
// near, in a tenth of a second to one and a half, and the last few are kept.
export type Grown = {
  kind: Species
  form: number
  lists: [string, T.TypedArray, number, boolean][]
  index: T.TypedArray
}

const kept = new Map<string, T.BufferGeometry | undefined>()
const most = 6
let worker: Worker | undefined

/** The plant with its numbers, or nothing until it has grown. */
export function nearShape(kind: Species, form: number, drawn: T.BufferGeometry) {
  if (drawn.attributes.position.array.length) return drawn
  const key = kind + form
  if (!kept.has(key)) {
    ask(kind, form)
    kept.set(key, undefined)
    return
  }
  const shape = kept.get(key)
  // The one asked for last goes last.
  if (shape) {
    kept.delete(key)
    kept.set(key, shape)
  }
  return shape
}

function ask(kind: Species, form: number) {
  if (!worker) {
    worker = new Worker(new URL('./nearShapes.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<Grown>) => {
      const g = new T.BufferGeometry()
      for (const [name, array, size, normalized] of data.lists)
        g.setAttribute(name, new T.BufferAttribute(array, size, normalized))
      g.setIndex(new T.BufferAttribute(data.index, 1))
      kept.set(data.kind + data.form, g)
      const old = [...kept].filter(([, shape]) => shape).slice(0, -most)
      for (const [key] of old) kept.delete(key)
      // A still view is drawn once, so ask for another picture.
      dispatchEvent(new Event('picture'))
    }
    // Without it the shrubs show their own leaves, as from a few steps away.
    worker.onerror = () => console.warn('The leaves within reach stay plain')
  }
  worker.postMessage({ kind, form })
}
