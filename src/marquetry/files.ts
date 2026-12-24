// Fetches packed files in a worker. A page has only so much memory and so many requests, so
// few files come at a time, and one that fails is asked for again.

const pauses = [400, 1200, 3000]
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

export async function unpack(packed: BlobPart | ReadableStream<Uint8Array<ArrayBuffer>>) {
  const stream = packed instanceof ReadableStream ? packed : new Blob([packed]).stream()
  const plain = stream.pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(plain).arrayBuffer())
}

/**
 * Fetches and unpacks files, at most `most` at a time, in the order they are asked for. With
 * `span` it brings only the bytes from the first up to the second, still packed.
 */
export function fetcher(most: number, pause = wait) {
  const line: (() => void)[] = []
  let busy = 0
  async function once(url: string, span?: [from: number, to: number]) {
    const headers = span && { Range: `bytes=${span[0]}-${span[1] - 1}` }
    // The browser's own store hands out parts of a file one after the other (shelf.ts).
    const answer = await fetch(url, span ? { headers, cache: 'no-store' } : {})
    if (!answer.ok || !answer.body) throw Error(`${answer.status} for ${url}`)
    if (!span) return unpack(answer.body as ReadableStream<Uint8Array<ArrayBuffer>>)
    const bytes = new Uint8Array(await answer.arrayBuffer())
    // A server that knows nothing of parts sends the whole file.
    const part = answer.status === 206 ? bytes : bytes.slice(...span)
    if (part.length !== span[1] - span[0]) throw Error(`${part.length} bytes of ${url}`)
    return part
  }
  return async function fetched(url: string, span?: [from: number, to: number]) {
    if (busy < most) busy++
    else await new Promise<void>((go) => line.push(go))
    try {
      for (const ms of pauses)
        try {
          return await once(url, span)
        } catch (error) {
          console.warn(`Asking again for ${url}: ${error}`)
          await pause(ms)
        }
      return await once(url, span)
    } finally {
      const next = line.shift()
      if (next) next()
      else busy--
    }
  }
}
