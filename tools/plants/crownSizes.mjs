// How large the leaves of every simpler crown have to be to cover as much of the sky as all leaves do.
//
//   node tools/plants/crownSizes.mjs          writes src/plants/crownSizes.json, in a minute
//
// Run it again after `grow.mjs`, or when crownNumbers.ts gets other outlines or numbers of leaves.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { availableParallelism } from 'node:os'
import { isMainThread, parentPort, Worker } from 'node:worker_threads'
import { gunzipSync } from 'node:zlib'
import { crownGeometry, crownLevels } from '../../src/plants/crownNumbers.ts'
import { formOf, sticksOut } from '../../src/marquetry/cut.ts'
import { readTrees } from '../../src/plants/treeMesh.ts'

const fine = 0.03 // Metres between two points of the sky.
const turns = [0.3, 1.35, 2.4] // From where a tree is looked at, about its trunk.

const leavesOf = (tree, { shape, parts }, swell) =>
  crownGeometry(tree, parts, shape, swell / (tree.count / parts) ** 0.46)
const cornersOf = ({ index, attributes: { position } }) => [index.array, position.array]
/** By what share of its size a crown on this level sticks out of the whole one, which `formOf` has measured. */
export const beyond = (tree, form, level, swell = level.swell) =>
  sticksOut(form, ...cornersOf(leavesOf(tree, level, swell)))
/** Whether it sticks out by more than it may: a share of its size, or twice what it says that it is off. */
const mostBeyond = 0.18
export const sticks = (tree, form, level, swell = level.swell) =>
  level.parts < 600 &&
  beyond(tree, form, level, swell) > Math.max(mostBeyond, (2 * level.error) / form.size)
export const wholeOf = (tree, whole) => formOf(...cornersOf(leavesOf(tree, whole, 1)))
/** Square metres of sky that a crown covers on this level, if its leaves are `swell` times their own size. */
export function covers(tree, { shape, parts }, swell) {
  const g = leavesOf(tree, { shape, parts }, swell)
  const p = g.attributes.position.array,
    index = g.index.array
  const wide = Math.ceil((2 * tree.radius + 2) / fine),
    high = Math.ceil((tree.top + 2) / fine)
  const X = new Float32Array(p.length / 3),
    Y = new Float32Array(p.length / 3)
  let many = 0
  for (const turn of turns) {
    const on = new Uint8Array(wide * high)
    for (let v = 0; v < X.length; v++) {
      X[v] = (p[3 * v] * Math.cos(turn) + p[3 * v + 2] * Math.sin(turn) + tree.radius + 1) / fine
      Y[v] = (p[3 * v + 1] + 1) / fine
    }
    for (let t = 0; t < index.length; t += 3) {
      const [a, b, c] = [index[t], index[t + 1], index[t + 2]]
      const [ax, ay, bx, by, cx, cy] = [X[a], Y[a], X[b], Y[b], X[c], Y[c]]
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
      if (!area) continue
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)),
        x1 = Math.min(wide - 1, Math.max(ax, bx, cx) - 0.5),
        y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)),
        y1 = Math.min(high - 1, Math.max(ay, by, cy) - 0.5)
      for (let j = y0; j <= y1; j++)
        for (let i = x0; i <= x1; i++) {
          if (on[j * wide + i]) continue
          const u = i + 0.5,
            v = j + 0.5
          const q = ((bx - u) * (cy - v) - (cx - u) * (by - v)) / area,
            r = ((cx - u) * (ay - v) - (ax - u) * (cy - v)) / area
          if (q < 0 || r < 0 || q + r > 1) continue
          on[j * wide + i] = 1
          many++
        }
    }
  }
  return (many * fine ** 2) / turns.length
}

const packed = gunzipSync(readFileSync(new URL('../../src/plants/trees.bin', import.meta.url)))
const trees = readTrees(packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.byteLength))

function sizesOf(form) {
  const tree = trees[form]
  const [whole, ...levels] = crownLevels(form, tree.count)
  const all = covers(tree, whole, 1)
  const shape = wholeOf(tree, whole)
  return [
    1,
    ...levels.map((level) => {
      // No smaller than the leaves are, and no larger than it takes if none hides another.
      let low = 0.5,
        high = 2 * (tree.count / level.parts) ** 0.5
      for (let k = 0; k < 9; k++) {
        const middle = Math.sqrt(low * high)
        if (covers(tree, level, middle) > all || sticks(tree, shape, level, middle)) high = middle
        else low = middle
      }
      return Number(Math.sqrt(low * high).toPrecision(3))
    }),
  ]
}

if (!isMainThread && parentPort)
  parentPort.on('message', (form) => parentPort.postMessage([form, sizesOf(form)]))
else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const sizes = []
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(4, availableParallelism()) }, async () => {
      const worker = new Worker(new URL(import.meta.url))
      while (next < trees.length) {
        worker.postMessage(next++)
        const [form, list] = await new Promise((done, fail) => {
          worker.once('message', done)
          worker.once('error', fail)
        })
        sizes[form] = list
      }
      await worker.terminate()
    }),
  )
  const rows = sizes.map((list) => `  ${JSON.stringify(list).replaceAll(',', ', ')}`)
  writeFileSync(
    new URL('../../src/plants/crownSizes.json', import.meta.url),
    `[\n${rows.join(',\n')}\n]\n`,
  )
}
