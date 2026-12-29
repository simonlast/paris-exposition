// The lists of what the view needs at many places: kept in the repository by the marks of the
// shapes (tools/makePlaces.mjs), and handed to the site by where those lie in its own files.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { dirname, join } from 'node:path'
import { Worker } from 'node:worker_threads'
import { gunzipSync, gzipSync } from 'node:zlib'
import { comparisonViews, departure } from '../src/archive/matches.ts'
import { readPieces } from '../src/marquetry/file.ts'
import { openLibrary } from '../src/marquetry/library.ts'
import { alike } from './alike.mjs'
import { form } from './drawnFile.mjs'
import { sharedBy } from '../src/marquetry/larder.ts'
import { muchOf, nearest, stepsIn } from '../src/marquetry/places.ts'

const kept = join(import.meta.dirname, 'places/steps.json.gz')
// Files of places that stand at the shapes' home already, by what they were made from. All of them
// are some 8 GB, so they are made and sent once (tools/sendPlaces.mjs) and not with each release.
const sent = join(import.meta.dirname, 'places/sent.json')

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

/** Which places have the shapes themselves in a file: a photograph by its name, or where one stands. */
const whole = (places) => {
  const { photographs, stands } = JSON.parse(
    readFileSync(join(import.meta.dirname, 'places/whole.json')),
  )
  if (photographs === 'all') return new Set(places)
  const views = comparisonViews.filter(({ id }) => photographs.includes(id))
  const at = [
    ...views.map((one) => departure(one, 1.6).view),
    ...stands.map(([x, y, z, yaw]) => ({ x, y, z, yaw })),
  ]
  return new Set(at.map((view) => nearest(places, view)).filter(Boolean))
}

// Makes the files of places side by side, as each takes seconds.
async function allFiles(jobs, about) {
  const work = async () => {
    const worker = new Worker(new URL('./placeWorker.mjs', import.meta.url), { workerData: about })
    try {
      for (let job = jobs.shift(); job; job = jobs.shift())
        await new Promise((done, failed) => {
          worker.removeAllListeners()
          worker.once('message', done).once('error', failed).postMessage(job)
        })
    } finally {
      await worker.terminate()
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(8, availableParallelism(), jobs.length) }, () => work()),
  )
}

/**
 * Writes a file for each place into `folder`, for the library whose first file is `start`. `files`
 * has the paths of all. Without it no place has its shapes in a file. With `there`, the
 * names of files that need not be made again, all others have one. `held` is what the first view has,
 * as makeFirst.mjs lists it.
 */
export async function placeFiles(start, folder, files, there, held = []) {
  if (!existsSync(kept)) return []
  const library = await openLibrary(async () => new Uint8Array(gunzipSync(start)))
  const { marks, places } = JSON.parse(gunzipSync(readFileSync(kept)))
  // A shape that has changed since is left out. Its steps are others.
  const where = alike(library)
  const own = new Map(library.named().map(([mark, [at]]) => [at, mark]))
  const found = marks.map((listed) => {
    const at = where(listed)
    if (!at) return
    const { head } = library.at(at)
    const most = readPieces(head).begin.length - 1
    const mark = library.where(listed) ? listed : own.get(at[0])
    return { mark, head: at[0], most, sum: createHash('sha256').update(head).digest('hex') }
  })
  const lost = found.filter((one) => !one).length
  if (lost)
    console.log(`places: ${lost} of ${marks.length} shapes have changed. Run tools/makePlaces.mjs`)
  mkdirSync(folder, { recursive: true })
  const listed = places.map(({ at }) => at)
  const chosen = files ? (there ? new Set(listed) : whole(listed)) : new Set()
  const away =
    files && !there && process.env.SHAPES && existsSync(sent) ? JSON.parse(readFileSync(sent)) : {}
  const made = [],
    jobs = [],
    needs = []
  // Those of the build before stay if nothing about them is new, even if other shapes are.
  for (const [i, { at, steps }] of places.entries()) {
    const own = steps.flatMap(([mark, runs, much]) => {
      const one = found[mark]
      return one && runs.at(-2) + runs.at(-1) <= one.most ? [[one, runs, much]] : []
    })
    needs.push(
      own.map(([{ mark }, runs, much]) => [library.where(mark), stepsIn(runs), much && muchOf(much)]),
    )
    const file = join(folder, `${i}.json`)
    writeFileSync(file, JSON.stringify(own.map(([{ head }, runs]) => [head, runs])))
    const one = { at, file }
    const name = createHash('sha256')
      .update(`form ${form}`)
      .update(JSON.stringify(own.map(([{ mark, sum }, ...rest]) => [mark, sum, ...rest])))
      .digest('hex')
      .slice(0, 20)
    one.name = name
    if (away[name]) one.url = `${process.env.SHAPES.replace(/\/+$/, '')}/${away[name]}`
    else if (chosen.has(at) && !there?.includes(name)) {
      one.steps = join(folder, `${name}.bin`)
      const steps = own.map(([{ mark }, runs, much]) => [mark, stepsIn(runs), much && muchOf(much)])
      if (!existsSync(one.steps)) jobs.push({ file: one.steps, steps })
    }
    made.push(one)
  }
  // What most of them need comes to every visitor behind the door, but for what the door's view had.
  const before = held.flatMap(([, steps, mark]) => {
    const where = mark && library.where(mark)
    return where ? [[where, steps]] : []
  })
  made.stock = join(folder, 'stock.json')
  writeFileSync(made.stock, JSON.stringify(sharedBy(library, needs, before)))
  const now = new Set([made.stock, ...made.flatMap(({ file, steps }) => [file, steps])])
  for (const name of readdirSync(folder)) if (!now.has(join(folder, name))) rmSync(join(folder, name))
  if (jobs.length) await allFiles(jobs, { files })
  return made
}
