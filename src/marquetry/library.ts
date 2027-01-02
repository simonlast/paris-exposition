import { readPieces, type Piece } from './file.ts'
import { packHeads, rounded, unpackHeads } from './heads.ts'
import type { Parcel } from './packed.ts'
import type { Job, Packed } from './shape.ts'
import type { Source } from './store.ts'

// Shapes that were cut when the site was built (tools/library.mjs). A page finds them by
// what is in them, so nothing that makes shapes has to know about it. The heads and the
// simplest pieces of all shapes come in one file, enough to draw everything from far
// away. The rest lies in files of about a megabyte: the simpler steps before the finer
// ones, and neighbours together, so that a page fetches what is near and in view.

/** One shape as it was cut, or nothing for one that stays whole. */
export type Entry = {
  mark: Mark
  cut?: Pick<Packed, 'head' | 'body'>
  /** Where it stands, to put neighbours together. */
  at: number[]
  /** How long a metre of it is in its largest copy. */
  scale: number
}
/**
 * What a shape is known by: a word for what is the same on every machine, and a few of its
 * numbers. A sine can differ in its last bit from one machine to the next, so those only
 * have to be close.
 */
export type Mark = { name: string; numbers: number[] }
/**
 * What the first file begins with. For each name the shapes that share it: their numbers,
 * and where their pieces are. That is where the head begins behind this list and how many
 * numbers it has, and then for each stretch of the body where it ends, its file and where
 * it begins there. Nothing for a shape that stays whole.
 */
type Index = Record<string, [numbers: number[], where: number[]][]>
/**
 * So many bytes of every other file are packed by themselves, one such block after the other.
 * A page needs a quarter of a file or so, and fetches only the blocks that hold it.
 */
export const blockSize = 2 ** 15
// Steps of fewer bytes between rougher ones come along with those, or the list of where all lies gets long.
const along = 2 ** 13
/** How long each packed block of each file is. A file that isn't told of here comes whole. */
type Blocks = number[][]
type Start = {
  shapes: Index
  blocks: Blocks
  /** How many metres what each file has is off without it, at the most. The roughest files come first. */
  reach?: number[]
  /** How long the heads are, packed (heads.ts) and unpacked. They come right after this list. */
  heads: [packed: number, unpacked: number]
}

const samples = 24
/** It looks at a few hundred numbers, which takes no time. */
export function markOf({ index, from, count, numbers, scale, massed, layout }: Job): Mark {
  let a = 0x811c9dc5,
    b = 0x1b873593
  const word = (n: number) => {
    a = Math.imul(a ^ n, 0x01000193)
    b = Math.imul((b << 13) | (b >>> 19), 0xcc9e2d51) ^ n
  }
  const text = (s: string) => {
    for (let i = 0; i < s.length; i++) word(s.charCodeAt(i))
    word(-1)
  }
  if (index) {
    word(index.length)
    const step = Math.max(1, index.length / 257)
    for (let i = 0; i < index.length; i += step) word(index[Math.floor(i)])
  }
  word(from)
  word(count)
  text(JSON.stringify([massed ?? 0, layout]))
  const some = [scale]
  for (const { name, array, size, most, half } of numbers) {
    text(`${name} ${size} ${most} ${+half} ${array.length}`)
    for (let i = 0; i < samples; i++)
      some.push(array[Math.floor(((i + 0.5) / samples) * array.length)] ?? 0)
    // And what a few thousand come to, so that one that differs shows.
    const step = Math.max(1, array.length / 4096)
    let sum = 0,
      turns = 0,
      many = 0
    for (let i = 0; i < array.length; i += step) {
      const v = array[Math.floor(i)]
      sum += v
      turns += v * ((many++ % 11) - 5)
    }
    some.push(sum / (many || 1), turns / (many || 1))
  }
  return {
    name: [a, b].map((n) => (n >>> 0).toString(36)).join('-'),
    numbers: some.map((v) => +v.toPrecision(7)),
  }
}
// How far two marks of one name are apart, or Infinity if they cannot be the same shape. The
// One of them may be told by its first numbers only.
function apart(a: number[], b: number[]) {
  let sum = 0
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const off = Math.abs(a[i] - b[i])
    // Whole numbers may be rounded the other way.
    if (
      off > (Number.isInteger(a[i]) && Number.isInteger(b[i]) ? 1 : 2e-5 * Math.max(1, Math.abs(a[i])))
    )
      return Infinity
    sum += off
  }
  return sum
}
const closest = (index: Index, { name, numbers }: Mark) => {
  let best: number[] | undefined,
    least = Infinity
  for (const [others, where] of Object.hasOwn(index, name) ? index[name] : []) {
    const off = apart(numbers, others)
    if (off < least) [best, least] = [where, off]
  }
  return best
}

