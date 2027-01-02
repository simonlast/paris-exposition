import { readPieces } from './file.ts'
import { packHeads, unpackHeads } from './heads.ts'
import { opened } from './library.ts'

// The first file of a library (library.ts) has the heads and the simplest pieces of every shape, and
// a page needs a shape's before it can draw any of it. In a large scene most shapes can't be seen from
// where a visit begins. So a build may write that file in two halves: the early one with the list of
// all shapes, but only the heads of those that the first view needs, and the late one with the rest.
// Read, the early half is the whole file with gaps, and the late half fills them. So nobody else has to
// know: a shape lies where it lay before.

type Bytes = Uint8Array<ArrayBuffer>
type Told = { shapes: Record<string, [numbers: number[], where: number[]][]>; blocks: number[][] }
// No list is so long.
const mark = 0xffffffff
const listOf = (file: Uint8Array) => {
  const long = new DataView(file.buffer, file.byteOffset).getUint32(0, true)
  const text = file.subarray(4, 4 + long)
  return {
    text,
    told: JSON.parse(new TextDecoder().decode(text)) as Told,
    skip: 4 * Math.ceil((4 + long) / 4),
  }
}
/** Where the shapes that are cut have their head and their simplest pieces, in the order they lie in. */
function placesOf({ shapes }: Told) {
  const all = Object.values(shapes)
    .flat()
    .filter(([, where]) => where.length)
    .map(([, [start, words, rough, , from]]) => ({ start, words, rough, from }))
  return all.sort((a, b) => a.start - b.start)
}
type Place = ReturnType<typeof placesOf>[number]

function write(all: Bytes, skip: number, places: Place[]) {
  const heads = packHeads(
    places.map(
      ({ start, words }) => new Uint32Array(all.slice(skip + start, skip + start + 4 * words).buffer),
    ),
  )
  const parts = [
    new Uint8Array(Uint32Array.of(heads.length).buffer),
    heads,
    ...places.map(({ from, rough }) => all.subarray(skip + from, skip + from + rough)),
  ]
  return joined(parts)
}
function read(half: Uint8Array, all: Bytes, skip: number, places: Place[]) {
  const long = new DataView(half.buffer, half.byteOffset).getUint32(0, true)
  const heads = new Uint8Array(unpackHeads(half.subarray(4, 4 + long)).buffer)
  let head = 0,
    at = 4 + long
  for (const { start, words, rough, from } of places) {
    all.set(heads.subarray(head, (head += 4 * words)), skip + start)
    all.set(half.subarray(at, (at += rough)), skip + from)
  }
  if (head !== heads.length || at !== half.length) throw Error('A half of the library is of another one')
}
function joined(parts: Uint8Array[]) {
  const all = new Uint8Array(parts.reduce((n, { length }) => n + length, 0))
  let at = 0
  for (const part of parts) {
    all.set(part, at)
    at += part.length
  }
  return all
}

/** About how much room all pieces of these shapes take on the card. */
const roomOf = (all: Bytes, skip: number, places: Place[]) =>
  places.reduce((sum, { start, words }) => {
    const { vertices, stride, count } = readPieces(
      new Uint32Array(all.slice(skip + start, skip + start + 4 * words).buffer),
    )
    return count.reduce((n, corners, i) => n + vertices[i] * stride + 16 * Math.ceil(corners / 8), sum)
  }, 0)

/** The two halves of a first file as `layOut` wrote it. `isLate` has where the late shapes begin: `where(mark)[0]`. */
export function halved(
  file: Bytes,
  isLate: { has: (start: number) => boolean },
): { early: Bytes; late: Bytes } {
  const all = opened(file)
  const { text, told, skip } = listOf(all)
  const places = placesOf(told)
  const late = places.map(({ start }) => isLate.has(start))
  // Which of them are late, a bit for each.
  const bits = new Uint8Array(Math.ceil(places.length / 8))
  late.forEach((on, i) => on && (bits[i >> 3] |= 1 << (i & 7)))
  const gaps = places.filter((_, i) => late[i])
  return {
    early: joined([
      new Uint8Array(
        Uint32Array.of(mark, all.length, text.length, Math.ceil(roomOf(all, skip, gaps) / 1024)).buffer,
      ),
      text,
      bits,
      write(
        all,
        skip,
        places.filter((_, i) => !late[i]),
      ),
    ]),
    late: write(all, skip, gaps),
  }
}

/** Whether a file is an early half. */
export const isHalf = (file: Uint8Array) =>
  new DataView(file.buffer, file.byteOffset).getUint32(0, true) === mark

/**
 * A first file as `openLibrary` reads it, from the early half or from a whole one. `late` has where the
 * shapes begin that are gaps until `fill` gets the other half, and `room` how many bytes their pieces
 * will take on the card.
 */
export function begun(file: Bytes): {
  all: Bytes
  late: number[]
  room: number
  fill: (half: Uint8Array) => void
} {
  if (!isHalf(file)) return { all: opened(file), late: [], room: 0, fill: () => {} }
  const view = new DataView(file.buffer, file.byteOffset)
  const [size, long] = [view.getUint32(4, true), view.getUint32(8, true)]
  const all = new Uint8Array(size)
  new DataView(all.buffer).setUint32(0, long, true)
  all.set(file.subarray(16, 16 + long), 4)
  const { told, skip } = listOf(all)
  const places = placesOf(told)
  const bits = file.subarray(16 + long, 16 + long + Math.ceil(places.length / 8))
  const isLate = (_: unknown, i: number) => !!((bits[i >> 3] >> (i & 7)) & 1)
  const gaps = places.filter(isLate)
  read(
    file.subarray(16 + long + bits.length),
    all,
    skip,
    places.filter((one, i) => !isLate(one, i)),
  )
  return {
    all,
    late: gaps.map(({ start }) => start),
    room: 1024 * view.getUint32(12, true),
    fill: (half) => read(half, all, skip, gaps),
  }
}
