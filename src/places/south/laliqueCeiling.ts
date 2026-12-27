// Glass ceiling of the hall in René Lalique's pavilion. Thirty-two plaster ribs
// run from the middle of the room, divide over the walls into a scalloped edge
// and come down beside the corners as shafts. A web of branches between them
// holds panes of white glass, some with leaves pressed into them. The plaster is one body, traced from A46182S and carved by
// tools/lalique/ceiling.py, which says how. This file hangs it, glazes it and
// closes the vault behind it.
//
// y is above the floor, the origin on the floor in the middle of the hall.
import * as T from 'three'
import { clamp, ease, fuse, painted, sheet, slab, turned as lathe, type V3 } from '../../kit/southKit.ts'
import { laliqueInside } from './gardenPavilionSites.ts'
import { cloud, mix, shade } from './plumet.ts'
import { arrive } from '../../loading/arrive.ts'

export const half: number = laliqueInside.hall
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
  // How much of a pane each point sees.
  glow: Uint8Array
  index: Uint32Array
  // Middle of a leaf in the flat picture, its lean, size and a number of its own.
  leaves: Float32Array
}
let carving: Carving | undefined
export function carveCeiling(data: ArrayBuffer) {
  const [mark, n, faces, leaves] = new Uint32Array(data, 0, 4)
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
  const leaf = take(Float32Array, leaves * 5, 4),
    index = take(Uint32Array, faces * 3, 4),
    place = take(Int16Array, n * 3, 2),
    facing = take(Int8Array, n * 3, 1),
    dark = take(Uint8Array, n, 1),
    glow = take(Uint8Array, n, 1)
  if (at !== data.byteLength) throw Error('Trailing data in the ceiling pack')
  carving = {
    place: Float32Array.from(place, (v) => v / 5000),
    normal: Int8Array.from({ length: n * 4 }, (_, i) =>
      i % 4 < 3 ? facing[(i >> 2) * 3 + (i % 4)] : 0,
    ),
    shade: dark,
    glow,
    index,
    leaves: leaf,
  }
}
export async function loadCeiling() {
  const response = await arrive(new URL('./laliqueCeiling.bin', import.meta.url))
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
  const { place, normal, shade: dark, glow, index } = carving!
  const g = new T.BufferGeometry()
  const color = new Uint8Array(dark.length * 4).fill(255)
  const tone = new T.Color()
  for (let i = 0; i < dark.length; i++) {
    const [x, y, z] = place.subarray(i * 3, i * 3 + 3)
    tone.set(shade(mix(0xd5cdba, plaster, cloud(x * 1.3 + z * 0.4, z * 1.3 + y)), dark[i] / 255))
    color[i * 4] = Math.round(tone.r * 255)
    color[i * 4 + 1] = Math.round(tone.g * 255)
    color[i * 4 + 2] = Math.round(tone.b * 255)
    color[i * 4 + 3] = 255 - glow[i]
  }
  g.setAttribute('position', new T.BufferAttribute(place.slice(), 3))
  g.setAttribute('normal', new T.BufferAttribute(normal.slice(), 4, true))
  g.setAttribute('color', new T.BufferAttribute(color, 4, true))
  g.setIndex(new T.BufferAttribute(index, 1))
  painted(placed(g, quarter))
  g.name = 'indoors glasslit ceiling'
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
const hollowed = (e: number) => 0.12 + 0.5 * clamp((e - half) / 1.2)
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
    wallPaint,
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
const ochre = 0x735423
// A leaf pressed into the glass: a ragged oval with a rib down its middle, one
// side lifted over its neighbours. Thick glass is deeper in colour, and the far
// edge falls into shade.
const around = 8
const rings = [
  { r: 0, high: 1.1, deep: 0.05 },
  { r: 0.66, high: 1.5, deep: 0.08 },
  { r: 1.06, high: 0.2, deep: 0.86 },
]
function foliage(leaves: Float32Array) {
  const count = leaves.length / 5
  const each = count * (around + 1) * rings.length
  const row = around + 1
  const place = new Float32Array(each * 3),
    color = new Uint8Array(each * 4).fill(255),
    index: number[] = []
  const tone = new T.Color()
  let at = 0
  for (let i = 0; i < count; i++) {
    const [x, y, lean, size, own] = leaves.subarray(i * 5, i * 5 + 5)
    const c = Math.cos(lean),
      w = Math.sin(lean)
    rings.forEach(({ r, high, deep }, k) => {
      for (let j = 0; j < row; j++) {
        const a = ((j % around) / around) * Math.PI * 2
        const lobe = 1 + 0.05 * Math.sin(3 * a + own * 40) + 0.05 * Math.sin(5 * a + own * 90)
        const p = 1.62 * size * r * lobe * Math.cos(a),
          q = 0.8 * size * r * lobe * Math.sin(a) * (1 - 0.3 * Math.cos(a))
        const far = 0.5 + 0.5 * Math.sin(a + 0.6),
          rib = r < 1 && j % (around / 2) === 0 ? 0.16 : 0
        const [X, Y, Z] = glass(
          x + p * c - q * w,
          y + p * w + q * c,
          high + 1.1 * own + 0.9 * r * (1 - far),
        )
        place.set([X, Y, Z], at * 3)
        const thick = clamp(deep * (r > 0.7 ? 0.35 + 0.9 * far : 1) + rib + 0.22 * (own - 0.4))
        tone.set(mix(milk(X, Z), ochre, thick))
        color[at * 4] = Math.round(tone.r * 255)
        color[at * 4 + 1] = Math.round(tone.g * 255)
        color[at * 4 + 2] = Math.round(tone.b * 255)
        if (k && j) {
          const o = at - row
          if (k > 1) index.push(o - 1, o, at - 1)
          index.push(o, at, at - 1)
        }
        at++
      }
    })
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(place, 3))
  g.setAttribute('color', new T.BufferAttribute(color, 4, true))
  g.setIndex(index)
  g.computeVertexNormals()
  return painted(g)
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
      // Over the middle of a wall it ends in a rolled sill, lit by the glass above.
      (x, _y, z) => shade(milk(x, z), 1 - 0.42 * ease(0.24, 0.02, half - z)),
    ),
    // It runs on behind the start of the vault, so that no slit is left between them
    // for the sun, and climbs, so that nothing of it shows below the plaster.
    sheet(
      96,
      1,
      (u, v) => {
        const a = (u - 0.5) * 90 * turn,
          r = rim(a) + Math.min(0.07, Math.max(0, edge(a) - 0.004 - rim(a))) * v
        return [r * Math.sin(a), roll(rim(a)) + 0.04 * v, r * Math.cos(a)]
      },
      milk(0, half),
    ),
  ]
  parts.push(foliage(carving!.leaves))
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
