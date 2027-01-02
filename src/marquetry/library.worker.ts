import { firstOf, firstRound, readDrawn, type ComingDrawn, type Cut } from './drawn.ts'
import { readPieces, type Piece } from './file.ts'
import { unpackSmall } from './files.ts'
import type { Known, Steps } from './first.ts'
import { begun } from './halves.ts'
import { openLibrary } from './library.ts'
import type { Parcel } from './packed.ts'
import { letIn, lineOf, unpacked, type Wanted } from './queue.ts'
import { foremost } from './ranks.ts'
import { openShelf } from './shelf.ts'
import { sharer, type Need, type Order, type Where } from './steps.ts'
import { fetchHead, inLine, wholeFile } from './wholeFile.ts'

// Fetches files of a library, what is missed most first, in the one line that all of a page stands in (queue.ts).
// Once all that a step needs is here others read it (steps.ts) and give it to the page, which only has to hand
// the vertices on to the card.

/**
 * The addresses of all files. Then the first file, what to read, what to fetch ahead, and what a
 * view is known to need.
 */
export type Ask =
  | { files: string[]; readers: MessagePort[] }
  | { first: Uint8Array<ArrayBuffer> }
  /** Where the other half of it is, if it was only one (halves.ts). */
  | { half: string }
  | { id: number; shape: number; where?: number[]; step: number; by: number }
  /** The same for pieces from the file of a place. */
  | { id: number; shape: number; where?: number[]; cut: Cut; by: number }
  | { id: number; by: number }
  /** Has come what is off by so many metres without it, while the line is free (`ahead`). */
  | { ahead: number; whole: string[] }
  /** Whether what nobody asked for waits, as nobody looks at the page. */
  | { pause: boolean }
  /** Somebody goes elsewhere. All that was asked for up to now is missed much less. */
  | { leap: true }
  /** Somebody else who fetches, and stands in the same line. */
  | { port: MessagePort }
  /** Places that somebody may go to next. */
  | { near: string[] }
  /** Somebody goes to a place that has a file (drawn.ts). They are numbered from 1. */
  | { place: string; of: number; later?: boolean; rough?: boolean }
  /** A file like those has the outlines of the whole scene, and goes by the number 0. */
  | { outlines: string }
  /** The first view is there. */
  | { stands: true }
  | { leave: true }
  | { known: Steps }
export type Answer =
  /** The pieces of a step, or none if it could not be read or nobody wanted it any more. */
  | { id: number; pieces?: Piece[] | Parcel; dropped?: true }
  /** What the file of a place has, or nothing if it doesn't come. */
  | Known
  /** Of the file of the place with that number a first complete picture is there. */
  | { complete: number }
  /** All of it is there, or won't come. */
  | { there: number }
  /** The first file as the page can read it at once, and which shapes are gaps in it. */
  | { opened: Uint8Array<ArrayBuffer>; late: number[]; room: number }
  /** The same without gaps, or nothing if they stay. */
  | { filled: Uint8Array<ArrayBuffer> | undefined }

const line = lineOf()
const store = openShelf('marquetry')
let shelf: Awaited<typeof store>
let files: string[] = []
let library: ReturnType<typeof openLibrary> | undefined
const post = (answer: Answer, move: Transferable[] = []) =>
  (self as unknown as Worker).postMessage(answer, move)

// Those who read, each with shapes of its own.
let readers: MessagePort[] = []
let share: ReturnType<typeof sharer>
// Where the shapes begin that the first file has only a gap for, until its other half is there.
const missing = new Set<number>()
let noGaps = () => {}
const filled = new Promise<void>((done) => (noGaps = done))
/** The head of a shape. A late one is zeros until then, and a reader keeps for good what it was given. */
async function headOf(where: Where) {
  if (missing.has(where[0])) await filled
  return (await library!).at(where).head
}
// Steps that are being read, by their number.
const under = new Map<number, () => void>()
async function serve(port: MessagePort, need: Need) {
  if ('read' in need) {
    under.get(need.read)?.()
    return void under.delete(need.read)
  }
  if ('part' in need) {
    const bytes = await (need.of ? (need.of === goal?.of ? goal.coming : undefined) : outlines)?.part(
      need.part,
    )
    return port.postMessage({ got: need.need, bytes })
  }
  const all = await library!
  if ('broken' in need) return all.broken(...need.broken)
  try {
    const bytes =
      'head' in need
        ? new Uint8Array((await headOf(need.head)).buffer)
        : 'block' in need
          ? await (blocks.get(nameOf(all, need.file, need.block))?.bytes ??
              all.block(need.file, need.block))
          : await all.at(need.where).source(need.from, need.to)
    port.postMessage({ got: need.need, bytes })
  } catch (error) {
    console.warn(`A part of the library did not come: ${error}`)
    port.postMessage({ got: need.need })
  }
}

