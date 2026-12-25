// Bake distances to the road edge, sett paving and built footprints.
// Trace the kerbs at the same time. Red and green are signed over 8 m either side. Blue is 0 to 8 m.
// Run node tools/groundZones.mjs after moving a plot or a kerb. Add --check
// to compare without writing.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { availableParallelism } from 'node:os'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { PNG } from 'pngjs'
import { chart, kerbPaths, roadway, setts, southEnd } from '../src/ground/layout.ts'
import { clearGround } from '../src/world/model.ts'

const { x: x0, z: z0, width: w, height: h, cell, range } = chart
const at = (i, j) => {
  const x = x0 + (i + 0.5) * cell,
    z = z0 + (j + 0.5) * cell
  return [z > 0 ? Math.min(x, southEnd) : x, z]
}
// Every worker measures each nth row: whether it is built on, and the metres to
// the road edge and into the setts.
if (!isMainThread) {
  const { first, every } = workerData
  for (let j = first; j < h; j += every) {
    const row = new Float32Array(3 * w)
    for (let i = 0; i < w; i++) {
      const p = at(i, j)
      row.set([clearGround(...p) ? 1e3 : 0, roadway(...p), setts(...p)], 3 * i)
    }
    parentPort.postMessage({ j, row })
  }
  parentPort.close()
  process.exit()
}
const far = new Float32Array(w * h),
  edges = new Float32Array(2 * w * h)
const every = Math.min(4, availableParallelism())
let measured = 0
const measuring = Promise.all(
  Array.from(
    { length: every },
    (_, first) =>
      new Promise((done, fail) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: { first, every } })
        worker.on('message', ({ j, row }) => {
          measured++
          for (let i = 0; i < w; i++) {
            far[j * w + i] = row[3 * i]
            edges.set(row.subarray(3 * i + 1, 3 * i + 3), 2 * (j * w + i))
          }
        })
        worker.on('error', fail)
        worker.on('exit', done)
      }),
  ),
)
// This takes a while too, so trace the kerbs while the workers measure.
const paths = kerbPaths()
await measuring
assert.equal(measured, h, 'A row of the ground was not measured.')
// Two chamfer sweeps. Errors stay under 9 % of the distance.
for (const [from, to, by] of [
  [0, w * h, 1],
  [w * h - 1, -1, -1],
])
  for (let k = from; k !== to; k += by) {
    const i = k % w
    const near = (di, dj, cost) => {
      const u = i + di * by,
        v = k + (dj * w + di) * by
      if (u >= 0 && u < w && v >= 0 && v < w * h) far[k] = Math.min(far[k], far[v] + cost * cell)
    }
    near(-1, 0, 1)
    near(0, -1, 1)
    near(-1, -1, Math.SQRT2)
    near(1, -1, Math.SQRT2)
  }
const png = new PNG({ width: w, height: h, colorType: 2 })
const signed = (d) => Math.max(0, Math.min(255, Math.round(127.5 + (d / range) * 127.5)))
for (let j = 0; j < h; j++)
  for (let i = 0; i < w; i++) {
    const k = 4 * (j * w + i)
    png.data[k] = signed(edges[k / 2])
    png.data[k + 1] = signed(edges[k / 2 + 1])
    png.data[k + 2] = Math.min(255, Math.round((far[j * w + i] / range) * 255))
    png.data[k + 3] = 255
  }
// Keep the points of a run that stray more than 15 mm from the chord.
function thin(points) {
  const [a, b] = [points[0], points.at(-1)]
  let worst = 0,
    split = 0
  for (let i = 1; i < points.length - 1; i++) {
    const t = i / (points.length - 1)
    const d = Math.hypot(...[0, 1].map((k) => points[i][k] - a[k] - t * (b[k] - a[k])))
    if (d > worst) [worst, split] = [d, i]
  }
  if (worst < 0.015) return [a, b]
  return [...thin(points.slice(0, split + 1)).slice(0, -1), ...thin(points.slice(split))]
}
// Resample every kerb at close to one metre, the length of a stone. Store
// x, z and the number of stones from the start.
const kerbs = paths.map(({ points, closed }) => {
  if (closed) points.push(points[0])
  const run = [0]
  for (let i = 1; i < points.length; i++)
    run.push(run[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
  const n = Math.round(run.at(-1))
  const line = []
  for (let k = 0, i = 1; k <= n; k++) {
    const s = (k / n) * run.at(-1)
    while (i < run.length - 1 && run[i] < s) i++
    const t = (s - run[i - 1]) / (run[i] - run[i - 1] || 1)
    line.push([
      ...[0, 1].map((axis) => +(points[i - 1][axis] * (1 - t) + points[i][axis] * t).toFixed(3)),
      k,
    ])
  }
  // Split a loop first. Its two ends share a point.
  const middle = closed ? n >> 1 : n
  const kept = closed
    ? [...thin(line.slice(0, middle + 1)).slice(0, -1), ...thin(line.slice(middle))]
    : thin(line)
  return { closed, line: kept.flat() }
})
const path = 'src/ground/zones.png',
  kerbFile = 'src/ground/kerbs.json'
if (process.argv.includes('--check')) {
  assert.ok(
    PNG.sync.read(readFileSync(path)).data.equals(png.data),
    'Outdated ground zones. Run node tools/groundZones.mjs.',
  )
  assert.deepEqual(JSON.parse(readFileSync(kerbFile, 'utf8')), kerbs)
  console.log(path, kerbFile, 'are current')
} else {
  writeFileSync(path, PNG.sync.write(png, { colorType: 2 }))
  writeFileSync(kerbFile, JSON.stringify(kerbs) + '\n')
  console.log(path, kerbFile)
}
