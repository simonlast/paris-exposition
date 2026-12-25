import { reader, readPieces, ready, type Piece, type Pieces } from './file.ts'
import { fetcher, unpackSmall } from './files.ts'
import { readFirst, type Steps } from './first.ts'
import { openLibrary, opened } from './library.ts'
import { packUp, type Parcel } from './packed.ts'
import { mixesHere, type Mixes } from './mixes.ts'
import type { Flats, Places, Sampled } from './samples.ts'
import type { Layout } from './sheet.ts'
import { openShelf } from './shelf.ts'
import { wishes } from './wishes.ts'

// Fetches files of a library and reads steps from them, so that the page only has to hand
// the vertices on to the card.

/**
 * The addresses of all files and of one with what the first view needs (first.ts), if there is
 * one. Then the first file, what to read and what to fetch ahead.
 */
export type Ask =
  | { files: string[]; view?: string; packs?: boolean }
  | { first: Uint8Array<ArrayBuffer> }
  | { id: number; shape: number; where?: number[]; step: number; by: number }
  | { id: number; by: number }
  | { ahead: number }
  /** What the corners of a shape mix (mixes.ts): what there is to know of it, or a question. */
  | { shape: number; where?: number[]; sampled: Sampled; layout: Pick<Layout, 'fields'> }
  | { shape: number; learn: Places; name: string }
  | { shape: number; forget: string }
  | { shape: number; face: Flats }
  | { shape: number; again: number[] }
  | { shape: number; over: number }
/** The pieces of a step, or none if it could not be read or nobody wanted it any more. */
/** What the first view needs, once that is known. */
export type Answer =
  | { id: number; pieces?: Piece[] | Parcel; dropped?: true }
  | { steps: Steps }
  | { shape: number; step: number; mix: Uint32Array }
  | { over: number }
  /** The first file as the page can read it at once. */
  | { opened: Uint8Array<ArrayBuffer> }

const fetched = fetcher(96)
const store = openShelf('marquetry')
let shelf: Awaited<typeof store>
let files: string[] = []
// Whether the card lays out packed pieces.
let packs = false
let library: ReturnType<typeof openLibrary> | undefined
const readerOf = reader(128e6)
type Shape = { told: Pieces; read: ReturnType<ReturnType<typeof reader>> }
// By where they lie, as two shapes on the page may be the same one here.
const shapes = new Map<number, Shape>()
const post = (answer: Answer, move: Transferable[] = []) =>
  (self as unknown as Worker).postMessage(answer, move)