// How much is missed what nobody asked for: the rest of the library, and places that somebody may go to next. All that a
// view misses at all is missed more.
const likely = 0.02,
  someday = 0.01
type Library = Awaited<ReturnType<typeof openLibrary>>
// Where the blocks of a file begin.
const starts = new Map<number, number[]>()
function nameOf({ packed }: Library, file: number, block: number) {
  let all = starts.get(file)
  if (!all) {
    let sum = 0
    starts.set(file, (all = packed[file].map((long) => (sum += long) - long)))
  }
  return `${file} ${all[block]}`
}
/** A block that steps wait for. It stays until they are read. */
type Block = {
  name: string
  bytes: Promise<Uint8Array<ArrayBuffer>>
  /** How much each of them is missed, by its number. */
  by: Map<number, number>
  there?: boolean
  wanted?: Wanted
}
const blocks = new Map<string, Block>()
const missed = ({ by }: Block) => Math.max(0, ...by.values())
function blockOf(all: Library, file: number, block: number) {
  const name = nameOf(all, file, block)
  let one = blocks.get(name)
  if (!one) {
    const mine: Block = (one = { name, bytes: all.block(file, block), by: new Map() })
    blocks.set(name, mine)
    mine.bytes.then(
      () => {
        mine.there = true
        if (!mine.by.size) blocks.delete(name)
      },
      () => blocks.delete(name),
    )
  }
  return one
}
/** A step that the page waits for. */
type Asked = { shape: number; step?: number; by: number; blocks: Block[]; reads?: boolean }
const asked = new Map<number, Asked>()
function rank(id: number, one: Asked, by: number) {
  one.by = by
  for (const block of one.blocks) {
    block.by.set(id, by)
    block.wanted?.rank(missed(block))
  }
}
/** Nobody waits for it any more. What is on its way for it alone comes once nothing else does, and then it is on the shelf. */
function gone(id: number) {
  const one = asked.get(id)
  if (!one) return
  asked.delete(id)
  for (const block of one.blocks) {
    block.by.delete(id)
    if (!block.there) block.wanted?.rank(missed(block))
    else if (!block.by.size) blocks.delete(block.name)
  }
}
// Where the steps of a shape begin in its body, and which simpler ones each is written against.
type Under = { from: number[]; under: number[][] }
const unders = new Map<number, Promise<Under>>()
async function underOf(where: Where): Promise<Under> {
  const { at, begin, step } = readPieces(await headOf(where))
  const many = begin.length - 1
  const under = Array.from({ length: many }, () => new Set<number>())
  for (let s = 0; s < many; s++)
    for (let i = begin[s]; i < begin[s + 1]; i++)
      if (step[i] >= 0 && step[i] < many) under[step[i]].add(s)
  return { from: Array.from(begin, (i) => at[i]), under: under.map((some) => [...some]) }
}
// What was read of each shape. A reader keeps it for the finer steps, or asks again itself.
const known = new Map<number, Set<number>>()
/** Has all that a step needs come, and then has it read. */
async function want(id: number, one: Asked, step: number) {
  const { shape } = one
  const all = await library!
  const where = places.get(shape)!
  if (!unders.has(shape)) unders.set(shape, underOf(where))
  const { from, under } = await unders.get(shape)!
  if (asked.get(id) !== one) return
  const needs = new Set([step]),
    read = known.get(shape)
  for (const s of needs) for (const u of under[s]) if (!read?.has(u)) needs.add(u)
  for (const s of needs)
    for (const [file, block] of all.blocksOf(where, from[s], from[s + 1]))
      if (all.packed[file]?.length) one.blocks.push(blockOf(all, file, block))
  rank(id, one, one.by)
  await Promise.all(one.blocks.map(({ bytes }) => bytes))
  if (asked.get(id) !== one) return
  one.reads = true
  await bring(id, shape, step)
  known.set(shape, (known.get(shape) ?? new Set<number>()).add(step))
}
function leap() {
  // Less than all that is missed where somebody is now, but more than what nobody misses.
  const share = 1 / 64
  for (const one of asked.values()) one.by *= share
  for (const { by } of blocks.values()) for (const [id, old] of by) by.set(id, old * share)
  line.behind(share)
  // Nor does the file of the place they leave keep its rank, if it goes on coming.
  if (goal) goal.less *= share
  // Of a shape in a gap nobody even knows that it is missing, wherever somebody goes.
  half?.rank(foremost)
}
// The other half of the first file, while it comes.
let half: Wanted | undefined
/** Fills the gaps in the first file. */
async function fillGaps(url: string) {
  try {
    const bytes = await unpacked((half = line.ask(url, foremost)))
    // The library reads the same bytes, so nobody else has to be told.
    halves!.fill(bytes)
    missing.clear()
    noGaps()
    const copy = halves!.all.slice()
    halves = undefined
    post({ filled: copy }, [copy.buffer])
  } catch (error) {
    console.warn(`The other half of a library did not come: ${error}`)
    post({ filled: undefined })
  } finally {
    half = undefined
  }
}
// So much of a file comes in one go.
const atATime = 2 ** 20
/**
 * Puts all that is off by so many metres without it on the shelf, from the first file on. Files hold the roughest
 * first, so that is what shows from far away, wherever somebody goes. The files `whole` go before all that. They
 * stay in the browser's own store, where whoever asks for them finds them.
 */
