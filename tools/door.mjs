// The card needs seconds for the programs of the whole fair, on a computer that has never seen
// them (src/marquetry/ahead.ts), and in the view from the gate many of them put nothing on the
// screen. A Mac counts them with every build (makeFirst.mjs), and the list names them by marks of
// all that they are made of. So a program that changed has no mark there, and the door waits for it.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { digest, folder } from './library.mjs'
import { keyOf } from './shown.mjs'
import { withStands } from './together/file.mjs'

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
 * the open door. First what the walk from there needs, then what is hidden at the gate.
 */
export function behindOf({ ways }, read, { drawn, ever, standing }) {
  const [all, before, there] = [drawn, ever, standing].map((keys) => new Set(keys))
  const told = ways.map((way) => ({ way, key: keyOf(way, read) }))
  // With other names for them the door would open on nothing.
  if (told.filter(({ key }) => there.has(key)).length < ways.length / 4) return []
  const waits = ({ way: { vertex, multisample }, key }) => {
    if (multisample?.count > 1) return !there.has(key)
    // What has one sample a dot may be drawn only once, such as shade. Only a joined group is left
    // out of such a picture. The page would make any other on the spot.
    return !before.has(key) && read(vertex.module).includes('joinedShift')
  }
  const last = told.filter(waits)
  return [...last.filter(({ key }) => !all.has(key)), ...last.filter(({ key }) => all.has(key))].map(
    ({ way }) => markOf(way),
  )
}

/** Writes the file of shaders once more in that order, and tells where it lies from there. */
export function withDoor(file, behind, stands) {
  if (process.env.WITHOUT_STANDS) stands = undefined
  if (!file || !(behind?.length || stands)) return file
  const read = (name) => JSON.parse(readFileSync(join(folder, 'shade', name)))
  const plain = read(file)
  if (!plain.ahead) return file
  const inOrder = { ...plain, ahead: doorOf(plain.ahead, behind ?? []) }
  const kept = stands ? withStands(inOrder, read(stands)) : inOrder,
    { ahead } = kept
  if (ahead.door === ahead.ways.length) return file
  const text = JSON.stringify(kept)
  const name = `shaders-door-${digest(text).slice(0, 12)}.json`
  mkdirSync(join(folder, 'door'), { recursive: true })
  writeFileSync(join(folder, 'door', name), text)
  console.log(`The door waits for ${ahead.door} of ${ahead.ways.length} ways of drawing`)
  return '../door/' + name
}
