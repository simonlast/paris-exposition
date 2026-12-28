import { owned } from '../marquetry/handed.ts'
import type * as T from 'three'
import type { Answer, Limb, Order } from './limbs.worker.ts'
import { readTrees, woodGeometry, type Tree } from './treeMesh.ts'
import { broughtShapes, handShapes } from '../loading/workshop/arrivals.ts'
import { again, unzip } from '../loading/arrive.ts'
import { unpack } from '../loading/workshop/pack.ts'

// The wood of a full-grown tree has a hundred thousand corners, and all trees together keep a
// thread busy for seconds. So workers make it while the pictures come. What is missing is made
// here, with the same result. A site whose shapes are cut ahead brings it along instead: nobody
// needs its numbers but the cutting.
const made = new WeakMap<Tree, Map<number, T.BufferGeometry>>()

/**
 * Begin with the limbs of all trees. It ends when they are there, or cannot be had that way. Trees that
 * came without their wood get it from the file `whole` if nobody brings their limbs.
 */
export async function growLimbs(
  trees: Tree[],
  limbsOf: (form: number) => Limb[],
  whole?: string,
  hands = 2,
) {
  if (typeof Worker === 'undefined') return
  const key = 'wood of trees'
  const every = trees.flatMap((tree, i) => limbsOf(i).map(([least]) => ({ tree, least })))
  const brought = await broughtShapes(key)
  if (brought?.shapes.length === every.length) {
    for (const tree of trees) made.set(tree, new Map())
    every.forEach(({ tree, least }, i) => made.get(tree)!.set(least, brought.shapes[i]))
    return
  }
  if (whole && trees.some(({ nodes }) => !nodes.length)) {
    const grown = readTrees((await again(() => unzip(whole))).buffer)
    trees.forEach((tree, i) => (tree.nodes = grown[i].nodes))
  }
  const orders = trees.map((tree, i) => ({ tree: i, nodes: tree.nodes.slice(), wanted: limbsOf(i) }))
  // Dealt out by size, so that the workers end together.
  orders.sort((a, b) => b.nodes.length - a.nodes.length)
  const shares = Array.from({ length: hands }, (): Order => [])
  orders.forEach((order, i) => shares[i % hands].push(order))
  await Promise.all(
    shares.map(
      (share) =>
        new Promise<void>((done) => {
          const worker = new Worker(new URL('./limbs.worker.ts', import.meta.url), { type: 'module' })
          let left = share.length
          const end = () => {
            worker.terminate()
            done()
          }
          worker.onmessage = ({ data: { tree, pack } }: MessageEvent<Answer>) => {
            const shapes = unpack(owned(pack))
            made.set(trees[tree], new Map(limbsOf(tree).map(([least], i) => [least, shapes[i]])))
            if (!--left) end()
          }
          worker.onerror = end
          worker.postMessage(
            share,
            share.map(({ nodes }) => nodes.buffer as ArrayBuffer),
          )
        }),
    ),
  )
  const shapes = every.flatMap(({ tree, least }) => made.get(tree)?.get(least) ?? [])
  if (shapes.length === every.length) handShapes({ shapes }, key)
}

/** The limbs of a tree down to a thickness. Each is handed out once. */
export function limbs(tree: Tree, [least, coarse, skip]: Limb) {
  const found = made.get(tree)?.get(least)
  made.get(tree)?.delete(least)
  return found ?? woodGeometry(tree, least, coarse, skip)
}
