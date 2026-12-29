// The lists of what the view needs at many places: kept in the repository by the marks of the
// shapes (tools/makePlaces.mjs), and handed to the site by where those lie in its own files.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import { readPieces } from '../src/marquetry/file.ts'
import { openLibrary } from '../src/marquetry/library.ts'
import { alike } from './alike.mjs'
import { muchOf, stepsIn } from '../src/marquetry/places.ts'
import { commonsFiles } from './commons.mjs'

const kept = join(import.meta.dirname, 'places/steps.json.gz')

export function keepPlaces(library, places, beside) {
  const marks = new Map(library.named().map(([mark, where]) => [where[0], mark]))
  const used = [...new Set(places.flatMap(({ steps }) => steps.map(([where]) => where)))]
    .filter((where) => marks.has(where))
    .sort((a, b) => a - b)
  const at = new Map(used.map((where, i) => [where, i]))
  const told = {
    marks: used.map((where) => marks.get(where)),
    places: places.map(({ view: { x, y, z, yaw }, steps }) => ({
      at: [x, y, z, yaw].map((v) => +v.toFixed(2)),
      steps: steps.flatMap(([where, runs, much]) =>
        at.has(where) ? [[at.get(where), runs, ...(much ? [much] : [])]] : [],
      ),
    })),
  }
  if (beside) {
    // Further places beside those of the list, which stay as they are.
    const { marks, places } = JSON.parse(gunzipSync(readFileSync(kept)))
    const now = new Map(marks.map((mark, i) => [mark, i]))
    for (const mark of told.marks) if (!now.has(mark)) now.set(mark, now.size)
    const own = told.places.map(({ at, steps }) => ({
      at,
      steps: steps.map(([i, ...rest]) => [now.get(told.marks[i]), ...rest]),
    }))
    const others = places.filter(({ at }) => !own.some((one) => one.at.join() === at.join()))
    Object.assign(told, { marks: [...now.keys()], places: [...others, ...own] })
  }
  mkdirSync(dirname(kept), { recursive: true })
  const packed = gzipSync(JSON.stringify(told), { level: 9 })
  writeFileSync(kept, packed)
  console.log(
    `${told.places.length} places, ${told.marks.length} shapes, ${(packed.length / 1e6).toFixed(1)} MB. Commit tools/places.`,
  )
}

/**
 * Writes the list of each place into `folder`, for the library whose first file is `start`, and one store
 * of all that they show (commons.mjs). `files` has the paths of the library's.
 */
export async function placeFiles(start, folder, files) {
  if (!existsSync(kept)) return []
  const library = await openLibrary(async () => new Uint8Array(gunzipSync(start)))
  const { marks, places } = JSON.parse(gunzipSync(readFileSync(kept)))
  // A shape that has changed since is left out. Its steps are others.
  const found = marks.map((mark) => {
    const where = library.where(mark)
    if (!where) return
    return { mark, head: where[0], most: readPieces(library.at(where).head).begin.length - 1 }
  })
  const lost = found.filter((one) => !one).length
  if (lost)
    console.log(`places: ${lost} of ${marks.length} shapes have changed. Run tools/makePlaces.mjs`)
  mkdirSync(folder, { recursive: true })
  const made = [],
    all = []
  for (const [i, { at, steps }] of places.entries()) {
    const own = steps.flatMap(([mark, runs, much]) => {
      const one = found[mark]
      return one && runs.at(-2) + runs.at(-1) <= one.most ? [[one, runs, much]] : []
    })
    const file = join(folder, `${i}.json`)
    writeFileSync(file, JSON.stringify(own.map(([{ head }, runs, much]) => [head, runs, much])))
    made.push({ at, file })
    all.push({
      at,
      needs: own.map(([{ mark }, runs, much]) => [mark, stepsIn(runs), much && muchOf(much)]),
    })
  }
  const now = new Set(made.map(({ file }) => file))
  for (const name of readdirSync(folder)) if (!now.has(join(folder, name))) rmSync(join(folder, name))
  made.commons = await commonsFiles(library, all, files, join(folder, '../commons'))
  return made
}
