import { owned } from '../../marquetry/handed.ts'
import * as T from 'three'
import {
  formerRiver,
  formerWater,
  inFormerRiver,
  quayTrees,
  upstreamLowQuay,
} from '../../archive/surveys/bridgeSurvey.ts'
import { again } from '../../loading/arrive.ts'
import { file } from '../../loading/files.ts'
import { Pictures } from '../../renderer/pictures.ts'
import { groundPicture } from './groundPicture.ts'
import { bourbonStands } from './bourbon.ts'
import { inMinistry, ministryYard } from './quaiDorsay.ts'
import { nominalEaves, Part } from './blockShape.ts'
import { cutting } from '../albert/quayPlan.ts'
import { lineCutting } from '../outer/quayLinePlan.ts'
import { FrontPack, raiseFront, type Front, type Turn } from './streetFront.ts'
import { replaced } from './trocadero.ts'
import { aside, changed, gone, ordinary, streets } from './streetRow.ts'

// The surveyed city baked by tools/parisCity.py. Outlines come from IGN's
// BD TOPO, and the vertical photograph of 24 May 1925 confirms them.
export type Ring = { x: Float32Array; z: Float32Array; side: Uint16Array }
const ring = (corners: [x: number, z: number][]): Ring => ({
  x: Float32Array.from(corners, ([x]) => x),
  z: Float32Array.from(corners, ([, z]) => z),
  side: new Uint16Array(corners.length),
})
type Plot = {
  rings: Ring[]
  eaves: number
  depth: number
  mark: number
  seed: number
  detailed: boolean
  roof?: Roof
}
// Corners as x, z and height above the gutter, in decimetres.
type Roof = { corners: Int16Array; faces: Uint16Array }
type Survey = { plots: Plot[]; ground: Ring[][]; river: Ring[][]; trees: Float32Array }
export type Shape = {
  attributes: Record<string, [T.TypedArray, number, boolean?]>
  index: Uint32Array
  low: number[]
  high: number[]
}
export type Built = {
  fronts: { wall: Shape; iron: Shape; middle: readonly [number, number] }[]
  houses: { shape: Shape; mirrored: boolean; court: boolean }[]
  ground: Shape
  walls: Shape
  river: Shape
  trees: Float32Array
}
type City = Built & { picture: T.Texture; kerbs: T.Texture; outskirts: T.Texture }

let loaded: City | undefined
// The offline sky and geometry tools run without the city.
export const surveyed = () => loaded
/** The scene has the shapes now. It lets go of them itself once they are on the card. */
export const leaveCity = () => void (loaded = undefined)

// Without its city the fair still stands, so a failure here is only reported.
const reported = (e: unknown) => console.error('No city:', e)
/**
 * The plan is what the first finishes need: a picture of the ground. The houses take longer,
 * and nothing asks for them before the pavilions stand.
 */
export function loadCity() {
  const raised = again(raisedInWorker)
  const pictures = again(cityPictures)
  const houses = Promise.all([raised, pictures]).then(
    ([built, maps]) => void (loaded = { ...built, ...maps }),
  )
  return {
    plan: pictures.then(
      () => {},
      () => {},
    ),
    houses: houses.catch(reported),
  }
}

// A worker reads the survey and raises the houses while other assets load.
function raisedInWorker() {
  const worker = new Worker(new URL('./paris.worker.ts', import.meta.url), { type: 'module' })
  return new Promise<Built>((done, fail) => {
    worker.onmessage = ({ data }: MessageEvent<Built>) => done(owned(data))
    worker.onerror = (e) => fail(Error(e.message || 'Cannot build the city'))
    worker.postMessage(new URL(file('./city/houses.bin'), document.baseURI).href)
  }).finally(() => worker.terminate())
}
/**
 * Green and distance to the kerb say what the ground is at every spot. Blurred they turn gravel walks into lawn,
 * so those two come whole, and no dial makes them smaller. What lies beyond the survey nobody sees from near by.
 */
export async function cityPictures() {
  const pictures = new Pictures()
  const [picture, kerbs, outskirts] = await Promise.all([
    pictures.loadAsync('./city/ground.webp', undefined, false, true),
    pictures.loadAsync('./city/kerbs.webp', undefined, false, true),
    pictures.loadAsync('./city/outskirts.webp', undefined, false),
  ])
  picture.anisotropy = kerbs.anisotropy = outskirts.anisotropy = 4
  kerbs.format = T.RedFormat
  groundPicture.value = picture
  return { picture, kerbs, outskirts }
}

