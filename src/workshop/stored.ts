import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import type { Result } from './jobs.ts'
import type { Pack } from './pack.ts'
import { again, arrive } from '../arrive.ts'

// Finished jobs as files. tools/shapes.mjs makes them for every build, and a
// worker unpacks them here, bit for bit as the builders made them.
export const kinds = {
  Float32Array,
  Uint32Array,
  Int32Array,
  Uint16Array,
  Int16Array,
  Uint8Array,
  Int8Array,
  Uint8ClampedArray,
}
export type StoredArray = {
  type: keyof typeof kinds
  size: number
  normalized: boolean
  half?: boolean
  empty?: [count: number, fits: boolean, full?: boolean]
  // How many entries, and how many bytes each takes in the file.
  count: number
  wide: number
  way: 'vertices' | 'corners' | 'plain'
  length: number
}
export type StoredResult = Result & { pack: { arrays: StoredArray[]; shapes: Pack['shapes'] } }

export async function unzip(url: string) {
  const response = await arrive(url)
  if (!response.ok) throw Error('Cannot load ' + url)
  const file = await response.blob()
  // There can be too little memory for a moment, while much else comes.
  return again(async () => {
    const plain = file.stream().pipeThrough(new DecompressionStream('gzip'))
    return new Uint8Array(await new Response(plain).arrayBuffer())
  })
}

// A file is a list of jobs. Each has a description and then its numbers.
export async function open(file: Uint8Array): Promise<Result[]> {
  await MeshoptDecoder.ready
  const words = new DataView(file.buffer, file.byteOffset, file.byteLength)
  const results: Result[] = []
  for (let at = 0; at < file.length;) {
    const size = words.getUint32(at, true)
    const text = new TextDecoder().decode(file.subarray(at + 4, at + 4 + size))
    // A shape that is drawn whole ends at Infinity, which JSON does not know.
    const result: StoredResult = JSON.parse(text, (_, v) => (v === 'Infinity' ? Infinity : v))
    at += 4 + size
    const arrays = (result.pack.arrays as StoredArray[]).map((a) => {
      const array = numbers(a, file.subarray(at, at + a.length))
      at += a.length
      return {
        array,
        size: a.size,
        normalized: a.normalized,
        half: a.half,
        ...(a.empty && { empty: a.empty }),
      }
    })
    results.push({ ...result, pack: { ...result.pack, arrays } } as Result)
  }
  return results
}

export function numbers({ type, size, count, wide, way }: StoredArray, from: Uint8Array) {
  const array = new kinds[type](count * size)
  const bytes = new Uint8Array(array.buffer)
  const own = size * array.BYTES_PER_ELEMENT
  if (way === 'plain') bytes.set(from)
  else if (way === 'corners') MeshoptDecoder.decodeIndexSequence(bytes, count, own, from)
  else if (wide === own) MeshoptDecoder.decodeVertexBuffer(bytes, count, own, from)
  else {
    // The packing works on multiples of four bytes.
    const padded = new Uint8Array(count * wide)
    MeshoptDecoder.decodeVertexBuffer(padded, count, wide, from)
    for (let i = 0; i < count; i++)
      for (let k = 0; k < own; k++) bytes[i * own + k] = padded[i * wide + k]
  }
  return array
}
