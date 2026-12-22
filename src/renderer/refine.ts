import * as T from 'three'
import { clusters, loose, ready, type Clusters } from './clusters.ts'

// Shapes are cut into pieces (clusters.ts) in the background, once the scene can
// be walked in. Until then a shape is drawn as it was built, which looks the same.
type Numbers = { name: string; array: ArrayLike<number>; size: number; most: number; half: boolean }
export type Job = {
  index?: ArrayLike<number>
  from: number
  count: number
  numbers: Numbers[]
  scale: number
}
export type Cutter = (job: Job) => Promise<Clusters | undefined>

export const smallest = 256
// What a change of one is worth, in lengths of the triangles it spreads over.
const shade: Record<string, number> = { normal: 6, color: 8, tone: 8, data: 8, seat: 8 }

export function jobOf(g: T.BufferGeometry, from: number, count: number, scale: number): Job {
  return {
    index: g.index?.array,
    from,
    count,
    scale,
    numbers: Object.entries(g.attributes)
      .filter(([, a]) => !(a instanceof T.InstancedBufferAttribute))
      .map(([name, a]) => ({
        name,
        array: a.array,
        size: a.itemSize,
        most: a.normalized
          ? 2 ** (8 * a.array.BYTES_PER_ELEMENT - (/^Int/.test(a.array.constructor.name) ? 1 : 0)) - 1
          : 1,
        half: a instanceof T.Float16BufferAttribute,
      })),
  }
}

function half(v: number) {
  const e = (v >> 10) & 31,
    f = v & 1023
  return (v & 32768 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + f / 1024) : (2 ** -14 * f) / 1024)
}
const plain = ({ array, most, half: is }: Numbers) =>
  Float32Array.from(array, (v) => (is ? half(v) : v / most))

export async function cutShape({ index: list, from, count, numbers, scale }: Job) {
  await ready
  const place = numbers.find(({ name }) => name === 'position')!
  const others = numbers.filter((a) => a !== place)
  const position = plain(place)
  const n = position.length / 3
  const index = Uint32Array.from({ length: count }, (_, i) => (list ? list[from + i] : from + i))
  // Where a place is kept in other numbers, no vertex can be added.
  const mayThin = place.most === 1 && !place.half
  if (!mayThin && loose(position, index) > 0.3) return
  const size = others.reduce((sum, { size }) => sum + size, 0)
  if (size > 32) return
  const extra = new Float32Array(n * size)
  const weights: number[] = [],
    shades: number[] = []
  for (const a of others) {
    const own = plain(a)
    const first = weights.length
    for (let i = 0; i < n; i++)
      for (let k = 0; k < a.size; k++) extra[i * size + first + k] = own[i * a.size + k]
    // A picture may slide by as much as the surface may move. What a finish made
    // up for itself must stay as it is.
    const weight = /^uv/.test(a.name)
      ? stretch(position, own, index, a.size)
      : a.name in shade
        ? 0
        : 1 / scale
    for (let k = 0; k < a.size; k++) {
      weights.push(weight)
      shades.push(shade[a.name] ?? 0)
    }
  }
  return clusters(position, index, extra, weights, shades, mayThin)
}
// Metres of surface for one step across a picture.
function stretch(p: Float32Array, uv: Float32Array, index: Uint32Array, size: number) {
  let far = 0,
    across = 0
  for (let i = 0; i < index.length; i += 3) {
    const [a, b] = [index[i], index[i + 1]]
    far += Math.hypot(p[3 * a] - p[3 * b], p[3 * a + 1] - p[3 * b + 1], p[3 * a + 2] - p[3 * b + 2])
    across += Math.hypot(uv[size * a] - uv[size * b], uv[size * a + 1] - uv[size * b + 1])
  }
  return across > 0 ? far / across : 0
}

// A few workers that take one shape after another. A page that is walked in
// needs the rest of the machine.
export function cutters(alone = false) {
  const cores = navigator.hardwareConcurrency || 4
  const count = alone ? cores : Math.max(1, Math.min(4, cores - 3))
  type Task = { job: Job; done: (c: Clusters | undefined) => void; failed: (e: Error) => void }
  const waiting: Task[] = []
  const free: Worker[] = []
  const next = () => {
    while (free.length && waiting.length) {
      const worker = free.pop()!
      const { job, done, failed } = waiting.shift()!
      const end = (then: () => void) => {
        free.push(worker)
        then()
        next()
      }
      worker.onmessage = ({ data }: MessageEvent<Clusters | undefined>) => end(() => done(data))
      worker.onerror = (event) => end(() => failed(new Error(event.message || 'Cannot cut a shape')))
      worker.postMessage(job)
    }
  }
  for (let i = 0; i < count; i++)
    free.push(new Worker(new URL('./refine.worker.ts', import.meta.url), { type: 'module' }))
  const all = [...free]
  const cut: Cutter = (job) =>
    new Promise((done, failed) => {
      waiting.push({ job, done, failed })
      next()
    })
  return { cut, end: () => all.forEach((worker) => worker.terminate()) }
}