// Shapes of one name are nearly always told apart by a few numbers, or there is only one.
const few = 6
function shorter(index: Index): Index {
  const out: Index = {}
  for (const [name, alike] of Object.entries(index)) {
    const long = alike[0][0].length
    const clear = (many: number) =>
      alike.every(([a], i) =>
        alike.every(([b], j) => {
          if (j <= i) return true
          return a.slice(0, many).some((v, k) => Math.abs(v - b[k]) > 1e-3 * Math.max(1, Math.abs(v)))
        }),
      )
    let many = few
    while (many < long && !clear(many)) many *= 2
    out[name] = alike.map(([numbers, where]) => [numbers.slice(0, many), where])
  }
  return out
}

// Places on a line that keeps neighbours together.
const near = (cells: number[]) => {
  let n = 0
  for (let bit = 11; bit >= 0; bit--) for (const cell of cells) n = 2 * n + ((cell >> bit) & 1)
  return n
}

/** Lay out all shapes in files of about `most` bytes. The first holds what every view needs. */
export const writeLibrary = (entries: Entry[], most?: number) => layOut(entries, most).files
/** The same, and tells where the pieces of a shape lie, as `at` takes it. */
export function layOut(entries: Entry[], most = 2 ** 20) {
  const index: Index = {}
  const heads: Uint32Array<ArrayBuffer>[] = [],
    coarse: Uint8Array[] = []
  // The simplest pieces lie behind all heads.
  const long = 4 * entries.reduce((sum, { cut }) => sum + (cut?.head.length ?? 0), 0)
  let used = 0,
    held = long
  type Stretch = { bytes: Uint8Array; to: number[]; at: number; band: number; cell: number; off: number }
  const rest: Stretch[] = []
  for (const { mark, cut, at: place, scale } of entries) {
    const alike = (index[mark.name] ??= [])
    if (alike.some(([numbers]) => String(numbers) === String(mark.numbers))) continue
    const to: number[] = []
    alike.push([mark.numbers, to])
    if (!cut) continue
    const { body } = cut
    const head = rounded(cut.head)
    heads.push(head)
    to.push(used, head.length)
    used += head.byteLength
    const { at, begin, steps, top } = readPieces(head)
    const rough = body.subarray(0, at[top.length])
    coarse.push(rough)
    to.push(rough.length, 0, held)
    held += rough.length
    const cell = near(place.map((v) => Math.min(4095, Math.max(0, Math.floor(v / 16) + 2048))))
    // Each band is wanted from four times as far away as the next. What a step is written against is
    // never finer than itself, so it is there before.
    const errors = Array.from({ length: begin.length - 1 }, (_, s) => steps[5 * s + 4] * scale)
    const bands = errors.map((error) =>
      Math.max(0, Math.floor(-Math.log2(Math.max(1e-9, error) / 4) / 2)),
    )
    for (let s = 1, from = 0; s <= bands.length; s++) {
      if (bands[s] === bands[from]) continue
      const rougher = Math.min(bands[from - 1] ?? Infinity, bands[s] ?? Infinity)
      if (rougher < bands[from] && at[begin[s]] - at[begin[from]] < along) bands.fill(rougher, from, s)
      from = s
    }
    for (let s = 0, from = 0; s < bands.length; s++) {
      const end = at[begin[s + 1]]
      if (s + 1 < bands.length && bands[s + 1] === bands[from] && end - at[begin[from]] < most / 2)
        continue
      const start = at[begin[from]]
      // Its file and place are filled in below.
      to.push(end, 0, 0)
      const bytes = body.subarray(start, end)
      const off = Math.max(...errors.slice(from, s + 1))
      rest.push({ bytes, to, at: to.length - 2, band: bands[from], cell, off })
      from = s + 1
    }
  }
  rest.sort((a, b) => a.band - b.band || a.cell - b.cell)
  const files: Uint8Array[][] = []
  // The first file has nothing that could come later.
  const reach = [0]
  let size = Infinity,
    last = -1
  for (const { bytes, to, at, band, off } of rest) {
    if (size >= most || band !== last) {
      files.push([])
      reach.push(0)
      size = 0
      last = band
    }
    to[at] = files.length
    to[at + 1] = size
    files.at(-1)!.push(bytes)
    reach[files.length] = Math.max(reach[files.length], +off.toPrecision(3))
    size += bytes.length
  }
  const packed = packHeads(heads)
  /** The first file. It is written last, as it tells how the others were packed. */
  const begin = (blocks: Blocks = []) => {
    const told = { shapes: shorter(index), blocks, reach, heads: [packed.length, long] } satisfies Start
    const text = new TextEncoder().encode(JSON.stringify(told))
    const start = new Uint8Array(4 * Math.ceil((4 + text.length) / 4))
    new DataView(start.buffer).setUint32(0, text.length, true)
    start.set(text, 4)
    return [start, packed, ...coarse]
  }
  return { files: [begin(), ...files], begin, where: (mark: Mark) => closest(index, mark) }
}

