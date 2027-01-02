// Unpacks what was fetched (queue.ts).
import { gunzip } from './inflate.ts'

/**
 * Unpacks a small part of a file. A browser can do it as well, but each time it leaves a stream, an
 * answer and a file behind, which look small to it, so it clears them away late. With a hundred
 * parts a second they come to hundreds of megabytes.
 */
export const unpackSmall = (packed: Uint8Array<ArrayBuffer>) =>
  new Promise<Uint8Array<ArrayBuffer>>((done) => done(gunzip(packed)))

export async function unpack(packed: BlobPart | ReadableStream<Uint8Array<ArrayBuffer>>) {
  const stream = packed instanceof ReadableStream ? packed : new Blob([packed]).stream()
  const plain = stream.pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(plain).arrayBuffer())
}
