import { owned } from '../marquetry/handed.ts'
import type { Plain } from './halved.ts'
import type { Answer, Ask } from './halved.worker.ts'

// A picture of which only a smaller size can be seen is unpacked and halved beside the page. The
// page then sends that size alone: a quarter of the bytes for each time it is halved.
let worker: Worker | undefined,
  asked = 0,
  works = typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined'
const waiting = new Map<number, (plain?: Plain) => void>()

/** The picture halved so many times, or nothing where that can't be done without changing it. */
export function halvedBeside(ask: Omit<Ask, 'id'>): Promise<Plain | undefined> {
  if (!works) return Promise.resolve(undefined)
  if (!worker) {
    worker = new Worker(new URL('./halved.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data: { id, plain } }: MessageEvent<Answer>) => {
      waiting.get(id)?.(plain && { ...plain, data: owned(plain.data) })
      waiting.delete(id)
    }
    // Without it, pictures come whole.
    worker.onerror = () => {
      works = false
      for (const done of waiting.values()) done()
      waiting.clear()
      worker?.terminate()
      worker = undefined
    }
  }
  const id = asked++
  worker.postMessage({ id, ...ask } satisfies Ask)
  return new Promise((done) => waiting.set(id, done))
}
