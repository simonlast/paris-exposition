import type * as T from 'three'
import { depthFiles, depthPainter, type Square } from '../marquetry/depthPictures.ts'
import type { Answer, Ask } from '../marquetry/depth.worker.ts'

/** Metres from the eye beyond which a square of the large shadow map may be rough at first. */
export const shadeNear = 200

// So many squares come side by side that nobody sees yet.
const unseen = 6

/**
 * Which of the squares that are still missing are asked for now. `first` has those that come before others: all of
 * a list at once, and the next list only once nothing in the one before is missing, as what is asked for together
 * shares the line. Then a few of the others, the nearest first, or with `only` none of those.
 */
export function squaresNext(
  missing: { i: number; away: number }[],
  first: number[][],
  underWay: Set<number>,
  only = false,
) {
  const lacks = new Set(missing.map(({ i }) => i))
  const now = first
    .map((list) => [...new Set(list)].filter((i) => lacks.has(i)))
    .find((list) => list.length)
  if (now || only) return (now ?? []).filter((i) => !underWay.has(i))
  return [...missing]
    .sort((a, b) => a.away - b.away)
    .filter(({ i }) => !underWay.has(i))
    .slice(0, Math.max(0, unseen - underWay.size))
    .map(({ i }) => i)
}

/**
 * The squares of the large shadow map from files, first a rough picture of each. All rough ones
 * come in one small file, so nothing far away is ever without its shade, and the line is free for what
 * stands close by. That file is asked for at once, as the first pictures would else wait for it.
 */
export function shadeFromFiles(files: string[], rough: string) {
  const full = depthFiles(files)
  const write = depthPainter(true)
  // The rough pictures that have come. All of them take 8 MB, and the map may have to be filled again.
  const come: Uint16Array<ArrayBuffer>[] = []
  let alone = !rough
  if (rough)
    // Without that file each square comes in full, as it does anyway.
    roughFrom(
      rough,
      files.length,
      (i, depths) => (come[i] = depths),
      () => (alone = true),
    )
  // Those that are in the map or about to be, and of those the ones in full.
  let there = new Set<number>(),
    fine = new Set<number>()
  // Full squares that were asked for before the map itself asks, and those that it waits for.
  const asked = new Set<number>()
  const ahead = new Map<number, ReturnType<typeof full>>()
  return {
    /** Fetches these in full before they are asked for one by one. */
    expect(squares: number[]) {
      for (const i of squares) {
        if (ahead.has(i) || asked.has(i) || fine.has(i)) continue
        const one = full(i)
        // Whoever asks for it hears what went wrong.
        one.catch(() => {})
        ahead.set(i, one)
      }
    },
    async tile(i: number) {
      const now = there,
        whole = fine
      const one = ahead.get(i) ?? full(i)
      // Its numbers are given away with the first use.
      ahead.delete(i)
      asked.add(i)
      const depths = await one.finally(() => asked.delete(i))
      now.add(i)
      whole.add(i)
      return depths
    },
    /** The map is empty again. */
    begin() {
      there = new Set()
      fine = new Set()
    },
    /** Whether all of these are there in full. */
    has: (squares: number[]) => squares.every((i) => fine.has(i)),
    /** Puts in some rough squares of these, in their order. Tells whether one of them is still missing. */
    fill(
      renderer: T.WebGLRenderer,
      map: T.WebGLRenderTarget,
      squares: Square[],
      order: number[],
      most: number,
    ) {
      if (alone) return false
      // What came in full meanwhile stays.
      const left = order.filter((i) => !there.has(i))
      const now = left.filter((i) => come[i]).slice(0, most)
      for (const i of now) {
        write(renderer, map, squares[i], come[i])
        there.add(i)
      }
      return left.length > now.length
    },
  }
}

/** Fetches the rough pictures of so many squares, which all lie in one file. */
function roughFrom(
  url: string,
  many: number,
  comes: (i: number, depths: Uint16Array<ArrayBuffer>) => void,
  fails: () => void,
) {
  const worker = new Worker(new URL('../marquetry/depth.worker.ts', import.meta.url), { type: 'module' })
  let left = many
  worker.onmessage = ({ data: { id, depths } }: MessageEvent<Answer>) => {
    if (depths) comes(id, depths)
    else fails()
    if (!--left) worker.terminate()
  }
  for (let i = 0; i < many; i++) worker.postMessage({ id: i, url, among: [i, many] } satisfies Ask)
}
