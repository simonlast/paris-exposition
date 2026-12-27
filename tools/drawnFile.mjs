import { gzipSync } from 'node:zlib'
import { MeshoptEncoder } from 'meshoptimizer/encoder'
import { drawnOf, standing, writeDrawn } from '../src/marquetry/drawn.ts'
import { reader, readPieces, ready } from '../src/marquetry/file.ts'

await Promise.all([ready, MeshoptEncoder.ready])

/** Count this up when files made by it from the same list are other ones. */
export const form = 2

// The first picture is so many times rougher than the full one, or more where it would take longer
// than most of a second on a line of 100 Mbit/s.
const rough = 4,
  firstBytes = 9e6
/**
 * So large may the file of a place be, or it isn't there three seconds after a jump on such a line.
 * What is missed least then comes step by step, as does what is not in view.
 */
export const mostBytes = 30e6
// What a vertex and a triangle take in such a file, about.
const bytesOf = ({ vertices, count, stride }, i) => (8.5 * vertices[i] * stride) / 32 + 0.19 * count[i]

/**
 * The file of a place (src/marquetry/drawn.ts): the pieces that are drawn there when everything is a
 * little rougher, for all shapes, and then those of the full picture, as far as there is room. `steps` has for each shape
 * its mark, which steps it needs, and how much each of them is missed, if a card told that. With `most`
 * only what is in view comes, and of that no more than so many bytes.
 */
export async function drawnFile(library, steps, most = Infinity) {
  const shapes = []
  const read = reader()
  for (const [mark, listed, told] of steps) {
    const { head, source } = library.find(mark)
    const pieces = readPieces(head)
    const stepOf = read(pieces, source)
    // Otherwise by how far off the shape is without a step. The finest one that the view needs is
    // just missed there, so this tells how many times rougher the view is without each of the others.
    const off = (s) => pieces.steps[5 * s + 4]
    const least = listed.reduce((least, s) => Math.min(least, off(s) || Infinity), Infinity)
    const much = new Map(listed.map((s, i) => [s, told ? told[i] : off(s) / least]))
    const taker = new Int32Array(pieces.count.length).fill(-1)
    for (let s = 0; s + 1 < pieces.begin.length; s++) taker.fill(s, pieces.begin[s], pieces.begin[s + 1])
    const firstOf = (rough) =>
      standing(
        pieces,
        listed.filter((s) => much.get(s) > rough),
      )
    shapes.push({ mark, pieces, stepOf, much, taker, firstOf })
  }
  const weigh = (rough) =>
    shapes.reduce(
      (sum, { pieces, firstOf }) =>
        drawnOf(pieces, firstOf(rough)).reduce((sum, i) => sum + bytesOf(pieces, i), sum),
      0,
    )
  let times = rough,
    last = most < Infinity ? 1 : 0
  while (weigh(times) > firstBytes && times < 1e3) times *= Math.SQRT2
  while (weigh(last) > most && last < times) last *= 2 ** 0.25
  const lots = []
  for (const { mark, pieces, stepOf, much, taker, firstOf } of shapes) {
    const first = firstOf(times),
      all = firstOf(last)
    const before = new Set(first)
    let come = []
    for (const [round, lot] of [first, all.filter((s) => !before.has(s))].entries()) {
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
      lots.push({ round, by, mark, steps: lot, pieces, drawn })
    }
  }
  lots.sort((a, b) => a.round - b.round || b.by - a.by)
  return writeDrawn(lots, MeshoptEncoder, (bytes) => gzipSync(bytes, { level: 9 }))
}
