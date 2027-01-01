import { unzip } from '../loading/arrive.ts'
import { keepCrown, leavesLoose } from './crownNumbers.ts'
import { owned } from '../marquetry/handed.ts'
import { readTrees, type Tree } from './treeMesh.ts'
import type { Answer, Order } from './trees.worker.ts'

/** The trees as they were grown. Their crowns follow while the page builds. What has not come
 * by the time they are planted is worked out there, with the same result. */
export async function loadTrees(url: string): Promise<Tree[]> {
  const own = async () => readTrees((await unzip(url)).buffer)
  if (typeof Worker === 'undefined') return own()
  const trees = await new Promise<Tree[] | undefined>((done) => {
    const worker = new Worker(new URL('./trees.worker.ts', import.meta.url), { type: 'module' })
    let grown: Tree[] = []
    worker.onmessage = ({ data }: MessageEvent<Answer>) => {
      if (data === 'missing') done(undefined)
      else if ('trees' in data) done((grown = owned(data.trees)))
      else keepCrown(grown[data.form], owned(data.crown))
    }
    worker.onerror = () => (worker.terminate(), done(undefined))
    // Addresses count from the page and not from the worker.
    const order: Order = { url: new URL(url, document.baseURI).href, paired: !leavesLoose }
    worker.postMessage(order)
  })
  return trees ?? own()
}
