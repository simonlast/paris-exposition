// Glass ceiling of the hall in René Lalique's pavilion. Thirty-two plaster ribs
// run from the middle of the room, divide over the walls into a scalloped edge
// and come down beside the corners as shafts. A web of branches between them
// holds panes of white glass, some with a spray of round leaves pressed into
// them. The plaster is one body, traced from A46182S and carved by
// tools/lalique/ceiling.py, which says how. This file hangs it, glazes it and
// closes the vault behind it.
//
// y is above the floor, the origin on the floor in the middle of the hall.
import * as T from 'three'
import { clamp, ease, fuse, painted, sheet, slab, turned as lathe, type V3 } from '../southKit.ts'
import { cloud, mix, shade } from './plumet.ts'

export const half = 4.475
const top = 5.96
export const plaster = 0xdfd7c5
const turn = Math.PI / 180

// One step of the flat picture in which the ceiling was traced.
const step = Math.log(6.6 / 1.9) / 1400
const radius = (y: number) => 6.6 * Math.exp(-y * step)
const angle = (x: number) => (x - 911) * 0.05 * turn
const edge = (a: number) => half / Math.cos(a)
// The glass lies flat over the room and rolls down in one curve to the walls.
// The corners behind it are level.
export const roll = (r: number) =>
  top -
  (r < half
    ? 0.42 * (Math.max(0, r - 3.6) / 0.875) ** 2
    : 0.42 + 0.1 * (1 - Math.exp(-(r - half) / 0.104)))

type Carving = {
  place: Float32Array
  normal: Int8Array
  shade: Uint8Array
  index: Uint32Array
  // Foot and tip of a spray in the flat picture, size of a leaf, pairs of them.
  sprays: Float32Array
}
let carving: Carving | undefined
export function carveCeiling(data: ArrayBuffer) {
  const [mark, n, faces, sprays] = new Uint32Array(data, 0, 4)
  if (mark !== 0x514c4c31) throw Error('Unknown ceiling pack')
  let at = 16
  const take = <A>(
    of: new (d: ArrayBuffer, i: number, n: number) => A,
    count: number,
    bytes: number,
  ) => {
    const part = new of(data, at, count)
    at += count * bytes
    return part
  }
  const spray = take(Float32Array, sprays * 6, 4),
    index = take(Uint32Array, faces * 3, 4),
    place = take(Int16Array, n * 3, 2),
    facing = take(Int8Array, n * 3, 1),
    dark = take(Uint8Array, n, 1)
  if (at !== data.byteLength) throw Error('Trailing data in the ceiling pack')
  carving = {
    place: Float32Array.from(place, (v) => v / 5000),
    normal: Int8Array.from({ length: n * 4 }, (_, i) =>
      i % 4 < 3 ? facing[(i >> 2) * 3 + (i % 4)] : 0,
    ),
    shade: dark,
    index,
    sprays: spray,
  }
}
export async function loadCeiling() {
  const response = await fetch(new URL('./laliqueCeiling.bin', import.meta.url))
  if (!response.ok || !response.body) throw Error('Cannot load the Lalique ceiling')
  carveCeiling(
    await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
  )
}
// Workers and unit tests build without it, and leave the ceiling out.
export const carved = () => !!carving

// The entrance wall stands nearer than the other three. The ceiling comes to
// meet it, over the last stretch in front of it.
export const front = 4.775 - 0.56
const near = 2.2
const pull = (z: number) => (half - front) * ease(near, half, z)
function placed(g: T.BufferGeometry, quarter: number) {
  g.rotateY((-quarter * Math.PI) / 2)
  const p = g.attributes.position,
    n = g.attributes.normal
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i)
    if (z <= near) continue
    const slope = 1 - (pull(z + 1e-3) - pull(z - 1e-3)) / 2e-3
    p.setZ(i, z - pull(z))
    const v = new T.Vector3(n.getX(i), n.getY(i), n.getZ(i) / slope).normalize()
    n.setXYZ(i, v.x, v.y, v.z)
  }
  return g
}

export function ceilingWeb(quarter: number) {
  const { place, normal, shade: dark, index } = carving!
  const g = new T.BufferGeometry()
  const color = new Uint8Array(dark.length * 4).fill(255)
  const tone = new T.Color()
  for (let i = 0; i < dark.length; i++) {
    const [x, y, z] = place.subarray(i * 3, i * 3 + 3)
    tone.set(shade(mix(0xd5cdba, plaster, cloud(x * 1.3 + z * 0.4, z * 1.3 + y)), dark[i] / 255))
    color[i * 4] = Math.round(tone.r * 255)
    color[i * 4 + 1] = Math.round(tone.g * 255)
    color[i * 4 + 2] = Math.round(tone.b * 255)
  }
  g.setAttribute('position', new T.BufferAttribute(place.slice(), 3))
  g.setAttribute('normal', new T.BufferAttribute(normal.slice(), 4, true))
  g.setAttribute('color', new T.BufferAttribute(color, 4, true))
  g.setIndex(new T.BufferAttribute(index, 1))
  painted(placed(g, quarter))
  g.name = 'indoors ceiling'
  return g
}

