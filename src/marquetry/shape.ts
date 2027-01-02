import * as T from 'three'
import { MeshoptEncoder } from 'meshoptimizer/encoder'
import { clusters, keeps, loose, mostBeyond, ofTheirOwn, ready as cutter, fewest } from './cut.ts'
import { layered, type Layer } from './layered.ts'
import { measured, type Look } from './measure.ts'
import { writePieces, type Grain } from './file.ts'
import type { Layout } from './sheet.ts'
import { whereOf } from './apart.ts'

const ready = Promise.all([cutter, MeshoptEncoder.ready])

// Shapes are cut into pieces (clusters.ts) in the background, once the scene can
// be walked in. Until then a shape is drawn as it was built, which looks the same.
type Numbers = { name: string; array: ArrayLike<number>; size: number; most: number; half: boolean }
export type Job = {
  index?: ArrayLike<number>
  from: number
  count: number
  numbers: Numbers[]
  scale: number
  /**
   * Whether it is a mass of leaves, in which nobody misses one if the others grow. Only who
   * makes a shape can know, and says so in `userData.massed`: curved roofs of loose tiles
   * look the same to a rule, and get holes.
   */
  massed?: Massed
  /** How the numbers of a vertex lie together on the card. */
  layout: Layout
  /** Where its pieces lie in the library, if its numbers stayed behind (apart.ts). */
  where?: number[]
}
/** A shape in pieces, ready to be kept or sent (file.ts). */
import type { Source } from './store.ts'
export type Packed = {
  head: Uint32Array<ArrayBuffer>
  body: Uint8Array<ArrayBuffer>
  /** Where the body is, if it did not come along. */
  source?: Source
}
export type Cutter = (job: Job) => Promise<Packed | undefined>

/**
 * A mass of leaves. Number `at` of the list `by` may tell leaves from petals. `mixes` names the lists, and how many numbers of each, that are a look which a leaf can
 * take over from others, such as its tone.
 */
export type Massed = boolean | { by?: string; at?: number; mixes?: Record<string, number> } | Layers
/**
 * Not a mass, but a shape that knows how it gets simpler (layered.ts): its list holds it several times over,
 * and it is drawn with the first of them.
 */
export type Layers = { layers: Layer[] }
export const layersOf = (massed?: Massed) =>
  typeof massed === 'object' && 'layers' in massed ? massed.layers : undefined

export const smallest = 256
// What a change of one is worth, in lengths of the triangles it spreads over.
const shade: Record<string, number> = { normal: 6, color: 8, tone: 8, data: 8, seat: 8 }
// How much light or colour a change of one makes, for those that show.
const shows: Record<string, number> = { normal: 1, color: 1, tone: 1, data: 1, seat: 1 }
// The same for a pattern that has moved by a dot.
const slid = 0.5

