// The card needs seconds for the programs of the whole fair, on a computer that has never seen
// them (src/marquetry/ahead.ts), and in the view from the gate many of them put nothing on the
// screen. tools/behind.json names those, the soonest needed first, by marks of all that they
// are made of. So a program that changed has no mark there, and the door waits for it.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { digest, folder, root } from './library.mjs'

/** One way of drawing in a file of shaders, by all that it is made of. */
export const markOf = (way) => digest(JSON.stringify(way)).slice(0, 16)

/** The same ways with those of `behind` at the end, and how many the door waits for. */
export function doorOf({ layouts, ways }, behind) {
  const place = new Map(behind.map((mark, i) => [mark, i]))
  const placed = ways.map((way) => ({ way, at: place.get(markOf(way)) ?? -1 }))
  const last = placed.filter(({ at }) => at >= 0).sort((a, b) => a.at - b.at)
  const first = placed.filter(({ at }) => at < 0)
  return { layouts, ways: [...first, ...last].map(({ way }) => way), door: first.length }
}

/**
 * The marks of those that a page need not wait for, by what a Mac counted (makeBehind.mjs). First
 * what shows once one moves, then what showed only before one could walk, then what never did.
 */
export function behindOf({ ways }, read, count) {
  if (count.length !== ways.length || new Set(count.map((way) => way.number)).size !== ways.length)
    throw Error(`The count has ${count.length} ways of drawing and the file of shaders ${ways.length}`)
  // What has one sample a dot is never left out of a picture, unless it is a joined group, so the
  // page would make it on the spot.
  const waits = ({ vertex, multisample }) =>
    multisample?.count > 1 || read(vertex.module).includes('joinedShift')
  const rank = ({ turn, walk, gate }) => (turn || walk ? 0 : gate ? 1 : 2)
  const behind = count
    .filter(({ number, standing }) => !standing && waits(ways[number]))
    .sort((a, b) => rank(a) - rank(b) || a.number - b.number)
  return {
    marks: behind.map(({ number }) => markOf(ways[number])),
    ms: behind.reduce((sum, { ms }) => sum + ms, 0),
    soon: behind.filter((way) => rank(way) === 0).length,
  }
}

/** Writes the file of shaders once more in that order, and tells where it lies from there. */
export function withDoor(file) {
  const list = join(root, 'tools/behind.json')
  if (!file || !existsSync(list)) return file
  const kept = JSON.parse(readFileSync(join(folder, 'shade', file)))
  if (!kept.ahead) return file
  const ahead = doorOf(kept.ahead, JSON.parse(readFileSync(list)))
  if (ahead.door === ahead.ways.length) return file
  const text = JSON.stringify({ ...kept, ahead })
  const name = `shaders-door-${digest(text).slice(0, 12)}.json`
  mkdirSync(join(folder, 'door'), { recursive: true })
  writeFileSync(join(folder, 'door', name), text)
  console.log(`The door waits for ${ahead.door} of ${ahead.ways.length} ways of drawing`)
  return '../door/' + name
}
