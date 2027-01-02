// Writes the first file of the library in two halves (src/marquetry/halves.ts): what the door waits
// for, and the shapes that neither show from the entrance nor stand near it. Which those are is found
// out with the first view (`late` in makeFirst.mjs), and told by the marks of the shapes, so an older
// list only leaves some shapes with the early ones.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import { halved } from '../src/marquetry/halves.ts'
import { openLibrary, opened } from '../src/marquetry/library.ts'

/** The two files, packed, or nothing if no shape can wait. `file` is the first of the library. */
export async function halfFiles(file, late, folder) {
  if (!late.length) return
  const packed = readFileSync(file)
  const sum = createHash('sha256').update(packed).update(JSON.stringify(late)).digest('hex').slice(0, 12)
  const names = ['early', 'late'].map((half) => join(folder, `${half}-${sum}.bin`))
  if (!names.every((name) => existsSync(name))) {
    const all = opened(new Uint8Array(gunzipSync(packed)))
    const library = await openLibrary(async () => all)
    const starts = new Set(late.flatMap((mark) => library.where(mark)?.[0] ?? []))
    if (!starts.size) return
    const halves = halved(all, starts)
    mkdirSync(folder, { recursive: true })
    for (const [i, half] of [halves.early, halves.late].entries())
      writeFileSync(names[i], gzipSync(half, { level: 9 }))
  }
  return names
}
