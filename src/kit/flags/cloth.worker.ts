import { unpackCloth } from './cloth.ts'

onmessage = async ({ data: [file, hand] }: MessageEvent<[Blob, number]>) => {
  const plain = file.stream().pipeThrough(new DecompressionStream('gzip'))
  const bytes = await new Response(plain).arrayBuffer().catch(() => undefined)
  if (!bytes) return postMessage(null)
  const kinds = unpackCloth(bytes, hand)
  postMessage(kinds, {
    transfer: kinds.flatMap(
      ([, k]) => [k.mean.buffer, k.places.buffer, k.light.buffer] as ArrayBuffer[],
    ),
  })
}
