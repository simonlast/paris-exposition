import { unpackCloth } from './cloth.ts'
import { arrive } from '../../loading/arrive.ts'

onmessage = async ({ data }: MessageEvent<string>) => {
  const response = await arrive(data).catch(() => undefined)
  if (!response?.ok) return postMessage(null)
  const plain = response.body!.pipeThrough(new DecompressionStream('gzip'))
  const kinds = unpackCloth(await new Response(plain).arrayBuffer())
  postMessage(kinds, {
    transfer: kinds.flatMap(
      ([, k]) => [k.mean.buffer, k.places.buffer, k.light.buffer] as ArrayBuffer[],
    ),
  })
}
