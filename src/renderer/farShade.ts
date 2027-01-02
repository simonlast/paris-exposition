import type * as T from 'three'
import { depthFiles, depthPainter, type Square } from '../marquetry/depthPictures.ts'
import type { Answer, Ask } from '../marquetry/depth.worker.ts'

/** Metres from the eye beyond which a square of the large shadow map may be rough at first. */
export const shadeNear = 200

// How much a square is missed: close by its steps of a third of a metre show as blocks, and further off in view they
// still show, on more of the picture than any one shape. What nobody sees comes once all that somebody does is there.
const close = 10_000,
  seen = 1000,
  unseen = 0.5

/** How much each of the missing squares is missed. With `only` no more than what is close or in view is told. */
export function squaresMissed(
  missing: { i: number; away: number }[],
  near: number[],
  inView: number[],
  only = false,
): Map<number, number> {
  const [by, rest] = [new Set(near), new Set(inView)]
  return new Map(
    missing.flatMap(({ i, away }): [number, number][] => {
      if (by.has(i)) return [[i, close]]
      // Which of two comes first is told by how far away they are.
      const less = 1 + Math.min(away, 1e5) / 1e3
      return rest.has(i) ? [[i, seen / less]] : only ? [] : [[i, unseen / less]]
    }),
  )
}

/**
 * The squares of the large shadow map from files, first a rough picture of each. All rough ones
 * come in one small file, so nothing far away is ever without its shade, and the line is free for what
 * stands close by. That file is asked for at once, as the first pictures would else wait for it.
 */
export function shadeFromFiles(files: string[], rough: string, port: MessagePort) {
  const full = depthFiles(files, port)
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
  const asked = new Map<number, ReturnType<typeof full>>()
  const ahead = new Map<number, ReturnType<typeof full>>()
  return {
    /** Fetches these in full before they are asked for one by one: what is close, and what is in view. */
    expect(near: number[], inView: number[] = []) {
      for (const [list, by] of [
        [near, close],
        [inView, seen],
      ] as const)
        for (const i of list) {
          const other = ahead.get(i) ?? asked.get(i)
          if (other) other.rank(by)
          if (other || fine.has(i)) continue
          const one = full(i, by)
          // Whoever asks for it hears what went wrong.
          one.depths.catch(() => {})
          ahead.set(i, one)
        }
    },
    async tile(i: number, by: number) {
      const now = there,
        whole = fine
      const one = ahead.get(i) ?? full(i, by)
      one.rank(by)
      // Its numbers are given away with the first use.
      ahead.delete(i)
      asked.set(i, one)
      const depths = await one.depths.finally(() => asked.get(i) === one && asked.delete(i))
      now.add(i)
      whole.add(i)
      return depths
    },
    /** How much one that is on its way is missed by now. */
    rank: (i: number, by: number) => asked.get(i)?.rank(by),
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
  for (let i = 0; i < many; i++)
    worker.postMessage({ id: i, url, by: 1, among: [i, many] } satisfies Ask)
}
