import { MeshoptEncoder } from 'meshoptimizer/encoder'
import { drawnOf, standing } from '../src/marquetry/drawn.ts'
import { reader, readPieces, ready } from '../src/marquetry/file.ts'
import { writeTogether } from './togetherFile.mjs'

await Promise.all([ready, MeshoptEncoder.ready])

/**
 * Count this up when files made by it from the same list are other ones. Those that stand at the shapes'
 * home from before `writeTogether` are larger, but the page reads both, so they need not be sent anew.
 */
export const form = 1

// The first picture is so many times rougher than the full one, or more where it would take longer
// than most of a second on a line of 100 Mbit/s.
const rough = 4,
  firstBytes = 6.4e6
// What a vertex and a triangle take in such a file, about.
export const bytesOf = ({ vertices, count, stride }, i) =>
  (6 * vertices[i] * stride) / 32 + 0.19 * count[i]

/**
 * Whether a shape that comes roughly first and then as `then` sends more than a third as much twice as
 * the rough one puts off: pieces that are replaced a moment later.
 */
function twice(pieces, rough, then) {
  const sum = (steps, before) =>
    drawnOf(pieces, steps, before).reduce((sum, i) => sum + bytesOf(pieces, i), 0)
  const known = new Set(rough)
  const [first, at] = [sum(rough), sum(then)]
  const again =
    first +
    sum(
      then.filter((s) => !known.has(s)),
      rough,
    ) -
    at
  return 3 * again > at - first
}
/**
 * The list with every mark once. Two shapes at different places of the library can have the same mark, and
 * the lots of a shape stand on one another, so both lists become one with the steps of either.
 */
export function oncePerMark(steps) {
  const all = new Map()
  for (const one of steps) {
    const key = JSON.stringify(one[0])
    all.set(key, [...(all.get(key) ?? []), one])
  }
  return [...all.values()].map((same) => {
    if (same.length === 1) return same[0]
    const mine = new Map()
    for (const [, listed, told] of same)
      listed.forEach((s, i) => mine.set(s, Math.max(mine.get(s) ?? 0, told?.[i] ?? 0)))
    const listed = [...mine.keys()].sort((a, b) => a - b)
    return [
      same[0][0],
      listed,
      same.every(([, , told]) => told) ? listed.map((s) => mine.get(s)) : undefined,
    ]
  })
}
/**
 * The file of a place (src/marquetry/drawn.ts): the pieces that are drawn there when everything is a
 * little rougher, for all shapes, and then those of the full picture. `steps` has for each shape
 * its mark, which steps it needs, and how much each of them is missed, if a card told that. With
 * `shown` there are more pictures in between, which are so many times rougher than the full one. The
 * first of them is the one the door opens on, and what would mostly be sent twice comes like that at once.
 */
export async function drawnFile(library, steps, shown = []) {
  const shapes = []
  const read = reader()
  for (const [mark, listed, told] of oncePerMark(steps)) {
    const { head, source } = library.find(mark)
    const pieces = readPieces(head)
    const stepOf = read(pieces, source)
    // Otherwise by how far off the shape is without a step. The finest one that the view needs is
    // just missed there, so this tells how many times rougher the view is without each of the others.
    const off = (s) => pieces.steps[5 * s + 4]
    const least = listed.reduce((least, s) => Math.min(least, off(s) || Infinity), Infinity)
    const much = new Map(listed.map((s, i) => [s, told ? told[i] : off(s) / least]))
    const all = standing(pieces, listed)
    const taker = new Int32Array(pieces.count.length).fill(-1)
    for (let s = 0; s + 1 < pieces.begin.length; s++) taker.fill(s, pieces.begin[s], pieces.begin[s + 1])
    const firstOf = (rough) =>
      standing(
        pieces,
        listed.filter((s) => much.get(s) > rough),
      )
    shapes.push({ mark, pieces, stepOf, much, all, taker, firstOf })
  }
  // What would mostly be sent twice comes at once as the door needs it.
  const startOf = ({ pieces, firstOf }, rough) => {
    const start = firstOf(rough)
    if (!shown.length) return start
    const enough = firstOf(shown[0])
    return twice(pieces, start, enough) ? enough : start
  }
  const weigh = (rough) =>
    shapes.reduce(
      (sum, shape) =>
        drawnOf(shape.pieces, startOf(shape, rough)).reduce(
          (sum, i) => sum + bytesOf(shape.pieces, i),
          sum,
        ),
      0,
    )
  let times = rough
  while (weigh(times) > firstBytes && times < 1e3) times *= Math.SQRT2
  const lots = []
  for (const shape of shapes) {
    const { mark, pieces, stepOf, much, all, taker, firstOf } = shape
    const pictures = [startOf(shape, times), ...shown.map(firstOf), all]
    let come = []
    for (const [round, picture] of pictures.entries()) {
      const before = new Set(come)
      const lot = picture.filter((s) => !before.has(s))
      if (!lot.length) continue
      const known = come
      come = [...come, ...lot]
      const by = lot.reduce((most, s) => Math.max(most, much.get(s) ?? 0), 0)
      const drawn = async () => {
        const some = []
        for (const i of drawnOf(pieces, lot, known)) {
          const s = taker[i]
          some.push((await stepOf(s))[i - pieces.begin[s]])
        }
        return some
      }
      lots.push({ order: round, by, mark, steps: lot, pieces, drawn, ...(shown.length && { round }) })
    }
  }
  lots.sort((a, b) => a.order - b.order || b.by - a.by)
  return writeTogether(lots)
}