// Where a point of the flat picture lies on the glass, `out` steps in front.
function glass(x: number, y: number, out: number): V3 {
  const a = angle(x),
    r = Math.min(radius(y), edge(a) - 0.01)
  return [r * Math.sin(a), roll(r) - out * step * r, r * Math.cos(a)]
}
// The vault behind the plaster turns into the wall in a hollow, wider toward the
// corners. tools/lalique/ceiling.py lays the plaster on the same sheet.
function hollow(a: number, r: number): V3 {
  const e = edge(a),
    wide = hollowed(e)
  const sum: V3 = [0, 0, 0]
  let whole = 0
  for (let i = -10; i <= 10; i++) {
    const k = i / 10,
      w = (1 - k * k) ** 2,
      R = r + k * wide,
      q = Math.min(R, e)
    sum[0] += w * q * Math.sin(a)
    sum[1] += w * (roll(q) - Math.max(0, R - e))
    sum[2] += w * q * Math.cos(a)
    whole += w
  }
  return [sum[0] / whole, sum[1] / whole, sum[2] / whole]
}
const hollowed = (e: number) => 0.1 + 0.4 * clamp((e - half) / 1.2)
export const wallPaint = (x: number, y: number, z: number) =>
  mix(0xd6ccb8, plaster, cloud((x + z) * 0.55, y * 0.45))
export function ceilingField(quarter: number) {
  const g = sheet(
    96,
    24,
    (u, v) => {
      const a = (u - 0.5) * 90 * turn,
        far = edge(a) + hollowed(edge(a)) + 0.02
      // It slips behind the wall where the two run together.
      const [x, y, z] = hollow(a, rim(a) + (far - rim(a)) * v)
      const back = 1 + 0.0016 * v
      return [x * back, y, z * back]
    },
    (x, y, z) => shade(wallPaint(x, y, z), 0.88 + 0.12 * ease(0.3, 0, half - z)),
  )
  placed(g, quarter).name = 'indoors ceiling'
  return g
}
// The panes end on one circle, but over the middle of a wall they run on to it,
// and between the third rib and the fourth they end on a branch.
const rim = (a: number) => {
  const d = Math.abs(a) / turn
  if (d < 17.2) return edge(a) - 0.004
  return d < 28.5 ? 4.42 : 4.42 - 0.18 * (1 - clamp((d - 29.4) / 5.4)) ** 1.3
}
// Where the ribs meet. No picture shows it, so it stays a plain moulded rose.
export function ceilingBoss() {
  const g = lathe(
    [
      [0.001, -0.165],
      [0.09, -0.16],
      [0.15, -0.135],
      [0.17, -0.11],
      [0.17, -0.1],
      [0.27, -0.098],
      [0.4, -0.08],
      [0.47, -0.05],
      [0.485, -0.035],
      [0.485, -0.028],
      [0.56, -0.034],
      [0.61, -0.028],
      [0.64, -0.008],
      [0.645, 0.03],
    ].map(([r, y]): [number, number] => [r, top + y]),
    72,
    plaster,
  )
  g.name = 'indoors ceiling'
  return g
}