// Files hold the rough steps first. Those of the whole scene come while nothing else is asked
// for, so that a visitor who goes far in a moment finds them in the store.
// A step has some ten thousand bytes, so what goes to the network at once is there in a moment.
const wanted = wishes(256)
// Several at a time, or most of it would be waiting for answers.
async function ahead(bytes: number) {
  shelf = await store
  const { stock, stocked } = await library!
  let next = 1
  const some = async () => {
    // What a full disk can't take would be fetched for nothing.
    while (next < files.length && bytes > 0 && (!shelf || shelf.open())) {
      const i = next++
      const there = await stocked(i)
      bytes -= there
      if (there) continue
      while (wanted.busy()) await new Promise((done) => setTimeout(done, 100))
      try {
        const answer = await fetch(files[i], {
          priority: 'low',
          cache: shelf ? 'no-store' : 'default',
        })
        if (!answer.ok) continue
        const packed = new Uint8Array(await answer.arrayBuffer())
        bytes -= packed.length
        await stock(i, packed)
      } catch {
        // It is asked for again once somebody needs it, and the line may be back by then.
        await new Promise((done) => setTimeout(done, 1000))
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, some))
}
let begin = (_: Uint8Array<ArrayBuffer>) => {}
const first = new Promise<Uint8Array<ArrayBuffer>>((done) => (begin = done))
async function look(view: string) {
  const { ok, status, body } = await fetch(view)
  if (!ok || !body) throw Error(`${status} for ${view}`)
  const coming = await readFirst(body)
  post({ steps: coming.steps })
  void readEarly(coming.steps).catch(() => {})
  return coming
}
self.onmessage = ({ data }: MessageEvent<Ask>) => {
  if ('files' in data) {
    ;({ files, packs = false } = data)
    const { view } = data
    library = openLibrary((i) => (i ? fetched(files[i]) : first), {
      keep: 128e6,
      // Without a store of its own, or with a full one, the browser's has to do.
      spans: (i, from, to) => fetched(files[i], [from, to], shelf?.open()),
      unpack: unpackSmall,
      // Without it, what is needed is fetched block by block.
      given: view
        ? look(view).catch((error) => void console.warn(`No list of the first view: ${error}`))
        : undefined,
      kept: store.then(
        (all) =>
          (shelf = all) && {
            has: (file, block, size) => all.has(`${files[file]} ${block}`, size),
            get: (file, block, size) => all.get(`${files[file]} ${block}`, size),
            put: (file, block, packed) => all.put(`${files[file]} ${block}`, packed),
          },
      ),
    })
    return
  }
  if ('first' in data) {
    const all = opened(data.first)
    begin(all)
    const copy = all.slice()
    return post({ opened: copy }, [copy.buffer])
  }
  if ('ahead' in data) {
    // The first view is there. What it did not ask for need not be held.
    early.clear()
    return void ahead(data.ahead).catch(() => {})
  }
  if ('shape' in data && !('id' in data)) return void mixing(data)
  const { id, by } = data
  if ('step' in data) {
    const { shape, where, step } = data
    if (where) places.set(shape, where)
    wanted.add(id, by, () => bring(id, shape, step))
  } else if (wanted.rank(id, by)) post({ id, dropped: true })
}
const places = new Map<number, number[]>()
type Read = { pieces: Piece[] | Parcel; move: Transferable[] }
async function knownAt(where: number[]) {
  const { at } = (await Promise.all([library!, ready]))[0]
  let known = shapes.get(where[0])
  if (!known) {
    const { head, source } = at(where)
    const told = readPieces(head)
    shapes.set(where[0], (known = { told, read: readerOf(told, source) }))
  }
  return known
}
const mixers = new Map<number, Promise<Required<Mixes>>>()
type Mixing = Extract<Ask, { shape: number }>
async function mixing(ask: Exclude<Mixing, { id: number }>) {
  const { shape } = ask
  if ('sampled' in ask) {
    const { where, sampled, layout } = ask
    if (where) places.set(shape, where)
    const known = knownAt(places.get(shape)!)
    mixers.set(
      shape,
      known.then(({ told, read }) => mixesHere(sampled, layout, told, read)),
    )
    return
  }
  const mixes = await mixers.get(shape)!
  if ('learn' in ask) mixes.learn(ask.learn, ask.name)
  else if ('forget' in ask) mixes.forget(ask.forget)
  else if ('face' in ask) mixes.face(ask.face)
  else if ('over' in ask) mixes.over(() => post({ over: ask.over }))
  else mixes.again(ask.again, (step, mix) => post({ shape, step, mix }, [mix.buffer]))
}
async function stepOf(where: number[], step: number, mixes?: Required<Mixes>): Promise<Read> {
  const known = await knownAt(where)
  // What was read stays here, as finer steps are written against it.
  let list = await known.read(step)
  if (mixes) list = list.map((one) => ({ ...one, mix: mixes.now(one.rows, known.told.stride) }))
  if (packs) {
    const parcel = packUp(list, known.told)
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
async function readEarly(steps: Steps) {
  const whereOf = new Map((await library!).all().map((where) => [where[0], where]))
  const list = [...steps].flatMap(([place, some]) => {
    const where = whereOf.get(place)
    return where ? some.map((step) => ({ where, step, name: `${place} ${step}` })) : []
  })
  for (const { name } of list) early.set(name, undefined)
  let since = performance.now()
  const some = async () => {
    for (let one = list.shift(); one; one = list.shift()) {
      const { where, step, name } = one
      // Somebody asked for it meanwhile.
      if (!early.has(name)) continue
      const read = stepOf(where, step)
      early.set(name, read)
      await read.catch(() => early.delete(name))
      if (performance.now() - since < 10) continue
      // Let the page's own wishes in.
      await new Promise((done) => setTimeout(done))
      since = performance.now()
    }
  }
  // Several, as some wait for their part of the file.
  await Promise.all(Array.from({ length: 32 }, some))
}
async function bring(id: number, shape: number, step: number) {
  try {
    const where = places.get(shape)!
    const name = `${where[0]} ${step}`
    const mixes = await mixers.get(shape)
    // What was read early knows no samples.
    const read = (!mixes && early.get(name)) || stepOf(where, step, mixes)
    early.delete(name)
    const { pieces, move } = await read
    post({ id, pieces }, move)
  } catch (error) {
    console.warn(`No step ${step} of shape ${shape}: ${error}`)
    post({ id })
  }
}
