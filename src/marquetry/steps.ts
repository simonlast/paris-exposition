// Reads steps of shapes: unpacks the blocks that hold them, decodes their pieces and packs those
// for the card. That is most of the work of a library, so several workers share it, each with
// shapes of its own (steps.worker.ts). One other worker fetches for all of them and says what
// comes first (library.worker.ts), so nothing here waits for a line or keeps an order.

import { readAlone, reader, readPieces, ready, type Piece, type Pieces } from './file.ts'
import { blockSize } from './library.ts'
import { packUp, type Parcel } from './packed.ts'

type Bytes = Uint8Array<ArrayBuffer>
/** Where a shape lies in the library, as its index has it. */
export type Where = number[]
/** Pieces that lie in a part one behind the other: where the first begins, and which those are. */
export type Few = { part: number; from: number; which: number[] }
/** A lot (drawn.ts) as whoever reads it is told: the file of which place, and what to take from it. */
export type Cut = { of: number; chunks: Few[] }
/** The number that stands for the store of what places share. */
export const shared = -1
/** What a reader is told, and what it gets when it asked for something itself. */
export type Order =
  /** With `lies` its pieces are in the store of what places share, each written alone (commons.ts). */
  | {
      read: number
      where: Where
      step: number
      lies?: Few[]
    }
  /** The same for pieces from the file of a place. */
  | { read: number; where: Where; cut: Cut }
  /** Steps that will be asked for later on, so that they are read by then. */
  | { early: [where: Where, steps: number[]][] }
  /** What was read early and not asked for can go. */
  | { late: true }
  | { got: number; bytes?: Bytes }
  /** The same for several at once. */
  | { all: [got: number, bytes?: Bytes][] }
/** What a reader asks of the one that fetches, and what it tells it. */
export type Need =
  | { need: number; head: Where }
  | { need: number; file: number; block: number }
  /**
   * Parts of the file of the place with that number, or with `shared` of the store of what places share. They
   * are answered together: a place has ten thousand pieces, and a message for each held up all others.
   */
  | { parts: [need: number, part: number][]; of: number }
  | { need: number; where: Where; from: number; to: number }
  | { broken: [file: number, block: number] }
  | { read: number }
export type Read = { pieces: Piece[] | Parcel; move: Transferable[] }

/**
 * Shares shapes out among `many` readers. Each has whole shapes, as a step is written against
 * simpler ones of its own: shared among several, those were read once by each. Whoever has the
 * least to do gets a shape when it is first asked for, and keeps it, since what is read of it stays
 * there for a while. A shape that nobody asked for in the last `rests` steps is shared out anew, or
 * after some places one reader could have most of the next.
 */
export function sharer(many: number, rests = 20000) {
  const has = new Map<number, { reader: number; busy: number; last: number }>()
  const busy = new Array<number>(many).fill(0)
  let count = 0
  return {
    /** The reader of a shape, which gets so many steps of it to read. */
    give(where: Where, steps = 1) {
      count += steps
      let one = has.get(where[0])
      if (!one) has.set(where[0], (one = { reader: -1, busy: 0, last: count }))
      if (one.reader < 0 || (!one.busy && count - one.last > rests))
        one.reader = busy.indexOf(Math.min(...busy))
      one.last = count
      one.busy += steps
      busy[one.reader] += steps
      return one.reader
    },
    /** It has read them. */
    done(where: Where, steps = 1) {
      const one = has.get(where[0])!
      one.busy -= steps
      busy[one.reader] -= steps
    },
  }
}

