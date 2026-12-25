import { MeshoptDecoder } from 'meshoptimizer/decoder'
import type { Pieces } from './file.ts'

// A file writes every corner once, in the simplest piece that has it, and simpler pieces come
// first. Finer pieces only say which they are. So the order of the file numbers the corners of
// a shape by how far away they still matter: a list with something for each corner, such as the
// light on one copy, says all about the copy as seen from afar in its beginning. Whoever comes
// closer reads on, and nothing is sent twice.

/**
 * The numbers of the corners of one piece. `first` is the number of the first corner that it
 * writes itself, and `simpler` has those of all pieces that the step which replaces it leaves,
 * one behind the other. Tells how many it wrote as well.
 */
export function numbersOf(
  { at, vertices }: Pieces,
  i: number,
  body: Uint8Array,
  first: number,
  simpler?: Uint32Array,
  skip = 0,
) {
  const n = vertices[i]
  const out = new Uint32Array(n)
  if (!simpler?.length) {
    for (let k = 0; k < n; k++) out[k] = first + k
    return { numbers: out, wrote: n }
  }
  const from = at[i] - skip
  const view = new DataView(body.buffer, body.byteOffset + from, 8)
  const flagsAt = from + 8 + view.getUint32(0, true),
    linksAt = flagsAt + Math.ceil(n / 8)
  let links = 0
  for (let k = 0; k < n; k++) links += (body[flagsAt + (k >> 3)] >> (k & 7)) & 1
  const link = new Uint32Array(links)
  if (links)
    MeshoptDecoder.decodeIndexSequence(
      new Uint8Array(link.buffer),
      links,
      4,
      body.subarray(linksAt, linksAt + view.getUint32(4, true)),
    )
  for (let k = 0, a = 0, b = 0; k < n; k++)
    out[k] = (body[flagsAt + (k >> 3)] >> (k & 7)) & 1 ? simpler[link[b++]] : first + a++
  return { numbers: out, wrote: n - links }
}

/** All of a shape: the numbers of each piece, and the first that each writes, one more at the end. */
export function numbered(pieces: Pieces, body: Uint8Array) {
  const { step, begin, top } = pieces
  const many = step.length
  const left: number[][] = Array.from({ length: begin.length - 1 }, () => [])
  step.forEach((s, i) => s >= 0 && left[s].push(i))
  const taker = new Int32Array(many).fill(-1)
  for (let s = 0; s < begin.length - 1; s++) taker.fill(s, begin[s], begin[s + 1])
  const first = new Uint32Array(many + 1)
  const numbers: Uint32Array[] = []
  const together = left.map(() => undefined as Uint32Array | undefined)
  for (let i = 0; i < many; i++) {
    const s = i < top.length ? -1 : taker[i]
    const simpler = s < 0 ? undefined : (together[s] ??= join(left[s].map((j) => numbers[j])))
    const one = numbersOf(pieces, i, body, first[i], simpler)
    numbers.push(one.numbers)
    first[i + 1] = first[i] + one.wrote
  }
  return { numbers, first }
}
const join = (lists: Uint32Array[]) => {
  const all = new Uint32Array(lists.reduce((sum, { length }) => sum + length, 0))
  let to = 0
  for (const list of lists) {
    all.set(list, to)
    to += list.length
  }
  return all
}
