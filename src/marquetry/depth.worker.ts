import { unpackDepth } from './depth.ts'

// Fetches squares of a shadow map that was made when the site was built.
export type Ask = { id: number; url: string }
export type Answer = { id: number; depths?: Uint16Array<ArrayBuffer> }

self.onmessage = async ({ data: { id, url } }: MessageEvent<Ask>) => {
  const post = (answer: Answer, move: Transferable[] = []) =>
    (self as unknown as Worker).postMessage(answer, move)
  try {
    const answer = await fetch(url)
    if (!answer.ok || !answer.body) throw Error(`${answer.status} for ${url}`)
    const plain = answer.body.pipeThrough(new DecompressionStream('gzip'))
    const packed = new Uint8Array(await new Response(plain).arrayBuffer())
    const depths = unpackDepth(packed, Math.sqrt(packed.length / 2))
    post({ id, depths }, [depths.buffer])
  } catch (error) {
    console.warn(error)
    post({ id })
  }
}
