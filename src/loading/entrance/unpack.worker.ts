import type { Done, Work } from './entrance.ts'
import { read } from './numbers.ts'

// Several of these unpack the files of the entrance side by side, so that whoever draws only
// has to hand them to the card.
const say = (done: Done, own: Transferable[]) => postMessage(done, { transfer: own })
onmessage = async ({ data }: MessageEvent<Work>) => {
  if ('file' in data) {
    const blob = await (await fetch(data.url)).blob()
    // Cut out or turned over by the decoder, those with holes come out a little different.
    const map = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
    return say({ map, puts: data.puts }, [map])
  }
  const { url, from, many, puts } = data
  const answer = await fetch(url, { headers: { Range: `bytes=${from}-${from + many - 1}` } })
  const all = new Uint8Array(
    await new Response(answer.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
  )
  const bytes = puts.map(({ in: [, at, length], how }) => {
    const part = all.subarray(at, at + length)
    return how ? read(part, how) : part.slice()
  })
  say(
    { bytes, puts },
    bytes.map((b) => b.buffer),
  )
}
