// The domed white pavilion of plot 38, from A45501S and A47981S. Both look at
// its west and south sides. The other two fronts repeat them, and the room
// behind the glass is only suggested: no picture of either is known.
import * as T from 'three'
import { backedPane, both, box, group, relief, sized } from '../../kit/kit.ts'
import {
  ease,
  fuse,
  painted,
  planting,
  sheet,
  slab,
  softSlab,
  turned,
  type V3,
} from '../../kit/southKit.ts'
import { mix, noise } from './faience.ts'
import { dome } from './domeSites.ts'

const { block, half, flat, platform } = dome
const spring = 6,
  lip = 4.85,
  sill = 0.5,
  floor = 0.3,
  head = 4.55
const side = Math.PI / 8
const brown = 0x6d4733,
  dark = 0x2b2622
// Corner radius against height, read off the right-hand outline of A45501S.
const curve: [r: number, y: number][] = [
  [3.72, 6],
  [3.71, 6.35],
  [3.67, 6.8],
  [3.6, 7.3],
  [3.47, 7.8],
  [3.24, 8.35],
  [2.85, 8.88],
  [2.32, 9.34],
  [1.98, 9.54],
]
const outline = new T.CatmullRomCurve3(curve.map(([r, y]) => new T.Vector3(r, y, 0)))
const profile = (t: number): [number, number] => {
  const p = outline.getPointAt(t)
  return [p.x, p.y]
}

// Staff under lime wash: trowel marks, grey runs below each ledge, a damp foot.
function plaster(s: number, y: number, ledge: number) {
  const below = ledge - y
  const run = below > 0 ? 0.34 * ease(0.5, 0.85, noise(s * 4.1, 7)) * Math.exp(-below * 1.5) : 0
  return mix(
    0xf0eeea,
    0x8f887a,
    run +
      0.2 * ease(0.7, 0, y - floor) * noise(s * 2.3, y * 4) +
      0.14 * noise(s * 0.7 + 4, y * 0.8) +
      0.1 * noise(s * 8, y * 8),
  )
}
const skin = (x: number, y: number, z: number) =>
  plaster(Math.atan2(x, z) * 4, y, y > spring ? 9.5 : lip)

