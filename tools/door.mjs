// The card needs seconds for the programs of the whole fair, on a computer that has never seen
// them (src/marquetry/ahead.ts), and in the view from the gate many of them put nothing on the
// screen. A Mac counts them with every build (makeFirst.mjs), and the list names them by marks of
// all that they are made of. So a program that changed has no mark there, and the door waits for it.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { digest, folder } from './library.mjs'
import { keyOf } from './shown.mjs'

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
 * The marks of those that a page need not wait for, by what a Mac counted (shown.mjs): `drawn` is
 * all that it drew with, `ever` what put a dot anywhere, `standing` what did so while one stands at
 * the open door, turns round there and takes the first steps, and `soon` what shows as they rise. That comes
 * first of all behind the door. Then what draws one thing alone, such as the water of a pool: without it whoever leaps
 * there sees a hole, and of a joined group others are there. The short ones come before the long, so that as
 * few as possible are missing at any time. Then what the walk needs, then what is hidden at the gate.
 */
export function behindOf({ ways }, read, { drawn, ever, standing, soon = [] }) {
  const [all, before, there, next] = [drawn, ever, standing, soon].map((keys) => new Set(keys))
  const told = ways.map((way) => ({ way, key: keyOf(way, read) }))
  // With other names for them the door would open on nothing.
  if (told.filter(({ key }) => there.has(key)).length < ways.length / 4) return []
  const waits = ({ way: { vertex, multisample }, key }) => {
    if (multisample?.count > 1) return !there.has(key)
    // What has one sample a dot may be drawn only once, such as shade. Only a joined group is left
    // out of such a picture. The page would make any other on the spot.
    return !before.has(key) && read(vertex.module).includes('joinedShift')
  }
  const alone = ({ vertex }) => !read(vertex.module).includes('joinedShift')
  const long = ({ fragment }) => (fragment ? read(fragment.module).length : 0)
  const last = told.filter(waits)
  const rising = last.filter(({ key }) => next.has(key))
  const others = last.filter(({ key }) => !next.has(key))
  const joined = others.filter(({ way }) => !alone(way))
  return [
    ...rising,
    ...others.filter(({ way }) => alone(way)).sort((a, b) => long(a.way) - long(b.way)),
    ...joined.filter(({ key }) => !all.has(key)),
    ...joined.filter(({ key }) => all.has(key)),
  ].map(({ way }) => markOf(way))
}

/** Writes the file of shaders once more in that order, and tells where it lies from there. */
export function withDoor(file, behind) {
  if (!file || !behind?.length) return file
  const kept = JSON.parse(readFileSync(join(folder, 'shade', file)))
  if (!kept.ahead) return file
  const ahead = doorOf(kept.ahead, behind)
  if (ahead.door === ahead.ways.length) return file
  const text = JSON.stringify({ ...kept, ahead })
  const name = `shaders-door-${digest(text).slice(0, 12)}.json`
  mkdirSync(join(folder, 'door'), { recursive: true })
  writeFileSync(join(folder, 'door', name), text)
  console.log(`The door waits for ${ahead.door} of ${ahead.ways.length} ways of drawing`)
  return '../door/' + name
}