async function ahead(metres: number, whole: string[]) {
  await Promise.all(whole.map((url) => line.ask(url, likely).bytes.catch(() => {})))
  const shelf = await store
  // Without a store of its own there is nowhere to put it.
  if (!shelf) return
  const { packed, reach } = await library!
  function* parts() {
    for (let file = 1; file < files.length; file++) {
      if (!(reach[file] >= metres)) continue
      const long = packed[file]
      const name = (k: number) => `${files[file]} ${k}`
      for (let first = 0, from = 0; first < long.length;) {
        if (shelf!.has(name(first), long[first])) {
          from += long[first++]
          continue
        }
        let last = first,
          to = from
        while (last < long.length && to - from < atATime && !shelf!.has(name(last), long[last]))
          to += long[last++]
        yield { url: files[file], from, to, blocks: long.slice(first, last), name, first }
        ;[first, from] = [last, to]
      }
    }
  }
  // What is on the shelf is only known when it is asked for, so not all are asked for at once.
  const all = parts()
  const next = async () => {
    for (const { url, from, to, blocks, name, first } of all) {
      if (!shelf.open()) return
      try {
        const bytes = await line.ask(url, someday, { span: [from, to], past: true }).bytes
        let at = 0
        blocks.forEach((long, i) => shelf.put(name(first + i), bytes.subarray(at, (at += long))))
      } catch {
        // Whoever needs it asks for it.
      }
    }
  }
  await Promise.all([next(), next(), next(), next()])
}
// The first complete picture of nine places in ten is in so many bytes.
const picture = 8 << 20
let guesses = 0
/** Puts their first pictures on the shelf, a part at a time, so that whoever goes there waits for none. */
async function near(places: string[]) {
  const mine = ++guesses
  const kept = await store
  if (!kept) return
  for (const file of places)
    while (mine === guesses && (await fetchHead(file, kept, picture, line, likely).catch(() => false)));
}
let begin = (_: Uint8Array<ArrayBuffer>) => {}
let halves: ReturnType<typeof begun> | undefined
const first = new Promise<Uint8Array<ArrayBuffer>>((done) => (begin = done))
// The file of the place somebody goes to. Only the last one counts.
let goal:
  { of: number; coming?: ComingDrawn; whole?: boolean; stop: AbortController; less: number } | undefined
