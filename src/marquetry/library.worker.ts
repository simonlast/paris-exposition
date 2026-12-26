import { readDrawn, type ComingDrawn, type Cut } from './drawn.ts'
import type { Piece } from './file.ts'
import { fetcher, unpackSmall } from './files.ts'
import { readFirst, type Coming, type Known, type Steps } from './first.ts'
import { openLibrary, opened } from './library.ts'
import type { Mixing } from './mixes.ts'
import type { Parcel } from './packed.ts'
import { nearby, type Part } from './nearby.ts'
import { openShelf } from './shelf.ts'
import { sharer, type Need, type Order, type Where } from './steps.ts'
import { wholeFile } from './wholeFile.ts'
import { wishes } from './wishes.ts'

// Fetches files of a library and says which steps are read first. Others read them (steps.ts)
// and give them to the page, which only has to hand the vertices on to the card.

/**
 * The addresses of all files and of one with what the first view needs (first.ts), if there is
 * one. Then the first file, what to read, what to fetch ahead, and what a view is known to need.
 */
export type Ask =
  | { files: string[]; view?: string; readers: MessagePort[] }
  | { first: Uint8Array<ArrayBuffer> }
  | { id: number; shape: number; where?: number[]; step: number; by: number }
  /** The same for pieces from the file of a place. */
  | { id: number; shape: number; where?: number[]; cut: Cut; by: number }
  | { id: number; by: number }
  /** The line is free for the file of the first view. */
  | { look: true }
  | { ahead: number }
  /** Somebody goes to a place that has a file (drawn.ts). They are numbered from 1. */
  | { place: string; of: number }
  | { known: Steps }
  /** What the corners of a shape mix (mixes.ts): what there is to know of it, or a question. */
  | (Mixing & { where?: number[] })
/** The pieces of a step, or none if it could not be read or nobody wanted it any more. */
/** What the first view needs, once that is known. */
export type Answer =
  | { id: number; pieces?: Piece[] | Parcel; dropped?: true }
  | Known
  /** Of the file of the first view all is there that anyone would miss, or it won't come. */
  | { came: true }
  /** The file of the place with that number is there, or won't come. */
  | { there: number }
  /** The first file as the page can read it at once. */
  | { opened: Uint8Array<ArrayBuffer> }
  /** What the vertices of a step mix, piece after piece. */
  | { shape: number; step: number; mix: Uint32Array<ArrayBuffer> }
  /** All steps that were asked for before this question have their mixes. */
  | { over: number }

const fetched = fetcher(96)
const store = openShelf('marquetry')
let shelf: Awaited<typeof store>
let files: string[] = []
let library: ReturnType<typeof openLibrary> | undefined
const post = (answer: Answer, move: Transferable[] = []) =>
  (self as unknown as Worker).postMessage(answer, move)

// Those who read, each with shapes of its own.
let readers: MessagePort[] = []
let readerOf: ReturnType<typeof sharer>
// How many readers have yet to say that they are done, for each question.
const overs = new Map<number, number>()
// Steps that are being read, by their number.
const under = new Map<number, () => void>()
async function serve(port: MessagePort, need: Need) {
  if ('read' in need) {
    under.get(need.read)?.()
    return void under.delete(need.read)
  }
  if ('over' in need) {
    const left = overs.get(need.over)! - 1
    if (left) return void overs.set(need.over, left)
    overs.delete(need.over)
    return post({ over: need.over })
  }
  if ('part' in need) {
    const bytes = await (need.of ? (need.of === goal?.of ? goal.coming : undefined) : coming)?.part(
      need.part,
    )
    return port.postMessage({ got: need.need, bytes })
  }
  const all = await library!
  if ('block' in need) around?.touch(need.file)
  if ('broken' in need) return all.broken(...need.broken)
  try {
    const bytes =
      'head' in need
        ? new Uint8Array(all.at(need.head).head.buffer)
        : 'block' in need
          ? await all.block(need.file, need.block)
          : await all.at(need.where).source(need.from, need.to)
    port.postMessage({ got: need.need, bytes })
  } catch (error) {
    console.warn(`A part of the library did not come: ${error}`)
    port.postMessage({ got: need.need })
  }
}

// A step has some ten thousand bytes, so what goes to the network at once is there in a moment.
const wanted = wishes(256)
let around: ReturnType<typeof nearby> | undefined
// How many parts that somebody waits for are on the line.
let onLine = 0
// Several at a time, or most of it would be waiting for answers.
const hands = 6
// So long may a part take that nobody asked for. Whoever asks for something waits no longer.
const moment = 120
/**
 * Fetches what lies around the visitor and the rough steps of the whole scene while the line is
 * free, so that those who walk on or go far in a moment find them in the store.
 */
