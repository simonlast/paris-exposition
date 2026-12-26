import {
  coarsest,
  perFlat,
  perPatch,
  samplesIn,
  type Bent,
  type Flats,
  type Places,
} from '../marquetry/samples.ts'
import { pageSize, type Page, type Tile } from '../marquetry/coats.ts'

// The files of the light that every surface keeps for itself (docs/light-on-surfaces.md). A file is
// a list in JSON, how long that is before it, and numbers behind it. tools/light/surfaces writes them.

/** How far the finest samples and spots are apart, in metres. */
export const finest = 0.05
/** Patches as first and count, one run after the other. */
type Runs = number[]
export const patchesOf = (runs: Runs) => {
  const out = new Uint32Array(runs.reduce((sum, v, i) => sum + (i % 2 ? v : 0), 0))
  let to = 0
  for (let i = 0; i < runs.length; i += 2) for (let k = 0; k < runs[i + 1]; k++) out[to++] = runs[i] + k
  return out
}

/** What the first file says of each shape. */
export type Told = {
  /** What it is known by (library.ts). It has several if it is there with several finishes. */
  marks: { name: string; numbers: number[] }[]
  many: number
  /** How many metres one is along each axis. */
  size: number[]
  /** Between these its places are counted, in its own space. */
  low: number[]
  high: number[]
  /** How many flat faces it has. */
  faces: number
  copies: number
  /** Patches in a row and how sparse they are: samples are 5 cm apart for 0, and twice that for each more. */
  kinds: Runs
  /** The file with all its samples, for a shape that stands more than once. */
  shared?: Span
  /** Its first faces are the bent ones. Files with their corners, each from one face up to that of the next. */
  bent?: [face: number, ...Span][]
}
/** A file, and where in it. */
export type Span = [file: number, from: number, to: number]
export type Start = {
  shapes: Told[]
  /** How large a cell is for each fineness, in metres, and the corner that cells are counted from. */
  sides: number[]
  origin: number[]
  /** Fineness 0 has a spot each 5 cm, and each further one has them twice as far apart. */
  cells: [fineness: number, x: number, z: number, ...Span, needs: number][]
  files: string[]
  /** What every patch looks like from afar, by neighbourhoods of so many metres. The first one has the large
   * copies and stands nowhere. `needs` says which ones have the copies of a cell. */
  near: { side: number; all: [x: number | null, z: number | null, ...Span][]; needs: number[][] }
}
/** Copies of a neighbourhood, one shape after the other. */
export type Near = {
  shapes: [shape: number, copies: number][]
  /** The number of each among the copies of its shape, what it is known by, and its words. */
  copies: Uint32Array
  known: Float64Array
  words: Uint32Array
  /** Where the samples of shapes lie at the coarsest level. */
  places: [shape: number, places: Places[]][]
}

export type Cell = {
  /** Where the samples of shapes lie that stand only once. */
  places: [shape: number, level: number, patches: Runs, space: number][]
  words: [copy: number, level: number, patches: Runs][]
  /** Flat faces of copies whose tiles are here. Each copy has its own size, and so its own spots. */
  faces: [copy: number, faces: number[]][]
  pages: number
  /** Pictures with four masks in one another. */
  masks: number
  /** `mask` is below nought if it has none, and else four times the picture and then the channel. */
  tiles: [
    copy: number,
    face: number,
    level: number,
    x: number,
    y: number,
    page: number,
    left: number,
    top: number,
    mask: number,
    maskLeft: number,
    maskTop: number,
  ][]
  /** Shapes that stand more than once, whose samples lie in files of their own. */
  shared: [shape: number, level: number][]
  /** Whether words and pages are told as finely as anybody can see, and number by number (tools/light/surfaces/join.py). */
  tight?: boolean
}

/** The list a file begins with, and the numbers behind it. */
export function opened<Head>(file: Uint8Array<ArrayBuffer>) {
  const long = new DataView(file.buffer, file.byteOffset).getUint32(0, true)
  const head = JSON.parse(new TextDecoder().decode(file.subarray(4, 4 + long))) as Head
  let at = 8 * Math.ceil((4 + long) / 8)
  // Copied, so that each can go its own way.
  const take = (bytes: number) => file.slice(at, (at += bytes)).buffer
  return { head, take }
}

