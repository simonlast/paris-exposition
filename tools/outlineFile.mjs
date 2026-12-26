// What gives the shapes of the whole fair their outline, in one file (src/marquetry/drawn.ts). Whoever
// jumps somewhere a moment after the door opened would else see houses as a few large triangles.
import { createHash } from 'node:crypto'
import {
  closeSync,
  existsSync,
  openSync,
  readdirSync,
  readSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { basename, join } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import { MeshoptEncoder } from 'meshoptimizer/encoder'
import { drawnOf, standing, writeDrawn } from '../src/marquetry/drawn.ts'
import { reader, readPieces, ready } from '../src/marquetry/file.ts'
import { openLibrary } from '../src/marquetry/library.ts'
import { offWithout } from '../src/marquetry/store.ts'

/** Count this up when the same library gives another file. */
const form = 2
// The lists of what the view needs at many places (tools/places.mjs).
const places = join(import.meta.dirname, 'places/steps.json.gz')
const seen = existsSync(places) ? JSON.parse(gunzipSync(readFileSync(places))).marks : []

/**
 * Whether the page has it before its first view (`plainest` in src/marquetry/library.worker.ts): what
 * is off by 4 m without, and by 1 m where it is seen from close by. A house of one floor is off by 2
 * or 3, and fills the picture of whoever stands before it as well as a palace does.
 */
const plain = ({ by, close }) => by >= 4 || (close && by >= 1)

/** Those that are plainly wrong without come first, by how far they are off. */
export async function outlinesOf(library, marks = seen) {
  await Promise.all([ready, MeshoptEncoder.ready])
  const read = reader()
  const lots = []
  const near = new Set(marks.flatMap((mark) => library.where(mark)?.[0] ?? []))
  for (const [mark, where] of library.named()) {
    const { head, source } = library.at(where)
    const pieces = readPieces(head)
    const some = pieces.begin
      .slice(1)
      .reduce((some, _, s) => (offWithout(pieces, s) ? [...some, s] : some), [])
    if (!some.length) continue
    const steps = standing(pieces, some)
    const drawn = async () => {
      const stepOf = read(pieces, source)
      const all = []
      for (const i of drawnOf(pieces, steps)) {
        const s = pieces.begin.findIndex((_, s) => i < pieces.begin[s + 1])
        all.push((await stepOf(s))[i - pieces.begin[s]])
      }
      return all
    }
    const by = Math.max(...some.map((s) => pieces.steps[5 * s + 4]))
    lots.push({ mark, steps, pieces, drawn, by, close: near.has(where[0]) })
  }
  lots.sort((a, b) => plain(b) - plain(a) || b.by - a.by)
  return writeDrawn(lots, MeshoptEncoder, (bytes) => gzipSync(bytes, { level: 9 }))
}

/** Writes it into `folder` unless it is there. `files` are those of the library. */
export async function outlineFile(files, folder) {
  // Other lists of places put them in another order.
  const order = createHash('sha256').update(JSON.stringify(seen)).digest('hex').slice(0, 8)
  const path = join(folder, `outlines-${form}-${order}-${basename(files[0])}`)
  for (const name of readdirSync(folder))
    if (name.startsWith('outlines-') && join(folder, name) !== path) rmSync(join(folder, name))
  if (existsSync(path)) return path
  const open = files.map((file) => openSync(file))
  const library = await openLibrary(async () => new Uint8Array(gunzipSync(readFileSync(files[0]))), {
    spans: async (i, from, to) => {
      const bytes = new Uint8Array(to - from)
      readSync(open[i], bytes, 0, to - from, from)
      return bytes
    },
    unpack: async (bytes) => new Uint8Array(gunzipSync(bytes)),
  })
  const bytes = await outlinesOf(library)
  for (const file of open) closeSync(file)
  // One that was broken off must not be taken for a whole one.
  writeFileSync(`${path}.part`, bytes)
  renameSync(`${path}.part`, path)
  return path
}