export function buildCity(data: ArrayBuffer): Built {
  const { plots: today, ground, river, trees } = readCity(data)
  // Put back the heights of 1925 where a photograph shows them.
  const plots = today.flatMap((p) => {
    const { x, z } = p.rings[0]
    const mean = (v: ArrayLike<number>) => Array.from(v).reduce((a, b) => a + b, 0) / v.length
    const spot = [mean(x), mean(z)] as const
    if (replaced(...spot) || bourbonStands(...spot)) return []
    if (Math.hypot(spot[0] - ministryYard[0], spot[1] - ministryYard[1]) < 1) return []
    if (Array.from(x).some((v, i) => inMinistry(v, z[i]))) return besideMinistry(p)
    const other = changed.find(
      ({ at, to }) =>
        p.detailed &&
        [at, to ?? at].every((c) => x.some((v, i) => Math.hypot(v - c[0], z[i] - c[1]) < 0.15)),
    )
    if (!other) return p
    if (!other.eaves) return []
    if (!other.alone) return { ...p, eaves: other.eaves }
    // Walls towards the lower house at its left are blank, and only its light wells have windows.
    const n = x.length
    const [ring, ...yards] = p.rings
    const side = ring.side.map((kind, i) => {
      const [dx, dz] = [x[(i + 1) % n] - x[i], z[(i + 1) % n] - z[i]]
      return kind && dz < -0.7 * Math.hypot(dx, dz) ? blind : kind
    })
    return { ...p, eaves: other.eaves, mark: 0, rings: [{ ...ring, side }, ...yards] }
  })
  for (const house of gone) plots.push(rebuilt(house))
  const { of, packs } = faces(plots)
  // Only the fronts along the quays can appear in the river.
  const houses = [...districts(plots, of, (x, z) => Math.abs(z + 0.1 * x) < 260)]
  return {
    fronts: packs,
    houses,
    ...terrain(ground),
    river: level([...river, [ring(formerWater())]]),
    trees: withRow(onLand(trees), quayTrees()),
  }
}
// The survey has the minister's house in one outline with the wing along the esplanade.
// quaiDorsay.ts builds the house, so only the wing stays.
function besideMinistry(p: Plot): Plot {
  const [ring, ...yards] = p.rings
  const keep = Array.from(ring.x, (_, i) => i).filter((i) => !inMinistry(ring.x[i], ring.z[i]))
  const pick = {
    x: Float32Array.from(keep, (i) => ring.x[i]),
    z: Float32Array.from(keep, (i) => ring.z[i]),
    side: Uint16Array.from(keep, (i) => ring.side[i]),
  }
  const roof = p.roof && {
    corners: p.roof.corners,
    faces: p.roof.faces.filter((_, k, all) => {
      const first = k - (k % 3)
      return ![0, 1, 2].some((j) => {
        const c = all[first + j] * 3
        return inMinistry(p.roof!.corners[c] / 10, p.roof!.corners[c + 1] / 10)
      })
    }),
  }
  return { ...p, rings: [pick, ...yards], roof }
}
// A side wall without any window, among the kinds of side that the survey tells apart.
const blind = 6

// A house that the survey no longer has, with slopes that rise from its street
// and yard sides. A bare side stands up as a gable.
function rebuilt({ corners, sides, eaves, roof }: (typeof gone)[number]): Plot {
  const ring = {
    x: Float32Array.from(corners, (p) => p[0]),
    z: Float32Array.from(corners, (p) => p[1]),
    side: Uint16Array.from(sides),
  }
  const plot = { rings: [ring], eaves, depth: 12, mark: 0, seed: 0.4, detailed: true }
  if (!roof) return plot
  const n = corners.length
  const levels = [
    { ...ring, y: 0 },
    ...roof.map(([inward, y]) => ({ ...inset(ring, (i) => (sides[i] > 1 ? 0 : inward)), y })),
  ]
  const top = n * (levels.length - 1)
  const faces = levels.slice(1).flatMap((_, k) =>
    corners.flatMap((_, i) => {
      const [a, b] = [k * n + i, k * n + ((i + 1) % n)]
      return [a, b, b + n, a, b + n, a + n]
    }),
  )
  return {
    ...plot,
    roof: {
      corners: Int16Array.from(
        levels.flatMap(({ x, z, y }) => corners.flatMap((_, i) => [x[i], z[i], y])),
        (v) => Math.round(v * 10),
      ),
      faces: Uint16Array.from([
        ...faces,
        ...fill([levels.at(-1)!])
          .flat()
          .map((i) => top + i),
      ]),
    },
  }
}
export function geometry({ attributes, index, low, high }: Shape) {
  const g = new T.BufferGeometry()
  for (const [name, [array, size, unit]] of Object.entries(attributes))
    g.setAttribute(name, new T.BufferAttribute(array, size, unit))
  g.setIndex(new T.BufferAttribute(index, 1))
  g.boundingBox = new T.Box3(new T.Vector3(...low), new T.Vector3(...high))
  g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere())
  return g
}

// Each column holds steps from the row above. Low bytes come before high ones.
function unpack(bytes: Uint8Array, columns: number) {
  const n = bytes.length / 2,
    rows = n / columns
  const out = new Int16Array(n)
  for (let c = 0; c < columns; c++)
    for (let i = 0, v = 0, k = c * rows; i < rows; i++, k++)
      out[i * columns + c] = v += bytes[k] | (bytes[n + k] << 8)
  return out
}

