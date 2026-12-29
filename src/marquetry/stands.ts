// A card that has never seen a page takes ten seconds for its programs, and many of them differ
// in a few lines only. So when the site is built, the finished texts of programs that are alike
// are laid beside each other (tools/together.mjs): a stand-in does what any of them does, and a
// number says which. The page opens with a handful of those. Whoever wrote a finish knows nothing
// of it. A stand-in is a little slower to draw with, so each program is still made on its own
// behind the open door, and takes over as soon as the card has it. Both work out the same.
import type { Loose, Reflection } from './glsl.ts'

/** One program that stands in for several. */
export type Stand = {
  /** The names of its two shaders. */
  names?: string[]
  /** What it asks for (`Reflection`), and whether it leaves dots out, in words. */
  about?: string
  /** By the names of the shaders of each it stands for: its number, and what of its own goes by another name here. */
  for: Record<string, [kind: number, called: Record<string, string>]>
  /** What it was written as, only while the file is made. */
  texts?: [vertex: string, fragment: string]
}
/** What a stand-in is told to know for whom it stands. */
export const standKind = 'standKind'

/** Where words lie among the numbers of a stage of a program and where they belong with its stand-in. */
export type Move = [stage: number, from: number, to: number, words: number]
export type Standing = {
  /** What the stand-in asks for, by the names of the one it stands for. What that one lacks has no name. */
  about: Reflection
  /** The place of an attribute with the one it stands for, by its place here. */
  from: Map<number, number>
  /** How the stand-in calls an attribute in its own text. */
  there: Map<string, string>
  moves: Move[][]
  /** Where each of its names lies here, for both stages. */
  places: Map<string, (Loose & { stage: number })[]>
  /** Where the number that says for whom it stands lies, for each stage. */
  kinds: (number | undefined)[]
}
/** What a dot asks to find its place (dots.ts). The renderer says it by itself. */
export const ofItself = 'dotView'
const columns = (type: string) => (type.startsWith('mat') ? +type[3] : 1)
const head = (name: string) => /^\w+/.exec(name)![0]

/** How `there` stands in for `own`, or nothing if it lacks something that one asks for. */
export function standing(
  own: Reflection,
  there: Reflection,
  called: Readonly<Record<string, string>>,
): Standing | undefined {
  const as = (name: string) => {
    const first = head(name)
    return Object.hasOwn(called, first) ? called[first] + name.slice(first.length) : name
  }
  /** By its name there: its name with the one it stands for. */
  const back = (list: readonly { name: string }[]) => new Map(list.map(({ name }) => [as(name), name]))
  const attributes = back(own.attributes),
    pictures = back(own.pictures)
  const from = new Map<number, number>(),
    names = new Map<string, string>()
  for (const a of there.attributes) {
    const name = attributes.get(a.name)
    if (name === undefined) continue
    names.set(name, a.name)
    const { location, type } = own.attributes.find((o) => o.name === name)!
    if (columns(type) !== columns(a.type)) return
    for (let k = 0; k < columns(type); k++) from.set(a.location + k, location + k)
  }
  // Both leave out what nobody reads, but only the stand-in reads for all.
  if (names.size < own.attributes.length) return
  const seen = new Set(there.pictures.map(({ name, type }) => name + ' ' + type))
  if (own.pictures.some(({ name, type }) => !seen.has(as(name) + ' ' + type))) return
  // Each stage says by itself which numbers it reads (dots.ts), so one may ask for what only the
  // other had with the program it stands for.
  const places: Standing['places'] = new Map()
  const known = own.loose.map(({ list }) => new Map(list.map((l) => [as(l.name), l])))
  const moves = there.loose.map(({ list }, stage) => {
    const all: Move[] = []
    for (const to of list) {
      // Of a list that is longer in one stage the other may have less.
      const at = known[stage].has(to.name) ? stage : known.findIndex((k) => k.has(to.name))
      if (at < 0) continue
      const l = known[at].get(to.name)!
      if (to.type !== l.type || to.count !== l.count || to.stride !== l.stride) return
      places.set(l.name, [...(places.get(l.name) ?? []), { ...to, stage }])
      const words = (l.stride * l.count) / 4,
        last = all.at(-1)
      if (
        last &&
        last[0] === at &&
        last[1] + last[3] === l.offset / 4 &&
        last[2] + last[3] === to.offset / 4
      )
        last[3] += words
      else all.push([at, l.offset / 4, to.offset / 4, words])
    }
    return all
  })
  if (!moves.every((all) => !!all)) return
  const nobody = (list: Map<string, string>, name: string) => list.get(name) ?? ' ' + name
  return {
    about: {
      ...there,
      attributes: there.attributes.map((a) => ({ ...a, name: nobody(attributes, a.name) })),
      pictures: there.pictures.map((p) => ({ ...p, name: nobody(pictures, p.name) })),
    },
    from,
    there: names,
    moves,
    places,
    kinds: there.loose.map(({ list }) => list.find(({ name }) => name === standKind)?.offset),
  }
}
