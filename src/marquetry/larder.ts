import { readPieces } from './file.ts'
import { standing } from './drawn.ts'
import type { openLibrary } from './library.ts'

// What most places need of a library, so that it lies ready before somebody goes there. Whoever knows
// what many views need (places.ts) finds that they share most of it: 289 places of one large scene take
// 480 MB in all, one of them 50, and the 200 MB that most of them share leave 3 for the middle one.

/** Stretches of blocks, three numbers each: the file, the first block, and how many. */
export type Shared = number[]

// Within so many bytes the order is that of the files, so that neighbours come in one go.
const tier = 50e6,
  // Up to so many that lie between two of them come along. A request costs more than they do.
  gap = 2
/** So many blocks at most come in one go, or whoever asks for one of them waits for the rest. */
const longest = 32

/**
 * The blocks that places need, first those that are missed by most and most. `places` has for each the
 * steps of its shapes, by where these lie, and how many times rougher the view is without each. `held`
 * tells the same way what everybody has before. Only what a finer step is written against comes again.
 */
export function sharedBy(
  library: Awaited<ReturnType<typeof openLibrary>>,
  places: [where: number[], steps: number[], much?: number[]][][],
  held: [where: number[], steps: number[]][] = [],
): Shared {
  const sizes = library.packed
  const missed = new Map<string, { file: number; block: number; much: number }>()
  const there = new Map(held.map(([where, steps]) => [where[0], new Set(steps)]))
  const heads = new Map<number, ReturnType<typeof readPieces>>()
  for (const shapes of places) {
    const here = new Map<string, { file: number; block: number; much: number }>()
    for (const [where, steps, much] of shapes) {
      if (!heads.has(where[0])) heads.set(where[0], readPieces(library.at(where).head))
      const pieces = heads.get(where[0])!
      const { at, begin } = pieces
      const has = there.get(where[0])
      const by = new Map(steps.map((s, i) => [s, much?.[i] ?? 1]))
      const lacks = steps.filter((s) => s + 1 < begin.length && !has?.has(s))
      // Those that others stand on are missed as much as the one that is missed most.
      const most = lacks.reduce((most, s) => Math.max(most, by.get(s)!), 1)
      for (const s of has ? standing(pieces, lacks) : lacks)
        for (const [file, block] of library.blocksOf(where, at[begin[s]], at[begin[s + 1]])) {
          // The first file is there before all else.
          if (!file || !sizes[file]?.[block]) continue
          const name = `${file} ${block}`
          const one = here.get(name) ?? { file, block, much: 1 }
          one.much = Math.max(one.much, has?.has(s) ? most : (by.get(s) ?? 1))
          here.set(name, one)
        }
    }
    for (const [name, one] of here) {
      const all = missed.get(name) ?? { ...one, much: 0 }
      all.much += Math.log2(1 + one.much)
      missed.set(name, all)
    }
  }
  const order = [...missed.values()].sort(
    (a, b) => b.much - a.much || a.file - b.file || a.block - b.block,
  )
  const stock: Shared = []
  for (let from = 0; from < order.length;) {
    let to = from
    for (let bytes = 0; to < order.length && bytes < tier; to++)
      bytes += sizes[order[to].file][order[to].block]
    const lot = order.slice(from, to).sort((a, b) => a.file - b.file || a.block - b.block)
    for (const { file, block } of lot) {
      const last = stock.length - 3
      const end = stock[last + 1] + stock[last + 2]
      if (stock[last] === file && block - end <= gap && block >= end)
        stock[last + 2] = block + 1 - stock[last + 1]
      else stock.push(file, block, 1)
    }
    from = to
  }
  return stock
}

/** Hands out what is missing of a stock, a part at a time, up to so many bytes. */
export function stocking(
  stock: Shared,
  sizes: number[][],
  has: (file: number, block: number) => boolean,
  most: number,
) {
  let at = 0,
    done = 0,
    bytes = 0
  return {
    /** The next blocks that aren't there, neighbours in one file, or nothing. */
    next(many = longest) {
      while (at < stock.length && bytes < most) {
        const [file, from, long] = stock.slice(at, at + 3)
        let first = from + done
        const end = from + long
        while (first < end && has(file, first)) bytes += sizes[file][first++]
        if (first >= end) {
          at += 3
          done = 0
          continue
        }
        let last = first
        bytes += sizes[file][first]
        while (last + 1 < end && last + 1 - first < many && !has(file, last + 1))
          bytes += sizes[file][++last]
        done = last + 1 - from
        return { file, first, last }
      }
    },
  }
}
