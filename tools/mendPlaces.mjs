// Adds to the lists of places (tools/places) the shapes that they lack, from newer lists: those that
// changed since the lists were made, or are new. All else stays as it is. New lists for everything
// make files twice as large, and jumps were slower with them (docs/loading.md).
//   node tools/mendPlaces.mjs <newer steps.json.gz> [--most=3] [--start=<first file of the library>]
// `most` is how many MB a place may get more. What is missed most there comes first.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import { standing } from '../src/marquetry/drawn.ts'
import { readPieces, ready } from '../src/marquetry/file.ts'
import { openLibrary } from '../src/marquetry/library.ts'
import { muchOf, runsOf, stepsIn, toldMuch } from '../src/marquetry/places.ts'
import { alike } from './alike.mjs'
import { bytesOf } from './drawnFile.mjs'

// As much missed as what is just in the first picture of a place (`rough` in drawnFile.mjs), and
// well above, as a full one takes only what is missed more.
const inFirst = 12

/**
 * `old` and `newer` are lists as in tools/places/steps.json.gz. A place of `newer` counts for the one
 * of `old` that is the same place. `looks` (tools/places/looks.json.gz) has the shapes that show
 * something else at their coarsest, though they are off by little.
 */
export function mend(library, old, newer, most = 3e6, looks = { marks: [], metres: [] }) {
  const where = alike(library)
  const at = (marks) => marks.map((mark) => where(mark)?.[0])
  const known = at(old.marks),
    found = at(newer.marks)
  const listed = new Set(known)
  const finer = new Map(looks.marks.map((mark, i) => [where(mark)?.[0], looks.metres[i]]))
  const marks = [...old.marks],
    added = new Map()
  const heads = new Map()
  const headOf = (i) => {
    let head = heads.get(i)
    if (!head) {
      const pieces = readPieces(library.at(where(newer.marks[i])).head)
      const cost = pieces.begin.slice(1).reduce((all, end, s) => {
        let sum = 0
        for (let k = pieces.begin[s]; k < end; k++) sum += bytesOf(pieces, k)
        return [...all, sum]
      }, [])
      heads.set(i, (head = { pieces, cost }))
    }
    return head
  }
  const told = { shapes: 0, steps: 0, bytes: [], level: [] }
  const places = old.places.map((place) => {
    const other = newer.places.find(({ at }) => at.every((v, i) => Math.abs(v - place.at[i]) < 0.02))
    const lacks = (other?.steps ?? []).filter(([i]) => found[i] !== undefined && !listed.has(found[i]))
    const wanted = lacks
      .flatMap(([i, runs, much]) => {
        const by = much ? muchOf(much) : []
        const { pieces, cost } = headOf(i)
        const least = finer.get(found[i]) ?? Infinity
        return stepsIn(runs).flatMap((s, k) => {
          if (s >= cost.length) return []
          const first = pieces.steps[5 * s + 4] >= least ? inFirst : 0
          return [{ i, s, by: Math.max(by[k] ?? 1, first) }]
        })
      })
      .sort((a, b) => b.by - a.by)
    const got = new Map()
    let bytes = 0,
      level = 0
    for (const { i, s, by } of wanted) {
      const have = got.get(i) ?? new Map()
      if (have.has(s)) continue
      const { pieces, cost } = headOf(i)
      // A step is written against the simpler ones that it stands on.
      const more = standing(pieces, [s]).filter((one) => !have.has(one))
      const size = more.reduce((sum, one) => sum + cost[one], 0)
      if (bytes + size > most) {
        level = Math.max(level, by)
        continue
      }
      bytes += size
      for (const one of more) have.set(one, by)
      got.set(i, have)
    }
    told.bytes.push(bytes)
    told.level.push(level)
    told.shapes += got.size
    const steps = [...got].map(([i, have]) => {
      if (!added.has(i)) added.set(i, marks.push(newer.marks[i]) - 1)
      const all = [...have].sort(([a], [b]) => a - b)
      told.steps += all.length
      return [added.get(i), runsOf(all.map(([s]) => s)), toldMuch(all.map(([, by]) => by))]
    })
    return { ...place, steps: [...place.steps, ...steps] }
  })
  return { lists: { marks, places }, told }
}

if (import.meta.main) {
  await ready
  const option = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
  const { folder } = await import('./library.mjs')
  const start =
    option('start') ??
    join(
      folder,
      readdirSync(folder)
        .filter((file) => file.endsWith('.bin'))
        .sort()[0],
    )
  const library = await openLibrary(async () => new Uint8Array(gunzipSync(readFileSync(start))))
  const kept = join(import.meta.dirname, 'places/steps.json.gz')
  const read = (file) => JSON.parse(gunzipSync(readFileSync(file)))
  const old = read(kept)
  const looks = read(join(import.meta.dirname, 'places/looks.json.gz'))
  const most = 1e6 * (option('most') ?? 3)
  const { lists, told } = mend(library, old, read(process.argv[2]), most, looks)
  writeFileSync(kept, gzipSync(JSON.stringify(lists), { level: 9 }))
  const middle = (all) => [...all].sort((a, b) => a - b)[all.length >> 1]
  console.log(
    `${lists.marks.length - old.marks.length} shapes more, ${told.steps} steps at ${old.places.length} places, ` +
      `${(middle(told.bytes) / 1e6).toFixed(1)} MB in the middle, ${(Math.max(...told.bytes) / 1e6).toFixed(1)} at most. ` +
      `Left out: up to ${middle(told.level).toFixed(1)} times rougher in the middle. Commit tools/places.`,
  )
}
