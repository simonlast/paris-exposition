// Draws joined shapes as one sees them from any spot, whole above and as simple as the page takes them below. It
// needs no card and takes half a minute to a few minutes, so nobody waits for the Mac mini to see what a limit does.
// No pictures, no shadows, no trees and nothing that is never joined: only shapes, in plain light.
//
//   HAND=/tmp/shapes.bin CUT=no node tools/makeLibrary.mjs     writes all shapes down once: 5 minutes, 3 GB
//   node tools/shapeView.mjs /tmp/shapes.bin out.png -0.47,1.72,123.76,-75.4,4
//
// The spot is x, y and z of the eye, then which way it looks and how far up, in degrees. TALL=.3 draws a part of the
// picture larger, as simple as it is in the whole one. FAR=100 takes shapes up to so many metres away, usually 60.
// ERROR=1.3 is the limit in place of the usual one. Then it lists what differs most: how many dots each shape has,
// how much of that the simpler one covers, and how light that is. Both should be near 100.
import { closeSync, fstatSync, openSync, readSync } from 'node:fs'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import sharp from 'sharp'
import { DataUtils } from 'three'
import { quality } from '../src/renderer/quality.ts'
import { stepsOf } from '../src/marquetry/shape.ts'
import { unpack } from './handed.mjs'

const hands = 4,
  sharper = 2 // Points across a dot of the picture.
const [wide, high] = [1040 * sharper, 650 * sharper]
// A picture of 2,080 by 1,300 dots, as far as the eye sees up and down there.
const dots = 1249
const focal = high / Number(process.env.TALL ?? 1300 / dots)
const error = Number(process.env.ERROR ?? quality.error),
  far = Number(process.env.FAR ?? 60)
const sky = [0.5, 0.7, 0.95]
const empty = () => ({
  depth: new Float32Array(wide * high).fill(Infinity),
  colour: new Float32Array(3 * wide * high),
  shape: new Int32Array(wide * high).fill(-1),
  triangles: 0,
})
const length = (v) => Math.hypot(...v)
const moved = (m, x, y, z) => [0, 1, 2].map((k) => m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k])

if (isMainThread) await main()
else work()

async function main() {
  const [file, out, spot] = process.argv.slice(2)
  const both = [empty(), empty()],
    names = new Map()
  await Promise.all(
    Array.from(
      { length: hands },
      (_, hand) =>
        new Promise((done, fail) => {
          const worker = new Worker(new URL(import.meta.url), {
            workerData: { file, spot: spot.split(',').map(Number), hand },
          })
          worker.on('message', ({ drawn, told }) => {
            for (const [i, name] of told) names.set(i, name)
            drawn.forEach((one, n) => {
              both[n].triangles += one.triangles
              for (let i = 0; i < wide * high; i++) {
                if (one.depth[i] >= both[n].depth[i]) continue
                both[n].depth[i] = one.depth[i]
                both[n].shape[i] = one.shape[i]
                for (let c = 0; c < 3; c++) both[n].colour[3 * i + c] = one.colour[3 * i + c]
              }
            })
          })
          worker.on('error', fail)
          worker.on('exit', done)
        }),
    ),
  )
  const [width, height] = [wide / sharper, high / sharper]
  const bytes = Buffer.alloc(6 * width * height)
  both.forEach(({ depth, colour }, n) => {
    for (let i = 0; i < bytes.length / 2; i++) {
      const c = i % 3,
        x = ((i - c) / 3) % width,
        y = Math.floor(i / 3 / width)
      let sum = 0
      for (let p = 0; p < sharper ** 2; p++) {
        const at = (y * sharper + Math.floor(p / sharper)) * wide + x * sharper + (p % sharper)
        sum += depth[at] === Infinity ? sky[c] : colour[3 * at + c]
      }
      bytes[(n * bytes.length) / 2 + i] = 255 * Math.min(1, sum / sharper ** 2) ** (1 / 2.2)
    }
  })
  await sharp(bytes, { raw: { width, height: 2 * height, channels: 3 } })
    .png()
    .toFile(out)
  console.log(
    'millions of triangles:',
    both.map(({ triangles }) => (triangles / 1e6).toFixed(2)).join(' whole, ') + ' drawn',
  )
  const sums = new Map()
  both.forEach(({ shape, colour }, n) =>
    shape.forEach((i, at) => {
      if (i < 0) return
      const sum = sums.get(i) ?? { dots: [0, 0], light: [0, 0], off: 0 }
      sums.set(i, sum)
      sum.dots[n]++
      sum.light[n] += colour[3 * at + 1]
      if (!n && Math.abs(colour[3 * at + 1] - both[1].colour[3 * at + 1]) > 0.15) sum.off++
    }),
  )
  console.log('  dots cover light   off')
  for (const [i, { dots, light, off }] of [...sums].sort(([, a], [, b]) => b.off - a.off).slice(0, 24)) {
    const share = (v) => `${Math.round(100 * v)}%`.padStart(6)
    console.log(
      String(Math.round(dots[0] / sharper ** 2)).padStart(6) + share(dots[1] / dots[0]),
      share(light[1] / dots[1] / (light[0] / dots[0])) + share(off / dots[0]),
      ' ' + names.get(i),
    )
  }
}