export function steps({
  tell,
  give,
  unpack,
  blocks,
  packs = false,
  keep = 32e6,
}: {
  /** Speaks to the one that fetches. */
  tell: (need: Need) => void
  /** Hands on what was read, or nothing if that failed. */
  give: (id: number, read?: Read) => void
  unpack: (packed: Bytes) => Promise<Bytes>
  /** Whether a file comes in packed blocks. */
  blocks: (file: number) => boolean
  packs?: boolean
  /** How many unpacked bytes stay for the next step, and as many read ones. */
  keep?: number
}) {
  let needs = 0
  const waiting = new Map<number, [done: (bytes: Bytes) => void, failed: (error: Error) => void]>()
  // Each kind of need has a number put in, by which its answer is known.
  const get = (
    what: { head: Where } | { file: number; block: number } | { where: Where; from: number; to: number },
  ) =>
    new Promise<Bytes>((done, failed) => {
      const need = needs++
      waiting.set(need, [done, failed])
      tell({ need, ...what } as Need)
    })

  const held = new Map<string, { bytes: Promise<Bytes>; size: number }>()
  let used = 0
  function kept(name: string, bring: () => Promise<Bytes>, failed: () => void) {
    let found = held.get(name)
    if (found) held.delete(name)
    else {
      const one = (found = { bytes: bring().then(unpack), size: 0 })
      one.bytes.then(
        ({ length }) => {
          used += one.size = length
          for (const [other, { size }] of held) {
            if (used <= keep) break
            if (!size || other === name) continue
            held.delete(other)
            used -= size
          }
        },
        () => {
          held.delete(name)
          failed()
        },
      )
    }
    // The last one used is the last to go.
    held.set(name, found)
    return found.bytes
  }
  const blockOf = (file: number, block: number) =>
    kept(
      `${file} ${block}`,
      () => get({ file, block }),
      () => tell({ broken: [file, block] }),
    )
  function partsOf(of: number, chunks: Few[]) {
    const parts: [need: number, part: number][] = []
    const all = chunks.map(({ part }) =>
      kept(
        `part ${of} ${part}`,
        () =>
          new Promise<Bytes>((done, failed) => {
            waiting.set(needs, [done, failed])
            parts.push([needs++, part])
          }),
        () => {},
      ),
    )
    if (parts.length) tell({ parts, of })
    return Promise.all(all)
  }
  /** Bytes of a shape's body, from one place to another. */
  const bodyOf = (where: Where) => async (from: number, to: number) => {
    const out = new Uint8Array(to - from)
    const some: Promise<void>[] = []
    for (let i = 2, at = 0; i < where.length && at < to; i += 3) {
      const [end, file, place] = where.slice(i, i + 3)
      const a = Math.max(from, at),
        b = Math.min(to, end),
        shift = place - at
      at = end
      if (a >= b) continue
      if (!blocks(file)) {
        some.push(get({ where, from: a, to: b }).then((bytes) => out.set(bytes, a - from)))
        continue
      }
      for (let k = Math.floor((a + shift) / blockSize); k * blockSize < b + shift; k++)
        some.push(
          blockOf(file, k).then((bytes) => {
            const start = k * blockSize - shift,
              first = Math.max(a, start)
            out.set(bytes.subarray(first - start, b - start), first - from)
          }),
        )
    }
    await Promise.all(some)
    return out
  }

  const readOf = reader(keep)
  type Shape = Promise<{ told: Pieces; read: ReturnType<typeof readOf> }>
  // By where they lie, as two shapes on the page may be the same one here.
  const shapes = new Map<number, Shape>()
  function shapeOf(where: Where) {
    let found = shapes.get(where[0])
    if (!found) {
      found = Promise.all([get({ head: where }), ready]).then(([head]) => {
        const told = readPieces(new Uint32Array(head.buffer, head.byteOffset, head.length / 4))
        return { told, read: readOf(told, bodyOf(where)) }
      })
      shapes.set(where[0], found)
      found.catch(() => shapes.delete(where[0]))
    }
    return found
  }
  async function stepOf(where: Where, step: number): Promise<Read> {
    const { told, read } = await shapeOf(where)
    // What was read stays here, as finer steps are written against it.
    return handed(await read(step), told)
  }
  /** Pieces from the file of a place. Nothing is written against them, so none stay. */
  async function cutOf(where: Where, { of, chunks }: Cut) {
    const [{ told }, parts] = await Promise.all([shapeOf(where), partsOf(of, chunks)])
    return handed(
      chunks.flatMap(({ from, which }, i) => readAlone(told, which, parts[i], from)),
      told,
    )
  }
  function handed(list: Piece[], told: Pieces): Read {
    if (packs) {
      const parcel = packUp(list, told)
      return { pieces: parcel, move: [parcel.data.buffer, parcel.at.buffer] }
    }
    const pieces = list.map(({ corner, rows }): Piece => {
      const buffer = rows.buffer.slice(0)
      return {
        rows: new Uint8Array(buffer, 0, rows.length),
        corner: new Uint16Array(buffer, rows.length, corner.length),
      }
    })
    return { pieces, move: pieces.map(({ rows }) => rows.buffer) }
  }

  // The page asks for a first view only once the scene stands, seconds after it is known.
  // Until then its steps are read here, so that they need only be handed over. Each once.
  const early = new Map<string, Promise<Read> | undefined>()
  async function readEarly(some: [where: Where, steps: number[]][]) {
    const list = some.flatMap(([where, steps]) =>
      steps.map((step) => ({ where, step, name: `${where[0]} ${step}` })),
    )
    for (const { name } of list) early.set(name, undefined)
    let since = performance.now()
    const next = async () => {
      for (let one = list.shift(); one; one = list.shift()) {
        const { where, step, name } = one
        // Somebody asked for it meanwhile.
        if (!early.has(name)) continue
        const read = stepOf(where, step)
        early.set(name, read)
        await read.catch(() => early.delete(name))
        if (performance.now() - since < 10) continue
        // Let what the page itself asks for in.
        await new Promise((done) => setTimeout(done))
        since = performance.now()
      }
    }
    // Several, as some wait for the line.
    await Promise.all(Array.from({ length: 16 }, next))
  }

  function got(need: number, bytes?: Bytes) {
    const [done, failed] = waiting.get(need)!
    waiting.delete(need)
    if (bytes) done(bytes)
    else failed(Error('It did not come'))
  }
  return (order: Order) => {
    if ('got' in order) return got(order.got, order.bytes)
    if ('all' in order) return order.all.forEach((one) => got(...one))
    if ('early' in order) return void readEarly(order.early)
    if ('late' in order) return early.clear()
    const { read: id, where } = order
    if ('cut' in order) {
      const { cut } = order
      return void cutOf(where, cut)
        .then(
          (read) => give(id, read),
          // Its steps come block by block then, which was said once for all.
          () => give(id),
        )
        .finally(() => tell({ read: id }))
    }
    const { step, lies } = order
    const name = `${where[0]} ${step}`
    const read =
      early.get(name) ??
      (lies
        ? cutOf(where, { of: shared, chunks: lies }).catch(() => stepOf(where, step))
        : stepOf(where, step))
    early.delete(name)
    read
      .then(
        (read) => give(id, read),
        (error) => {
          console.warn(`No step ${step} of the shape at ${where[0]}: ${error}`)
          give(id)
        },
      )
      .finally(() => tell({ read: id }))
  }
}
