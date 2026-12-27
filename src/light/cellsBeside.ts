import { owned } from '../marquetry/handed.ts'
import { readCells, type Cells } from './cells.ts'
import type { Answer, Ask } from './cells.worker.ts'

// A place has 75 blocks of cells, which come together when somebody jumps there. Read by the page they
// made its first pictures late.
let worker: Worker | undefined
const waiting = new Map<number, (cells?: Cells) => void>()
let asked = 0

/** The same as `readCells`, but beside the page. */
export async function cellsBeside(file: Uint8Array, size: number[]): Promise<Cells> {
  if (typeof Worker === 'undefined') return readCells(file, size)
  if (!worker) {
    worker = new Worker(new URL('./cells.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data: { id, light, way } }: MessageEvent<Answer>) => {
      waiting.get(id)?.({ light: owned(light), way: owned(way) })
      waiting.delete(id)
    }
    worker.onerror = () => {
      worker?.terminate()
      worker = undefined
      for (const done of waiting.values()) done()
      waiting.clear()
    }
  }
  const id = ++asked
  const cells = await new Promise<Cells | undefined>((done) => {
    waiting.set(id, done)
    worker!.postMessage({ id, file, size } satisfies Ask)
  })
  // Where that failed, the page reads them itself.
  return cells ?? readCells(file, size)
}
