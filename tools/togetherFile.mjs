import { gzipSync } from 'node:zlib'
import { MeshoptEncoder } from 'meshoptimizer/encoder'
import { drawnOf, writeDrawn } from '../src/marquetry/drawn.ts'
import { together } from '../src/marquetry/once.ts'

/**
 * `writeDrawn` (src/marquetry/drawn.ts), with the pieces of each shape written `together`: the same
 * numbers in about 30 % fewer bytes. `lots` are what `writeDrawn` takes.
 */
export async function writeTogether(lots) {
  const file = await writeDrawn(lots, MeshoptEncoder, (bytes) => bytes)
  const long = new DataView(file.buffer, file.byteOffset).getUint32(0, true)
  const told = JSON.parse(new TextDecoder().decode(file.subarray(4, 4 + long)))
  let end = 4 + long
  const parts = told.parts.map((size) => file.subarray(end, (end += size)))
  const pack = (bytes) => gzipSync(bytes, { level: 9 })
  const quick = (bytes) => gzipSync(bytes, { level: 1 })
  const written = parts.map(() => ({ chunks: [], long: 0 }))
  // Lots of a shape stand in the order in which they were given. Pieces tell what each of them draws.
  const shapes = new Map()
  for (const { mark, pieces } of lots) shapes.set(JSON.stringify(mark), pieces)
  for (const [mark, all] of told.drawn) {
    const pieces = shapes.get(JSON.stringify(mark))
    const before = []
    for (const { steps, chunks } of all) {
      const which = drawnOf(pieces, steps, before)
      before.push(...steps)
      let done = 0
      for (const chunk of chunks) {
        const [part, from, many] = chunk
        const to = written[part]
        const bytes = together(pieces, which.slice(done, (done += many)), parts[part], from, quick)
        chunk[1] = to.long
        to.long += bytes.length
        to.chunks.push(bytes)
      }
    }
  }
  const packed = written.map(({ chunks }) => pack(Buffer.concat(chunks)))
  told.parts = packed.map(({ length }) => length)
  const text = pack(JSON.stringify(told))
  const begin = Buffer.alloc(4)
  begin.writeUInt32LE(text.length)
  return new Uint8Array(Buffer.concat([begin, text, ...packed]))
}