async function work() {
  const { file, spot, hand } = workerData
  const eye = spot.slice(0, 3),
    [yaw, pitch] = spot.slice(3).map((v) => (v * Math.PI) / 180)
  const [s, c, up, flat] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)]
  const axes = [
    [c, 0, s],
    [-s * up, flat, c * up],
    [s * flat, up, -c * flat],
  ]
  const seen = (p) => axes.map((axis) => axis.reduce((sum, v, k) => sum + v * (p[k] - eye[k]), 0))
  const inView = (p, r) => {
    const [x, y, z] = seen(p)
    return (
      z > -r &&
      Math.abs(x) * focal - (wide / 2) * z <= r * Math.hypot(focal, wide / 2) &&
      Math.abs(y) * focal - (high / 2) * z <= r * Math.hypot(focal, high / 2)
    )
  }
  const drawn = [empty(), empty()],
    told = []
  for (const [i, job, places, name] of jobs(file, hand)) {
    if (job.massed?.layers) continue
    const given = job.numbers.find(({ name }) => name === 'position')
    const { middle, radius } = ballOf(given)
    const copies = Array.from({ length: places.length / 16 }, (_, k) => {
      const m = places.subarray(16 * k, 16 * k + 16)
      const scale = Math.max(...[0, 4, 8].map((k) => length(m.subarray(k, k + 3))))
      const at = moved(m, ...middle)
      return { m, scale, at, away: length(at.map((v, k) => v - eye[k])) - radius * scale }
    }).filter(
      ({ at, scale, away }) =>
        away < far && radius * scale * focal > 2 * Math.max(0.1, away) && inView(at, radius * scale),
    )
    if (!copies.length) continue
    // Small ones aren't cut.
    const made = (job.count >= 768 && (await stepsOf(job))) || uncut(job, given)
    told.push([
      i,
      `${name} ${job.count / 3} triangles, ${places.length / 16} times${job.massed ? ', a plant' : ''}`,
    ])
    for (const { m, scale } of copies) put(i, job, made, m, scale)
  }
  parentPort.postMessage({ drawn, told })

  function put(i, job, { shape, position, extra, size }, m, scale) {
    const n = position.length / 3,
      all = n + shape.stand.length / 3
    const place = (v, k) => (v < n ? position[3 * v + k] : shape.stand[3 * (v - n) + k])
    const look = (v, k) => (v < n ? extra[size * v + k] : shape.looks[size * (v - n) + k])
    const lists = {}
    let first = 0
    for (const { name, size } of job.numbers)
      if (name !== 'position') {
        lists[name] = { first, size }
        first += size
      }
    const at = new Float32Array(3 * all),
      light = new Float32Array(3 * all),
      colour = new Float32Array(3 * all).fill(0.72)
    for (let v = 0; v < all; v++) {
      at.set(seen(moved(m, place(v, 0), place(v, 1), place(v, 2))), 3 * v)
      if (lists.normal)
        for (let k = 0; k < 3; k++)
          for (let j = 0; j < 3; j++) light[3 * v + k] += m[4 * j + k] * look(v, lists.normal.first + j)
      if (lists.color)
        for (let k = 0; k < 3; k++)
          colour[3 * v + k] = look(v, lists.color.first + Math.min(k, lists.color.size - 1))
    }
    const { step, steps, begin, from, first: starts, count, index } = shape
    const will = Array.from({ length: steps.length / 5 }, (_, s) => {
      const [x, y, z, r, off] = steps.subarray(5 * s, 5 * s + 5)
      const away = length(moved(m, x, y, z).map((v, k) => v - eye[k])) - r * scale
      return off * scale <= (error * Math.max(0.1, away)) / dots
    })
    const taker = new Int32Array(count.length).fill(-1)
    for (let s = 0; s + 1 < begin.length; s++)
      for (let k = begin[s]; k < begin[s + 1]; k++) taker[from[k]] = s
    count.forEach((many, p) => {
      const triangles = index.subarray(starts[p], starts[p] + many)
      if (step[p] < 0) draw(drawn[0], i, triangles, at, light, colour)
      if ((step[p] < 0 || will[step[p]]) && !(taker[p] >= 0 && will[taker[p]]))
        draw(drawn[1], i, triangles, at, light, colour)
    })
  }
}

