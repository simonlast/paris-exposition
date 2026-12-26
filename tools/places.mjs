// The lists of what the view needs at many places: kept in the repository by the marks of the
// shapes (tools/makePlaces.mjs), and handed to the site by where those lie in its own files.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import { comparisonViews, departure } from '../src/archive/matches.ts'
import { readPieces } from '../src/marquetry/file.ts'
import { writeFirst } from '../src/marquetry/first.ts'
import { openLibrary } from '../src/marquetry/library.ts'
import { muchOf, nearest, stepsIn } from '../src/marquetry/places.ts'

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
      steps: steps.flatMap(([where, runs, much]) =>
        at.has(where) ? [[at.get(where), runs, ...(much ? [much] : [])]] : [],
      ),
    })),
  }
  mkdirSync(dirname(kept), { recursive: true })
  const packed = gzipSync(JSON.stringify(told), { level: 9 })
  writeFileSync(kept, packed)
  console.log(
    `${places.length} places, ${used.length} shapes, ${(packed.length / 1e6).toFixed(1)} MB. Commit tools/places.`,
  )
}

// So many bytes of shapes come over a line of 100 Mbit/s in a second.
const aSecond = 12e6
/** Which places have the shapes themselves in a file: a photograph by its name, or where one stands. */
const whole = (places) => {
  const { photographs, stands } = JSON.parse(
    readFileSync(join(import.meta.dirname, 'places/whole.json')),
  )
  const views = comparisonViews.filter(({ id }) => photographs.includes(id))
  const at = [
    ...views.map((one) => departure(one, 1.6).view),
    ...stands.map(([x, y, z, yaw]) => ({ x, y, z, yaw })),
  ]
  return new Set(at.map((view) => nearest(places, view)).filter(Boolean))
}

/**
 * The file of a place, as that of the first view (src/marquetry/first.ts): what is missed most
 * first, and only so much of it. `steps` has for each shape where it lies, which steps it needs, and
 * how much each of them is missed, if a card told that.
 */
async function stepsFile(library, steps) {
  const byHead = new Map(library.all().map((where) => [where[0], where]))
  const cuttings = []
  for (const [head, some, much] of steps) {
    const where = byHead.get(head)
    const { head: numbers, source } = library.at(where)
    const { at, begin, steps: told } = readPieces(numbers)
    // Otherwise by how far off the shape is without a step. The finest one that the view needs is
    // just missed there, so this tells how many times rougher the view is without each of the others.
    const off = (s) => told[5 * s + 4]
    const least = some.reduce((least, s) => Math.min(least, off(s) || Infinity), Infinity)
    for (const [i, step] of some.entries()) {
      const [from, to] = [at[begin[step]], at[begin[step + 1]]]
      // What lies in the first file comes with that.
      if (from === to || !library.blocksOf(where, from, to).length) continue
      const by = much ? much[i] : off(step) / least
      cuttings.push({ where: head, step, much: by, bytes: await source(from, to) })
    }
  }
  cuttings.sort((a, b) => b.much - a.much || a.step - b.step)
  const pack = (bytes) => gzipSync(bytes, { level: 9 })
  return writeFirst(new Map(steps.map(([head, some]) => [head, some])), cuttings, pack, 2 ** 15, aSecond)
}

/**
 * Writes a file for each place into `folder`, for the library whose first file is `start`. `packed`
 * reads the others. Without it no place has its shapes in a file.
 */
export async function placeFiles(start, folder, packed) {
  rmSync(folder, { recursive: true, force: true })
  if (!existsSync(kept)) return []
  const library = await openLibrary(
    async (i) => new Uint8Array(gunzipSync(i ? packed(i) : start)),
    packed && {
      spans: async (i, from, to) => new Uint8Array(packed(i).subarray(from, to)),
      unpack: async (bytes) => new Uint8Array(gunzipSync(bytes)),
    },
  )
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
  const listed = places.map(({ at }) => at)
  const chosen = packed ? whole(listed) : new Set()
  const made = []
  for (const [i, { at, steps }] of places.entries()) {
    const own = steps.flatMap(([mark, runs, much]) => {
      const one = found[mark]
      return one && runs.at(-2) + runs.at(-1) <= one.most ? [[one.head, runs, much]] : []
    })
    const file = join(folder, `${i}.json`)
    writeFileSync(file, JSON.stringify(own.map(([head, runs]) => [head, runs])))
    const one = { at, file }
    if (chosen.has(at)) {
      one.steps = join(folder, `${i}.bin`)
      writeFileSync(
        one.steps,
        await stepsFile(
          library,
          own.map(([head, runs, much]) => [head, stepsIn(runs), much && muchOf(much)]),
        ),
      )
    }
    made.push(one)
  }
  return made
}