// Rows of scalloped hems, each an upper coat hanging over the next. A45501S.
const hems = [6.86, 7.72, 8.52]
function hem(x: number, y: number, wide: number) {
  const n = 5,
    f = (((x / wide + 1) / 2) * n + 40) % 1
  let lift = 0
  for (const h of hems) {
    const edge = h - 0.085 * Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2))
    const up = y - edge
    lift += 0.05 * ease(-0.012, 0.012, up) * ease(0.75, 0, up)
    lift += 0.022 * Math.exp(-(((up - 0.035) / 0.022) ** 2))
    // A small tassel where two scallops meet.
    const knot = Math.hypot((Math.min(f, 1 - f) * 2 * wide) / n, y - h + 0.03)
    lift += 0.04 * Math.exp(-((knot / 0.035) ** 2))
  }
  return lift
}
// One of the eight sides of the dome, facing +z.
function gore(kind: 'hems' | 'flutes' | 'bare') {
  return sheet(
    96,
    180,
    (u, v) => {
      const [r, y] = profile(v),
        w = r * Math.sin(side),
        x = (2 * u - 1) * w
      let out = 0
      if (kind === 'hems') out = hem(x, y, w * 0.93) * ease(1, 0.94, Math.abs(2 * u - 1))
      else if (kind === 'flutes') {
        // Three hollows, deepest under the crown, that die out halfway down.
        const f = (u * 3) % 1,
          edge = Math.min(u, 1 - u)
        const deep = 0.2 * ease(0.3, 0.95, v)
        out = -deep * (1 - (2 * f - 1) ** 2) ** 0.6 * ease(0, 0.03, edge)
      }
      const p = Math.hypot(r, 0)
      const slope = ease(6, 9.6, y)
      return [x, y + out * slope * 0.6, p * Math.cos(side) + out * (1 - 0.4 * slope)]
    },
    skin,
  )
}
// Cable of small beads along each arris.
function arris() {
  const beads = 46,
    parts: T.BufferGeometry[] = []
  parts.push(
    sheet(
      8,
      beads * 6,
      (u, v) => {
        const [r, y] = profile(v),
          [R, Y] = profile(Math.min(1, v + 0.01)),
          [q, h] = profile(Math.max(0, v - 0.01))
        const l = Math.hypot(R - q, Y - h),
          n = [(Y - h) / l, -(R - q) / l]
        const a = (u - 0.5) * Math.PI * 1.3
        const w = 0.028 + 0.03 * Math.abs(Math.sin(Math.PI * v * beads)) ** 0.7
        return [w * Math.sin(a), y + n[1] * w * Math.cos(a), r - 0.012 + n[0] * w * Math.cos(a)]
      },
      (x, y, z) => mix(0xf2f0ec, 0x9a9282, 0.25 * noise(x * 30, y * 9)),
    ),
  )
  return fuse(...parts)
}
// Mouldings that run round eight sides, each side flat with a crisp corner.
function ring(line: [r: number, y: number][], ledge: number) {
  const parts: T.BufferGeometry[] = []
  for (let k = 0; k < 8; k++)
    for (let i = 1; i < line.length; i++) {
      const [r, y] = line[i - 1],
        [R, Y] = line[i]
      parts.push(
        sheet(
          10,
          2,
          (u, v) => {
            const q = r + (R - r) * v
            return [(2 * u - 1) * q * Math.sin(side), y + (Y - y) * v, q * Math.cos(side)]
          },
          (x, h) => plaster(x + k * 3, h, ledge),
        ).rotateY((k * Math.PI) / 4),
      )
    }
  return fuse(...parts)
}
function crown() {
  const teeth: T.BufferGeometry[] = []
  for (let k = 0; k < 8; k++)
    for (let i = 0; i < 13; i++)
      teeth.push(
        slab(((i + 0.5) / 13 - 0.5) * 1.58, 9.5, 1.95, 0.07, 0.07, 0.1, 0xe6e3dd).rotateY(
          (k * Math.PI) / 4,
        ),
      )
  return fuse(
    ring(
      [
        [1.6, 9.46],
        [2.12, 9.5],
        [2.17, 9.56],
        [2.21, 9.59],
        [2.21, 9.67],
        [2.15, 9.7],
        [1.72, 9.86],
        [1.72, 9.96],
        [1.66, 9.99],
        [1.2, 10.17],
        [1.2, 10.27],
        [1.14, 10.3],
        [0.66, 10.48],
        [0.66, 10.56],
        [0.6, 10.58],
        [0.1, 10.76],
        [0.001, 10.84],
      ],
      10.9,
    ),
    ...teeth,
  )
}
// Flat wall facing +z between two upright lines.
const wall = (x0: number, x1: number, y0: number, y1: number, z: number, seed = 0) =>
  sheet(
    Math.max(2, Math.round((x1 - x0) / 0.12)),
    Math.max(2, Math.round((y1 - y0) / 0.12)),
    (u, v) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, z],
    (x, y) => plaster(x + seed, y, y > lip ? spring + 0.1 : lip),
  )
// Return of an opening or block, facing +x or -x.
const cheek = (x: number, z0: number, z1: number, y0: number, y1: number, s: number) =>
  wall(-(z1 - z0) / 2, (z1 - z0) / 2, y0, y1, 0, 5)
    .rotateY((s * Math.PI) / 2)
    .translate(x, 0, (z0 + z1) / 2)

const opening = 1.14
// A block of a main front: two piers, a tall opening and a plain parapet.
function front() {
  const back = 3.1,
    deep = block - 0.42
  return fuse(
    wall(-half, -opening, 0, lip, block, 2),
    wall(opening, half, 0, lip, block, 9),
    wall(-opening, opening, head, lip, block, 4),
    wall(-opening, opening, 0, sill, block, 6),
    wall(-half, half, lip + 0.09, spring, block, 12),
    ...both.flatMap((s) => [
      cheek(s * half, back, block, 0, lip, s),
      cheek(s * half, back, block, lip + 0.09, spring, s),
      cheek(s * opening, deep, block, sill, head, -s),
    ]),
    slab(0, head, (deep + block) / 2, 2 * opening, 0.02, block - deep, 0xc9c2b3),
    softSlab(
      0,
      sill - 0.05,
      (deep + block) / 2 + 0.03,
      2 * opening,
      0.06,
      block - deep + 0.06,
      0xe2dfda,
    ),
    // Fillet under the parapet, and its thin coping.
    softSlab(0, lip, (back + block) / 2 + 0.035, 2 * half + 0.14, 0.09, block - back + 0.07, 0xe9e6e1),
    softSlab(
      0,
      spring,
      (back + block) / 2 + 0.015,
      2 * half + 0.05,
      0.045,
      block - back + 0.03,
      0xedebe6,
    ),
  )
}
const door = 0.72,
  doorHead = 4.05