// A house of today on the quay, where the hall of the amusement park stood (A-144_0048).
const newer = (x: number, z: number) => x > -312 && x < -292 && z > 105 && z < 117
// The low house by the quai d'Orsay. Its shadow in the vertical photograph of 24 May 1925 makes
// it about 4 m high, so it had one storey.
const lowHouse = (x: number, z: number) => x > 137 && x < 166 && z > 88 && z < 130

function readCity(data: ArrayBuffer): Survey {
  const [houses, blocks, grounds, rivers, treeCount, sideCount, cornerCount] = new Uint32Array(
    data,
    0,
    7,
  )
  let at = 28
  const trees = Float32Array.from(new Int16Array(data, at, treeCount * 3), (v) => v / 10)
  at += treeCount * 6
  // Keep each array on its own alignment whatever the counts.
  const corners = new Int16Array(data.slice(at, at + cornerCount * 4))
  at += cornerCount * 4
  const sides = new Uint16Array(data.slice(at, at + sideCount * 2))
  at += sideCount * 2
  const meta = new Uint8Array(data, at)
  let c = 0,
    s = 0
  const take = (i: number): Plot => {
    const [count, eaves, depth, mark] = meta.subarray(4 * i, 4 * i + 4)
    const rings = Array.from({ length: count }, () => {
      const n = sides[s++]
      const x = new Float32Array(n),
        z = new Float32Array(n)
      for (let k = 0; k < n; k++, c += 2) {
        x[k] = corners[c] / 10
        z[k] = corners[c + 1] / 10
      }
      const side = sides.subarray(s, (s += n))
      return { x, z, side }
    })
    const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453
    return {
      rings,
      eaves: eaves / 4,
      depth: depth / 10,
      mark,
      seed: v - Math.floor(v),
      detailed: i < houses,
    }
  }
  const all = Array.from({ length: houses + blocks + grounds + rivers }, (_, i) => take(i))
  // The slopes of every detailed house follow the outlines.
  at += 4 * all.length
  at += at % 2
  const counts = new Uint16Array(data, at, 2 * houses)
  at += 4 * houses
  let nc = 0,
    nf = 0
  for (let i = 0; i < houses; i++) {
    nc += 3 * counts[2 * i]
    nf += 3 * counts[2 * i + 1]
  }
  const tops = unpack(new Uint8Array(data, at, 2 * nc), 3)
  const faces = new Uint16Array(unpack(new Uint8Array(data, at + 2 * nc, 2 * nf), 3).buffer)
  nc = nf = 0
  for (let i = 0; i < houses; i++)
    all[i].roof = {
      corners: tops.subarray(nc, (nc += 3 * counts[2 * i])),
      faces: faces.subarray(nf, (nf += 3 * counts[2 * i + 1])),
    }
  for (const plot of all.slice(0, houses))
    if (lowHouse(plot.rings[0].x[0], plot.rings[0].z[0])) plot.eaves = 4
  return {
    plots: all.slice(0, houses + blocks).filter(({ rings: [{ x, z }] }) => !newer(x[0], z[0])),
    ground: all.slice(houses + blocks, houses + blocks + grounds).map((p) => p.rings),
    river: all.slice(houses + blocks + grounds).map((p) => p.rings),
    trees,
  }
}

// Offset every side inwards by its own distance. The caller
// picks distances that fold nothing.
export function inset({ x, z }: Ring, by: (side: number) => number): Ring {
  const n = x.length
  const out = { x: new Float32Array(n), z: new Float32Array(n), side: new Uint16Array(0) }
  const normal = (i: number) => {
    const j = (i + 1) % n
    const dx = x[j] - x[i],
      dz = z[j] - z[i]
    const l = Math.hypot(dx, dz)
    return [-dz / l, dx / l]
  }
  let [mx, mz] = normal(n - 1),
    e = by(n - 1)
  for (let i = 0; i < n; i++) {
    const [nx, nz] = normal(i),
      d = by(i)
    const k = mx * nz - mz * nx
    if (Math.abs(k) < 0.25) {
      out.x[i] = x[i] + (nx * (d + e)) / 2
      out.z[i] = z[i] + (nz * (d + e)) / 2
    } else {
      out.x[i] = x[i] + (e * nz - d * mz) / k
      out.z[i] = z[i] + (d * mx - e * nx) / k
    }
    ;[mx, mz, e] = [nx, nz, d]
  }
  return out
}

export function fill(rings: Ring[]) {
  const [outline, ...holes] = rings.map(({ x, z }) => Array.from(x, (v, i) => new T.Vector2(v, z[i])))
  return T.ShapeUtils.triangulateShape(outline, holes)
}

