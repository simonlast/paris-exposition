import { gunzipSync } from 'three/examples/jsm/libs/fflate.module.js'
import { code } from './inflateCode.ts'

// Unpacks the blocks of a library, thousands for one view. In JavaScript that took a third of
// what reading takes, and the browser's own way leaves a stream behind for each (files.ts).

type Bytes = Uint8Array<ArrayBuffer>
type Machine = {
  memory: WebAssembly.Memory
  __heap_base: WebAssembly.Global
  inflate(from: number, size: number, to: number, room: number): number
}
let machine: Machine | null | undefined
function started() {
  try {
    const bytes = Uint8Array.from(atob(code), (c) => c.charCodeAt(0))
    return new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports as unknown as Machine
  } catch {
    // A page may forbid it, and a browser may not want to do it outside a worker.
    return null
  }
}

// Behind a head of ten bytes comes the stream, then a sum and how long it is unpacked.
const head = 10,
  tail = 8
// So much more than what it unpacks to may be written.
const beyond = 16
/** What was packed with gzip, in one part and without a name. Anything else goes the slow way. */
export function gunzip(packed: Bytes): Bytes {
  machine ??= started()
  const size = packed.length - head - tail
  if (!machine || size < 0 || packed[0] !== 31 || packed[1] !== 139 || packed[3])
    return gunzipSync(packed) as Bytes
  const { memory, __heap_base: base, inflate } = machine
  const long = new DataView(packed.buffer, packed.byteOffset).getUint32(packed.length - 4, true)
  // What a broken part says of itself could be anything, and deflate never does more than this.
  if (long > 1040 * size + 64) throw Error('It is broken')
  const from = Math.ceil(base.value / 8) * 8,
    to = Math.ceil((from + size + beyond) / 8) * 8,
    lacks = to + long + beyond - memory.buffer.byteLength
  if (lacks > 0) memory.grow(Math.ceil(lacks / 65536))
  const all = new Uint8Array(memory.buffer)
  all.set(packed.subarray(head, head + size), from)
  if (inflate(from, size, to, long) !== long) throw Error('It is broken')
  return all.slice(to, to + long)
}