/** Every fourth shape of the file: which one it is, the shape, where its copies stand, and its name. */
function* jobs(file, hand) {
  const from = openSync(file),
    size = fstatSync(from).size,
    long = Buffer.alloc(8)
  for (let at = 0, i = 0; at + 8 < size; i++) {
    readSync(from, long, 0, 8, at)
    const bytes = Number(long.readBigUInt64LE())
    at += 8 + bytes
    if (i % hands !== hand) continue
    const data = Buffer.alloc(bytes)
    readSync(from, data, 0, bytes, at - bytes)
    const { job, places, mark } = unpack(data)
    yield [i, job, places, mark?.name ?? i]
  }
  closeSync(from)
}
function metres({ array, size, half, most }) {
  const all = Float32Array.from(array, (v) => (half ? DataUtils.fromHalfFloat(v) : v / most))
  return size === 4 ? all.filter((_, i) => i % 4 < 3) : all
}
function ballOf(position) {
  const low = [Infinity, Infinity, Infinity],
    top = [-Infinity, -Infinity, -Infinity]
  metres(position).forEach((v, i) => {
    low[i % 3] = Math.min(low[i % 3], v)
    top[i % 3] = Math.max(top[i % 3], v)
  })
  return {
    middle: low.map((v, k) => (v + top[k]) / 2),
    radius: length(low.map((v, k) => top[k] - v)) / 2,
  }
}
/** A shape in one piece, as `stepsOf` gives one with steps. */
function uncut({ index, from, count, numbers }, given) {
  const position = metres(given),
    others = numbers.filter((a) => a !== given)
  const n = position.length / 3,
    size = others.reduce((sum, { size }) => sum + size, 0)
  const extra = new Float32Array(n * size)
  let first = 0
  for (const { array, size: own, half, most } of others) {
    for (let v = 0; v < n * own; v++)
      extra[Math.floor(v / own) * size + first + (v % own)] = half
        ? DataUtils.fromHalfFloat(array[v])
        : array[v] / most
    first += own
  }
  const none = new Float32Array(0)
  const shape = {
    index: Uint32Array.from({ length: count }, (_, i) => (index ? index[from + i] : from + i)),
    first: [0],
    count: [count],
    step: [-1],
    steps: none,
    begin: [0],
    from: [],
    stand: none,
    looks: none,
  }
  return { shape, position, extra, size }
}
/** Draws triangles that stand as the eye has them: to the right, up and ahead. */
function draw(to, shape, index, at, light, colour) {
  to.triangles += index.length / 3
  for (let t = 0; t < index.length; t += 3) {
    const a = 3 * index[t],
      b = 3 * index[t + 1],
      c = 3 * index[t + 2]
    if (Math.min(at[a + 2], at[b + 2], at[c + 2]) < 0.05) continue
    const an = 1 / at[a + 2],
      bn = 1 / at[b + 2],
      cn = 1 / at[c + 2]
    const ax = wide / 2 + focal * at[a] * an,
      ay = high / 2 - focal * at[a + 1] * an,
      bx = wide / 2 + focal * at[b] * bn,
      by = high / 2 - focal * at[b + 1] * bn,
      cx = wide / 2 + focal * at[c] * cn,
      cy = high / 2 - focal * at[c + 1] * cn
    const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
    if (!area) continue
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)),
      x1 = Math.min(wide - 1, Math.max(ax, bx, cx) - 0.5),
      y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)),
      y1 = Math.min(high - 1, Math.max(ay, by, cy) - 0.5)
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const u = x + 0.5,
          v = y + 0.5
        const p = ((bx - u) * (cy - v) - (cx - u) * (by - v)) / area,
          q = ((cx - u) * (ay - v) - (ax - u) * (cy - v)) / area,
          r = 1 - p - q
        if (p < 0 || q < 0 || r < 0) continue
        const depth = 1 / (p * an + q * bn + r * cn),
          dot = y * wide + x
        if (depth >= to.depth[dot]) continue
        to.depth[dot] = depth
        to.shape[dot] = shape
        const nx = p * light[a] + q * light[b] + r * light[c],
          ny = p * light[a + 1] + q * light[b + 1] + r * light[c + 1],
          nz = p * light[a + 2] + q * light[b + 2] + r * light[c + 2]
        const long = Math.hypot(nx, ny, nz) || 1
        const bright = 0.25 + (0.15 * ny + 0.8 * Math.max(0, -0.45 * nx + 0.62 * ny + 0.64 * nz)) / long
        for (let k = 0; k < 3; k++)
          to.colour[3 * dot + k] = bright * (p * colour[a + k] + q * colour[b + k] + r * colour[c + k])
      }
  }
}
