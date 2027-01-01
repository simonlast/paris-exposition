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
import { alike } from './alike.mjs'
import { filled } from './filled.mjs'

/** Count this up when the same library gives another file. */
const form = 6
// The lists of what the view needs at many places (tools/places.mjs).
const places = join(import.meta.dirname, 'places/steps.json.gz')
const seen = existsSync(places) ? JSON.parse(gunzipSync(readFileSync(places))).marks : []
// Shapes that have their outline and still show something else at their coarsest: a palm as a star of
// large leaves, a roof of shingles with holes. By their marks, and down to which error in metres their
// steps come along. Those of `door` stand where a visitor passes first.
// A mark that no longer fits is passed over.
const looks = join(import.meta.dirname, 'places/looks.json.gz')
const early = existsSync(looks)
  ? JSON.parse(gunzipSync(readFileSync(looks)))
  : { marks: [], metres: [], door: [] }

/**
 * Whether the page has it before its first view (`plainest` in src/marquetry/library.worker.ts): what
 * is off by 4 m without, and by 1 m where it is seen from close by. A house of one floor is off by 2
 * or 3, and fills the picture of whoever stands before it as well as a palace does.
 */
const plain = ({ by, close, door }) => door || by >= 4 || (close && by >= 1)

/** Those that are plainly wrong without come first, by how far they are off. */
export async function outlinesOf(library, marks = seen, { metres, door, ...more } = early) {
  await Promise.all([ready, MeshoptEncoder.ready])
  const read = reader()
  const lots = [],
    fills = []
  const where = alike(library)
  const near = new Set(marks.flatMap((mark) => where(mark)?.[0] ?? []))
  // Two marks may tell of one shape.
  const downTo = new Map(),
    first = new Set()
  more.marks.forEach((mark, i) => {
    const at = where(mark)?.[0]
    if (at === undefined) return
    downTo.set(at, Math.min(downTo.get(at) ?? Infinity, metres[i]))
    if (door.includes(i)) first.add(at)
  })
  for (const [mark, where] of library.named()) {
    const { head, source } = library.at(where)
    const pieces = readPieces(head)
    const least = downTo.get(where[0]) ?? Infinity
    const comes = (s) => {
      const error = pieces.steps[5 * s + 4]
      return offWithout(pieces, s) || (error >= least && Number.isFinite(error))
    }
    const some = pieces.begin.slice(1).reduce((some, _, s) => (comes(s) ? [...some, s] : some), [])
    const steps = standing(pieces, some)
    const drawing = (steps, before) => async () => {
      const stepOf = read(pieces, source)
      const all = []
      for (const i of drawnOf(pieces, steps, before)) {
        const s = pieces.begin.findIndex((_, s) => i < pieces.begin[s + 1])
        all.push((await stepOf(s))[i - pieces.begin[s]])
      }
      return all
    }
    const more = await filled(pieces, read(pieces, source), steps)
    if (more) fills.push({ ...more, round: 2, mark, pieces, drawn: drawing(more.steps, steps) })
    if (!some.length) continue
    const drawn = drawing(steps)
    const by = Math.max(...some.map((s) => pieces.steps[5 * s + 4]))
    const door = first.has(where[0])
    // Those that have their outline without wait until the door is open (`withoutLooks` there).
    const last = !door && !some.some((s) => offWithout(pieces, s))
    lots.push({ mark, steps, pieces, drawn, by, close: near.has(where[0]), door, last })
  }
  lots.sort((a, b) => b.door - a.door || a.last - b.last || plain(b) - plain(a) || b.by - a.by)
  // Then what else would show little of itself, and first of that where most is won.
  fills.sort((a, b) => b.wins - a.wins)
  return writeDrawn([...lots, ...fills], MeshoptEncoder, (bytes) => gzipSync(bytes, { level: 9 }))
}

/** Writes it into `folder` unless it is there. `files` are those of the library. */
export async function outlineFile(files, folder) {
  // Other lists of places put them in another order.
  const order = createHash('sha256')
    .update(JSON.stringify([seen, early]))
    .digest('hex')
    .slice(0, 8)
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