// Growing packed buffers. Positions in decimetres.
class Pack {
  position = new Int16Array(1 << 14)
  normal = new Int8Array(1 << 14)
  face = new Uint16Array(1 << 13)
  lot = new Uint8Array(1 << 14)
  index: number[] = []
  n = 0
  private grow() {
    const wide = <A extends Int16Array | Int8Array | Uint16Array | Uint8Array>(a: A) => {
      const b = new (a.constructor as new (n: number) => A)(a.length * 2)
      b.set(a)
      return b
    }
    this.position = wide(this.position)
    this.normal = wide(this.normal)
    this.face = wide(this.face)
    this.lot = wide(this.lot)
  }
  vertex(x: number, y: number, z: number, n: number[], u: number, w: number, lot: number[]) {
    if ((this.n + 1) * 4 > this.position.length) this.grow()
    const i = this.n * 4
    this.position[i] = Math.round(x * 10)
    this.position[i + 1] = Math.round(y * 10)
    this.position[i + 2] = Math.round(z * 10)
    for (let k = 0; k < 3; k++) this.normal[i + k] = n[k] * 127
    this.face[this.n * 2] = Math.max(0, u * 10)
    this.face[this.n * 2 + 1] = w * 10
    this.lot.set(lot, i)
    return this.n++
  }
  // Corners run anticlockwise seen from outside, starting low on the left.
  quad(p: number[][], u: number[], w: number, lot: number[]) {
    const [a, b, c, d] = p
    const e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
      f = [d[0] - b[0], d[1] - b[1], d[2] - b[2]]
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]
    const l = Math.hypot(...n)
    if (l < 1e-3) return
    const unit = n.map((v) => v / l)
    const q = p.map((v, i) => this.vertex(v[0], v[1], v[2], unit, u[i], w, lot))
    this.index.push(q[0], q[1], q[2], q[0], q[2], q[3])
  }
  shape(): Shape {
    const low = [Infinity, Infinity, Infinity],
      high = [-Infinity, -Infinity, -Infinity]
    for (let i = 0; i < this.n; i++)
      for (let k = 0; k < 3; k++) {
        const v = this.position[i * 4 + k]
        low[k] = Math.min(low[k], v)
        high[k] = Math.max(high[k], v)
      }
    return {
      attributes: {
        position: [this.position.slice(0, this.n * 4), 4],
        normal: [this.normal.slice(0, this.n * 4), 4, true],
        face: [this.face.slice(0, this.n * 2), 2],
        lot: [this.lot.slice(0, this.n * 4), 4],
      },
      index: Uint32Array.from(this.index),
      low,
      high,
    }
  }
}

// Distance to the box a visitor on foot can reach.
export const away = (x: number, z: number) =>
  Math.hypot(Math.max(-840 - x, 0, x - 374), Math.max(-424 - z, 0, z - 631))

// Finds the fronts that get real depth, and builds them. `of` lists them for
// each house, side by side with its outline.
type Faces = Map<Plot, { eaves: number; sides: (Front | undefined)[] }>
function faces(plots: Plot[]) {
  const of: Faces = new Map()
  const packs = streets.map(({ middle, box: [west, east, north, south], near, fronts }) => {
    const [wall, iron] = [new FrontPack(middle), new FrontPack(middle)]
    // One front may span two houses, so a side only has to lie along it.
    // One house may also show two.
    const on = (f: Front, p: readonly number[]) => {
      const long = Math.hypot(f.to[0] - f.from[0], f.to[1] - f.from[1])
      const [tx, tz] = [(f.to[0] - f.from[0]) / long, (f.to[1] - f.from[1]) / long]
      const [x, z] = [p[0] - f.from[0], p[1] - f.from[1]]
      const u = x * tx + z * tz
      return u > -0.8 && u < long + 0.8 && Math.abs(x * tz - z * tx) < 0.8
    }
    const along = (a: readonly number[], b: readonly number[]) =>
      fronts.find((f) => on(f, a) && on(f, b)) ??
      [0.25, 0.75]
        .map((t) => fronts.find((f) => on(f, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])))
        .find((f, _, [p, q]) => f && p && q && on(p, a) && on(q, b))
    const corners = new Map<Front, [Turn | undefined, Turn | undefined]>()
    const raised = [...fronts]
    for (const plot of plots) {
      const { x, z, side } = plot.rings[0]
      const n = x.length
      if (
        !plot.detailed ||
        Math.hypot(Math.max(west - x[0], 0, x[0] - east), Math.max(north - z[0], 0, z[0] - south)) >
          near + 150
      )
        continue
      const ends = (i: number): [Front['from'], Front['to']] => [
        [x[(i + 1) % n], z[(i + 1) % n]],
        [x[i], z[i]],
      ]
      // A corner house may already show a front on the street before this one.
      const before = of.get(plot)?.sides
      const sides = Array.from(side, (kind, i) =>
        kind ? undefined : (before?.[i] ?? along(...ends(i))),
      )
      const known = sides.find(Boolean)
      side.forEach((kind, i) => {
        const [a, b] = ends(i)
        const [mx, mz] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
        const off = Math.hypot(Math.max(west - mx, 0, mx - east), Math.max(north - mz, 0, mz - south))
        if (kind || sides[i] || off > near || Math.hypot(a[0] - b[0], a[1] - b[1]) < 1) return
        const front = known ? aside(known, a, b) : ordinary(a, b, plot.eaves, plot.seed)
        raised.push(front)
        sides[i] = front
      })
      // Where a house stands a little forward of the next, its stone turns the corner.
      side.forEach((kind, i) => {
        if (sides[i] || kind < 2) return
        const [a, b] = ends(i)
        const long = Math.hypot(a[0] - b[0], a[1] - b[1])
        for (const [front, start] of [
          [sides[(i + 1) % n], true],
          [sides[(i + n - 1) % n], false],
        ] as const) {
          if (!front) continue
          const deep = Math.min(1.2, long)
          const [tx, tz] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
          // Just clear of the bare wall behind it.
          const spot = (u: number) => [a[0] + tx * u - tz * 0.02, a[1] + tz * u + tx * 0.02] as const
          const { eaves, tone, plaster, rustic } = front
          raised.push({
            from: spot(start ? 0 : long - deep),
            to: spot(start ? deep : long),
            eaves,
            tone,
            plaster,
            rustic,
            cornice: { high: 0.02, out: 0.01 },
            bays: [],
            rows: [],
          })
        }
      })
      // Mouldings run on round every corner where two of these fronts meet.
      sides.forEach((front, i) => {
        const next = sides[(i + n - 1) % n]
        if (!front || !next || next === front) return
        const ledges = (f: Front) => JSON.stringify([f.eaves, f.cornice, f.bands])
        if (ledges(front) !== ledges(next)) return
        const [a, b] = ends(i),
          [, c] = ends((i + n - 1) % n)
        const [ax, az, bx, bz] = [b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1]]
        // Half the angle of the turn, positive round an outer corner.
        const lean = Math.tan(Math.atan2(ax * bz - az * bx, ax * bx + az * bz) / -2)
        if (Math.abs(lean) > 1.6) return
        const out = (f: Front, last: boolean) => {
          const long = Math.hypot(f.to[0] - f.from[0], f.to[1] - f.from[1])
          return f.forward?.find(([p, q]) => (last ? q > long - 0.05 : p < 0.05))?.[2] ?? 0
        }
        const turns = (f: Front) => corners.get(f) ?? corners.set(f, [undefined, undefined]).get(f)!
        turns(front)[1] = { lean, past: out(next, false) }
        turns(next)[0] = { lean, past: out(front, true) }
      })
      // Where the photographs show another height than today's survey.
      if (sides.some(Boolean))
        of.set(plot, { eaves: known ? known.eaves + (known.attic?.high ?? 0) : plot.eaves, sides })
    }
    for (const front of raised) raiseFront(wall, iron, { ...front, turns: corners.get(front) })
    return { wall: wall.shape(), iron: iron.shape(), middle }
  })
  return { of, packs }
}

