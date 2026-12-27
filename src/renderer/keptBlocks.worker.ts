import { blockBytes } from '../marquetry/blocks.ts'
import { openShelf } from '../marquetry/shelf.ts'

/** A picture by its name and size: have its blocks, only hear of them, or keep them. */
export type Ask = { name: string; w: number; h: number } & (
  { id: number; only?: boolean } | { keep: Uint8Array<ArrayBuffer> | 'no' }
)
export type Answer = { id: number; found?: Uint8Array<ArrayBuffer> | 'yes' | 'no' }

// All pictures that may be packed take some 700 MB.
const store = openShelf('pictures', 1.2e9)
// One that looks worse in blocks has a single byte under this name.
const refused = (name: string) => name + ' no'
const post = (answer: Answer, move: Transferable[] = []) =>
  (self as unknown as Worker).postMessage(answer, move)

self.onmessage = async ({ data: ask }: MessageEvent<Ask>) => {
  const shelf = await store
  const { name, w, h } = ask
  const size = blockBytes(w, h)
  if ('keep' in ask) {
    if (ask.keep === 'no') shelf?.put(refused(name), Uint8Array.of(1))
    else if (ask.keep.length === size) shelf?.put(name, ask.keep)
    return
  }
  const { id, only } = ask
  if (!shelf) return post({ id })
  if (shelf.has(refused(name), 1)) return post({ id, found: 'no' })
  if (only) return post({ id, found: shelf.has(name, size) ? 'yes' : undefined })
  const found = await shelf.get(name, size)
  post({ id, found }, found ? [found.buffer] : [])
}
