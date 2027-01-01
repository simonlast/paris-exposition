import { firstOf, firstRound, readDrawn, type ComingDrawn, type Cut } from './drawn.ts'
import { readPieces, type Piece } from './file.ts'
import { fetcher, unpackSmall } from './files.ts'
import type { Known, Steps } from './first.ts'
import { begun } from './halves.ts'
import { openLibrary } from './library.ts'
import type { Parcel } from './packed.ts'
import { nearby, type Part } from './nearby.ts'
import { openShelf } from './shelf.ts'
import { sharer, type Need, type Order, type Where } from './steps.ts'
import { atOnce, fetchHead, inTwo, lasting, thenInTwo, wholeFile } from './wholeFile.ts'
import { foremost, wishes } from './wishes.ts'

// Fetches files of a library and says which steps are read first. Others read them (steps.ts)
// and give them to the page, which only has to hand the vertices on to the card.

/**
 * The addresses of all files. Then the first file, what to read, what to fetch ahead, and what a
 * view is known to need.
 */
export type Ask =
  | { files: string[]; readers: MessagePort[] }
  | { first: Uint8Array<ArrayBuffer> }
  /** The other half of it, if it was only one (halves.ts). */
  | { half: Uint8Array<ArrayBuffer> }
  | { id: number; shape: number; where?: number[]; step: number; by: number }
  /** The same for pieces from the file of a place. */
  | { id: number; shape: number; where?: number[]; cut: Cut; by: number }
  | { id: number; by: number }
  | { ahead: number }
  /** Whether what nobody asked for waits, as nobody looks at the page. */
  | { pause: boolean }
  /** Whether what is asked for from now on has the line for itself (`fetcher`). */
  | { alone: boolean }
  /** Places that somebody may go to next. */
  | { near: string[] }
  /** Somebody goes to a place that has a file (drawn.ts). They are numbered from 1. */
  | { place: string; of: number; later?: boolean; rough?: boolean }
  /**
   * A file like those has the outlines of the whole scene, and goes by the number 0. What is furthest
   * off without comes at once, the rest with `true`.
   */
  | { outlines: string | true }
  /** The end of that file: finer steps of what has its outline and still looks like something else. */
  | { looks: true }
  /** What comes next is wanted before all else (`foremost`). */
  | { rush: true }
  | { leave: true }
  /** The rest of such a file may come, whose first complete picture was all that was wanted. */
  | { rest: true }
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
  /** The same without gaps. */
  | { filled: Uint8Array<ArrayBuffer> }

