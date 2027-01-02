import { unpackDepth } from './depth.ts'
import { unpack } from './files.ts'
import { lineAt, lineOf, type Wanted } from './queue.ts'

// Fetches squares of a shadow map that was made when the site was built. With `among` the file has
// rough pictures of so many squares, and the one with that number is wanted.
export type Ask =
  | { id: number; url: string; by: number; among?: [i: number, many: number] }
  /** How much it is missed by now. */
  | { id: number; by: number }
  /** Where the line of the page is joined. Without that it has one of its own. */
  | { port: MessagePort }
export type Answer = { id: number; depths?: Uint16Array<ArrayBuffer> }

let line: ReturnType<typeof lineOf> | undefined
const under = new Map<number, Wanted>()
// Such a file is read once.
const files = new Map<string, Promise<Uint8Array<ArrayBuffer>>>()
async function oneOf(url: string, [i, many]: [i: number, many: number]) {
  if (!files.has(url)) files.set(url, (line ??= lineOf()).ask(url, 1).bytes.then(unpack))
  const all = await files.get(url)!
  const size = all.length / many,
    long = Math.sqrt(size / 2)
  return unpackDepth(all.subarray(i * size, (i + 1) * size), long)
}
self.onmessage = async ({ data }: MessageEvent<Ask>) => {
  if ('port' in data) return void (line = lineAt(data.port))
  if (!('url' in data)) return under.get(data.id)?.rank(data.by)
  const { id, url, by, among } = data
  const post = (answer: Answer, move: Transferable[] = []) =>
    (self as unknown as Worker).postMessage(answer, move)
  try {
    let depths
    if (among) depths = await oneOf(url, among)
    else {
      const one = (line ??= lineOf()).ask(url, by)
      under.set(id, one)
      const packed = await unpack(await one.bytes)
      depths = unpackDepth(packed, Math.sqrt(packed.length / 2))
    }
    post({ id, depths }, [depths.buffer])
  } catch (error) {
    console.warn(`No depths from ${url}: ${error}`)
    post({ id })
  } finally {
    under.delete(id)
  }
}
