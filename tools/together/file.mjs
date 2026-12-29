import { answersOf, keep, reader } from '../../src/marquetry/kept.ts'
import { keyOf } from '../shown.mjs'

/**
 * A file of shaders in which programs that stand in for several (src/marquetry/stands.ts) come
 * before all else, and each that one of them stands for behind the door. `stood` is what a page
 * that drew with them used (makeStands.mjs). What changed since has nobody to stand in for it, and
 * the door waits for it as before.
 */
export function withStands(kept, stood) {
  const { layouts, ways, door = ways.length } = kept.ahead
  const [own, there] = [kept, stood].map(reader)
  const keysOf =
    ({ layouts }, read) =>
    (way) =>
      keyOf(way, read) + JSON.stringify(way.layout.map((n) => layouts[n]))
  const ownKey = keysOf(kept.ahead, own),
    thereKey = keysOf(stood.ahead, there)
  const by = new Map((stood.ahead.pairs ?? []).map(([way, instead]) => [thereKey(way), instead]))
  const needed = ways.slice(0, door).map((way) => ({ way, instead: by.get(ownKey(way)) }))
  const first = new Set(needed.flatMap(({ instead }) => instead ?? []))
  if (!first.size) return kept
  const all = [...layouts],
    placeOf = new Map(layouts.map((text, i) => [JSON.stringify(text), i]))
  const placed = (n) => {
    const text = JSON.stringify(stood.ahead.layouts[n])
    if (!placeOf.has(text)) placeOf.set(text, all.push(stood.ahead.layouts[n]) - 1)
    return placeOf.get(text)
  }
  const standing = [...first].map((i) => {
    const way = stood.ahead.ways[i]
    return { ...way, layout: way.layout.map(placed) }
  })
  const alone = needed.filter(({ instead }) => instead === undefined),
    later = needed.filter(({ instead }) => instead !== undefined)
  const shaders = new Map(Object.keys(kept.shaders).map((name) => [name, own(name)]))
  for (const { vertex, fragment } of standing)
    for (const { module } of [vertex, fragment ?? vertex]) shaders.set(module, there(module))
  const ahead = {
    layouts: all,
    ways: [...standing, ...[...alone, ...later].map(({ way }) => way), ...ways.slice(door)],
    door: standing.length + alone.length,
  }
  return { ...keep(shaders, ahead, answersOf(kept)), stands: stood.stands }
}
