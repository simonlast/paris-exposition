import { unpacked } from './sunPages.ts'

// Fetches files of the sun's own view and unpacks the pages that are asked for, beside the page.

export type Ask = { file: number; url: string; pages: number[] }
export type Answer = { file: number; pages?: number[]; low?: Int32Array; heights?: Uint16Array }

// A visitor who walks on needs other pages of the same files soon, so what came stays as it came.
const came = new Map<string, Promise<ArrayBuffer>>()
const most = 120
async function bring(url: string) {
  const answer = await fetch(url)
  if (!answer.ok) throw Error(`${answer.status} for ${url}`)
  return answer.arrayBuffer()
}
function fileOf(url: string) {
  const one = came.get(url) ?? bring(url)
  came.delete(url)
  came.set(url, one)
  if (came.size > most) came.delete(came.keys().next().value!)
  return one
}
const post = (answer: Answer, move: Transferable[] = []) =>
  (self as unknown as Worker).postMessage(answer, move)

self.onmessage = async ({ data: { file, url, pages } }: MessageEvent<Ask>) => {
  try {
    const stream = new Blob([await fileOf(url)]).stream().pipeThrough(new DecompressionStream('deflate'))
    const got = unpacked(new Uint8Array(await new Response(stream).arrayBuffer()), pages)
    post({ file, ...got }, [got.low.buffer, got.heights.buffer])
  } catch (error) {
    came.delete(url)
    console.warn('The shade of a place is missing', error)
    post({ file })
  }
}