function raise(pack: Pack, plot: Plot, of: Faces) {
  const { rings, depth, mark, seed, detailed } = plot
  const deep = of.get(plot)
  const eaves = deep?.eaves ?? plot.eaves
  const near = detailed ? away(rings[0].x[0], rings[0].z[0]) : 9999
  const high = eaves >= 7.5
  const lot = (part: number, street = 0) => [
    part,
    Math.min(255, eaves * 4),
    seed * 255,
    street + (mark & 1) * 8 + (detailed ? 0 : 16),
  ]
  for (const ring of rings) {
    const { x, z, side } = ring
    const n = x.length
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const dx = x[j] - x[i],
        dz = z[j] - z[i],
        long = Math.hypot(dx, dz)
      const kind = side[i],
        party = kind > 1
      const u = [0, long, long, 0]
      const front = ring === rings[0] && deep?.sides[i]
      // Beside a last storey set back from the street, a side wall steps back too.
      const step = (k: number) => (party && ring === rings[0] ? deep?.sides[k % n]?.attic : undefined)
      const [first, last] = [step(i + n - 1), step(j)]
      const [t0, t1] = [first?.back ?? 0, long - (last?.back ?? 0)]
      const ledge = eaves - Math.max(first?.high ?? 0, last?.high ?? 0) + (first || last ? 1.05 : 0)
      // The ring runs anticlockwise with z upward, so walls face outward from j to i.
      const span = (a: Ring, ya: number, b: Ring, yb: number) => [
        [a.x[j], ya, a.z[j]],
        [a.x[i], ya, a.z[i]],
        [b.x[i], yb, b.z[i]],
        [b.x[j], yb, b.z[j]],
      ]
      // A level neighbour may cover only part of a side, so near ones are drawn.
      if (!front && ((kind !== 3 && kind !== 5) || near < 900))
        pack.quad(
          span(ring, 0, ring, ledge),
          u,
          long,
          lot(party ? Part.party : kind ? Part.rear : Part.front, kind === blind ? 0 : kind ? 1 : 2),
        )
      if (!detailed || !high) continue
      const ux = dx / long,
        uz = dz / long
      const block = (
        along: number,
        off: number,
        half: number,
        thick: number,
        y0: number,
        y1: number,
        part: number,
        back = true,
      ) => {
        // Outward normal of the side is (uz, -ux).
        const at = (s: number, t: number, y: number) => [
          x[i] + ux * (along + s) + uz * (off + t),
          y,
          z[i] + uz * (along + s) - ux * (off + t),
        ]
        const L = lot(part)
        const face = (s0: number, t0: number, s1: number, t1: number, front = 0) => {
          const w = 2 * half
          pack.quad([at(s0, t0, y0), at(s1, t1, y0), at(s1, t1, y1), at(s0, t0, y1)], [0, w, w, 0], w, [
            L[0],
            L[1],
            L[2],
            front,
          ])
        }
        face(half, thick, -half, thick, 2)
        face(half, -thick, half, thick)
        face(-half, thick, -half, -thick)
        if (back) face(-half, -thick, half, -thick, 2)
        pack.quad(
          [at(half, thick, y1), at(-half, thick, y1), at(-half, -thick, y1), at(half, -thick, y1)],
          [0, 1, 1, 0],
          1,
          L,
        )
      }
      if (ledge < eaves && (kind === 2 || near < 900)) {
        const spot = (t: number, y: number) => [x[i] + ux * t, y, z[i] + uz * t]
        const corners = [spot(t1, ledge), spot(t0, ledge), spot(t0, eaves), spot(t1, eaves)]
        pack.quad(corners, [t0, t1, t1, t0], long, lot(Part.party, 1))
      }
      // Party walls stand a little above both roofs and carry the flues.
      // Of two neighbours one draws the wall and flues, the other only closes
      // the open end of its roof.
      const owner = kind === 2 || kind === 3
      if (party && near < (owner ? 1500 : 900)) {
        // A slope meets the wall at each end that faces the open air.
        const from = side[(i + n - 1) % n] < 2,
          to = side[j] < 2
        const pitch = mark & 1 ? 0.72 : 0.36
        const roofAt = (t: number) => {
          const d = Math.min(from ? t - t0 : 9, to ? t1 - t : 9, 8.2)
          return eaves + (d < 1.15 ? 2.6 * d : 3 + pitch * (d - 1.15))
        }
        const stops = [t0, ...(from ? [t0 + 1.15] : []), long / 2, ...(to ? [t1 - 1.15] : []), t1]
        const at = (t: number, off: number, y: number) => [
          x[i] + ux * t + uz * off,
          y,
          z[i] + uz * t - ux * off,
        ]
        const L = lot(Part.party)
        const coping = owner && long > 5 ? 0.55 : 0
        if (near < 900)
          for (let k = 1; k < stops.length; k++) {
            const [a, b] = [stops[k - 1], stops[k]]
            const [ya, yb] = [roofAt(a) + coping, roofAt(b) + coping]
            // The next house may stand 1.2 m lower and still count as level.
            const low = eaves - 1.3
            const w = [a, b, b, a]
            const out = coping ? 0.2 : 0
            pack.quad([at(b, out, low), at(a, out, low), at(a, out, ya), at(b, out, yb)], w, long, L)
            if (!coping) continue
            pack.quad([at(a, -0.2, low), at(b, -0.2, low), at(b, -0.2, yb), at(a, -0.2, ya)], w, long, L)
            pack.quad([at(b, 0.2, yb), at(a, 0.2, ya), at(a, -0.2, ya), at(b, -0.2, yb)], w, long, L)
            if (k === 1)
              pack.quad([at(a, 0.2, low), at(a, -0.2, low), at(a, -0.2, ya), at(a, 0.2, ya)], w, long, L)
            if (k === stops.length - 1)
              pack.quad([at(b, -0.2, low), at(b, 0.2, low), at(b, 0.2, yb), at(b, -0.2, yb)], w, long, L)
          }
        const count = owner ? Math.max(1, Math.round(long / 6.5)) : 0
        for (let k = 0; k < count; k++) {
          // Long slabs that stand well clear of the ridge (D-117_0035, behind the rue Fabert).
          const half = Math.min(
            1 + 1.2 * ((seed * 7 + k * 0.37) % 1),
            Math.max(0.6, long / count / 2 - 0.2),
          )
          const along = ((k + 0.5) / count) * long
          const foot = roofAt(along)
          const tall = foot + 2 + 1.2 * ((seed * 3 + k * 0.61) % 1)
          block(along, 0, half, 0.3, foot - 0.4, tall, Part.stack)
          block(along, 0, half - 0.1, 0.12, tall, tall + 0.5, Part.pot, near < 400)
        }
      }
      if (!front && !kind && near < 420 && long > 3.5) {
        block(long / 2, 0.22, long / 2, 0.26, eaves - 0.45, eaves + 0.05, Part.ledge, false)
        if (seed > 0.14) {
          const bays = Math.max(1, Math.round(long / 2.95))
          for (let k = 0; k < bays; k++)
            block(
              ((k + 0.5) / bays) * long,
              -0.75,
              0.62,
              0.65,
              eaves + 0.35,
              eaves + 2.4,
              Part.dormer,
              false,
            )
        }
      }
    }
  }
  if (plot.roof)
    return slopes(pack, drawnBack(plot.roof, deep?.sides), eaves, (steep) =>
      lot(steep ? Part.slate : Part.zinc, near < 420 ? 0 : 2),
    )
  const flat = rings.flatMap((r) => Array.from(r.x, (v, i) => [v, r.z[i]]))
  const first = pack.n
  const L = lot(Part.zinc)
  for (const [a, b] of flat)
    pack.vertex(a, eaves, b, [0, 1, 0], Math.abs(a * 0.8 + b * 0.6) % 6000, 60, L)
  for (const [a, b, c] of fill(rings)) {
    const [p, q, r] = [flat[a], flat[b], flat[c]]
    const turn = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
    if (turn > 0) pack.index.push(first + a, first + c, first + b)
    else pack.index.push(first + a, first + b, first + c)
  }
}