/** The first file with its heads unpacked, as `openLibrary` reads it. Twice changes nothing. */
export function opened(file: Uint8Array<ArrayBuffer>) {
  const long = new DataView(file.buffer, file.byteOffset).getUint32(0, true)
  // The list says last how long the heads are. A file without that has them as they are.
  const from = Math.max(4, 4 + long - 80)
  const said = /,"heads":\[(\d+),(\d+)\]\}\s*$/.exec(
    new TextDecoder('latin1').decode(file.subarray(from, 4 + long)),
  )
  if (!said) return file
  const [packed, unpacked] = said.slice(1).map(Number)
  const skip = 4 * Math.ceil((4 + long) / 4)
  const rest = file.subarray(skip + packed)
  const all = new Uint8Array(skip + unpacked + rest.length)
  all.set(file.subarray(0, skip))
  all.set(new TextEncoder().encode('}'.padEnd(said[0].length)), from + said.index)
  all.set(new Uint8Array(unpackHeads(file.subarray(skip, skip + packed)).buffer), skip)
  all.set(rest, skip + unpacked)
  return all
}

/** Fetches bytes of a packed file as they are, up to and without `to`. */
export type Spans = (file: number, from: number, to: number) => Promise<Uint8Array<ArrayBuffer>>
type Bytes = Promise<Uint8Array<ArrayBuffer>>
// Blocks that lie this close together come in one go, with what is between them.
const gap = 1
// And so many of them at most, so that the first of them needn't wait for the last.
const run = 16

/** A store for packed blocks, by file and number. */
export type BlockStore = {
  has(file: number, block: number, size: number): boolean
  get(file: number, block: number, size: number): Promise<Uint8Array<ArrayBuffer> | undefined>
  put(file: number, block: number, packed: Uint8Array): void
  /** Forgets one that turned out to be broken. */
  drop?(file: number, block: number): void
}

/**
 * `keep` is how many unpacked bytes stay in memory for the next piece. With `spans` it fetches
 * only the blocks that are needed, where a file has them.
 */