// The narrow side with the entrance, set back between two blocks.
function entrance() {
  const w = 1.62
  const parts = [
    wall(-w, -door, 0, spring, flat, 3),
    wall(door, w, 0, spring, flat, 8),
    wall(-door, door, doorHead, spring, flat, 5),
    ...both.map((s) => cheek(s * door, flat - 0.3, flat, 0, doorHead, -s)),
    slab(0, doorHead, flat - 0.15, 2 * door, 0.02, 0.3, 0xb9b1a2),
  ]
  // Bowed hood with a rounded top edge and a terracotta soffit.
  const reach = (u: number) => 0.18 + 0.42 * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2))
  const line: [out: number, y: number][] = [
    [0.93, 4.28],
    [0.97, 4.3],
    [1, 4.36],
    [1, 4.52],
    [0.96, 4.6],
    [0.86, 4.66],
    [0, 4.74],
  ]
  parts.push(
    sheet(
      40,
      line.length - 1,
      (u, v) => {
        const [o, y] = line[Math.round(v * (line.length - 1))]
        return [(2 * u - 1) * 1.3, y, flat + o * reach(u)]
      },
      (x, y) => plaster(x, y, 4.8),
    ),
    sheet(
      40,
      3,
      (u, v) => [(2 * u - 1) * 1.3, 4.28, flat + 0.93 * (1 - v) * reach(u)],
      (x, _, z) => mix(brown, 0x3d2a20, 0.4 * noise(x * 5, z * 5)),
      true,
    ),
    slab(0, 4.1, flat + 0.04, 2 * door + 0.5, 0.18, 0.1, brown),
  )
  for (const s of both) parts.push(cheek(s * 1.3, flat, flat + 0.17, 4.28, 4.74, s))
  return fuse(...parts)
}
function plain() {
  const w = 1.62,
    a = 0.95
  return fuse(
    wall(-w, -a, 0, spring, flat, 3),
    wall(a, w, 0, spring, flat, 8),
    wall(-a, a, head, spring, flat, 5),
    wall(-a, a, 0, sill + 0.4, flat, 7),
    wall(-a, a, sill + 0.4, head, flat - 0.07, 1),
    ...both.map((s) => cheek(s * a, flat - 0.07, flat, sill + 0.4, head, -s)),
  )
}

const curtain = () =>
  sheet(
    90,
    12,
    (u, v): V3 => [
      (u - 0.5) * (1 + 0.05 * Math.sin(v * 3)),
      v,
      0.05 * Math.sin(u * 58 + Math.sin(u * 9) * 2) * (1 - 0.3 * v),
    ],
    (x, y) => mix(0xe2dfd8, 0xa99f8a, 0.4 * (0.5 + 0.5 * Math.sin((x + 0.5) * 58)) + 0.1 * y),
  )