// The foot of a roof goes back with a last storey that is set back.
function drawnBack(roof: Roof, sides: readonly (Front | undefined)[] = []): Roof {
  const set = sides.filter((f) => f?.attic)
  if (!set.length) return roof
  const corners = roof.corners.slice()
  for (let i = 0; i < corners.length; i += 3)
    for (const { from, to, attic } of set as Required<Front>[]) {
      const [x, z] = [roof.corners[i] / 10 - from[0], roof.corners[i + 1] / 10 - from[1]]
      const long = Math.hypot(to[0] - from[0], to[1] - from[1])
      const [tx, tz] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long]
      const along = x * tx + z * tz,
        deep = x * tz - z * tx
      if (along < -0.3 || along > long + 0.3 || deep < -0.8 || deep > 1.9) continue
      corners[i] += Math.round(tz * attic.back * 10)
      corners[i + 1] -= Math.round(tx * attic.back * 10)
    }
  return { ...roof, corners }
}

// Corners are shared only within a slope, so the hips stay crisp.
function slopes(pack: Pack, { corners, faces }: Roof, eaves: number, lot: (steep: boolean) => number[]) {
  const shared = new Map<number, number>()
  for (let f = 0; f < faces.length; f += 3) {
    let [a, b, c] = [faces[f], faces[f + 1], faces[f + 2]]
    const at = (i: number) => [corners[3 * i] / 10, corners[3 * i + 2] / 10, corners[3 * i + 1] / 10]
    const p = at(a)
    const turn = (b: number, c: number) => {
      const [q, r] = [at(b), at(c)]
      const e = q.map((v, k) => v - p[k]),
        g = r.map((v, k) => v - p[k])
      return [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]]
    }
    let normal = turn(b, c)
    if (normal[1] < 0) {
      ;[b, c] = [c, b]
      normal = turn(b, c)
    }
    const l = Math.hypot(...normal)
    if (l < 1e-3) continue
    normal = normal.map((v) => v / l)
    const L = lot(normal[1] < 0.62)
    const facing = (Math.round(normal[0] * 20) + 20) * 41 + Math.round(normal[2] * 20) + 20
    for (const i of [a, b, c]) {
      const key = i * 2048 + facing
      let v = shared.get(key)
      if (v === undefined) {
        const [x, y, z] = at(i)
        shared.set(key, (v = pack.vertex(x, eaves + y, z, normal, 0, 60, L)))
      }
      pack.index.push(v)
    }
  }
}

