// Fetches packed files in a worker. A page has only so much memory and so many requests, so
// few files come at a time, and one that fails is asked for again.
import { gunzipSync } from 'three/examples/jsm/libs/fflate.module.js'

const pauses = [400, 1200, 3000]
// An answer that never ends would hold up for ever whatever waits for it, and nobody would ask
// again. After so many milliseconds it is given up like one that failed.
const longest = 20000
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

/**
 * Unpacks a small part of a file. A browser can do it as well, but each time it leaves a stream, an
 * answer and a file behind, which look small to it, so it clears them away late. With a hundred
 * parts a second they come to hundreds of megabytes.
 */
export const unpackSmall = (packed: Uint8Array<ArrayBuffer>) =>
  Promise.resolve(gunzipSync(packed) as Uint8Array<ArrayBuffer>)

export async function unpack(packed: BlobPart | ReadableStream<Uint8Array<ArrayBuffer>>) {
  const stream = packed instanceof ReadableStream ? packed : new Blob([packed]).stream()
  const plain = stream.pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(plain).arrayBuffer())
}

/**
 * Fetches and unpacks files, at most `most` at a time, in the order they are asked for. With
 * `span` it brings only the bytes from the first up to the second, still packed. With `past`
 * those go past the browser's own store, as whoever asks keeps them.
 */
export function fetcher(most: number, pause = wait, patience = longest) {
  const line: (() => void)[] = []
  let busy = 0
  async function once(url: string, span?: [from: number, to: number], past = false) {
    const headers = span && { Range: `bytes=${span[0]}-${span[1] - 1}` }
    const signal = AbortSignal.timeout(span ? patience : 3 * patience)
    // The browser's own store hands out parts of a file one after the other (shelf.ts).
    const cache = span && past ? 'no-store' : 'default'
    const answer = await fetch(url, { headers, signal, cache })
    if (!answer.ok || !answer.body) throw Error(`${answer.status} for ${url}`)
    if (!span) return unpack(answer.body as ReadableStream<Uint8Array<ArrayBuffer>>)
    const bytes = new Uint8Array(await answer.arrayBuffer())
    // A server that knows nothing of parts sends the whole file.
    const part = answer.status === 206 ? bytes : bytes.slice(...span)
    if (part.length !== span[1] - span[0]) throw Error(`${part.length} bytes of ${url}`)
    return part
  }
  return async function fetched(url: string, span?: [from: number, to: number], past = false) {
    if (busy < most) busy++
    else await new Promise<void>((go) => line.push(go))
    try {
      for (const ms of pauses)
        try {
          return await once(url, span, past)
        } catch (error) {
          console.warn(`Asking again for ${url}: ${error}`)
          await pause(ms)
        }
      return await once(url, span, past)
    } finally {
      const next = line.shift()
      if (next) next()
      else busy--
    }
  }
}
