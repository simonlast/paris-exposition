import { unpackDepth } from './depth.ts'
import { fetcher } from './files.ts'

// Fetches squares of a shadow map that was made when the site was built. With `among` the file has
// rough pictures of so many squares, and the one with that number is wanted.
export type Ask = { id: number; url: string; among?: [i: number, many: number] }
export type Answer = { id: number; depths?: Uint16Array<ArrayBuffer> }

// What a view needs comes at once: some ten squares of a third of a megabyte.
const fetched = fetcher(16)
// Such a file is read once.
const files = new Map<string, Promise<Uint8Array<ArrayBuffer>>>()
async function oneOf(url: string, [i, many]: [i: number, many: number]) {
  if (!files.has(url)) files.set(url, fetched(url))
  const all = await files.get(url)!
  const size = all.length / many,
    long = Math.sqrt(size / 2)
  return unpackDepth(all.subarray(i * size, (i + 1) * size), long)
}
self.onmessage = async ({ data: { id, url, among } }: MessageEvent<Ask>) => {
  const post = (answer: Answer, move: Transferable[] = []) =>
    (self as unknown as Worker).postMessage(answer, move)
  try {
    let depths
    if (among) depths = await oneOf(url, among)
    else {
      const packed = await fetched(url)
      depths = unpackDepth(packed, Math.sqrt(packed.length / 2))
    }
    post({ id, depths }, [depths.buffer])
  } catch (error) {
    console.warn(`No depths from ${url}: ${error}`)
    post({ id })
  }
}
