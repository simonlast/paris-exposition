import type { Piece } from './file.ts'
import type { Steps } from './first.ts'
import type { Reads } from './library.ts'
import type { Parcel } from './packed.ts'
import type { Answer, Ask } from './library.worker.ts'

/**
 * Has a worker fetch and read the files of a library. `first` is its first file, once it is
 * there, and `view` the address of one with what the first view needs (first.ts).
 */
export function readingApart(
  files: string[],
  first: Promise<Uint8Array<ArrayBuffer>>,
  view?: string,
  /** Whether the card lays packed pieces out by itself. */
  packs = false,
) {
  const worker = new Worker(new URL('./library.worker.ts', import.meta.url), { type: 'module' })
  const post = (ask: Ask) => worker.postMessage(ask)
  const whole = (file: string) => new URL(file, document.baseURI).href
  post({ files: files.map(whole), view: view && whole(view), packs })
  first.then(
    (first) => post({ first }),
    () => worker.terminate(),
  )
  let hand = (_: typeof first | Awaited<typeof first>) => {}
  const opened: typeof first = new Promise((done) => (hand = done))
  first.catch(() => hand(first))
  let tell = (_: Steps) => {}
  const steps = new Promise<Steps>((done) => (tell = done))
  const waiting = new Map<number, [(pieces: Piece[] | Parcel) => void, (error: Error) => void]>()
  worker.onmessage = ({ data }: MessageEvent<Answer>) => {
    if ('steps' in data) return tell(data.steps)
    if ('opened' in data) return hand(data.opened)
    if ('over' in data) {
      overs.get(data.over)?.()
      return void overs.delete(data.over)
    }
    if ('mix' in data) return mixed.get(data.shape)?.(data.step, data.mix)
    const { id, pieces, dropped } = data
    const [done, failed] = waiting.get(id)!
    waiting.delete(id)
    if (pieces) done(pieces)
    else if (dropped) failed(new DOMException('Nobody wants it any more', 'AbortError'))
    else failed(Error('A step could not be read'))
  }
  // It asks again after a while, which is all that can be done here.
  worker.onerror = () => {
    hand(first)
    for (const [, failed] of waiting.values()) failed(Error('The reader stopped'))
    waiting.clear()
  }
  const mixed = new Map<number, (step: number, words: Uint32Array) => void>()
  const overs = new Map<number, () => void>()
  let shapes = 0,
    asks = 0
  const reads: Reads = (where) => {
    const shape = shapes++
    let told = false
    const coming = new Map<number, { id: number; by: number; pieces: Promise<Piece[] | Parcel> }>()
    const read: ReturnType<Reads> = (step, by = 1) => {
      const found = coming.get(step)
      if (found) {
        if (found.by !== by) post({ id: found.id, by })
        found.by = by
        return found.pieces
      }
      const id = asks++
      const pieces = new Promise<Piece[] | Parcel>((done, failed) => {
        waiting.set(id, [done, failed])
        // Where it lies is only said once.
        post({ id, shape, step, by, where: told ? undefined : where })
        told = true
      }).finally(() => coming.delete(step))
      coming.set(step, { id, by, pieces })
      return pieces
    }
    read.mixesOf = ({ many, size, faces }, { fields }) => {
      // It may come with more that no worker can be sent.
      const sampled = { many, size, faces }
      post({ shape, sampled, layout: { fields }, where: told ? undefined : where })
      told = true
      return {
        learn: (learn, name) => post({ shape, learn, name }),
        forget: (forget) => post({ shape, forget }),
        face: (face) => post({ shape, face }),
        again(again, tell) {
          mixed.set(shape, tell)
          post({ shape, again })
        },
        over(tell) {
          const id = asks++
          overs.set(id, tell)
          post({ shape, over: id })
        },
      }
    }
    return read
  }
  return {
    reads,
    /** The first file with its heads unpacked, which the worker needs as well. */
    opened,
    /** What the first view needs of each shape, if there is a list. */
    steps,
    /** Fetch so many bytes of the roughest steps while nothing else is asked for. */
    ahead: (bytes: number) => post({ ahead: bytes }),
  }
}
