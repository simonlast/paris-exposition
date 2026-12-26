// What gives the shapes of the whole fair their outline, in one file (src/marquetry/drawn.ts). Whoever
// jumps somewhere a moment after the door opened would else see houses as a few large triangles.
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
const form = 1

/** Those that are furthest off without come first. */
export async function outlinesOf(library) {
  await Promise.all([ready, MeshoptEncoder.ready])
  const read = reader()
  const lots = []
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
    lots.push({ mark, steps, pieces, drawn, by: Math.max(...some.map((s) => pieces.steps[5 * s + 4])) })
  }
  lots.sort((a, b) => b.by - a.by)
  return writeDrawn(lots, MeshoptEncoder, (bytes) => gzipSync(bytes, { level: 9 }))
}

/** Writes it into `folder` unless it is there. `files` are those of the library. */
export async function outlineFile(files, folder) {
  const path = join(folder, `outlines-${form}-${basename(files[0])}`)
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
