import * as T from 'three'

// How each kind of flag moves, as worked out by tools/flags/bake.mjs: the mean
// shape, a few shapes to add to it, and how much of each at every moment.
type List = { at: number; length: number; scale: number; bytes: number }
type Entry = { nx: number; ny: number; fps: number; count: number; low: number[]; high: number[] } & Record<
  'mean' | 'lean' | 'moves' | 'turns' | 'open' | 'shades' | 'weights',
  List
>
export type Kind = {
  nx: number
  ny: number
  fps: number
  count: number
  box: T.Box3
  mean: Float32Array
  lean: Float32Array
  moves: Float32Array
  turns: Float32Array
  // What the other folds leave open to a point: which way, and how much.
  open: Float32Array
  shades: Float32Array
  weights: Float32Array
}
// Four numbers to a vertex attribute, so sixteen at most.
export const shapes = 14
const known = new Map<string, Kind>()
export const clothKind = (name: string) => known.get(name)

export function decodeCloth(bytes: ArrayBuffer) {
  const [size] = new Uint32Array(bytes, 0, 1)
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, size))) as {
    kinds: Record<string, Entry>
  }
  // A plain loop: Float32Array.from with a function takes ten times as long.
  const read = ({ at, length, scale, bytes: b }: List) => {
    const packed = new (b === 1 ? Int8Array : Int16Array)(bytes, 4 + size + at, length)
    const out = new Float32Array(length)
    for (let i = 0; i < length; i++) out[i] = packed[i] * scale
    return out
  }
  for (const [name, e] of Object.entries(header.kinds))
    known.set(name, {
      ...e,
      box: new T.Box3(new T.Vector3(...e.low), new T.Vector3(...e.high)),
      mean: read(e.mean),
      lean: read(e.lean),
      moves: read(e.moves),
      turns: read(e.turns),
      open: read(e.open),
      shades: read(e.shades),
      weights: read(e.weights),
    })
}
export async function loadCloth() {
  if (known.size) return
  const response = await fetch(new URL('./cloth.bin', import.meta.url))
  if (!response.ok) throw Error('Cannot load the flags')
  decodeCloth(await response.arrayBuffer())
}

// The numbers of one moment, on a smooth curve through the kept ones.
export function pose(kind: Kind, seconds: number, out: Float32Array, at: number) {
  const { count, weights: w } = kind
  const t = T.MathUtils.euclideanModulo(seconds * kind.fps, count)
  const i = Math.floor(t),
    f = t - i
  const [a, b, c, d] = [-1, 0, 1, 2].map((k) => ((i + k + count) % count) * shapes)
  for (let k = 0; k < shapes; k++) {
    const [p, q, r, s] = [w[a + k], w[b + k], w[c + k], w[d + k]]
    out[at + k] = q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p)))
  }
}

// The net of points with three lists of faces, each half as fine as the last.
export function net(kind: Kind) {
  const { nx, ny } = kind
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(kind.mean, 3))
  // Mean of the turning faces, so shorter than 1 where they turn a lot.
  g.setAttribute('normal', new T.BufferAttribute(kind.lean, 3))
  g.setAttribute('open', new T.BufferAttribute(kind.open, 4))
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
  return { geometry: g, ranges }
}

// The added shapes of every kind, in one picture: for each point and shape,
// where the point goes, how its face turns, and what opens to it. Says where each kind begins.
export function movement(kinds: Kind[]) {
  const width = 1024
  const starts: number[] = []
  let texels = 0
  for (const { nx, ny } of kinds) {
    starts.push(texels)
    texels += (nx + 1) * (ny + 1) * shapes * 3
  }
  const height = Math.max(1, Math.ceil(texels / width))
  const data = new Uint16Array(width * height * 4)
  const half = T.DataUtils.toHalfFloat
  kinds.forEach((kind, n) => {
    const points = (kind.nx + 1) * (kind.ny + 1)
    for (let p = 0; p < points; p++)
      for (let k = 0; k < shapes; k++) {
        const from = 3 * (k * points + p),
          to = 4 * starts[n] + 12 * (p * shapes + k)
        for (let e = 0; e < 3; e++) {
          data[to + e] = half(kind.moves[from + e])
          data[to + 4 + e] = half(kind.turns[from + e])
        }
        for (let e = 0; e < 4; e++) data[to + 8 + e] = half(kind.shades[4 * (k * points + p) + e])
      }
  })
  const texture = new T.DataTexture(data, width, height, T.RGBAFormat, T.HalfFloatType)
  texture.needsUpdate = true
  return { texture, starts }
}
