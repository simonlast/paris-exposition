import { owned } from '../marquetry/handed.ts'
import { unzip } from './arrive.ts'
import type { Answer, Ask } from './beside.worker.ts'
import { bounceTexels, type Volume } from '../renderer/bounceTexels.ts'

// Large packed files come and are unpacked beside the page. While the page puts the fair
// together it takes nothing off the line for seconds, and what it fetches itself stands still.
let worker: Worker | undefined
const waiting = new Map<number, (bytes?: Uint8Array<ArrayBuffer>) => void>()
let asked = 0

/** The same as `unzip`, but also while this thread is busy. A volume of light comes put together. */
export async function unzipBeside(url: string, volume?: Volume): Promise<Uint8Array<ArrayBuffer>> {
  const here = async () => {
    const bytes = await unzip(url)
    return volume ? bounceTexels(bytes, volume) : bytes
  }
  if (typeof Worker === 'undefined') return here()
  if (!worker) {
    worker = new Worker(new URL('./beside.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data: { id, bytes } }: MessageEvent<Answer>) => {
      waiting.get(id)?.(owned(bytes))
      waiting.delete(id)
      rest()
    }
    worker.onerror = () => {
      for (const done of waiting.values()) done()
      waiting.clear()
      worker?.terminate()
      worker = undefined
    }
  }
  const id = ++asked
  const bytes = await new Promise<Uint8Array<ArrayBuffer> | undefined>((done) => {
    waiting.set(id, done)
    // Addresses count from the page and not from the worker.
    worker!.postMessage({ id, url: new URL(url, document.baseURI).href, volume } satisfies Ask)
  })
  // Where that failed, this thread tries itself, and says what is wrong.
  return bytes ?? here()
}
// It stays for whoever asks next, as a new one can't start while the page is busy. After
// the opening nobody asks any more, so let go of its memory.
let idle: ReturnType<typeof setTimeout> | undefined
function rest() {
  clearTimeout(idle)
  idle = setTimeout(() => {
    if (waiting.size) return
    worker?.terminate()
    worker = undefined
  }, 30_000)
}