/** The corners of some bent faces from `first` on, 8 bytes each: name, way, and how far round. */
export function readBent(file: Uint8Array<ArrayBuffer>, first: number): Bent {
  const { head, take } = opened<number[]>(file)
  const many = head.reduce((sum, n) => sum + n, 0)
  const bytes = take(8 * many)
  const [words, shorts, turns] = [new Uint32Array(bytes), new Uint16Array(bytes), new Int8Array(bytes)]
  const ways = new Float32Array(3 * many)
  for (let i = 0; i < many; i++) ways.set(wayFrom(turns[8 * i + 4], turns[8 * i + 5]), 3 * i)
  return {
    names: Uint32Array.from({ length: many }, (_, i) => words[2 * i]),
    faces: Uint32Array.from(head.flatMap((n, face) => Array(n).fill(first + face))),
    rounds: Uint16Array.from({ length: many }, (_, i) => shorts[4 * i + 3]),
    ways,
  }
}
// A way on the eight sides of a die laid flat.
function wayFrom(a: number, b: number) {
  let x = a / 127,
    y = b / 127
  const z = 1 - Math.abs(x) - Math.abs(y)
  if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)]
  const long = Math.hypot(x, y, z) || 1
  return [x / long, y / long, z / long]
}
/** Places and ways of samples, 8 bytes each. */
export function placesFrom(bytes: ArrayBuffer, { low, high }: Pick<Told, 'low' | 'high'>) {
  const shorts = new Uint16Array(bytes),
    turns = new Int8Array(bytes)
  const many = bytes.byteLength / 8
  const places = new Float32Array(3 * many),
    ways = new Float32Array(3 * many)
  for (let i = 0; i < many; i++) {
    for (let k = 0; k < 3; k++)
      places[3 * i + k] = low[k] + (shorts[4 * i + k] / 65535) * (high[k] - low[k])
    ways.set(wayFrom(turns[8 * i + 6], turns[8 * i + 7]), 3 * i)
  }
  return { places, ways }
}
/** How many samples some patches have. */
export const countIn = (many: number, patches: Uint32Array, level: number) =>
  patches.reduce((sum, patch) => sum + samplesIn(many, patch, level), 0)

// Every number is told by how much it differs from the one to the left, which packs well.
function undone(bytes: Uint8Array, side: number, channels: number) {
  const out = new Uint8Array(bytes.length)
  let from = 0
  for (let c = 0; c < channels; c++)
    for (let y = 0; y < side; y++) {
      let last = y ? out[(y - 1) * side * channels + c] : 0
      for (let x = 0; x < side; x++)
        out[(y * side + x) * channels + c] = last = (last + bytes[from++]) & 255
    }
  return out
}

export type Learnt = { shape: number; places: Places }
export type Worn = { copy: number; level: number; patches: Uint32Array; words: Uint32Array }
export type Faced = { copy: number; flats: Flats }
/** Pages and masks of a tile are counted within the cell. */
export type Come = {
  places: Learnt[]
  worn: Worn[]
  faces: Faced[]
  pages: Page[]
  masks: Uint8Array<ArrayBuffer>[]
  tiles: Tile[]
  shared: Cell['shared']
}

