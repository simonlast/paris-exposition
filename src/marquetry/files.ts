// Fetches packed files in a worker. A page has only so much memory and so many requests, so
// few files come at a time, and one that fails is asked for again.

const pauses = [400, 1200, 3000]
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

/** Fetches and unpacks files, at most `most` at a time, in the order they are asked for. */
export function fetcher(most: number, pause = wait) {
  const line: (() => void)[] = []
  let busy = 0
  async function once(url: string) {
    const answer = await fetch(url)
    if (!answer.ok || !answer.body) throw Error(`${answer.status} for ${url}`)
    const plain = answer.body.pipeThrough(new DecompressionStream('gzip'))
    return new Uint8Array(await new Response(plain).arrayBuffer())
  }
  return async function fetched(url: string) {
    if (busy < most) busy++
    else await new Promise<void>((go) => line.push(go))
    try {
      for (const ms of pauses)
        try {
          return await once(url)
        } catch (error) {
          console.warn(`Asking again for ${url}: ${error}`)
          await pause(ms)
        }
      return await once(url)
    } finally {
      const next = line.shift()
      if (next) next()
      else busy--
    }
  }
}
