import { reader, readPieces, ready, type Piece, type Pieces } from './file.ts'
import { fetcher, unpackSmall } from './files.ts'
import { readFirst, type Steps } from './first.ts'
import { openLibrary, opened } from './library.ts'
import { packUp, type Parcel } from './packed.ts'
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
/** The pieces of a step, or none if it could not be read or nobody wanted it any more. */
/** What the first view needs, once that is known. */
export type Answer =
  | { id: number; pieces?: Piece[] | Parcel; dropped?: true }
  | { steps: Steps }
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
  if ('ahead' in data) return void ahead(data.ahead).catch(() => {})
  const { id, by } = data
  if ('step' in data) {
    const { shape, where, step } = data
    if (where) places.set(shape, where)
    wanted.add(id, by, () => bring(id, shape, step))
  } else if (wanted.rank(id, by)) post({ id, dropped: true })
}
const places = new Map<number, number[]>()
async function bring(id: number, shape: number, step: number) {
  try {
    const { at } = (await Promise.all([library!, ready]))[0]
    let known = shapes.get(shape)
    if (!known) {
      const { head, source } = at(places.get(shape)!)
      places.delete(shape)
      const told = readPieces(head)
      shapes.set(shape, (known = { told, read: readerOf(told, source) }))
    }
    // What was read stays here, as finer steps are written against it.
    const list = await known.read(step)
    if (packs) {
      const parcel = packUp(list, known.told)
      return post({ id, pieces: parcel }, [parcel.data.buffer, parcel.at.buffer])
    }
    const pieces = list.map(({ corner, rows }): Piece => {
      const buffer = rows.buffer.slice(0)
      return {
        rows: new Uint8Array(buffer, 0, rows.length),
        corner: new Uint16Array(buffer, rows.length, corner.length),
      }
    })
    post(
      { id, pieces },
      pieces.map(({ rows }) => rows.buffer),
    )
  } catch (error) {
    console.warn(`No step ${step} of shape ${shape}: ${error}`)
    post({ id })
  }
}
