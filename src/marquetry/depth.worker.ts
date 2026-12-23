import { unpackDepth } from './depth.ts'
import { fetcher } from './files.ts'

// Fetches squares of a shadow map that was made when the site was built.
export type Ask = { id: number; url: string }
export type Answer = { id: number; depths?: Uint16Array<ArrayBuffer> }

const fetched = fetcher(4)
self.onmessage = async ({ data: { id, url } }: MessageEvent<Ask>) => {
  const post = (answer: Answer, move: Transferable[] = []) =>
    (self as unknown as Worker).postMessage(answer, move)
  try {
    const packed = await fetched(url)
    const depths = unpackDepth(packed, Math.sqrt(packed.length / 2))
    post({ id, depths }, [depths.buffer])
  } catch (error) {
    console.warn(`No depths from ${url}: ${error}`)
    post({ id })
  }
}
