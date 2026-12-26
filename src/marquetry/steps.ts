// Reads steps of shapes: unpacks the blocks that hold them, decodes their pieces and packs those
// for the card. That is most of the work of a library, so several workers share it, each with
// shapes of its own (steps.worker.ts). One other worker fetches for all of them and says what
// comes first (library.worker.ts), so nothing here waits for a line or keeps an order.

import type { Cut } from './drawn.ts'
import { readAlone, reader, readPieces, ready, type Piece, type Pieces } from './file.ts'
import type { Known } from './first.ts'
import { blockSize } from './library.ts'
import { mixesHere, type Mixes, type Mixing } from './mixes.ts'
import { packUp, type Parcel } from './packed.ts'

type Bytes = Uint8Array<ArrayBuffer>
/** Where a shape lies in the library, as its index has it. */
export type Where = number[]
/** What a reader is told, and what it gets when it asked for something itself. */
export type Order =
  /** `shape` is what the page calls it: two of its shapes can lie in the same place and mix differently. */
  | { read: number; shape: number; where: Where; step: number }
  /** The same for pieces from the file of a place. */
  | { read: number; shape: number; where: Where; cut: Cut }
  | Mixing
  /** Steps that will be asked for later on, so that they are read by then. */
  | { early: [where: Where, steps: number[]][] }
  /** What the file of the first view has, and where. */
  | { first: Known }
  /** What was read early and not asked for can go. */
  | { late: true }
  | { got: number; bytes?: Bytes }
/** What a reader asks of the one that fetches, and what it tells it. */
export type Need =
  | { need: number; head: Where }
  | { need: number; file: number; block: number }
  /** A part of the file of the first view, or with a number of that of a place. */
  | { need: number; part: number; of: number }
  | { need: number; where: Where; from: number; to: number }
  | { broken: [file: number, block: number] }
  | { read: number }
  | { over: number }
export type Read = { pieces: Piece[] | Parcel; move: Transferable[] }

/**
 * Which of `many` readers has a step. Neighbours share blocks, so small shapes that lie together
 * go to the same one. A large one is shared out: a step is written against simpler ones, so each
 * of its rough steps goes to a reader with all that comes from it.
 */
export function sharer(many: number, headOf: (where: Where) => Uint32Array<ArrayBuffer>) {
  const roots = 8 * many
  const shares = new Map<number, Uint32Array | undefined>()
  function share(where: Where) {
    const { begin, step } = readPieces(headOf(where))
    const steps = begin.length - 1
    if (steps < 2 * roots) return
    // The first simpler step under each. The simplest pieces of all belong to none.
    const under = new Int32Array(steps).fill(-1)
    for (let s = 0; s < steps; s++)
      for (let i = begin[s]; i < begin[s + 1]; i++) if (step[i] >= 0) under[step[i]] = s
    const of = new Uint32Array(steps)
    for (let s = 0; s < steps; s++) of[s] = s < roots || under[s] < 0 ? s % many : of[under[s]]
    return of
  }
  function of(where: Where, step: number) {
    if (many < 2) return 0
    if (!shares.has(where[0])) shares.set(where[0], share(where))
    const own = shares.get(where[0])
    if (own) return own[step]
    // The finest stretch of its body comes last: its end, its file and where it begins there.
    const file = where.length > 5 ? where[where.length - 2] : 0
    return (file || where[0] >> 4) % many
  }
  /** All that have some of its steps. */
  const all = (where: Where) => {
    const first = of(where, 0)
    return shares.get(where[0]) ? Array.from({ length: many }, (_, i) => i) : [first]
  }
  return Object.assign(of, { all })
}

