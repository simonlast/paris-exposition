import type * as T from 'three'
import { owned } from '../marquetry/handed.ts'
import { paint, type Paints } from './paint.ts'

const waiting: Promise<void>[] = []

/**
 * Has a worker paint a picture by arithmetic, while the page builds the fair. It stays empty until then,
 * so whoever draws waits for `allPainted`. Without workers it is painted at once.
 */
export function painted<M extends T.DataTexture>(map: M, what: Paints) {
  const show = (dots: Uint8Array) => {
    map.image.data = dots
    map.needsUpdate = true
  }
  if (typeof Worker === 'undefined') {
    show(paint(what))
    return map
  }
  const worker = new Worker(new URL('./painted.worker.ts', import.meta.url), { type: 'module' })
  waiting.push(
    new Promise<Uint8Array>((done, fail) => {
      worker.onmessage = ({ data }: MessageEvent<Uint8Array>) => done(owned(data))
      worker.onerror = () => fail(Error('No picture from a worker'))
      worker.postMessage(what)
    })
      .catch(() => paint(what))
      .then(show)
      .finally(() => worker.terminate()),
  )
  return map
}

/** Ends once every picture has been painted. */
export const allPainted = () => Promise.all(waiting.splice(0))
