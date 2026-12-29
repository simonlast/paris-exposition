import { unpackDepth } from '../../marquetry/depth.ts'
import type { Done, Raw, Work } from './entrance.ts'
import { read } from './numbers.ts'
import { found } from './shelf.ts'

// Several of these unpack the files of the entrance side by side, so that whoever draws only
// has to hand them to the card.
const say = (done: Done, own: Transferable[]) => postMessage(done, { transfer: own })
// Whoever waits for it has to hear of a fault too.
onmessage = ({ data }: MessageEvent<Work>) =>
  void unpack(data).catch((error: unknown) => postMessage({ wrong: String(error) }))
async function unpack(data: Work) {
  if ('file' in data) {
    const blob = await (await found(data.url)).blob()
    // Cut out or turned over by the decoder, those with holes come out a little different.
    const map = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
    return say({ map, puts: data.puts }, [map])
  }
  if ('square' in data) {
    const { id, x, y, size } = data.square
    const zipped = await found(data.url)
    const all = await new Response(
      zipped.body!.pipeThrough(new DecompressionStream('gzip')),
    ).arrayBuffer()
    const bytes = new Uint8Array(unpackDepth(new Uint8Array(all), size).buffer)
    const put: Raw = { ...{ id, mip: 0, z: 0, x, y, row: 2 * size, size: [size, size] }, in: [0, 0, 0] }
    return say({ bytes: [bytes], puts: [put] }, [bytes.buffer])
  }
  const { url, part: some, puts } = data
  const ask = some && { headers: { Range: `bytes=${some[0]}-${some[0] + some[1] - 1}` } }
  const answer = await found(url, ask)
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
