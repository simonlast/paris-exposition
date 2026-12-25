// The lists of what the view needs at many places: kept in the repository by the marks of the
// shapes (tools/makePlaces.mjs), and handed to the site by where those lie in its own files.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import { readPieces } from '../src/marquetry/file.ts'
import { openLibrary } from '../src/marquetry/library.ts'

const kept = join(import.meta.dirname, 'places/steps.json.gz')

export function keepPlaces(library, places) {
  const marks = new Map(library.named().map(([mark, where]) => [where[0], mark]))
  const used = [...new Set(places.flatMap(({ steps }) => steps.map(([where]) => where)))]
    .filter((where) => marks.has(where))
    .sort((a, b) => a - b)
  const at = new Map(used.map((where, i) => [where, i]))
  const told = {
    marks: used.map((where) => marks.get(where)),
    places: places.map(({ view: { x, y, z, yaw }, steps }) => ({
      at: [x, y, z, yaw].map((v) => +v.toFixed(2)),
      steps: steps.flatMap(([where, runs]) => (at.has(where) ? [[at.get(where), runs]] : [])),
    })),
  }
  mkdirSync(dirname(kept), { recursive: true })
  const packed = gzipSync(JSON.stringify(told), { level: 9 })
  writeFileSync(kept, packed)
  console.log(
    `${places.length} places, ${used.length} shapes, ${(packed.length / 1e6).toFixed(1)} MB. Commit tools/places.`,
  )
}

/** Writes a file for each place into `folder`, for the library whose first file is `start`. */
export async function placeFiles(start, folder) {
  rmSync(folder, { recursive: true, force: true })
  if (!existsSync(kept)) return []
  const library = await openLibrary(async () => new Uint8Array(gunzipSync(start)))
  const { marks, places } = JSON.parse(gunzipSync(readFileSync(kept)))
  // A shape that has changed since is left out. Its steps are others.
  const found = marks.map((mark) => {
    const where = library.where(mark)
    return where && { head: where[0], most: readPieces(library.at(where).head).begin.length - 1 }
  })
  const lost = found.filter((one) => !one).length
  if (lost)
    console.log(`places: ${lost} of ${marks.length} shapes have changed. Run tools/makePlaces.mjs`)
  mkdirSync(folder, { recursive: true })
  return places.map(({ at, steps }, i) => {
    const own = steps.flatMap(([mark, runs]) => {
      const one = found[mark]
      return one && runs.at(-2) + runs.at(-1) <= one.most ? [[one.head, runs]] : []
    })
    const file = join(folder, `${i}.json`)
    writeFileSync(file, JSON.stringify(own))
    return { at, file }
  })
}