// What gives all shapes their outline.
let outlines: ComingDrawn | undefined
// Whoever writes that file puts what is plainly wrong without first: 6 MB, in a scene of 6,000 shapes. Last in it is
// what keeps a bamboo from looking like a star, and one sees that wherever one walks.
const plainest = 6 * 2 ** 20
async function outline(file: string) {
  try {
    const coming = await wholeFile(
      file,
      await store,
      {},
      inLine(line, (at) => (at < plainest ? foremost : 4)),
    )
    outlines = await readDrawn(coming, (await library!).where, unpackSmall)
    post({ steps: new Map(), drawn: outlines.drawn, of: 0 })
    await outlines.whole
  } catch (error) {
    if (!outlines) post({ steps: new Map(), of: 0 })
    console.warn(`No file of outlines: ${error}`)
  }
}
/** Has the file of a place read as it comes. With `later` what follows its first complete picture is hardly missed yet. */
async function goTo(place: string, of: number, later = false, rough = false) {
  goal?.stop.abort()
  const mine = (goal = { of, stop: new AbortController(), less: 1 } as NonNullable<typeof goal>)
  try {
    const { signal } = mine.stop
    const rest = later || rough ? 1 : 8
    // All of the first complete picture comes before anything else, however long that is. Only its head tells.
    let first = picture
    const coming = inLine(line, (at) => mine.less * (at < first ? foremost : rest))
    const file = await wholeFile(place, await store, { signal }, coming)
    const { where } = await library!
    const all = await readDrawn(file, where, unpackSmall)
    if (goal !== mine) return
    mine.coming = all
    const last = firstRound(all.drawn)
    if (last >= 0) first = all.ends(last)
    const ends = rough && last >= 0
    post({ steps: new Map(), drawn: ends ? firstOf(all.drawn) : all.drawn, of })
    // The parts come in their order.
    if (last >= 0) await all.part(last)
    post({ complete: of })
    // The rest is for a finer picture than is ever shown.
    if (ends) mine.stop.abort()
    else await all.whole
    mine.whole = true
  } catch (error) {
    // Its shapes come block by block.
    if (goal === mine) console.warn(`No file of a place: ${error}`)
    post({ steps: new Map(), of })
  } finally {
    post({ there: of })
  }
}
self.onmessage = ({ data }: MessageEvent<Ask>) => {
  if ('files' in data) {
    ;({ files, readers } = data)
    for (const port of readers)
      port.onmessage = ({ data }: MessageEvent<Need>) => {
        needing.set(data, performance.now())
        void serve(port, data).finally(() => needing.delete(data))
      }
    share = sharer(readers.length)
    library = openLibrary((i) => (i ? unpacked(line.ask(files[i], foremost)) : first), {
      // Blocks stay as they are packed, for two readers that need the same one, and for whoever
      // comes back: a place has some 60 MB, and to read those from the disk took longer than all else.
      keep: 128e6,
      // Without a store of its own, or with a full one, the browser's has to do.
      spans: (i, from, to) => {
        const one = blocks.get(`${i} ${from}`)
        // A reader that asks by itself has somebody waiting.
        const wanted = line.ask(files[i], one ? missed(one) : foremost, {
          span: [from, to],
          past: shelf?.open(),
        })
        if (one) one.wanted = wanted
        return wanted.bytes
      },
      unpack: unpackSmall,
      kept: store.then(
        (all) =>
          (shelf = all) && {
            has: (file, block, size) => all.has(`${files[file]} ${block}`, size),
            get: (file, block, size) => all.get(`${files[file]} ${block}`, size),
            put: (file, block, packed) => all.put(`${files[file]} ${block}`, packed),
            drop: (file, block) => all.drop(`${files[file]} ${block}`),
          },
      ),
    })
    library.then(
      ({ packed }) => {
        const blocks = files.map((_, i) => !!i && !!packed[i]?.length)
        for (const port of readers) port.postMessage({ blocks })
      },
      () => {},
    )
    return
  }
  if ('place' in data) return void goTo(data.place, data.of, data.later, data.rough)
  if ('stands' in data) {
    // What the first view did not ask for need not be held.
    for (const port of readers) port.postMessage({ late: true } satisfies Order)
    return
  }
  if ('leap' in data) return leap()
  if ('port' in data) return letIn(line, data.port)
  // While nobody looks at the page, what nobody asked for waits.
  if ('pause' in data) return line.floor(data.pause ? 2 * likely : 0)
  if ('outlines' in data) return void outline(data.outlines)
  if ('leave' in data) {
    // What has come whole is still taken up from here.
    if (goal?.whole) return
    goal?.stop.abort()
    goal = undefined
    return
  }
  if ('first' in data) {
    halves = begun(data.first)
    const { all, late, room } = halves
    for (const start of late) missing.add(start)
    begin(all)
    const copy = all.slice()
    return post({ opened: copy, late, room }, [copy.buffer])
  }
  if ('half' in data) return void fillGaps(data.half)
  if ('near' in data) return void near(data.near)
  if ('ahead' in data) return void ahead(data.ahead, data.whole).catch(() => {})
  if ('known' in data) return void readEarly(data.known).catch(() => {})
  const { id, by } = data
  if ('step' in data || 'cut' in data) {
    const { shape, where } = data
    if (where) places.set(shape, where)
    const one: Asked = { shape, step: 'step' in data ? data.step : undefined, by, blocks: [] }
    asked.set(id, one)
    const fails = () => {
      if (asked.get(id) === one) post({ id })
      gone(id)
    }
    if ('step' in data) return void want(id, one, data.step).then(() => gone(id), fails)
    const { cut } = data
    const read = () => {
      if (asked.get(id) !== one) return
      one.reads = true
      void bring(id, shape, cut).finally(() => gone(id))
    }
    if (cut.of) read()
    else void Promise.resolve(outlines?.part(cut.part)).then(read, read)
    return
  }
  const one = asked.get(id)
  if (!one) return
  if (by > 0) return rank(id, one, by)
  // What is being read comes all the same.
  if (one.reads) return
  gone(id)
  post({ id, dropped: true })
}
const places = new Map<number, Where>()
const needing = new Map<Need, number>()
/** Has steps read before the page asks for them, which it does only once the scene stands. */
async function readEarly(steps: Steps) {
  const shares: [where: Where, steps: number[]][][] = readers.map(() => [])
  const all = (await library!).all().flatMap((where): (typeof shares)[number] => {
    const some = steps.get(where[0])
    return some?.length ? [[where, some]] : []
  })
  for (const [where, some] of all) shares[share.give(where, some.length)].push([where, some])
  for (const [where, some] of all) share.done(where, some.length)
  shares.forEach((early, i) => early.length && readers[i].postMessage({ early } satisfies Order))
}
const bring = (id: number, shape: number, what: number | Cut) =>
  new Promise<void>((done) => {
    under.set(id, done)
    void library!.then(
      () => {
        const where = places.get(shape)!
        const reader = readers[share.give(where)]
        under.set(id, () => {
          share.done(where)
          done()
        })
        const one = { read: id, where }
        reader.postMessage(
          (typeof what === 'number' ? { ...one, step: what } : { ...one, cut: what }) satisfies Order,
        )
      },
      () => {
        under.delete(id)
        post({ id })
        done()
      },
    )
  })

// TRIAL, never to ship: what hangs, for whoever asks from outside.

;(globalThis as unknown as { lineTells: unknown }).lineTells = () => ({
  line: line.told?.(),
  asked: [...asked].map(([id, { shape, step, by, blocks: mine, reads }]) => ({
    id,
    shape,
    step,
    by,
    reads: !!reads,
    under: under.has(id),
    blocks: mine.map(({ name, there, wanted, by: all }) => ({
      name,
      there: !!there,
      wanted: !!wanted,
      by: Math.max(0, ...all.values()),
    })),
  })),
  needing: [...needing].map(([need, at]) => ({ ...need, where: undefined, head: 'head' in need, at })),
  missing: missing.size,
  goal: goal && { of: goal.of, whole: goal.whole, less: goal.less },
})
