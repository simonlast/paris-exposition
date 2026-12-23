import { reader, readPieces, ready, type Piece } from './file.ts'
import { openLibrary } from './library.ts'

// Fetches files of a library and reads steps from them, so that the page only has to hand
// the vertices on to the card.

/** The first file and the addresses of all, then what to read and what to fetch ahead. */
export type Ask =
  | { files: string[]; first: Uint8Array<ArrayBuffer> }
  | { id: number; shape: number; where?: number[]; step: number }
  | { ahead: number }
/** The pieces of a step, or none if it could not be read. */
export type Answer = { id: number; pieces?: Piece[] }

async function fetched(url: string) {
  const answer = await fetch(url)
  if (!answer.ok || !answer.body) throw Error(`${answer.status} for ${url}`)
  const plain = answer.body.pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(plain).arrayBuffer())
}
let files: string[] = []
let library: ReturnType<typeof openLibrary> | undefined
const readerOf = reader(128e6)
const shapes = new Map<number, ReturnType<ReturnType<typeof reader>>>()
const post = (answer: Answer, move: Transferable[] = []) =>
  (self as unknown as Worker).postMessage(answer, move)

// Files hold the rough steps first. Those of the whole scene come while nothing else is asked
// for, so that a visitor who goes far in a moment finds them in the store of the browser.
let busy = 0
async function ahead(bytes: number) {
  for (let i = 1; i < files.length && bytes > 0; i++) {
    while (busy) await new Promise((done) => setTimeout(done, 100))
    const answer = await fetch(files[i], { priority: 'low' })
    bytes -= (await answer.arrayBuffer()).byteLength
  }
}
self.onmessage = async ({ data }: MessageEvent<Ask>) => {
  if ('files' in data) {
    ;({ files } = data)
    const { first } = data
    library = openLibrary(async (i) => (i ? fetched(files[i]) : first), { keep: 128e6 })
    return
  }
  if ('ahead' in data) return void ahead(data.ahead).catch(() => {})
  const { id, shape, where, step } = data
  busy++
  try {
    if (where) {
      const { head, source } = (await library!).at(where)
      shapes.set(shape, readerOf(readPieces(head), source))
    }
    // Others may still wait for the library that the first one waits for.
    await Promise.all([library, ready])
    // What was read stays here, as finer steps are written against it.
    const pieces = (await shapes.get(shape)!(step)).map(({ corner, rows }): Piece => {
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
  } catch {
    post({ id })
  } finally {
    busy--
  }
}
