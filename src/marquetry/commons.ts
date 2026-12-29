import { drawnOf, standing, type Chunk, type Lot } from './drawn.ts'
import { alone, type Encoder, type Piece, type Pieces } from './file.ts'
import type { Mark } from './library.ts'

// What many places show, once for all of them. A library's steps are written against simpler ones, so a
// view of 26 MB takes 170 on the line: all that lies in between comes as well. Here each piece that any
// of the places draws is written alone (file.ts), and one lies here only once, however many draw it: 289
// places of one large scene have 28 MB each and 550 together. Which ones a place needs its list tells
// (places.ts), so whoever goes there fetches just those that aren't there yet.
//
// Pieces that the same places draw lie in a part of their own, packed by itself, and what most places need
// lies first. So a place takes whole parts, and the first files are what to have before anybody goes anywhere.

/** Where a part lies and what is in it: pieces by their numbers in the shape, in runs, and how long each is. */
export type Part = [file: number, from: number, size: number, runs: number[], long: number[]]
/** A lot of which is known when it has to come, across all shapes. */
export type Ranked = Lot & { rank?: number }
/** What a list of a place has for each shape: where its head lies, its steps as runs, how much each is missed. */
export type Listed = [where: number, runs: number[], much?: string][]
export type Told = { shapes: [mark: Mark, parts: Part[]][] }

// A request for less costs more than it brings, and whoever wants one piece of a part reads all of it.
const most = 24e3

/**
 * Puts pieces into parts, by who draws them: `places` has for each piece the numbers of those, in their
 * order along a way through the scene, so that neighbours lie side by side. `bytes` tells how long one is.
 */
export function inParts(shapes: { places: Map<number, number[]>; bytes: (piece: number) => number }[]) {
  type Group = { shape: number; pieces: number[]; by: number[]; key: string }
  const groups: Group[] = []
  for (const [shape, { places, bytes }] of shapes.entries()) {
    const own = new Map<string, Group[]>()
    for (const [piece, by] of [...places].sort(([a], [b]) => a - b)) {
      const key = by.join()
      const some = own.get(key) ?? []
      own.set(key, some)
      let last = some.at(-1)
      if (!last || last.pieces.reduce((sum, i) => sum + bytes(i), bytes(piece)) > most)
        some.push((last = { shape, pieces: [], by, key }))
      last.pieces.push(piece)
    }
    groups.push(...[...own.values()].flat())
  }
  const rank = ({ by }: Group) => Math.floor(Math.log2(by.length))
  return groups
    .sort(
      (a, b) =>
        rank(b) - rank(a) ||
        a.by[0] - b.by[0] ||
        (a.key < b.key ? -1 : a.key > b.key ? 1 : 0) ||
        a.shape - b.shape ||
        a.pieces[0] - b.pieces[0],
    )
    .map(({ shape, pieces }) => ({ shape, pieces }))
}

/**
 * Puts what no list names into parts, in the order of the steps, since steps that a view needs lie in
 * runs: parts of 12 KB have a third more than is needed, of 24 KB two thirds.
 */
export function inRow(pieces: number[], bytes: (piece: number) => number, most = 12e3) {
  const parts: number[][] = []
  let size = Infinity
  for (const i of pieces) {
    const own = bytes(i)
    if (size + own > most) {
      parts.push([])
      size = 0
    }
    parts.at(-1)!.push(i)
    size += own
  }
  return parts
}

/** One piece as it lies in a part. */
export const written = (piece: Piece, pieces: Pieces, encoder: Encoder) => alone(piece, pieces, encoder)

const runsOf = (list: number[]) => {
  const runs: number[] = []
  for (const i of list)
    if (runs.length && runs.at(-2)! + runs.at(-1)! === i) runs[runs.length - 1]++
    else runs.push(i, 1)
  return runs
}
export const partOf = (
  file: number,
  from: number,
  size: number,
  which: number[],
  long: number[],
): Part => [file, from, size, runsOf(which), long]

