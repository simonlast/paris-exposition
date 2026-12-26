import { aside, type Aside } from './aside.ts'
import type { Piece, Pieces } from './file.ts'
import { mixer, type Flats, type Places, type Sampled } from './samples.ts'
import type { Layout } from './sheet.ts'

// What the corners of a shape mix (samples.ts), for whoever holds its pieces. Finer samples come as
// one walks up to a shape. Then the pieces that are on the card already learn which of those are theirs.

export type Mixes = {
  /** Finer samples of some patches. `name` is what `forget` knows them by. */
  learn(places: Places, name: string): void
  forget(name: string): void
  /** Flat faces that have pictures. */
  face(flats: Flats): void
  /** What the pieces of these steps mix by now, all vertices of a step in a row. -1 is the simplest. */
  again(steps: number[], tell: (step: number, words: Uint32Array) => void): void
  /** Tells when all that was asked for up to now has been answered. */
  over(tell: () => void): void
  /** The same for one piece at once, where the samples are at hand. */
  now?(rows: Uint8Array, stride: number, corners?: ArrayLike<number>): Uint32Array<ArrayBuffer>
  /** The same for all pieces of a step. It is only told `again` once something has changed there. */
  step?(step: number, pieces: Pick<Piece, 'rows' | 'corner'>[]): Uint32Array<ArrayBuffer>[]
}

/** What a reader of steps is told of a shape with samples, or asked. */
export type Mixing = {
  /** What the page calls it. */
  shape: number
  /** Where it lies in the library. */
  at?: number[]
} & (
  | { sampled: Sampled; layout: Pick<Layout, 'fields'> }
  | { learn: Places; name: string }
  | { forget: string }
  | { face: Flats }
  | { again: number[] }
  | { over: number }
)

type Read = (step: number) => Piece[] | Promise<Piece[]>
const alone = aside(() => false)
/** Does the work where it is. A little at a time, so that others get their turn (`turns`). */
export function mixesHere(
  sampled: Sampled,
  layout: Pick<Layout, 'fields'>,
  { stride, begin, vertices }: Pick<Pieces, 'stride' | 'begin' | 'vertices'>,
  read: Read,
  turns: Aside = alone,
): Required<Mixes> {
  const { learn, forget, face, mix, changed, extent, touched } = mixer(sampled, layout)
  // Where the pieces of each step lie that were mixed, and how much had changed by then.
  const known = new Map<number, { extents: ReturnType<typeof extent>[]; since: number }>()
  function mixStep(step: number, pieces: Pick<Piece, 'rows' | 'corner'>[]) {
    const extents: ReturnType<typeof extent>[] = []
    const words = pieces.map(({ rows, corner }) => {
      const some = mix(rows, stride, corner)
      extents.push(extent())
      return some
    })
    known.set(step, { extents, since: changed() })
    return words
  }
  // Steps that wait, so that one asked for twice is only looked at once more.
  const waiting = new Set<number>()
  let tell_: Parameters<Mixes['again']>[1] = () => {}
  let busy = false
  const ends: (() => void)[] = []
  async function work() {
    busy = true
    // What is asked for during the last turn still belongs to it.
    while (waiting.size) {
      await turns.enter()
      for (const step of waiting) {
        waiting.delete(step)
        const was = known.get(step)
        if (was && !touched(was.extents, was.since)) {
          was.since = changed()
          continue
        }
        try {
          const list = await read(step)
          const many = step < 0 ? 0 : begin[step]
          const all = new Uint32Array(4 * list.reduce((sum, _, i) => sum + vertices[many + i], 0))
          let to = 0
          for (const words of mixStep(step, list)) {
            all.set(words, to)
            to += words.length
          }
          tell_(step, all)
        } catch {
          // The step went away, or its file could not be read. It gets its mix when it comes again.
        }
        if (turns.over()) break
      }
      turns.leave()
    }
    busy = false
    for (const end of ends.splice(0)) end()
  }
  return {
    learn,
    forget,
    face,
    now: mix,
    step: mixStep,
    again(steps, tell) {
      tell_ = tell
      for (const step of steps) waiting.add(step)
      if (!busy) void work()
    },
    over(tell) {
      if (busy) ends.push(tell)
      else tell()
    },
  }
}