export function steps({
  tell,
  give,
  mixed,
  unpack,
  blocks,
  packs = false,
  keep = 32e6,
}: {
  /** Speaks to the one that fetches. */
  tell: (need: Need) => void
  /** Hands on what was read, or nothing if that failed. */
  give: (id: number, read?: Read) => void
  /** Hands on what the vertices of a step mix by now. */
  mixed?: (shape: number, step: number, mix: Uint32Array<ArrayBuffer>) => void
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
    what:
      | { head: Where }
      | { part: number; of: number }
      | { file: number; block: number }
      | { where: Where; from: number; to: number },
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
  // What the file of the first view has: for each shape where a step begins in its body, and the
  // part of the file and the place there that have it.
  let first: Known = { steps: new Map() }
  const found = new Map<number, Map<number, [part: number, from: number]>>()
  function liesOf(where: Where, { at, begin }: Pieces) {
    let some = found.get(where[0])
    if (some) return some
    const lies = first.lies?.get(where[0])
    if (!lies) return
    some = new Map()
    for (const [i, step] of first.steps.get(where[0])!.entries())
      if (lies.part[i] >= 0) some.set(at[begin[step]], [lies.part[i], lies.from[i]])
    found.set(where[0], some)
    return some
  }
  const partOf = (of: number, part: number) =>
    kept(
      `part ${of} ${part}`,
      () => get({ part, of }),
      () => {},
    )
  /** The bytes of a step from there. If it breaks off they come as all others do. */
  async function firstOf([part, at]: [number, number], long: number) {
    const bytes = await partOf(0, part).catch(() => undefined)
    return bytes?.slice(at, at + long)
  }
  /** Bytes of a shape's body, from one place to another. */
  const bodyOf = (where: Where, told: Pieces) => async (from: number, to: number) => {
    const lies = liesOf(where, told)?.get(from)
    const there = lies && (await firstOf(lies, to - from))
    if (there) return there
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
        return { told, read: readOf(told, bodyOf(where, told)) }
      })
      shapes.set(where[0], found)
      found.catch(() => shapes.delete(where[0]))
    }
    return found
  }
  // What the corners of a shape mix, by what the page calls it. Whoever asks waits for what was said before.
  const mixers = new Map<number, Promise<Required<Mixes>>>()
  async function mixing(ask: Mixing) {
    const { shape } = ask
    const mixes = (await mixers.get(shape))!
    if ('learn' in ask) mixes.learn(ask.learn, ask.name)
    else if ('forget' in ask) mixes.forget(ask.forget)
    else if ('face' in ask) mixes.face(ask.face)
    else if ('over' in ask) mixes.over(() => tell({ over: ask.over }))
    else if ('again' in ask)
      mixes.again(ask.again, (step, mix) => mixed?.(shape, step, mix as Uint32Array<ArrayBuffer>))
  }
  async function stepOf(where: Where, step: number, mixes?: Required<Mixes>): Promise<Read> {
    const { told, read } = await shapeOf(where)
    // What was read stays here, as finer steps are written against it.
    let list = await read(step)
    if (mixes) {
      const words = mixes.step(step, list)
      list = list.map((one, i) => ({ ...one, mix: words[i] }))
    }
    return handed(list, told)
  }
  /** Pieces from the file of a place. Nothing is written against them, so none stay. */
  async function cutOf(where: Where, { of, part, from, which }: Cut, mixes?: Required<Mixes>) {
    const { told } = await shapeOf(where)
    const list = readAlone(told, which, await partOf(of, part), from)
    if (mixes) for (const one of list) one.mix = mixes.now(one.rows, told.stride, one.corner)
    return handed(list, told)
  }
  function handed(list: Piece[], told: Pieces): Read {
    if (packs) {
      const parcel = packUp(list, told)
      return { pieces: parcel, move: [parcel.data.buffer, parcel.at.buffer] }
    }
    const pieces = list.map(({ corner, rows, mix }): Piece => {
      const buffer = rows.buffer.slice(0)
      return {
        mix,
        rows: new Uint8Array(buffer, 0, rows.length),
        corner: new Uint16Array(buffer, rows.length, corner.length),
      }
    })
    return { pieces, move: pieces.map(({ rows }) => rows.buffer) }
  }

  // The page asks for the first view only once the scene stands, seconds after its file has come.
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
    // Several, as some wait for their part of the file.
    await Promise.all(Array.from({ length: 16 }, next))
  }

  return (order: Order) => {
    if ('got' in order) {
      const [done, failed] = waiting.get(order.got)!
      waiting.delete(order.got)
      return order.bytes ? done(order.bytes) : failed(Error('It did not come'))
    }
    if ('early' in order) return void readEarly(order.early)
    if ('first' in order) {
      first = order.first
      return found.clear()
    }
    if ('late' in order) {
      first = { steps: new Map() }
      found.clear()
      return early.clear()
    }
    if (!('read' in order)) {
      if (!('sampled' in order)) return void mixing(order)
      const { shape, sampled, layout, at } = order
      const own = shapeOf(at!).then(({ told, read }) => mixesHere(sampled, layout, told, read))
      own.catch(() => {})
      return void mixers.set(shape, own)
    }
    const { read: id, shape, where } = order
    const mixes = mixers.get(shape)
    if ('cut' in order) {
      const { cut } = order
      return void (mixes ?? Promise.resolve(undefined))
        .then((mixes) => cutOf(where, cut, mixes))
        .then(
          (read) => give(id, read),
          // Its steps come block by block then, which was said once for all.
          () => give(id),
        )
        .finally(() => tell({ read: id }))
    }
    const { step } = order
    const name = `${where[0]} ${step}`
    // What was read early knows no samples.
    const read = mixes
      ? mixes.then((mixes) => stepOf(where, step, mixes))
      : (early.get(name) ?? stepOf(where, step))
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
