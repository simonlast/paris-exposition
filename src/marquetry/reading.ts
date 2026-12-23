import type { Piece } from './file.ts'
import type { Reads } from './library.ts'
import type { Answer, Ask } from './library.worker.ts'

/** Has a worker fetch and read the files of a library. `first` is its first file. */
export function readingApart(files: string[], first: Uint8Array<ArrayBuffer>) {
  const worker = new Worker(new URL('./library.worker.ts', import.meta.url), { type: 'module' })
  const post = (ask: Ask) => worker.postMessage(ask)
  post({ files: files.map((file) => new URL(file, document.baseURI).href), first })
  const waiting = new Map<number, [(pieces: Piece[]) => void, (error: Error) => void]>()
  worker.onmessage = ({ data: { id, pieces } }: MessageEvent<Answer>) => {
    const [done, failed] = waiting.get(id)!
    waiting.delete(id)
    if (pieces) done(pieces)
    else failed(Error('A step could not be read'))
  }
  // It asks again after a while, which is all that can be done here.
  worker.onerror = () => {
    for (const [, failed] of waiting.values()) failed(Error('The reader stopped'))
    waiting.clear()
  }
  let shapes = 0,
    asks = 0
  const reads: Reads = (where) => {
    const shape = shapes++
    let told = false
    return (step) =>
      new Promise((done, failed) => {
        const id = asks++
        waiting.set(id, [done, failed])
        // Where it lies is only said once.
        post({ id, shape, step, where: told ? undefined : where })
        told = true
      })
  }
  return {
    reads,
    /** Fetch so many bytes of the roughest steps while nothing else is asked for. */
    ahead: (bytes: number) => post({ ahead: bytes }),
  }
}
