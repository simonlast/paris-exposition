import { reader, readPieces, ready, type Piece } from './file.ts'
import { fetcher, unpackSmall } from './files.ts'
import { readFirst } from './first.ts'
import { openLibrary } from './library.ts'
import { openShelf } from './shelf.ts'
import { wishes } from './wishes.ts'

// Fetches files of a library and reads steps from them, so that the page only has to hand
// the vertices on to the card.

/** The first file and the addresses of all, then what to read and what to fetch ahead. */
// With `waits`, a file with what the first view needs comes too, or word that it won't.
export type Ask =
  | { files: string[]; first: Uint8Array<ArrayBuffer>; waits: boolean }
  | { given: Uint8Array<ArrayBuffer> | undefined }
  | { id: number; shape: number; where?: number[]; step: number; by: number }
  | { id: number; by: number }
  | { ahead: number }
/** The pieces of a step, or none if it could not be read or nobody wanted it any more. */
export type Answer = { id: number; pieces?: Piece[]; dropped?: true }

const fetched = fetcher(96)
const store = openShelf('marquetry')
let shelf: Awaited<typeof store>
let files: string[] = []
let library: ReturnType<typeof openLibrary> | undefined
const readerOf = reader(128e6)
const shapes = new Map<number, ReturnType<ReturnType<typeof reader>>>()
const post = (answer: Answer, move: Transferable[] = []) =>
  (self as unknown as Worker).postMessage(answer, move)

// Files hold the rough steps first. Those of the whole scene come while nothing else is asked
// for, so that a visitor who goes far in a moment finds them in the store.
// A step has some ten thousand bytes, so what goes to the network at once is there in a moment.
const wanted = wishes(256)
async function ahead(bytes: number) {
  shelf = await store
  const { stock, stocked } = await library!
  for (let i = 1; i < files.length && bytes > 0; i++) {
    // What a full disk can't take would be fetched for nothing.
    if (shelf && !shelf.open()) return
    const there = await stocked(i)
    bytes -= there
    if (there) continue
    while (wanted.busy()) await new Promise((done) => setTimeout(done, 100))
    const answer = await fetch(files[i], {
      priority: 'low',
      cache: shelf ? 'no-store' : 'default',
    })
    if (!answer.ok) continue
    const packed = new Uint8Array(await answer.arrayBuffer())
    await stock(i, packed)
    bytes -= packed.length
  }
}
let give = (_: Uint8Array<ArrayBuffer> | undefined) => {}
const given = new Promise<Uint8Array<ArrayBuffer> | undefined>((done) => (give = done)).then(
  (bytes) => bytes && readFirst(bytes).blocks,
)
self.onmessage = ({ data }: MessageEvent<Ask>) => {
  if ('files' in data) {
    ;({ files } = data)
    const { first, waits } = data
    library = openLibrary(async (i) => (i ? fetched(files[i]) : first), {
      keep: 128e6,
      // Without a store of its own, or with a full one, the browser's has to do.
      spans: (i, from, to) => fetched(files[i], [from, to], shelf?.open()),
      unpack: unpackSmall,
      given: waits ? given : undefined,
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
  if ('given' in data) return give(data.given)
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
    let read = shapes.get(shape)
    if (!read) {
      const { head, source } = at(places.get(shape)!)
      places.delete(shape)
      shapes.set(shape, (read = readerOf(readPieces(head), source)))
    }
    // What was read stays here, as finer steps are written against it.
    const pieces = (await read(step)).map(({ corner, rows }): Piece => {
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