/** Reads a cell. */
export function readCell(
  file: Uint8Array<ArrayBuffer>,
  shapes: Told[],
  manyOf: (copy: number) => number,
): Come {
  const { head, take } = opened<Cell>(file)
  const places = head.places.map(([shape, level, runs, space]): Learnt => {
    const patches = patchesOf(runs)
    const told = shapes[shape]
    const lies = placesFrom(take(8 * countIn(told.many, patches, level)), told)
    return { shape, places: { level, patches, ...lies, space } }
  })
  const row = (length: number) => new Uint8Array(take(length))
  const counts = head.words.map(([copy, level, runs]) => {
    const patches = patchesOf(runs)
    return { copy, level, patches, long: 2 * countIn(manyOf(copy), patches, level) }
  })
  const all = head.tight && wordsFrom(row, counts.reduce((sum, { long }) => sum + long, 0) / 2)
  let from = 0
  const worn = counts.map(({ copy, level, patches, long }): Worn => {
    const words = all ? all.slice(from, (from += long)) : new Uint32Array(take(4 * long))
    return { copy, level, patches, words }
  })
  const faces = head.faces.map(([copy, ids]): Faced => {
    const numbers = new Float32Array(take(4 * perFlat * ids.length))
    return { copy, flats: { ids, numbers } }
  })
  const picture = (side: number, channels: number) =>
    undone(new Uint8Array(take(channels * side ** 2)), side, channels)
  const pages = head.tight
    ? pagesFrom(row, head.pages)
    : Array.from({ length: head.pages }, (): Page => {
        const one = picture(pageSize, 4)
        return { one, two: picture(pageSize, 4) }
      })
  const masks = Array.from({ length: head.masks }, () => picture(4 * pageSize, 4))
  const tiles = head.tiles.map(
    ([copy, face, level, x, y, page, left, top, mask, maskLeft, maskTop]): Tile => ({
      ...{ copy, face, level, x, y, page, at: [left, top] },
      ...(mask >= 0 && { mask, maskAt: [maskLeft, maskTop] }),
    }),
  )
  return { places, worn, faces, pages, masks, tiles, shared: head.shared }
}
// Where each number of a sample goes in its two words, how large it can be in a file, and how large it is there.
const fields = (bright: number) => [
  [0, 0, bright, 4095],
  [0, 12, 127, 1023],
  [0, 22, 127, 1023],
  ...[0, 8, 16, 24].map((shift) => [1, shift, 63, 255]),
]
/** The words of samples, number by number, each as its difference to the one before. */
function wordsFrom(row: (length: number) => Uint8Array, many: number, bright = 1023) {
  const words = new Uint32Array(2 * many)
  for (const [word, shift, most, whole] of fields(bright)) {
    const low = row(many)
    const high = most > 255 ? row(many) : undefined
    const ready = Uint32Array.from(
      { length: most + 1 },
      (_, v) => Math.round((v * whole) / most) << shift,
    )
    if (high)
      for (let i = 0, last = 0; i < many; i++)
        words[2 * i + word] |= ready[(last = (last + low[i] + (high[i] << 8)) & 65535)]
    else
      for (let i = 0, last = 0; i < many; i++)
        words[2 * i + word] |= ready[(last = (last + low[i]) & 255)]
  }
  return words
}
/** Pages channel by channel: brightness and two hues, then the way and the sun. */
function pagesFrom(row: (length: number) => Uint8Array, many: number) {
  const size = 4 * pageSize ** 2
  const pages = Array.from({ length: many }, (): Page => ({
    one: new Uint8Array(size),
    two: new Uint8Array(size),
  }))
  for (const [which, channel, most] of [
    ...[255, 127, 127].map((most, c) => ['one', c, most] as const),
    ...[0, 1, 2, 3].map((c) => ['two', c, 63] as const),
  ]) {
    const whole = Uint8Array.from({ length: 256 }, (_, v) => Math.round((v * 255) / most))
    const steps = row(many * pageSize ** 2)
    let i = 0
    for (const page of pages) {
      const out = page[which]
      for (let y = 0, first = 0, to = channel; y < pageSize; y++) {
        let last = (first = (first + steps[i++]) & 255)
        out[to] = whole[last]
        to += 4
        for (let x = 1; x < pageSize; x++, to += 4) out[to] = whole[(last = (last + steps[i++]) & 255)]
      }
    }
  }
  return pages
}

/** Reads what a neighbourhood looks like from afar. Bytes are told by how much they differ from the last. */
export function readNear(file: Uint8Array<ArrayBuffer>, shapes: Told[]): Near {
  const { head, take } = opened<{ shapes: Near['shapes']; own: number[] }>(file)
  const many = head.shapes.reduce((sum, [, copies]) => sum + copies, 0)
  const patches = head.shapes.reduce(
    (sum, [shape, copies]) => sum + copies * Math.ceil(shapes[shape].many / perPatch),
    0,
  )
  const row = (length: number) => new Uint8Array(take(length))
  const copies = new Uint32Array(many)
  const steps = [row(many), row(many)]
  let i = 0
  for (const [, some] of head.shapes)
    for (let k = 0, last = 0; k < some; k++, i++) copies[i] = last += steps[0][i] + 256 * steps[1][i]
  const known = new Float64Array(3 * many)
  for (let k = 0; k < 3; k++) {
    const [a, b, c] = [row(many), row(many), row(many)]
    for (let i = 0; i < many; i++) known[3 * i + k] = (a[i] + 256 * b[i] + 65536 * c[i]) / 500 - 16384
  }
  const words = wordsFrom(row, patches, 255)
  const places = head.own.map((shape): Near['places'][number] => [
    shape,
    levelFrom(take, shapes[shape], coarsest),
  ])
  return { shapes: head.shapes, copies, known, words, places }
}
/** Where all samples of a shape lie at one level, in one part for each distance between them. */
export function levelFrom(take: (bytes: number) => ArrayBuffer, told: Told, level: number): Places[] {
  const parts: Places[] = []
  for (let i = 0, first = 0; i < told.kinds.length; first += told.kinds[i], i += 2) {
    const patches = patchesOf([first, told.kinds[i]])
    const lies = placesFrom(take(8 * countIn(told.many, patches, level)), told)
    parts.push({ level, patches, ...lies, space: finest * 2 ** (told.kinds[i + 1] + level) })
  }
  return parts
}
/** All samples of a shape that stands more than once, at every level but the coarsest. */
export function readShared(file: Uint8Array<ArrayBuffer>, told: Told) {
  const { take } = opened(file)
  return [0, 1, 2, 3].map((level) => levelFrom(take, told, level))
}