const fetched = fetcher(96)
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
  if ('block' in need) {
    around?.touch(need.file)
    // It may be on the line for somebody who has to wait now.
    if (held) fetched.wake(files[need.file], startOf(all, need.file, need.block))
  }
  if ('broken' in need) return all.broken(...need.broken)
  try {
    const bytes =
      'head' in need
        ? new Uint8Array((await headOf(need.head)).buffer)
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
// While nobody looks at the page, what ends as soon as somebody does again.
let paused: Promise<void> | undefined,
  goOn = () => {}
function pause(on: boolean) {
  goOn()
  paused = on ? new Promise((done) => (goOn = done)) : undefined
}
// While a new place has the line for itself, what ends with that.
let held: Promise<void> | undefined,
  letGo = () => {}
function alone(on: boolean) {
  if (!on) {
    letGo()
    held = undefined
  } else held ??= new Promise((done) => (letGo = done))
  begins.clear()
  fetched.alone(on)
  if (on) wanted.makeWay()
}
// Where the blocks of a file begin.
const starts = new Map<number, number[]>()
type Library = Awaited<ReturnType<typeof openLibrary>>
function startOf({ packed }: Library, file: number, block: number) {
  let all = starts.get(file)
  if (!all) {
    let sum = 0
    starts.set(file, (all = packed[file].map((long) => (sum += long) - long)))
  }
  return all[block]
}
// Where the steps of a shape begin, for as long as somebody has the line for themselves.
const begins = new Map<number, Pick<ReturnType<typeof readPieces>, 'at' | 'begin'>>()
/** Has what a step needs go on, if somebody who has to wait now asked for it before. */
async function wake(shape: number, step: number) {
  const all = await library!
  const where = places.get(shape)!
  let told = begins.get(shape)
  if (!told) begins.set(shape, (told = readPieces(await headOf(where))))
  const { at, begin } = told
  for (const [file, block] of all.blocksOf(where, at[begin[step]], at[begin[step + 1]]))
    fetched.wake(files[file], startOf(all, file, block))
}
/** What nobody asked for asks again after this whether it may come. */
const aMoment = () => held ?? paused ?? new Promise<void>((done) => setTimeout(done, 20))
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
      while (held || paused || onLine || likely.length) await aMoment()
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
// The files of places that somebody may go to next.
let likely: string[] = [],
  fetching = false
// The first complete picture of nine places in ten is in so many bytes.
const picture = 8 << 20
/** Puts their first pictures on the shelf, a part at a time, so that whoever goes there waits for none. */
async function bringLikely() {
  if (fetching) return
  fetching = true
  const kept = await store
  while (likely.length) {
    if (!kept) likely = []
    else if (held || paused || onLine) await aMoment()
    else {
      const file = likely[0]
      const more = await fetchHead(file, kept, picture, { priority: 'low' }).catch(() => false)
      // Another list may have come meanwhile.
      if (!more) likely = likely.filter((one) => one !== file)
    }
  }
  fetching = false
}
let begin = (_: Uint8Array<ArrayBuffer>) => {}
let halves: ReturnType<typeof begun> | undefined
const first = new Promise<Uint8Array<ArrayBuffer>>((done) => (begin = done))
// The file of the place somebody goes to. Only the last one counts.
let goal: { of: number; coming?: ComingDrawn; whole?: boolean; stop: AbortController } | undefined
let release = () => {}
const released = new Promise<void>((done) => (release = done))
/** Has it read as it comes, or with `later` only its first complete picture until `released`. Nothing that nobody asked for is on the line meanwhile. */
async function hurry() {
  if (rush) return
  fetched.rush(true)
  let over = () => {}
  rush = new Promise((done) => (over = done))
  const began = performance.now()
  // Should one of them need what waits itself, all goes on once nothing comes any more.
  for (let idle = 0; idle < 5 && performance.now() - began < 3000;) {
    await new Promise((done) => setTimeout(done, 20))
    if (!pressing.size && performance.now() - began > 200) break
    idle = fetched.rushing() || !pressing.size ? 0 : idle + 1
  }
  rush = undefined
  fetched.rush(false)
  over()
}
let rush: Promise<void> | undefined
// Steps that have not been read yet, and those of them that all else waits for.
const asked = new Map<number, [shape: number, step: number]>()
const pressing = new Set<number>()
/** Has a step come before all else, also if what it needs is on the line already or waits there. */
async function press(id: number) {
  if (!asked.has(id) || pressing.has(id)) return
  pressing.add(id)
  const [shape, step] = asked.get(id)!
  const all = await library!
  const where = places.get(shape)!
  const { at, begin, step: takes } = readPieces(await headOf(where))
  const stepAt = (i: number) => begin.findIndex((_, s) => i < begin[s + 1])
  // It is written against the simpler steps, which the reader may not have any more.
  const needed = new Set([step])
  for (const s of needed)
    takes.forEach((by, i) => {
      const under = by === s ? stepAt(i) : -1
      if (under >= 0 && i >= begin[under]) needed.add(under)
    })
  for (const s of needed)
    for (const [file, block] of all.blocksOf(where, at[begin[s]], at[begin[s + 1]]))
      fetched.wake(files[file], startOf(all, file, block))
}
// What gives all shapes their outline.
let outlines: ComingDrawn | undefined
let restOfThem = () => {}
let looks = () => {}
// Whoever writes the file puts what is plainly wrong without first: 6 MB, in a scene of 6,000
// shapes.
const plainest = 6 * 2 ** 20
// Last in it is what keeps a bamboo from looking like a star. One walks before one sees that.
const withoutLooks = 14.5 * 2 ** 20
// Whoever leaps from the door lands beside such plants. Some hundred single steps share the line then,
// so the end of the file took 18 s where alone it takes half a second. While it comes only a few go
// beside it, for so many milliseconds at the most: a slow line has to serve those who walk.
const beside = 6,
  briefly = 3000
const inFront: typeof fetch = (url, init = {}) => {
  const from = Number(/\d+/.exec(new Headers(init.headers).get('Range') ?? '')?.[0] ?? 0)
  if (from < withoutLooks) return fetch(url, init)
  fetched.atATime(beside)
  setTimeout(() => fetched.atATime(Infinity), briefly)
  return fetch(url, { ...init, priority: 'high' })
}
async function outline(file: string) {
  onLine++
  try {
    const rest = new Promise<void>((done) => (restOfThem = done))
    const walks = new Promise<void>((done) => (looks = done))
    const line = await wholeFile(
      file,
      await store,
      { priority: 'low' },
      inTwo(
        plainest,
        rest,
        thenInTwo(
          withoutLooks,
          walks,
          lasting(inFront, undefined, () => held),
        ),
      ),
    )
    outlines = await readDrawn(line, (await library!).where, unpackSmall)
    post({ steps: new Map(), drawn: outlines.drawn, of: 0 })
    await outlines.whole
  } catch (error) {
    if (!outlines) post({ steps: new Map(), of: 0 })
    console.warn(`No file of outlines: ${error}`)
  } finally {
    fetched.atATime(Infinity)
    onLine--
  }
}
async function goTo(place: string, of: number, later = false, rough = false) {
  goal?.stop.abort()
  const mine = (goal = { of, stop: new AbortController() } as NonNullable<typeof goal>)
  onLine++
  try {
    const { signal } = mine.stop
    await rush
    const line = later || rough ? inTwo(picture, released, lasting()) : lasting()
    const file = atOnce(await wholeFile(place, await store, { signal, priority: 'high' }, line))
    const { where } = await library!
    const all = await readDrawn(file, where, unpackSmall)
    if (goal !== mine) return
    mine.coming = all
    const last = firstRound(all.drawn)
    const ends = rough && last >= 0
    post({ steps: new Map(), drawn: ends ? firstOf(all.drawn) : all.drawn, of })
    if (last < 0 || all.ends(last) > picture) release()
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
    onLine--
    post({ there: of })
  }
}
self.onmessage = ({ data }: MessageEvent<Ask>) => {
  if ('files' in data) {
    ;({ files, readers } = data)
    for (const port of readers) port.onmessage = ({ data }: MessageEvent<Need>) => void serve(port, data)
    share = sharer(readers.length)
    library = openLibrary((i) => (i ? fetched(files[i]) : first), {
      // Blocks stay as they are packed, for two readers that need the same one, and for whoever
      // comes back: a place has some 60 MB, and to read those from the disk took longer than all else.
      keep: 128e6,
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
      ({ packed }) => {
        const blocks = files.map((_, i) => !!i && !!packed[i]?.length)
        for (const port of readers) port.postMessage({ blocks })
      },
      () => {},
    )
    return
  }
  if ('place' in data) return void goTo(data.place, data.of, data.later, data.rough)
  if ('looks' in data) return looks()
  if ('alone' in data) return alone(data.alone)
  if ('pause' in data) return pause(data.pause)
  if ('outlines' in data) return void (data.outlines === true ? restOfThem() : outline(data.outlines))
  if ('rest' in data) return release()
  if ('rush' in data) return void hurry()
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
  if ('half' in data) {
    // The library reads the same bytes, so nobody else has to be told.
    halves!.fill(data.half)
    missing.clear()
    noGaps()
    const copy = halves!.all.slice()
    halves = undefined
    return post({ filled: copy }, [copy.buffer])
  }
  if ('near' in data) {
    likely = data.near
    return void bringLikely()
  }
  if ('ahead' in data) {
    // The first view is there. What it did not ask for need not be held.
    for (const port of readers) port.postMessage({ late: true } satisfies Order)
    return void ahead(data.ahead).catch(() => {})
  }
  if ('known' in data) return void readEarly(data.known).catch(() => {})
  const { id, by } = data
  if ('step' in data || 'cut' in data) {
    const { shape, where } = data
    if (where) places.set(shape, where)
    if ('step' in data) asked.set(id, [shape, data.step])
    const add = () =>
      wanted.add(id, by, () =>
        bring(id, shape, 'cut' in data ? data.cut : data.step).finally(() => gone(id)),
      )
    // There are more outlines than may be under way, so they take their turn once they are here.
    if ('cut' in data && !data.cut.of) void outlines?.part(data.cut.part)?.then(add)
    else add()
  } else if (wanted.rank(id, by)) {
    gone(id)
    post({ id, dropped: true })
  }
  if (held && by > 0 && fetched.waits()) {
    const one = asked.get(id)
    if (one) void wake(...one).catch(() => {})
  }
  if (by >= foremost) void press(id).catch(() => {})
}
const places = new Map<number, Where>()
function gone(id: number) {
  asked.delete(id)
  pressing.delete(id)
}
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
