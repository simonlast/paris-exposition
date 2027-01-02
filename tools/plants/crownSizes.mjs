// How large the leaves of every simpler crown have to be to cover as much of the sky as all leaves do, and to let as
// much light through its middle.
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
// From where a tree is looked at: about its trunk, and how far from above. The sun looks as well, and where it finds no
// gap any more the lawn below turns from flecks of light into one dark patch.
const views = [
  [0.3, 0],
  [1.35, 0.35],
  [2.4, 0.8],
]
/** What share of its width counts as the middle of a crown. */
const middle = 0.55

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
/**
 * Square metres of sky that a crown covers on this level, if its leaves are `swell` times their own size, and the share of
 * its middle where light comes through.
 */
export function covers(tree, { shape, parts }, swell) {
  const g = leavesOf(tree, { shape, parts }, swell)
  const p = g.attributes.position.array,
    index = g.index.array
  const half = Math.hypot(tree.radius, (tree.top - tree.base) / 2) + 1,
    up = (tree.top + tree.base) / 2
  const wide = Math.ceil((2 * half) / fine),
    high = wide
  const X = new Float32Array(p.length / 3),
    Y = new Float32Array(p.length / 3)
  const near = (middle * tree.radius) / fine
  let many = 0,
    inside = 0,
    shut = 0
  for (const [turn, lift] of views) {
    const on = new Uint8Array(wide * high)
    const [c, d, e, f] = [Math.cos(turn), Math.sin(turn), Math.cos(lift), Math.sin(lift)]
    for (let v = 0; v < X.length; v++) {
      const [x, y, z] = [p[3 * v], p[3 * v + 1] - up, p[3 * v + 2]]
      X[v] = (x * c + z * d + half) / fine
      Y[v] = (y * e - (z * c - x * d) * f + half) / fine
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
    for (let j = 0; j < high; j++)
      for (let i = 0; i < wide; i++)
        if (Math.hypot(i + 0.5 - wide / 2, j + 0.5 - high / 2) < near) {
          inside++
          shut += on[j * wide + i]
        }
  }
  return { sky: (many * fine ** 2) / views.length, light: 1 - shut / inside }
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
        const size = Math.sqrt(low * high)
        const { sky, light } = covers(tree, level, size)
        if (sky > all.sky || light < all.light || sticks(tree, shape, level, size)) high = size
        else low = size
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