export function jobOf(
  g: T.BufferGeometry,
  from: number,
  count: number,
  scale: number,
  layout: Layout,
): Job {
  const where = whereOf(g, from, count, scale, layout)
  return {
    layout,
    ...(where && { where }),
    index: g.index?.array,
    from,
    count,
    scale,
    massed: g.userData.massed,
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

/** A shape with all its steps, each with the error that it shows, before it is packed. */
export async function stepsOf({ index: list, from, count, numbers, scale, massed }: Job) {
  await ready
  const place = numbers.find(({ name }) => name === 'position')!
  const others = numbers.filter((a) => a !== place)
  let position = plain(place)
  // Short numbers are often kept by fours.
  if (place.size === 4) position = position.filter((_, i) => i % 4 < 3)
  const n = position.length / 3
  const index = Uint32Array.from({ length: count }, (_, i) => (list ? list[from + i] : from + i))
  // Half numbers are too rough for leaves that grow.
  const mayThin = !place.half
  if (!mayThin && loose(position, index) > 0.3) return
  const size = others.reduce((sum, { size }) => sum + size, 0)
  if (size > 32) return
  const extra = new Float32Array(n * size)
  const weights: number[] = [],
    shades: number[] = []
  const at: Record<string, number> = {}
  const looks: Look[] = []
  for (const a of others) {
    const own = plain(a)
    const first = (at[a.name] = weights.length)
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
      if (a.name in shows) looks.push({ at: first + k, weight: shows[a.name] })
      else if (/^uv/.test(a.name)) looks.push({ at: first + k, weight: slid, slides: weight })
    }
  }
  const layers = layersOf(massed)
  const told = typeof massed === 'object' && !('layers' in massed) ? massed : undefined
  const sort = numbers.find(({ name }) => name === told?.by)
  const sorts = sort && Array.from({ length: n }, (_, i) => sort.array[i * sort.size + (told!.at ?? 0)])
  const mixes =
    told?.mixes &&
    others.flatMap(({ name, size }) =>
      Array.from({ length: size }, (_, k) => k < (told.mixes![name] ?? 0)),
    )
  const loosely = !!massed && !layers
  const shape = layers
    ? layered(position, list!, layers)
    : clusters(
        position,
        index,
        extra,
        weights,
        shades,
        mayThin,
        loosely,
        sorts,
        mixes,
        loosely ? fewest : undefined,
      )
  // All shapes of a scene come by here, so this looks after every step of every one of them.
  const { beyond } = keeps(shape, position)
  if (beyond > 1.01 * mostBeyond)
    throw Error(`A step reaches ${Math.round(100 * beyond)} % beyond a shape of ${count / 3} triangles`)
  if (!layers) measured(shape, position, extra, size, looks, loosely)
  return { shape, position, extra, size, weights, at, told }
}

export async function cutShape(job: Job): Promise<Packed | undefined> {
  const made = await stepsOf(job)
  if (!made) return
  const { shape, position, size: across, weights, at, told } = made
  const { numbers, scale, layout } = job
  const n = position.length / 3
  const own = ofTheirOwn(shape)
  // Those that a simpler step added stand elsewhere, and are like another.
  const like = own.from.map((v) => (v < n ? v : shape.like[v - n]))
  const stride = 16 * layout.texels
  const rows = new Uint8Array(own.from.length * stride)
  const grains: Grain[] = []
  for (const { name, word, size, type, one } of layout.fields) {
    const a = numbers.find((a) => a.name === name)
    if (!a) return
    const step = grainOf(
      name,
      type,
      one,
      scale,
      () => side(position),
      () => weights[at[name]],
    )
    if (step) grains.push({ at: 4 * word, size: Math.min(size, a.size), step, real: type === 'float' })
    const list = plain(a)
    const [write, wide] = writers[type]
    const least = type[0] === 'u' ? 0 : -one
    const view = new DataView(rows.buffer)
    like.forEach((v, i) => {
      for (let k = 0; k < Math.min(size, a.size); k++) {
        const added = own.from[i] - n
        const value =
          (added >= 0 && k < (told?.mixes?.[name] ?? 0)
            ? shape.looks[across * added + at[name] + k]
            : list[v * a.size + k]) * one
        write(
          view,
          i * stride + 4 * word + k * wide,
          one > 1 ? Math.round(Math.max(least, value)) : value,
        )
      }
    })
    if (name !== 'position') continue
    // What grows beyond the numbers there are stops at the last one.
    const top = one > 1 ? one : type === 'byte' ? 127 : 32767
    const whole = (value: number) =>
      Math.round(Math.min(1, Math.max(-1, value / (one > 1 ? 1 : top))) * top)
    own.from.forEach((v, i) => {
      if (v < n) return
      for (let k = 0; k < 3; k++) {
        const value = shape.stand[3 * (v - n) + k]
        write(view, i * stride + 4 * word + k * wide, type === 'float' ? value : whole(value))
      }
    })
  }
  return writePieces(shape, own, rows, stride, MeshoptEncoder, grains)
}
// Places keep to an eighth of a millimetre in the scene or a few thousandths of a small shape,
// pictures slide by no more, and directions keep to a thirtieth of a degree. That is half a
// step. Steps are powers of two, so that numbers which are round already stay as they are.
const finest = 2 ** -12
function grainOf(
  name: string,
  type: string,
  one: number,
  scale: number,
  wide: () => number,
  metres: () => number,
) {
  const step = (metres: number, most: number) =>
    metres > 0 && most > 0 ? 2 ** Math.floor(Math.log2(Math.min(most, finest / (metres * scale)))) : 0
  if (name === 'normal') return type === 'short' ? 32 : 0
  if (type !== 'float' && type !== 'short') return 0
  const fine =
    name === 'position' ? step(1, wide() / 4096) : /^uv/.test(name) ? step(metres(), 1 / 4096) : 0
  if (type === 'float') return fine
  const whole = Math.floor(fine * one)
  return whole > 1 ? whole : 0
}
type Write = (to: DataView, at: number, value: number) => void
const writers: Record<string, [write: Write, bytes: number]> = {
  float: [(to, at, v) => to.setFloat32(at, v, true), 4],
  half: [(to, at, v) => to.setUint16(at, T.DataUtils.toHalfFloat(v), true), 2],
  uint: [(to, at, v) => to.setUint32(at, v, true), 4],
  short: [(to, at, v) => to.setInt16(at, v, true), 2],
  ushort: [(to, at, v) => to.setUint16(at, v, true), 2],
  byte: [(to, at, v) => to.setInt8(at, v), 1],
  ubyte: [(to, at, v) => to.setUint8(at, v), 1],
}
function side(p: Float32Array) {
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity]
  p.forEach((v, i) => {
    lo[i % 3] = Math.min(lo[i % 3], v)
    hi[i % 3] = Math.max(hi[i % 3], v)
  })
  return Math.max(...hi.map((v, k) => v - lo[k]))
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
// needs the rest of the machine. More than four at once ask for so many files that
// Chrome turns some down.
export function cutters(alone = false) {
  const cores = navigator.hardwareConcurrency || 4
  const count = Math.min(4, alone ? cores : Math.max(1, cores - 3))
  type Task = { job: Job; done: (c: Packed | undefined) => void; failed: (e: Error) => void }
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
      worker.onmessage = ({ data }: MessageEvent<Packed | undefined>) => end(() => done(data))
      worker.onerror = (event) => end(() => failed(new Error(event.message || 'Cannot cut a shape')))
      worker.postMessage(job)
    }
  }
  for (let i = 0; i < count; i++)
    free.push(new Worker(new URL('./cut.worker.ts', import.meta.url), { type: 'module' }))
  const all = [...free]
  const cut: Cutter = (job) =>
    new Promise((done, failed) => {
      waiting.push({ job, done, failed })
      next()
    })
  return { cut, end: () => all.forEach((worker) => worker.terminate()) }
}