// Houses in square districts, so a view submits only what stands before it.
function* districts(plots: Plot[], of: Faces, mirrored: (x: number, z: number) => boolean) {
  const cells = new Map<string, Plot[]>()
  for (const p of plots) {
    const x = p.rings[0].x[0],
      z = p.rings[0].z[0]
    // Low buildings with no street front stand hidden inside their block.
    const court = p.detailed && p.eaves < 14 && !p.rings.some((r) => r.side.includes(0)) ? 1 : 0
    const size = !court && away(x, z) < 420 ? 320 : 900
    const key = [
      size,
      mirrored(x, z) && !court ? 1 : 0,
      court,
      Math.floor(x / size),
      Math.floor(z / size),
    ].join()
    const list = cells.get(key)
    if (list) list.push(p)
    else cells.set(key, [p])
  }
  for (const [key, list] of cells) {
    const pack = new Pack()
    for (const p of list) raise(pack, p, of)
    yield { shape: pack.shape(), mirrored: key.split(',')[1] === '1', court: key.split(',')[2] === '1' }
  }
}

// Flat polygons facing up.
function level(plans: Ring[][]): Shape {
  const position: number[] = [],
    index: number[] = []
  for (const rings of plans) {
    const first = position.length / 3
    for (const { x, z } of rings) x.forEach((v, i) => position.push(v, 0, z[i]))
    for (const [a, b, c] of fill(rings)) {
      const [ax, az, bx, bz, cx, cz] = [a, b, c].flatMap((k) => [
        position[3 * (first + k)],
        position[3 * (first + k) + 2],
      ])
      if ((bx - ax) * (cz - az) - (bz - az) * (cx - ax) > 0) index.push(first + a, first + c, first + b)
      else index.push(first + a, first + b, first + c)
    }
  }
  const low = [Infinity, 0, Infinity],
    high = [-Infinity, 0, -Infinity]
  position.forEach((v, i) => {
    low[i % 3] = Math.min(low[i % 3], v)
    high[i % 3] = Math.max(high[i % 3], v)
  })
  const normal = new Int8Array((position.length / 3) * 4)
  for (let i = 1; i < normal.length; i += 4) normal[i] = 127
  return {
    attributes: { position: [Float32Array.from(position), 3], normal: [normal, 4, true] },
    index: Uint32Array.from(index),
    low,
    high,
  }
}

