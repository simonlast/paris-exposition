import type * as T from 'three'
import { depthFiles, depthPainter, type Square } from '../marquetry/depthPictures.ts'
import type { Answer, Ask } from '../marquetry/depth.worker.ts'
import { spent } from '../marquetry/handed.ts'

/** Metres from the eye beyond which a square of the large shadow map may be rough at first. */
export const shadeNear = 200

/**
 * The squares of the large shadow map from files, first a rough picture of each. All rough ones
 * come in one small file, so nothing far away is ever without its shade, and the line is free for what
 * stands close by.
 */
export function shadeFromFiles(files: string[], rough: string) {
  const full = depthFiles(files)
  const roughOf = rough ? roughFrom(rough, files.length) : undefined
  const write = depthPainter()
  // Those that are in the map or about to be, rough ones that are on their way, and those that have come.
  let there = new Set<number>(),
    under = new Set<number>(),
    come: [i: number, depths: Uint16Array<ArrayBuffer>][] = []
  let alone = !roughOf
  // Those that are in the map in full, or will be with one of the next pictures.
  let fine = new Set<number>()
  return {
    async tile(i: number) {
      const now = there,
        whole = fine
      const depths = await full(i)
      now.add(i)
      whole.add(i)
      return depths
    },
    /** The map is empty again. */
    begin() {
      there = new Set()
      fine = new Set()
      under = new Set()
      come = []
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
      for (const [i, depths] of come.splice(0, most)) {
        // What came in full meanwhile stays.
        if (!there.has(i)) write(renderer, map, squares[i], depths)
        spent(depths.buffer)
        there.add(i)
        under.delete(i)
      }
      const left = order.filter((i) => !there.has(i))
      for (const i of left) {
        if (under.size >= 4 * most) break
        if (under.has(i)) continue
        under.add(i)
        const now = come
        roughOf!(i).then(
          (depths) => now.push([i, depths]),
          // Without that file each square comes in full, as it does anyway.
          () => (alone = true),
        )
      }
      return left.length > 0
    },
  }
}

/** Squares as far as a file with a rough picture of so many tells. */
function roughFrom(url: string, many: number) {
  const worker = new Worker(new URL('../marquetry/depth.worker.ts', import.meta.url), { type: 'module' })
  const waiting = new Map<number, (depths?: Uint16Array<ArrayBuffer>) => void>()
  worker.onmessage = ({ data: { id, depths } }: MessageEvent<Answer>) => {
    waiting.get(id)?.(depths)
    waiting.delete(id)
  }
  let asked = 0
  return (i: number) =>
    new Promise<Uint16Array<ArrayBuffer>>((done, fail) => {
      const id = asked++
      waiting.set(id, (depths) => (depths ? done(depths) : fail(Error('No rough shade'))))
      worker.postMessage({ id, url, among: [i, many] } satisfies Ask)
    })
}
