import * as T from 'three'
import { onlyOnCard } from '../../renderer/pictures.ts'
import { arrive } from '../../loading/arrive.ts'
import { unsqueeze } from './squeeze.ts'

// How each kind of flag moves, as recorded by tools/flags/bake.mjs: where every
// point is, ten times a second, for half a minute that runs on into itself.
type Entry = Pick<Kind, 'nx' | 'ny' | 'fps' | 'count'> & {
  low: number[]
  high: number[]
  mean: number[]
  places: { at: number; sizes: number[] }[]
  light: { at: number; sizes: number[] }[]
}
export type Kind = {
  nx: number
  ny: number
  fps: number
  count: number
  low: number[]
  high: number[]
  // The mean place of every point, in metres.
  mean: Float32Array
  // How far it is from there at each moment, as half floats, four to a point.
  places: Uint16Array<ArrayBuffer>
  // What the other folds leave open to a coarser net of points: which way, and
  // how much, in bytes.
  light: Uint8Array<ArrayBuffer>
  lightSize: number[]
}
const known = new Map<string, Kind>()
export const clothKind = (name: string) => known.get(name)

const half = T.DataUtils.toHalfFloat
/** How many share the unpacking. */
export const hands = 3
// Whose kind is whose: the largest first, each to whoever has least so far.
function share(kinds: Record<string, Entry>, hand: number) {
  const has = Array.from({ length: hands }, () => 0)
  const work = ([, { places }]: [string, Entry]) => places[0].sizes.reduce((a, b) => a * b)
  return Object.entries(kinds)
    .sort((a, b) => work(b) - work(a))
    .filter((one) => {
      const least = has.indexOf(Math.min(...has))
      has[least] += work(one)
      return least === hand
    })
}
// Unzipped bytes in, kinds out. Takes about a second, so the page does it aside, each of
// its `hands` a part.
export function unpackCloth(bytes: ArrayBuffer, hand?: number) {
  const [size] = new Uint32Array(bytes, 0, 1)
  const { step, shadeStep, kinds } = JSON.parse(
    new TextDecoder().decode(new Uint8Array(bytes, 4, size)),
  ) as {
    step: number
    shadeStep: number
    kinds: Record<string, Entry>
  }
  const read = ({ at, sizes }: Entry['places'][0], by: number) => {
    const n = sizes.reduce((a, b) => a * b)
    const kept = new Uint8Array(bytes, 4 + size + at, 2 * n)
    const whole = new Int16Array(n)
    for (let i = 0; i < n; i++) {
      const z = kept[i] | (kept[n + i] << 8)
      whole[i] = z & 1 ? -(z + 1) >> 1 : z >> 1
    }
    return unsqueeze(whole, sizes, by)
  }
  const mine = hand === undefined ? Object.entries(kinds) : share(kinds, hand)
  return mine.map(([name, { mean, places, light, ...rest }]) => {
    const moved = new Uint16Array(places[0].sizes[0] * places[0].sizes[1] * places[0].sizes[2] * 4)
    places.forEach((list, e) => read(list, step).forEach((v, i) => (moved[4 * i + e] = half(v))))
    const lightSize = light[0].sizes
    const seen = new Uint8Array(lightSize[0] * lightSize[1] * lightSize[2] * 4)
    light.forEach((list, e) =>
      read(list, shadeStep).forEach(
        (v, i) => (seen[4 * i + e] = T.MathUtils.clamp(e < 3 ? (v / 3 + 0.5) * 255 : v * 255, 0, 255)),
      ),
    )
    return [
      name,
      { ...rest, mean: Float32Array.from(mean, (v) => v / 2000), places: moved, light: seen, lightSize },
    ] as const
  })
}
/** Once all flags are up, only their pictures still hold the recordings. */
export function leaveCloth() {
  for (const kind of known.values())
    Object.assign(kind, { places: new Uint16Array(0), light: new Uint8Array(0) })
}
export const keepCloth = (kinds: ReturnType<typeof unpackCloth>) =>
  kinds.forEach(([name, kind]) => known.set(name, kind))

async function unpackAside(file: Promise<Blob>, hand: number) {
  const worker = new Worker(new URL('./cloth.worker.ts', import.meta.url), { type: 'module' })
  try {
    const kinds = new Promise<ReturnType<typeof unpackCloth>>((done, fail) => {
      worker.onmessage = ({ data }) => (data ? done(data) : fail(Error('Cannot unpack the flags')))
      worker.onerror = () => fail(Error('Cannot unpack the flags'))
    })
    // Whoever is told of a failure waits for the file first.
    kinds.catch(() => {})
    worker.postMessage([await file, hand])
    return await kinds
  } finally {
    worker.terminate()
  }
}
export async function loadCloth() {
  if (known.size) return
  const file = arrive(new URL('./cloth.bin', import.meta.url)).then((response) => {
    if (!response.ok) throw Error('Cannot load the flags')
    return response.blob()
  })
  const parts = await Promise.all(Array.from({ length: hands }, (_, hand) => unpackAside(file, hand)))
  keepCloth(parts.flat())
}

// The net of points with three lists of faces, each half as fine as the last.
export function net(kind: Kind) {
  const { nx, ny } = kind
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(kind.mean, 3))
  const uv = new Float32Array(2 * (nx + 1) * (ny + 1))
  const faces: number[] = [],
    ranges: [number, number][] = []
  for (let j = 0, k = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      uv[k++] = i / nx
      uv[k++] = j / ny
    }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  for (const step of [1, 2, 4]) {
    const from = faces.length
    for (let j = 0; j < ny; j += step)
      for (let i = 0; i < nx; i += step) {
        const x = Math.min(nx, i + step),
          y = Math.min(ny, j + step)
        const [a, b, c, d] = [
          [i, j],
          [x, j],
          [x, y],
          [i, y],
        ].map(([p, q]) => q * (nx + 1) + p)
        faces.push(a, b, c, a, c, d)
      }
    ranges.push([from, faces.length - from])
  }
  g.setIndex(faces)
  g.computeVertexNormals()
  return { geometry: g, ranges }
}

// The recording as pictures for the graphics card: across the net, up the net,
// and one layer for each moment.
export function recording({ nx, ny, count, mean, places, light, lightSize }: Kind) {
  const moves = new T.Data3DTexture(places, nx + 1, ny + 1, count)
  moves.type = T.HalfFloatType
  const seen = new T.Data3DTexture(light, lightSize[0], lightSize[1], lightSize[2])
  seen.minFilter = seen.magFilter = T.LinearFilter
  seen.wrapR = T.RepeatWrapping
  const four = new Float32Array((mean.length / 3) * 4)
  for (let i = 0; i < mean.length; i++) four[((i / 3) | 0) * 4 + (i % 3)] = mean[i]
  const rest = new T.DataTexture(four, nx + 1, ny + 1, T.RGBAFormat, T.FloatType)
  for (const t of [moves, seen, rest]) onlyOnCard(t).needsUpdate = true
  return { moves, seen, rest }
}