export async function openLibrary(
  fetched: (file: number) => Bytes,
  {
    keep = 96e6,
    reads,
    spans,
    unpack,
    kept,
    late = [],
  }: {
    keep?: number
    reads?: Reads
    spans?: Spans
    unpack?: (packed: Uint8Array<ArrayBuffer>) => Bytes
    /** Where packed blocks stay for the next visit (shelf.ts). */
    kept?: Promise<BlockStore | undefined>
    /** Where the shapes begin that the first file has only a gap for, until `refill` (halves.ts). */
    late?: number[]
  } = {},
) {
  // Whole files, or blocks of them.
  const parts = new Map<string, { bytes: Bytes; size: number }>()
  let held = 0
  const part = (name: string, bring: () => Bytes) => {
    let found = parts.get(name)
    if (found) parts.delete(name)
    else {
      const one = (found = { bytes: bring(), size: 0 })
      one.bytes.then(
        ({ length }) => {
          held += one.size = length
          for (const [other, { size }] of parts) {
            if (held <= keep) break
            if (!size || other === name) continue
            parts.delete(other)
            held -= size
          }
        },
        // Whoever asks again gets another try.
        () => void parts.delete(name),
      )
    }
    // The last one used is the last to go.
    parts.set(name, found)
    return found.bytes
  }

  // Packed blocks on their way. Several may wait for the same one.
  const coming = new Map<string, Bytes>()

  // What is asked for in one moment is fetched together.
  type Ask = { done: (bytes: Uint8Array<ArrayBuffer>) => void; failed: (error: unknown) => void }
  let asked = new Map<number, Map<number, Ask>>()
  /** Brings a block, still packed. */
  const ask = (file: number, block: number): Bytes =>
    new Promise((done, failed) => {
      if (!asked.size) setTimeout(bringAll)
      const some = asked.get(file) ?? new Map<number, Ask>()
      asked.set(file, some.set(block, { done, failed }))
    })
  function bringAll() {
    const now = asked
    asked = new Map()
    for (const [file, some] of now) {
      const order = [...some.keys()].sort((a, b) => a - b)
      for (let i = 0; i < order.length;) {
        const first = order[i]
        let last = first
        while (++i < order.length && order[i] - last <= gap + 1 && order[i] - first < run)
          last = order[i]
        void bring(file, first, last, some)
      }
    }
  }
  async function bring(file: number, first: number, last: number, some: Map<number, Ask>) {
    const long = blocks[file]
    const from = long.slice(0, first).reduce((a, b) => a + b, 0)
    const to = long.slice(first, last + 1).reduce((a, b) => a + b, from)
    try {
      const packed = await spans!(file, from, to)
      const store = await kept
      for (let k = first, at = 0; k <= last; at += long[k++]) {
        const one = some.get(k)
        if (!one) continue
        const block = packed.slice(at, at + long[k])
        one.done(block)
        store?.put(file, k, block)
      }
    } catch (error) {
      for (let k = first; k <= last; k++) some.get(k)?.failed(error)
    }
  }
  /** A block as it is packed, from wherever it is soonest there. */
  const packedOf = async (file: number, k: number): Bytes =>
    (await (await kept)?.get(file, k, blocks[file][k])) ?? ask(file, k)
  // Whoever could not unpack it asks again and gets it anew.
  const broken = async (file: number, k: number) => {
    ;(await kept)?.drop?.(file, k)
  }
  /** Copies bytes of a file, from `from` on, into `out`. */
  async function copy(file: number, from: number, out: Uint8Array) {
    if (!file) return out.set(begin.subarray(skip + from, skip + from + out.length))
    if (!spans || !blocks[file]) {
      const bytes = await part(String(file), () => fetched(file))
      return out.set(bytes.subarray(from, from + out.length))
    }
    const to = from + out.length,
      some: Promise<void>[] = []
    for (let k = Math.floor(from / blockSize); k * blockSize < to; k++)
      some.push(
        part(`${file} ${k}`, async () => {
          const here = await packedOf(file, k)
          try {
            return await unpack!(here)
          } catch (error) {
            await broken(file, k)
            throw error
          }
        }).then((bytes) => {
          const start = k * blockSize,
            a = Math.max(from, start)
          out.set(bytes.subarray(a - start, to - start), a - from)
        }),
      )
    await Promise.all(some)
  }
  let begin = opened(await fetched(0))
  const gaps = new Set(late)
  const long = new DataView(begin.buffer, begin.byteOffset).getUint32(0, true)
  const told = JSON.parse(new TextDecoder().decode(begin.subarray(4, 4 + long)))
  // Files that another machine laid out may be older than the blocks. They are read whole.
  const {
    shapes,
    blocks,
    reach = [],
  }: Omit<Start, 'heads'> = told.blocks ? told : { shapes: told, blocks: [] }
  const skip = 4 * Math.ceil((4 + long) / 4)
  return {
    /** How long each packed block of each file is. */
    packed: blocks,
    /** How many metres what each file has is off without it. Nothing if it was laid out before that was told. */
    reach,
    /** One such block as it is, for whoever unpacks it elsewhere (steps.ts) and keeps it there for a while. */
    block(file: number, k: number) {
      const name = `packed ${file} ${k}`
      let found = coming.get(name)
      if (!found) coming.set(name, (found = packedOf(file, k).finally(() => coming.delete(name))))
      return found
    },
    /** Tells that a block could not be unpacked. */
    broken,
    /** Where each shape lies that is cut, as `at` takes it. */
    all: () =>
      Object.values(shapes).flatMap((alike) =>
        alike.map(([, where]) => where).filter(({ length }) => length),
      ),
    /** The same with the mark that each is found by, which another library knows as well. */
    named: () =>
      Object.entries(shapes).flatMap(([name, alike]) =>
        alike
          .filter(([, where]) => where.length)
          .map(([numbers, where]): [Mark, number[]] => [{ name, numbers }, where]),
      ),
    /** Where a shape lies, unless it is unknown or stays whole. */
    where(mark: Mark) {
      const found = closest(shapes, mark)
      return found?.length ? found : undefined
    },
    /** The blocks that hold some bytes of a body, as file and number. */
    blocksOf(where: number[], from: number, to: number) {
      const out: [file: number, block: number][] = []
      for (let i = 2, at = 0; i < where.length; i += 3) {
        const [end, file, place] = where.slice(i, i + 3)
        const a = Math.max(from, at) + place - at,
          b = Math.min(to, end) + place - at
        if (file && a < b)
          for (let k = Math.floor(a / blockSize); k * blockSize < b; k++) out.push([file, k])
        at = end
      }
      return out
    },
    /** Whether it knows this shape, if only that it stays whole. */
    has: (mark: Mark) => !!closest(shapes, mark),
    /** The pieces of a shape, unless it is unknown or stays whole. */
    find(mark: Mark) {
      const where = closest(shapes, mark)
      return where?.length ? this.at(where) : undefined
    },
    /** Takes the first file without its gaps. */
    refill(all: Uint8Array<ArrayBuffer>) {
      if (all.length !== begin.length) throw Error('This is the first file of another library')
      begin = all
      gaps.clear()
    },
    /** The same from where it lies, as the index has it. `later` gives the head of one that is a gap still. */
    at(where: number[]): {
      head: Uint32Array<ArrayBuffer>
      source: Source
      later?: () => Uint32Array<ArrayBuffer>
    } {
      const [start, long, ...parts] = where
      const headOf = () => new Uint32Array(begin.slice(skip + start, skip + start + 4 * long).buffer)
      const gap = gaps.has(start)
      const source: Source = async (from, to) => {
        const out = new Uint8Array(to - from)
        const wanted: Promise<unknown>[] = []
        for (let i = 0, at = 0; i < parts.length && at < to; i += 3) {
          const [end, which, place] = parts.slice(i, i + 3)
          const a = Math.max(from, at),
            b = Math.min(to, end),
            shift = place - at
          if (a < b) wanted.push(copy(which, a + shift, out.subarray(a - from, b - from)))
          at = end
        }
        await Promise.all(wanted)
        return out
      }
      if (reads) {
        source.steps = reads(where)
        source.cut = source.steps.cut
      }
      source.where = where
      source.lies = (from) => {
        for (let i = 0, at = 0; i < parts.length; i += 3) {
          const [end, which, place] = parts.slice(i, i + 3)
          if (from < end) return which * 2 ** 32 + place + from - at
          at = end
        }
        return Infinity
      }
      return gap ? { head: new Uint32Array(0), source, later: headOf } : { head: headOf(), source }
    },
  }
}
/**
 * Reads the steps of the shape that lies there. `by` says how much a step is missed, and what is
 * missed most comes first. Asked again while it is still coming, it only changes that. With 0
 * nobody wants it any more: unless it is under way by then, it fails with an AbortError.
 */
export type Reads = (where: number[]) => ((step: number, by?: number) => Promise<Piece[] | Parcel>) & {
  cut?: Source['cut']
}
