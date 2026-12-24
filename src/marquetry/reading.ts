import type { Piece } from './file.ts'
import type { Reads } from './library.ts'
import type { Answer, Ask } from './library.worker.ts'

/**
 * Has a worker fetch and read the files of a library. `first` is its first file, and `given` one
 * with what the first view needs (first.ts), once it is there.
 */
export function readingApart(
  files: string[],
  first: Uint8Array<ArrayBuffer>,
  given?: Promise<Uint8Array<ArrayBuffer> | undefined>,
) {
  const worker = new Worker(new URL('./library.worker.ts', import.meta.url), { type: 'module' })
  const post = (ask: Ask) => worker.postMessage(ask)
  post({ files: files.map((file) => new URL(file, document.baseURI).href), first, waits: !!given })
  // Without it, what is needed is fetched block by block.
  given?.catch(() => undefined).then((given) => post({ given }))
  const waiting = new Map<number, [(pieces: Piece[]) => void, (error: Error) => void]>()
  worker.onmessage = ({ data: { id, pieces, dropped } }: MessageEvent<Answer>) => {
    const [done, failed] = waiting.get(id)!
    waiting.delete(id)
    if (pieces) done(pieces)
    else if (dropped) failed(new DOMException('Nobody wants it any more', 'AbortError'))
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
    const coming = new Map<number, { id: number; by: number; pieces: Promise<Piece[]> }>()
    return (step, by = 1) => {
      const found = coming.get(step)
      if (found) {
        if (found.by !== by) post({ id: found.id, by })
        found.by = by
        return found.pieces
      }
      const id = asks++
      const pieces = new Promise<Piece[]>((done, failed) => {
        waiting.set(id, [done, failed])
        // Where it lies is only said once.
        post({ id, shape, step, by, where: told ? undefined : where })
        told = true
      }).finally(() => coming.delete(step))
      coming.set(step, { id, by, pieces })
      return pieces
    }
  }
  return {
    reads,
    /** Fetch so many bytes of the roughest steps while nothing else is asked for. */
    ahead: (bytes: number) => post({ ahead: bytes }),
  }
}
