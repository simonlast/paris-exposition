// How many triangles of joined shapes lie in view at four places, with this source and with that of another checkout
// beside it. It needs no card and takes a minute or two, so nobody waits for the Mac mini to hear that a hedge takes
// twice as many. What stands hidden counts as well, so only the two beside each other tell something.
//
//   HAND=/tmp/shapes.bin CUT=no node tools/makeLibrary.mjs    writes all shapes down once: 5 minutes, 3 GB
//   mkdir /tmp/live; git archive origin/main src | tar -x -C /tmp/live; ln -s $PWD/node_modules /tmp/live
//   node tools/shapeCount.mjs /tmp/shapes.bin /tmp/live 48    every 48th shape, beside what is live
//
// Few shapes stand at the court, so look at every 5th there: AT=court. PLANTS=no leaves plants out, PLANTS=only all else.
import { closeSync, openSync, fstatSync, readSync } from 'node:fs'
import { resolve } from 'node:path'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import { DataUtils } from 'three'
import { unpack } from './handed.mjs'

// Where one stands, how high the eye is, where it looks and how far up.
const places = {
  gate: [0, 1.62, 235, 0, 0],
  court: [-1.15, 1.62, 533.8, 180, -12],
  moser: [159, 1.62, -183.4, 90, -6],
  bridge: [5.5, 1.62, -28, 140, 2],
}
// A picture of 2,080 by 1,300 dots, as far as the eye sees up and down there.
const focal = 1249,
  half = [1040, 650]
const hands = 4

if (isMainThread) {
  const [file, other, every = 48] = process.argv.slice(2)
  const sums = new Map()
  const work = (hand) =>
    new Promise((done, fail) => {
      const worker = new Worker(new URL(import.meta.url), {
        workerData: { file, other: resolve(other), every: +every, hand },
      })
      worker.on('message', ({ at, kind, counts }) => {
        for (const name of [at, `${at}, ${kind}`]) {
          const sum = sums.get(name) ?? [0, 0, 0]
          sums.set(name, [sum[0] + 1, sum[1] + counts[0], sum[2] + counts[1]])
        }
      })
      worker.on('error', fail)
      worker.on('exit', done)
    })
  await Promise.all(Array.from({ length: hands }, (_, hand) => work(hand)))
  console.log('millions of triangles: the other checkout, this one, shapes looked at')
  for (const [name, [shapes, before, now]] of [...sums].sort(([a], [b]) => a.localeCompare(b)))
    console.log(
      name.padEnd(20),
      ...[before, now].map((n) => ((n * every) / 1e6).toFixed(2).padStart(7)),
      String(shapes).padStart(5),
    )
} else {
  const { file, other, every, hand } = workerData
  const sources = await Promise.all(
    [other, resolve(import.meta.dirname, '..')].map(async (root) => {
      const [{ cutShape }, { readPieces }, { quality }] = await Promise.all(
        ['marquetry/shape', 'marquetry/file', 'renderer/quality'].map(
          (name) => import(`${root}/src/${name}.ts`),
        ),
      )
      return { cutShape, readPieces, error: quality.error }
    }),
  )
  const radians = Math.PI / 180
  const views = Object.entries(places)
    .filter(([at]) => !process.env.AT || process.env.AT === at)
    .map(([at, [x, y, z, yaw, pitch]]) => {
      const [s, c] = [Math.sin(yaw * radians), Math.cos(yaw * radians)]
      const [up, flat] = [Math.sin(pitch * radians), Math.cos(pitch * radians)]
      const axes = [
        [c, 0, s],
        [-s * up, flat, c * up],
        [s * flat, up, -c * flat],
      ]
      return { at, eye: [x, y, z], axes }
    })
  const sees = ({ eye, axes }, middle, radius) => {
    const [x, y, z] = axes.map((axis) => axis.reduce((sum, v, k) => sum + v * (middle[k] - eye[k]), 0))
    return (
      z > -radius &&
      [x, y].every((v, k) => Math.abs(v) * focal - half[k] * z <= radius * Math.hypot(focal, half[k]))
    )
  }
  const moved = (m, x, y, z) => [0, 1, 2].map((k) => m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k])
  const from = openSync(file),
    size = fstatSync(from).size,
    long = Buffer.alloc(8)
  for (let at = 0, i = 0; at + 8 < size; i++) {
    readSync(from, long, 0, 8, at)
    const bytes = Number(long.readBigUInt64LE())
    at += 8 + bytes
    if (i % every || (i / every) % hands !== hand) continue
    const data = Buffer.alloc(bytes)
    readSync(from, data, 0, bytes, at - bytes)
    const { job, places } = unpack(data)
    // Smaller ones aren't cut, and those with levels of their own go by distance.
    if (job.massed?.layers || job.count < 768) continue
    if ({ no: true, only: false }[process.env.PLANTS] === !!job.massed) continue
    const { array, most, half: short, size: step } = job.numbers.find(({ name }) => name === 'position')
    const low = [Infinity, Infinity, Infinity],
      high = [-Infinity, -Infinity, -Infinity]
    for (let v = 0; v < array.length; v++) {
      const k = v % step
      if (k > 2) continue
      const metres = short ? DataUtils.fromHalfFloat(array[v]) : array[v] / most
      low[k] = Math.min(low[k], metres)
      high[k] = Math.max(high[k], metres)
    }
    const middle = low.map((v, k) => (v + high[k]) / 2),
      radius = Math.hypot(...low.map((v, k) => high[k] - v)) / 2
    const copies = Array.from({ length: places.length / 16 }, (_, c) => {
      const m = places.subarray(16 * c, 16 * c + 16)
      return { m, scale: Math.max(...[0, 4, 8].map((k) => Math.hypot(m[k], m[k + 1], m[k + 2]))) }
    })
    const there = views.map((view) =>
      copies.filter(({ m, scale }) => sees(view, moved(m, ...middle), radius * scale)),
    )
    if (!there.some(({ length }) => length)) continue
    const counts = views.map(() => [0, 0])
    for (const [n, { cutShape, readPieces, error }] of sources.entries()) {
      const made = await cutShape(job)
      if (!made) break
      const { step, steps, begin, count, ball } = readPieces(made.head)
      const taker = new Int32Array(count.length).fill(-1)
      for (let s = 0; s + 1 < begin.length; s++) taker.fill(s, begin[s], begin[s + 1])
      views.forEach((view, v) => {
        for (const { m, scale } of there[v]) {
          const will = Array.from({ length: steps.length / 5 }, (_, s) => {
            const [x, y, z, r, off] = steps.subarray(5 * s, 5 * s + 5)
            const away = Math.hypot(...moved(m, x, y, z).map((c, k) => c - view.eye[k])) - r * scale
            return off * scale <= (error * Math.max(0.1, away)) / focal
          })
          for (let p = 0; p < count.length; p++)
            if (
              (step[p] < 0 || will[step[p]]) &&
              !(taker[p] >= 0 && will[taker[p]]) &&
              sees(view, moved(m, ...ball.subarray(4 * p, 4 * p + 3)), ball[4 * p + 3] * scale)
            )
              counts[v][n] += count[p] / 3
        }
      })
    }
    const pictured = job.numbers.some(({ name }) => name.startsWith('uv'))
    const kind = job.massed ? 'plants' : pictured ? 'with pictures' : 'plain'
    views.forEach(
      ({ at }, v) => there[v].length && parentPort.postMessage({ at, kind, counts: counts[v] }),
    )
  }
  closeSync(from)
}
