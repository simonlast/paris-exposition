import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import type { Result } from './result.ts'
import type { Pack } from './pack.ts'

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
type Kinds = typeof kinds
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
  /** Of a list that says the same again and again: how many entries differ, and the bytes they take. */
  differ?: [many: number, length: number]
}
export type StoredResult = Result & { pack: { arrays: StoredArray[]; shapes: Pack['shapes'] } }

export { unzip } from '../arrive.ts'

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

/**
 * Which entry each one repeats, as `differ` counts them: how far it lies behind the next that is new, and
 * nought for that one itself. All lowest bytes come first.
 */
export function refersTo(which: Uint32Array) {
  const out = new Uint8Array(4 * which.length)
  let next = 0
  which.forEach((at, i) => {
    const back = next - at
    if (!back) next++
    for (let k = 0; k < 4; k++) out[k * which.length + i] = back >>> (8 * k)
  })
  return out
}

export function numbers(stored: StoredArray, from: Uint8Array): InstanceType<Kinds[keyof Kinds]> {
  const { type, size, count, wide, way, differ } = stored
  const array = new kinds[type](count * size)
  if (differ) {
    const [many, length] = differ
    const all = numbers({ ...stored, count: many, differ: undefined }, from.subarray(0, length))
    const back = from.subarray(length)
    for (let i = 0, next = 0; i < count; i++) {
      let at = next
      for (let k = 0; k < 4; k++) at -= back[k * count + i] * 2 ** (8 * k)
      if (at === next) next++
      for (let k = 0; k < size; k++) array[size * i + k] = all[size * at + k]
    }
    return array
  }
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