async function ahead(bytes: number) {
  shelf = await store
  const { packed } = await library!
  // Without a store of its own the browser's has to do, and that wants whole files.
  const has = (file: number, block: number) =>
    !!shelf?.has(`${files[file]} ${block}`, packed[file][block])
  around = nearby(
    files.map((_, file) => (file && packed[file]) || []),
    has,
    bytes,
  )
  let run = 8
  // The roughest quarter has two thirds of what any view needs, so most go for that at first.
  let quarter = bytes / 4
  const some = async (hand: number) => {
    // What a full disk can't take would be fetched for nothing.
    while (!shelf || shelf.open()) {
      while (onLine) await new Promise((done) => setTimeout(done, 20))
      const near = hand % 3 < (quarter > 0 ? 1 : 2)
      const part = around!.next(shelf ? Math.round(run) : Infinity, near)
      // As the visitor walks on there is more to fetch.
      if (!part) await new Promise((done) => setTimeout(done, 1000))
      else await bringPart(part, near)
    }
  }
  async function bringPart({ file, first, last }: Part, near: boolean) {
    const long = packed[file]
    const from = long.slice(0, first).reduce((a, b) => a + b, 0)
    const to = long.slice(first, last + 1).reduce((a, b) => a + b, from)
    if (!near) quarter -= to - from
    try {
      const answer = await fetch(files[file], {
        ...(shelf && { headers: { Range: `bytes=${from}-${to - 1}` } }),
        priority: 'low',
        cache: shelf ? 'no-store' : 'default',
      })
      if (!answer.ok) return
      // How far away the server is says nothing about the line.
      const began = performance.now()
      const bytes = new Uint8Array(await answer.arrayBuffer())
      if (!shelf) return
      // A server that knows nothing of parts sends the whole file.
      let at = answer.status === 206 ? 0 : from
      if (bytes.length < at + to - from) return
      for (let k = first; k <= last; k++)
        shelf.put(`${files[file]} ${k}`, bytes.subarray(at, (at += long[k])))
      const took = performance.now() - began
      run = Math.min(32, Math.max(2, run * Math.min(2, Math.max(0.5, moment / took))))
    } catch {
      // It is asked for again once somebody needs it, and the line may be back by then.
      await new Promise((done) => setTimeout(done, 1000))
    }
  }
  await Promise.all(Array.from({ length: hands }, (_, i) => some(i)))
}
let begin = (_: Uint8Array<ArrayBuffer>) => {}
const first = new Promise<Uint8Array<ArrayBuffer>>((done) => (begin = done))
let coming: Coming | undefined
// Until it is known what lies in the file of the first view, nothing is read from elsewhere.
let looked: Promise<unknown> | undefined
let go = () => {}
const free = new Promise<void>((done) => (go = done))
// The file of the place somebody goes to. Only the last one counts.
let goal: { of: number; coming?: ComingDrawn; stop: AbortController } | undefined
/** Has it read as it comes. Nothing that nobody asked for is on the line meanwhile. */
async function goTo(place: string, of: number) {
  goal?.stop.abort()
  const mine = (goal = { of, stop: new AbortController() } as NonNullable<typeof goal>)
  onLine++
  try {
    const { signal } = mine.stop
    const file = await wholeFile(place, await store, { signal, priority: 'high' })
    const { where } = await library!
    const all = await readDrawn(file, where, unpackSmall)
    if (goal !== mine) return
    mine.coming = all
    post({ steps: new Map(), drawn: all.drawn, of })
    await all.whole
  } catch (error) {
    // Its shapes come block by block.
    if (goal === mine) console.warn(`No file of a place: ${error}`)
    post({ steps: new Map(), of })
  } finally {
    onLine--
    post({ there: of })
  }
}
// What is missed most comes first. After so many bytes nothing is missing any more, only less fine.
const plenty = 14e6
/** Ends once so much of a file is there, or the file broke off or ended. */
async function most({ part }: Coming) {
  for (let i = 0, bytes = 0; bytes < plenty; i++) {
    const packed = await part(i)
    if (!packed) return
    bytes += packed.length
  }
}
async function look(view: string) {
  coming = await readFirst(await wholeFile(view, await store))
  const { steps, lies } = coming
  post({ steps, lies })
  for (const port of readers) port.postMessage({ first: { steps, lies } } satisfies Order)
  void readEarly({ steps, lies }).catch(() => {})
  return coming
}
self.onmessage = ({ data }: MessageEvent<Ask>) => {
  if ('files' in data) {
    ;({ files, readers } = data)
    for (const port of readers) port.onmessage = ({ data }: MessageEvent<Need>) => void serve(port, data)
    const { view } = data
    // Without it, what is needed is fetched block by block.
    if (view) {
      looked = free
        .then(() => look(view))
        .catch((error) => console.warn(`No list of the first view: ${error}`))
      void looked.then(() => coming && most(coming)).then(() => post({ came: true }))
    }
    library = openLibrary((i) => (i ? fetched(files[i]) : first), {
      // Blocks stay as they are packed, for two readers that need the same one.
      keep: 48e6,
      // Without a store of its own, or with a full one, the browser's has to do.
      spans: (i, from, to) => {
        onLine++
        return fetched(files[i], [from, to], shelf?.open()).finally(() => onLine--)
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
      ({ packed, at }) => {
        readerOf = sharer(readers.length, (where) => at(where).head)
        const blocks = files.map((_, i) => !!i && !!packed[i]?.length)
        for (const port of readers) port.postMessage({ blocks })
      },
      () => {},
    )
    return
  }
  if ('look' in data) return go()
  if ('place' in data) return void goTo(data.place, data.of)
  if ('first' in data) {
    const all = opened(data.first)
    begin(all)
    const copy = all.slice()
    return post({ opened: copy }, [copy.buffer])
  }
  if ('ahead' in data) {
    // The first view is there. What it did not ask for need not be held. On a slow line somebody
    // may walk before all of its file is there. Then the rest comes first, and nothing twice.
    const { ahead: bytes } = data
    void Promise.resolve(coming?.whole).then(() => {
      coming = undefined
      for (const port of readers) port.postMessage({ late: true } satisfies Order)
      return ahead(bytes).catch(() => {})
    })
    return
  }
  if ('known' in data) return void readEarly({ steps: data.known }).catch(() => {})
  if ('shape' in data && !('id' in data)) return mixing(data)
  const { id, by } = data
  if ('step' in data || 'cut' in data) {
    const { shape, where } = data
    if (where) places.set(shape, where)
    wanted.add(id, by, () => bring(id, shape, 'cut' in data ? data.cut : data.step))
  } else if (wanted.rank(id, by)) post({ id, dropped: true })
}
const places = new Map<number, Where>()
/** Tells the readers of a shape what its corners mix, in the order in which it is said here. */
function mixing({ where, ...ask }: Mixing & { where?: Where }) {
  if (where) places.set(ask.shape, where)
  void library!.then(
    () => {
      const at = places.get(ask.shape)!
      if (!('again' in ask)) {
        const all = readerOf.all(at)
        if ('over' in ask) overs.set(ask.over, all.length)
        for (const i of all) readers[i].postMessage({ ...ask, at } satisfies Order)
        return
      }
      const each: number[][] = readers.map(() => [])
      // A small shape is known to its own reader alone, its simplest step too.
      for (const step of ask.again) each[step < 0 ? readerOf.all(at)[0] : readerOf(at, step)].push(step)
      each.forEach(
        (again, i) => again.length && readers[i].postMessage({ ...ask, again } satisfies Order),
      )
    },
    () => {},
  )
}
/**
 * Has steps read before the page asks for them, which it does only once the scene stands. Those
 * that come first are read first, or all would wait for some at the end of the file.
 */
async function readEarly({ steps, lies }: Known) {
  const shares: [where: Where, steps: number[]][][] = readers.map(() => [])
  const inTurn: [part: number, where: Where, step: number][] = []
  for (const where of (await library!).all()) {
    const some = steps.get(where[0])
    if (!some) continue
    const { part } = lies?.get(where[0]) ?? {}
    if (part) {
      some.forEach((step, i) => inTurn.push([part[i], where, step]))
      continue
    }
    const each: number[][] = readers.map(() => [])
    for (const step of some) each[readerOf(where, step)].push(step)
    each.forEach((steps, i) => steps.length && shares[i].push([where, steps]))
  }
  inTurn.sort(([a], [b]) => a - b)
  for (const [, where, step] of inTurn) shares[readerOf(where, step)].push([where, [step]])
  shares.forEach((early, i) => early.length && readers[i].postMessage({ early } satisfies Order))
}
const bring = (id: number, shape: number, what: number | Cut) =>
  new Promise<void>((done) => {
    under.set(id, done)
    void Promise.all([library!, looked]).then(
      () => {
        const where = places.get(shape)!
        if (typeof what === 'number') {
          const order: Order = { read: id, shape, where, step: what }
          return readers[readerOf(where, what)].postMessage(order)
        }
        // Any of those who know the shape can read it, and what it mixes.
        const some = readerOf.all(where)
        readers[some[id % some.length]].postMessage({
          read: id,
          shape,
          where,
          cut: what,
        } satisfies Order)
      },
      () => {
        under.delete(id)
        post({ id })
        done()
      },
    )
  })