// White glass with the day above it, drawn as bright as its paint. The light
// bake lets the day through it, so keep a paint that agrees with that.
const milk = (x: number, z: number) => mix(0xa3977c, 0xae9f83, cloud(x * 0.9 + 4, z * 0.9))
const ochre = 0x836a44
// A spray: a stem with round leaves in pairs, each cupped and lying over the
// next, as in the pane beside the second rib of the plate.
function spray(foot: [number, number], tip: [number, number], size: number, pairs: number) {
  const parts: T.BufferGeometry[] = []
  const long = Math.hypot(tip[0] - foot[0], tip[1] - foot[1]),
    dx = (tip[0] - foot[0]) / long,
    dy = (tip[1] - foot[1]) / long
  // From along and across the stem to the flat picture, with a slight bend.
  const at = (s: number, t: number, out: number) => {
    const bend = 0.07 * long * Math.sin((s / long) * Math.PI)
    return glass(foot[0] + dx * s - dy * (t + bend), foot[1] + dy * s + dx * (t + bend), out)
  }
  const leaf = (s: number, t: number, lean: number, r: number, lift: number) => {
    const [c, w] = [Math.cos(lean), Math.sin(lean)]
    const rings = [0, 0.4, 0.72, 0.9, 1, 1.02],
      high = [2.6, 3.0, 3.5, 3.1, 1.8, -1],
      // Thick glass is deeper in colour, and its far edge falls into shade.
      tone = [0.55, 0.45, 0.3, 0.55, 1, 1.15]
    const n = 14
    const tones: number[] = []
    const g = sheet(
      n,
      rings.length - 1,
      (u, v) => {
        const k = Math.round(v * (rings.length - 1)),
          a = u * Math.PI * 2
        const p = rings[k] * r * Math.cos(a) * 1.12,
          q = rings[k] * r * Math.sin(a) * 0.95
        const far = 0.5 - 0.5 * Math.cos(a - 0.5)
        tones.push(tone[k] * (rings[k] > 0.8 ? 0.55 + 0.6 * far : 1))
        return at(s + p * c - q * w, t + p * w + q * c, high[k] + lift - 1.2 * rings[k] * far)
      },
      0xffffff,
    )
    return { g, tones }
  }
  const paint = ({ g, tones }: { g: T.BufferGeometry; tones: number[] }) => {
    const p = g.attributes.position
    const color = new Uint8Array(p.count * 4).fill(255),
      tone = new T.Color()
    for (let i = 0; i < p.count; i++) {
      const deep = tones[i % tones.length]
      tone.set(
        shade(
          mix(milk(p.getX(i), p.getZ(i)), ochre, clamp(0.25 + 0.6 * deep)),
          1 - 0.3 * clamp(deep - 0.5),
        ),
      )
      color.set([Math.round(tone.r * 255), Math.round(tone.g * 255), Math.round(tone.b * 255)], i * 4)
    }
    g.setAttribute('color', new T.BufferAttribute(color, 4, true))
    return g
  }
  // Small sprays carry two leaves on a twig, and fill their pane.
  const twigs = size < 15 ? 2 : 1,
    count = twigs > 1 ? Math.round(pairs * 1.4) : pairs
  const pitch = (long - size * 1.2) / Math.max(1, count - 1)
  for (let i = count - 1; i >= 0; i--)
    for (const side of [1, -1])
      for (let k = twigs - 1; k >= 0; k--) {
        const s = size * 0.5 + i * pitch + (side > 0 ? 0 : pitch * 0.45) + k * size * 0.5
        const r =
          (twigs > 1 ? 0.8 : 1) * size * (0.94 + 0.1 * Math.sin(i * 5.1 + side + k * 2.3 + foot[0]))
        parts.push(
          paint(
            leaf(s, side * r * (0.92 + 1.5 * k), side * 0.7, r, 0.8 * (i % 2) + (side > 0 ? 0.4 : 0)),
          ),
        )
      }
  parts.push(paint(leaf(long, 0, 0, size * 0.9, 0.2)))
  const tones: number[] = []
  const stem = sheet(
    4,
    10,
    (u, v) => {
      const k = Math.abs(2 * u - 1)
      tones.push(0.35 + 0.8 * k)
      return at(v * long - size * 0.6, (2 * u - 1) * size * 0.16, 5 * (1 - k * k) - 0.5)
    },
    0xffffff,
  )
  parts.push(paint({ g: stem, tones }))
  return parts
}
let panes: T.BufferGeometry | undefined
function flatPanes() {
  const parts = [
    sheet(
      96,
      40,
      (u, v) => {
        const a = (u - 0.5) * 90 * turn,
          r = 0.55 * (rim(a) / 0.55) ** v
        return [r * Math.sin(a), roll(r), r * Math.cos(a)]
      },
      (x, _y, z) => milk(x, z),
    ),
  ]
  const { sprays } = carving!
  for (let i = 0; i < sprays.length; i += 6) {
    const [a, b, c, d, r, n] = sprays.subarray(i, i + 6)
    parts.push(...spray([a, b], [c, d], r, n))
  }
  return fuse(...parts)
}
export function ceilingPanes(quarter: number) {
  const g = placed((panes ??= flatPanes()).clone(), quarter)
  g.name = 'lit ceiling'
  return g
}
// A frame round the hall where the walls stop short of the mouldings.
export const lining = (x: number, y: number, z: number, w: number, h: number, d: number) =>
  slab(x, y, z, w, h, d, (px, py, pz) =>
    shade(mix(0xd3c5a4, plaster, cloud(px * 0.7 + pz, py * 0.6)), 1),
  )