/** Knows where each piece lies. Parts are numbered in the order in which they were written. */
export function commonsOf(told: Told, whereOf: (mark: Mark) => number[] | undefined) {
  const parts: { file: number; from: number; size: number }[] = []
  const own = new Map<number, Map<number, [part: number, at: number, long: number]>>()
  /** Further parts, whose numbers follow. Their files come after those there are. */
  function add({ shapes }: Told) {
    const all = shapes.flatMap(([mark, some]) => {
      const where = whereOf(mark)
      return where ? some.map((part) => ({ where: where[0], part })) : []
    })
    all.sort(({ part: a }, { part: b }) => a[0] - b[0] || a[1] - b[1])
    for (const {
      where,
      part: [file, from, size, runs, long],
    } of all) {
      const pieces = own.get(where) ?? new Map()
      own.set(where, pieces)
      let at = 0,
        n = 0
      for (let i = 0; i < runs.length; i += 2)
        for (let k = 0; k < runs[i + 1]; k++, n++) {
          pieces.set(runs[i] + k, [parts.length, at, long[n]])
          at += long[n]
        }
      parts.push({ file, from, size })
    }
  }
  add(told)
  return {
    parts,
    add,
    /** Where some pieces of a shape lie that follow each other, if all of them do in parts that `here` tells of. */
    row(where: number, from: number, to: number, here: (part: number) => boolean) {
      const has = own.get(where)
      const cuts: { part: number; from: number; which: number[] }[] = []
      let end = -1
      for (let i = from; i < to; i++) {
        const one = has?.get(i)
        if (!one) return
        const [part, at, long] = one
        const last = cuts.at(-1)
        if (last && last.part === part && at === end) last.which.push(i)
        else if (here(part)) cuts.push({ part, from: at, which: [i] })
        else return
        end = at + long
      }
      return cuts.length ? cuts : undefined
    },
    /**
     * The lots of a shape for one picture after the other, each with the steps it needs. Nothing if a
     * piece of it isn't here, as in a list that is newer than the store.
     */
    lots(
      where: number,
      pieces: Pick<Pieces, 'begin' | 'step'>,
      pictures: number[][],
    ): Lot[] | undefined {
      const has = own.get(where)
      if (!has) return
      const lots: Lot[] = []
      let come: number[] = []
      for (const [round, listed] of pictures.entries()) {
        const before = new Set(come)
        const steps = standing(pieces, listed).filter((s) => !before.has(s))
        if (!steps.length) continue
        const chunks: Chunk[] = []
        let end = -1
        for (const i of drawnOf(pieces, steps, come)) {
          const one = has.get(i)
          if (!one) return
          const [part, at, long] = one
          const last = chunks.at(-1)
          if (last && last[0] === part && at === end) last[2]++
          else chunks.push([part, at, 1])
          end = at + long
        }
        lots.push({ steps, chunks, round })
        come = [...come, ...steps]
      }
      return lots
    },
  }
}
export type Commons = ReturnType<typeof commonsOf>

/** What a view shows that is so many times rougher than it may be. Whoever waits for more than `long` bytes sees that first. */
export const rough = 4
export const long = 4e6

type Bytes = Uint8Array<ArrayBuffer>
/** The bytes from one place in a file to another, and where they are kept. */
export type Line = {
  fetch: (file: number, from: number, to: number) => Promise<Bytes>
  has: (part: number) => boolean
  get: (part: number) => Promise<Bytes | undefined>
  put: (part: number, bytes: Bytes) => void
}
// So many parts are asked for in one go, in the order in which they are needed, and those that lie side by
// side in a file, or this close, come with one request.
const window = 1.5e6,
  gap = 12e3,
  longest = 1e6

/**
 * Fetches parts as they are asked for. All that is asked for in one moment is put in order: those that
 * lie on the disk come from there, the others side by side over at most `many` requests at a time, the
 * lowest rank first.
 */
export function taker({ parts }: Pick<Commons, 'parts'>, line: Line, many = 32) {
  type One = { part: number; rank: number; done: (bytes?: Bytes) => void }
  const asked = new Map<number, Promise<Bytes | undefined>>()
  let queue: One[] = [],
    ready: One[][] = [],
    open = 0,
    soon = false,
    over = false
  function plan() {
    soon = false
    const all = queue.sort((a, b) => a.rank - b.rank)
    queue = []
    for (let i = 0; i < all.length;) {
      const some: One[] = []
      for (let bytes = 0; i < all.length && bytes < window; i++) {
        some.push(all[i])
        bytes += parts[all[i].part].size
      }
      some.sort((a, b) => a.part - b.part)
      let run: One[] = []
      for (const one of some) {
        const { file, from, size } = parts[one.part]
        const last = run.length ? parts[run.at(-1)!.part] : undefined
        const first = run.length ? parts[run[0].part] : undefined
        if (
          !last ||
          last.file !== file ||
          from - last.from - last.size > gap ||
          from + size - first!.from > longest
        )
          ready.push((run = []))
        run.push(one)
      }
    }
    go()
  }
  function go() {
    while (!over && open < many && ready.length) {
      const run = ready.shift()!
      open++
      void bring(run).finally(() => {
        open--
        go()
      })
    }
  }
  async function bring(run: One[]) {
    const first = parts[run[0].part],
      last = parts[run.at(-1)!.part]
    try {
      const all = await line.fetch(first.file, first.from, last.from + last.size)
      for (const { part, done } of run) {
        const { from, size } = parts[part]
        const bytes = all.slice(from - first.from, from - first.from + size)
        line.put(part, bytes)
        done(bytes)
      }
    } catch {
      for (const { done } of run) done()
    }
  }
  return {
    /** A part as it lies in the file, or nothing if it doesn't come. The lowest `rank` comes first. */
    part(part: number, rank = part) {
      let found = asked.get(part)
      if (!found) {
        found = line.has(part)
          ? line.get(part).then((bytes) => bytes ?? later(part, rank))
          : later(part, rank)
        asked.set(part, found)
      }
      return found
    },
    /** How many are asked for and not there yet. */
    waits: () => queue.length + ready.reduce((sum, { length }) => sum + length, 0) + open,
    /** Ends once all is there that was asked for, or that `until` tells of. */
    async all(until: (part: number) => boolean = () => true) {
      for (let n = -1; n !== asked.size;) {
        n = asked.size
        await Promise.all([...asked].flatMap(([part, bytes]) => (until(part) ? [bytes] : [])))
      }
    },
    /** Nobody wants what has not come. */
    end() {
      over = true
      for (const { done } of [...queue, ...ready.flat()]) done()
      queue = []
      ready = []
    },
  }
  function later(part: number, rank: number) {
    return new Promise<Bytes | undefined>((done) => {
      if (over) return done(undefined)
      queue.push({ part, rank, done })
      if (!soon) setTimeout(plan, 2)
      soon = true
    })
  }
}
