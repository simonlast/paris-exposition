import { alone, type Encoder, type Piece, type Pieces } from './file.ts'
import { readParts, type Coming } from './first.ts'
import type { Mark } from './library.ts'

// What one place shows, in a file of its own. A step replaces coarser pieces by finer ones, so
// whoever fetches all steps that a view needs also gets every coarser piece that others of them
// replace at once: more than half of what has to be unpacked. This file has only the pieces that are
// drawn there, each written alone, without the coarser ones that they are otherwise read from
// (file.ts). First come those of a picture that is a little rougher, for all shapes, then the finer
// ones, so that nothing in view stays far too rough while the rest comes. Where a visit begins the
// finer ones come in two goes, as nobody need wait for what is off by a dot or two.

/** A row of pieces that lie one behind the other: in which part of the file, from which byte on, how many. */
export type Chunk = [part: number, from: number, many: number]
/**
 * Steps of a shape that come together, and where the pieces lie that are drawn once these and
 * those of the lots before them are there, as `drawnOf` counts them.
 */
export type Lot = {
  steps: number[]
  chunks: Chunk[]
  /** 0 for the first picture, 1 for one that is good enough to be shown, 2 for the last touch, if there are three. */
  round?: number
}
/** A chunk as whoever reads it is told: the file of which place, and which pieces those are. */
export type Cut = { of: number; part: number; from: number; which: number[] }
/** The lots of each shape, by where its head lies in the library. */
export type Drawn = Map<number, Lot[]>

/** Which pieces of `steps` nothing replaces, once they and those `before` are there. */
export function drawnOf(
  { begin, step }: Pick<Pieces, 'begin' | 'step'>,
  steps: number[],
  before: number[] = [],
) {
  const all = new Set([...before, ...steps])
  const which: number[] = []
  for (const s of steps)
    for (let i = begin[s]; i < begin[s + 1]; i++) if (!all.has(step[i])) which.push(i)
  return which
}

/** Adds the steps that these stand on, and puts them in order. */
export function standing({ begin, step }: Pick<Pieces, 'begin' | 'step'>, steps: Iterable<number>) {
  const all = new Set(steps)
  if (!all.size) return []
  // What a step replaces was made by lower ones.
  const last = Math.max(...all)
  const under: number[][] = Array.from({ length: last + 1 }, () => [])
  for (let s = 0; s <= last; s++)
    for (let i = begin[s]; i < begin[s + 1]; i++) if (step[i] >= 0) under[step[i]]?.push(s)
  for (let s = last; s >= 0; s--) if (all.has(s)) for (const u of under[s]) all.add(u)
  return [...all].sort((a, b) => a - b)
}

// Pieces go into a part until it has so many bytes, and as many readers share a shape as it has chunks.
const partSize = 2 ** 18
// Shapes go by their marks, so that the file still serves after others in the library have changed.
type Told = { drawn: [mark: Mark, lots: Lot[]][]; parts: number[] }

/** Writes such a file. `lots` come in the order in which they are given, each shape's own in turn. */
export async function writeDrawn(
  lots: {
    mark: Mark
    steps: number[]
    round?: number
    pieces: Pieces
    /** The pieces that are drawn, step by step. */
    drawn: () => Promise<Piece[]>
  }[],
  encoder: Encoder,
  pack: (bytes: Uint8Array) => Uint8Array,
) {
  const all = new Map<Mark, Lot[]>()
  const parts: Uint8Array[] = []
  let open: Uint8Array[] = [],
    long = 0
  const close = () => {
    if (long) parts.push(pack(joined(open, long)))
    open = []
    long = 0
  }
  for (const { mark, steps, round, pieces, drawn } of lots) {
    const lot: Lot = { steps, chunks: [], round }
    let last: Chunk | undefined
    for (const piece of await drawn()) {
      const bytes = alone(piece, pieces, encoder)
      if (!last) lot.chunks.push((last = [parts.length, long, 0]))
      last[2]++
      open.push(bytes)
      long += bytes.length
      if (long < partSize) continue
      close()
      last = undefined
    }
    all.set(mark, [...(all.get(mark) ?? []), lot])
  }
  close()
  const told: Told = { drawn: [...all], parts: parts.map(({ length }) => length) }
  const text = pack(new TextEncoder().encode(JSON.stringify(told)))
  const begin = new Uint8Array(4)
  new DataView(begin.buffer).setUint32(0, text.length, true)
  const some = [begin, text, ...parts]
  return joined(
    some,
    some.reduce((sum, { length }) => sum + length, 0),
  )
}
function joined(some: Uint8Array[], long: number) {
  const all = new Uint8Array(long)
  let at = 0
  for (const bytes of some) {
    all.set(bytes, at)
    at += bytes.length
  }
  return all
}

/** Whether the first picture needs this one of a shape's lots, or with `round` 1 the one that may be shown. */
export const needs = (lots: Lot[], n: number, round = 0) =>
  // Without rounds, a shape with one lot may have nothing that is missed so much.
  lots[n].round === undefined ? round > 0 || (!n && lots.length > 1) : lots[n].round <= round

/** With which part the first picture is complete, a little rougher than the full one. */
export function firstRound(drawn: Drawn) {
  let last = -1
  for (const lots of drawn.values())
    for (const [n, { chunks }] of lots.entries())
      if (needs(lots, n)) for (const [part] of chunks) last = Math.max(last, part)
  return last
}

/** Only what the first picture needs, for a scene that never shows more than that. */
export const firstOf = (drawn: Drawn): Drawn =>
  new Map(
    [...drawn].flatMap(([where, lots]) => {
      const some = lots.flatMap((lot, n) => (needs(lots, n) ? [{ ...lot, round: 0 }] : []))
      return some.length ? [[where, some] as const] : []
    }),
  )

/** Such a file while it still comes. */
export type ComingDrawn = Pick<Coming, 'whole' | 'part' | 'ends'> & { drawn: Drawn }
/** Reads it as it comes. `whereOf` knows the shapes of the library at hand. */
export async function readDrawn(
  stream: ReadableStream<Uint8Array<ArrayBuffer>>,
  whereOf: (mark: Mark) => number[] | undefined,
  unpack: (bytes: Uint8Array<ArrayBuffer>) => Uint8Array | Promise<Uint8Array>,
  patience?: number,
): Promise<ComingDrawn> {
  const { told, ...coming } = await readParts<Told>(stream, patience, unpack)
  const drawn: Drawn = new Map()
  for (const [mark, lots] of told.drawn) {
    const where = whereOf(mark)
    if (where) drawn.set(where[0], lots)
  }
  return { drawn, ...coming }
}