// Takes convex pieces out of level ground. Their corners run clockwise as seen
// from above, x east and z south.
type Corner = readonly [x: number, z: number]
export function cutAway(shape: Shape, holes: readonly (readonly Corner[])[]): Shape {
  const [at] = shape.attributes.position
  const points = Array.from(at as Float32Array)
  const height = points[1]
  let faces: Corner[][] = []
  const kept: number[] = []
  const boxes = holes.map((h) => {
    const [x, z] = [h.map((c) => c[0]), h.map((c) => c[1])]
    return [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)]
  })
  const near = (face: readonly Corner[]) =>
    boxes.some(
      ([a, b, c, d]) =>
        face.some(([x]) => x > a) &&
        face.some(([x]) => x < b) &&
        face.some(([, z]) => z > c) &&
        face.some(([, z]) => z < d),
    )
  for (let i = 0; i < shape.index.length; i += 3) {
    const corners = [0, 1, 2].map((k) => shape.index[i + k])
    const face = corners.map((c): Corner => [points[3 * c], points[3 * c + 2]])
    if (near(face)) faces.push(face)
    else kept.push(...corners)
  }
  // The part of a face on one side of the line from p to q.
  const part = (face: Corner[], p: Corner, q: Corner, side: number) => {
    const off = ([x, z]: Corner) => side * ((q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]))
    return face.flatMap((a, i): Corner[] => {
      const b = face[(i + 1) % face.length]
      const [s, t] = [off(a), off(b)]
      const cross: Corner = [a[0] + ((b[0] - a[0]) * s) / (s - t), a[1] + ((b[1] - a[1]) * s) / (s - t)]
      return [...(s >= 0 ? [a] : []), ...(s * t < 0 ? [cross] : [])]
    })
  }
  for (const hole of holes)
    faces = faces.flatMap((face) => {
      const out: Corner[][] = []
      let rest = face
      hole.forEach((p, i) => {
        const q = hole[(i + 1) % hole.length]
        if (rest.length < 3) return
        out.push(part(rest, p, q, -1))
        rest = part(rest, p, q, 1)
      })
      return out.filter((f) => f.length > 2)
    })
  for (const face of faces) {
    const first = points.length / 3
    for (const [x, z] of face) points.push(x, height, z)
    for (let i = 2; i < face.length; i++) kept.push(first, first + i - 1, first + i)
  }
  const normal = new Int8Array((points.length / 3) * 4)
  for (let i = 1; i < normal.length; i += 4) normal[i] = 127
  return {
    ...shape,
    attributes: {
      ...shape.attributes,
      position: [Float32Array.from(points), 3],
      normal: [normal, 4, true],
    },
    index: Uint32Array.from(kept),
  }
}
// Trees of 1925 join those of the survey where none stands within 4 m already.
function withRow(trees: Float32Array, row: [x: number, z: number, high: number][]) {
  const all = [...trees]
  for (const [x, z, high] of row) {
    let free = true
    for (let i = 0; i < all.length && free; i += 3) free = Math.hypot(all[i] - x, all[i + 1] - z) > 4
    if (free) all.push(x, z, high)
  }
  return Float32Array.from(all)
}
// Trees on ground that was still river in 1925 go.
const onLand = (trees: Float32Array) => {
  const kept: number[] = []
  for (let i = 0; i < trees.length; i += 3)
    if (!inFormerRiver(trees[i], trees[i + 1])) kept.push(...trees.subarray(i, i + 3))
  return Float32Array.from(kept)
}
// The ground beyond the grounds, and the walls that hold it above the river.
function terrain(grounds: Ring[][]) {
  const walls = new Pack()
  for (const rings of grounds) {
    for (const { x, z, side } of rings)
      for (let i = 0; i < x.length; i++) {
        if (!side[i]) continue
        const j = (i + 1) % x.length
        if (inFormerRiver((x[i] + x[j]) / 2, (z[i] + z[j]) / 2)) continue
        const long = Math.hypot(x[j] - x[i], z[j] - z[i])
        const lot = [Part.ledge, nominalEaves * 4, 90, 0]
        const wall = (a: number, b: number, y0: number, y1: number) =>
          walls.quad(
            [
              [x[a], y0, z[a]],
              [x[b], y0, z[b]],
              [x[b], y1, z[b]],
              [x[a], y1, z[a]],
            ],
            [0, long, long, 0],
            long,
            lot,
          )
        wall(j, i, -9, 1)
        wall(i, j, 0, 1)
      }
  }
  return {
    ground: cutAway(level(grounds), [
      ...cutting(),
      ...lineCutting(),
      ...formerRiver(),
      ...upstreamLowQuay,
    ]),
    walls: walls.shape(),
  }
}