// Glazing in a brown frame. The pale strip is a drawn curtain in A45501S.
function glass(drapes: boolean) {
  const z = block - 0.36,
    w = 2 * opening,
    h = head - sill
  box(0, sill, z - 0.12, w, h, 0.03, 0x1e211f)
  if (drapes) {
    for (const s of both)
      relief('dome-curtain', curtain, s * 0.72, sill + 0.05, z - 0.06, 0.62, h - 0.1, 1, 0xffffff)
    for (const x of [-0.38, 0.38]) box(x, sill, z + 0.02, 0.05, h, 0.06, brown)
    box(0, 3.55, z + 0.02, w, 0.05, 0.06, brown)
  } else box(0, 1.55, z + 0.02, w, 0.04, 0.05, dark)
  for (const [x, y, a, b] of drapes
    ? [
        [-0.76, sill, 0.7, 3.05],
        [0, sill, 0.7, 3.05],
        [0.76, sill, 0.7, 3.05],
        [-0.76, 3.6, 0.7, 0.95],
        [0, 3.6, 0.7, 0.95],
        [0.76, 3.6, 0.7, 0.95],
      ]
    : [
        [0, sill, 2.2, 1.05],
        [0, 1.59, 2.2, 2.96],
      ])
    backedPane(x, y, z, a, b, 0.02, drapes ? 0x3a423f : 0x2e3532)
  const edge = drapes ? brown : dark
  for (const s of both) box(s * (opening - 0.045), sill, z + 0.03, 0.09, h, 0.1, edge)
  box(0, head - 0.12, z + 0.03, w, 0.12, 0.1, edge)
  box(0, sill, z + 0.03, w, 0.07, 0.1, edge)
}
function doors() {
  const z = flat - 0.22
  box(0, floor, z - 0.1, 2 * door, doorHead - floor, 0.03, 0x1e211f)
  // Dark transom over two glazed leaves with a stout middle rail.
  backedPane(0, 3.12, z, 1.36, 0.86, 0.03, 0x252b2a)
  box(0, 3.02, z + 0.02, 2 * door, 0.1, 0.08, dark)
  for (const s of both) {
    box(s * (door - 0.035), floor, z + 0.02, 0.07, doorHead - floor, 0.1, dark)
    for (const x of [0.05, 0.62]) box(s * x, floor, z + 0.01, 0.08, 2.72, 0.06, dark)
    box(s * 0.33, floor, z + 0.01, 0.6, 0.24, 0.06, dark)
    box(s * 0.33, 1.28, z + 0.01, 0.6, 0.05, 0.05, dark)
    backedPane(s * 0.335, 0.54, z, 0.5, 2.46, 0.02, 0x7f8b88)
    box(s * 0.1, 1.38, z + 0.06, 0.025, 0.22, 0.05, 0x9a8250)
  }
  box(0, doorHead - 0.07, z + 0.02, 2 * door, 0.07, 0.1, dark)
}

export function domePavilion() {
  sized(1, pavilion, 1.025)
  return true
}
function pavilion() {
  const paint = 0xffffff
  relief(
    'dome-platform',
    () =>
      fuse(
        ...[
          [platform, 0.15],
          [platform - 0.45, floor],
        ].map(([r, y], i) =>
          ring(
            [
              [r / Math.cos(side), i ? 0.15 : 0],
              [r / Math.cos(side), y - 0.015],
              [r / Math.cos(side) - 0.02, y],
              [i ? 0.001 : r - 0.5, y],
            ],
            2,
          ),
        ),
      ),
    0,
    0,
    0,
    1,
    1,
    1,
    0xefede8,
  )
  relief('dome-crown', crown, 0, 0, 0, 1, 1, 1, paint)
  relief(
    'dome-foot',
    () =>
      ring(
        [
          [3.7, spring - 0.02],
          [3.8, spring],
          [3.8, spring + 0.06],
          [3.7, spring + 0.1],
        ],
        spring,
      ),
    0,
    0,
    0,
    1,
    1,
    1,
    paint,
  )
  for (let k = 0; k < 4; k++) {
    const main = k * 90,
      corner = main + 45
    // Hems on the south side of A45501S. Its west side is bare.
    const kind = k % 2 ? 'bare' : 'hems'
    relief('dome-gore-' + kind, () => gore(kind), 0, 0, 0, 1, 1, 1, paint, main)
    relief('dome-gore-flutes', () => gore('flutes'), 0, 0, 0, 1, 1, 1, paint, corner)
    relief('dome-front', front, 0, 0, 0, 1, 1, 1, paint, main)
    for (const a of [22.5, 67.5]) relief('dome-arris', arris, 0, 0, 0, 1, 1, 1, paint, main + a)
    group(0, 0, 0, main, () => glass(k % 2 === 0))
    // Doors to the southwest and northeast.
    if (k % 2) relief('dome-plain', plain, 0, 0, 0, 1, 1, 1, paint, corner)
    else {
      relief('dome-entrance', entrance, 0, 0, 0, 1, 1, 1, paint, corner)
      group(0, 0, 0, corner, doors)
    }
  }
  // Clipped box on both sides of the two fronts, A47981S.
  for (const [x, z] of [
    [-1.45, 4.75],
    [1.45, 4.75],
    [-4.75, -1.45],
    [-4.75, 1.45],
  ])
    planting('cone', x, floor, z, 0.8, 1.25, 0.8)
}
