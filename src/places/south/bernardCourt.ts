// The court with Joseph Bernard's dancers, between the two southern halls of the
// foreign gallery. A46160 looks into it from the porch. The air photograph of
// 24 May 1925 gives the four hedges, the passage between them and the paving.
// Everything is in true metres. A front is drawn from the middle of its foot,
// with x to the right and z towards the court.
import * as T from 'three'
import { grow } from '../../plants/bedding.ts'
import { both, box, group, relief } from '../../kit/kit.ts'
import { painting, paintedForm } from '../../kit/paintings.ts'
import { dice, fuse, painted, sheet, slab, turned, type V3 } from '../../kit/southKit.ts'
import { clayPot, dancersGrille, gatePier, grilleSize, potSoil, rod } from './dutchFront.ts'
import { cloud, mix, shade } from './plumet.ts'
import { downpipe } from './galleryWall.ts'
import { bernard, bernardPanels } from './towerSites.ts'

const { middle, north, south, axis, rows } = bernard,
  { foot, top, sunk } = bernardPanels
const plaster = 0xf4ede0,
  white = 0xffffff

// Measured in A46160 to about 5 cm. How far the eave reaches comes from its
// shadow across the dancers.
const door = -0.13,
  gap = 1.565,
  head = 4.56,
  edge = 8.97,
  corner = 7.55,
  soffit = 8.2,
  lip = 8.38,
  reach = 1.2,
  fillet = 8.9,
  apex = 11.46
// Trowelled lime, faintly stained by rain.
const stucco = (x: number, y: number) =>
  mix(
    plaster,
    0xbfb5a4,
    0.34 * cloud(x * 8, y * 0.7) * cloud(x * 1.9 + 4, y * 0.8) +
      0.12 * cloud(x * 23, y * 19) +
      0.08 * cloud(x * 5, y * 6),
  )
const rooftop = (x: number) => fillet + (apex - fillet) * (1 - Math.abs(x) / edge)

function front() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const face = (a: number, b: number, y: number, Y: number, z = 0) =>
    add(
      sheet(
        Math.max(1, Math.round((b - a) * 11)),
        Math.max(1, Math.round((Y - y) * 9)),
        (u, v): V3 => [a + (b - a) * u, y + (Y - y) * v, z],
        stucco,
      ),
    )
  // The plain wall, open at the door.
  face(-edge, door - gap, 0, foot)
  face(door + gap, edge, 0, foot)
  face(door - gap, door + gap, head, foot)
  // Two flat courses under the carving, each a finger proud of the last.
  add(
    slab(0, 5.2, 0.03, 2 * corner, foot - 5.2, 0.07, stucco),
    slab(0, 4.93, 0.012, 2 * corner, 0.22, 0.05, stucco),
  )
  add(
    slab(0, 5.15, 0.004, 2 * corner, 0.05, 0.012, 0x8d8576),
    slab(0, 4.89, 0.004, 2 * corner, 0.04, 0.012, 0x9a9182),
  )
  // Piers between the sunk panels, and the wall above them.
  const piers = [
    [-edge, -7.5],
    [-2.93, -2.4],
    [2.4, 2.93],
    [7.5, edge],
  ]
  for (const [a, b] of piers) {
    face(a, b, foot, top)
    for (const [x, turn] of [
      [a, -1],
      [b, 1],
    ])
      if (Math.abs(x) < edge)
        add(
          slab(x - turn * 0.005, foot, -sunk / 2 - 0.004, 0.008, top - foot, sunk, shade(plaster, 0.95)),
        )
  }
  face(-edge, edge, top, soffit)
  add(slab(0, top, -sunk / 2, 15, 0.01, sunk, shade(plaster, 0.86)))
  for (const [a, b] of [
    [-7.5, -2.93],
    [-2.4, 2.4],
    [2.93, 7.5],
  ])
    face(a, b, foot, top, -sunk)
  // Broad strips at both corners, on a dark foot where the porch begins.
  for (const i of both) {
    const x = (i * (corner + edge)) / 2
    add(slab(x, 0, 0.02, edge - corner, soffit, 0.12, stucco))
    add(
      slab(x, 0, 0.03, edge - corner + 0.02, 0.95, 0.14, (X, Y) =>
        mix(0x8f8a7e, 0xa39d90, cloud(X * 5, Y * 6)),
      ),
    )
  }
  // Brackets with a hollow underside stand over the piers and carry the soffit.
  for (const x of [-corner - 0.3, -2.665, 2.665, corner + 0.3]) {
    const line: [number, number][] = [
      [0, 7.74],
      [0.05, 7.76],
      [0.12, 7.84],
      [0.17, 7.96],
      [0.28, 8.06],
      [0.42, 8.1],
      [0.42, soffit],
      [0, soffit],
    ]
    const g = new T.ExtrudeGeometry(new T.Shape(line.map(([z, y]) => new T.Vector2(z, y))), {
      depth: 0.46,
      bevelEnabled: false,
    })
    add(painted(g.rotateY(-Math.PI / 2).translate(x + 0.23, 0, 0), stucco))
  }
  // Cove, soffit and the dark boards under the tiles.
  const cove: [number, number][] = [
    [0, 8.08],
    [0.05, 8.14],
    [0.14, 8.19],
    [0.46, 8.17],
    [0.46, 8.3],
    [0.4, 8.32],
  ]
  for (let k = 1; k < cove.length; k++)
    add(
      sheet(
        90,
        1,
        (u, v): V3 => [
          (u - 0.5) * 2 * edge,
          cove[k - 1][1] + (cove[k][1] - cove[k - 1][1]) * v,
          cove[k - 1][0] + (cove[k][0] - cove[k - 1][0]) * v,
        ],
        stucco,
      ),
    )
  add(
    sheet(
      60,
      1,
      (u, v): V3 => [(u - 0.5) * 2 * edge, 8.3 + 0.04 * v, 0.4 + 0.74 * v],
      (x) => mix(0x3b3530, 0x574c42, cloud(x * 9, 2)),
    ),
  )
  for (let k = 0; k < 41; k++) add(slab((k - 20) * 0.44, 8.24, 0.79, 0.07, 0.1, 0.66, 0x453c34))
  // Round tiles in three lengths, over a mortar fillet at the wall.
  const roll = dice(4616),
    pitch = 0.163,
    n = Math.floor((2 * edge) / pitch)
  for (let k = 0; k < n; k++)
    for (let r = 0; r < 3; r++) {
      const x = (k - (n - 1) / 2) * pitch + 0.008 * (roll() - 0.5),
        tone = mix(mix(0xb98a6b, 0xd9b596, roll()), 0x9a8371, 0.35 * roll()),
        z1 = reach - r * 0.4 + 0.02 * roll(),
        z0 = z1 - 0.5,
        fall = (z: number) => lip + (reach - z) * 0.4 + (2 - r) * 0.004
      add(
        sheet(
          7,
          2,
          (u, v): V3 => {
            const a = Math.PI * (1 - u),
              z = z1 + (z0 - z1) * v,
              q = 0.066 - 0.012 * v
            return [x + q * Math.cos(a), fall(z) + q * Math.sin(a), z]
          },
          (X, _y, Z) => shade(tone, 0.86 + 0.24 * cloud(X * 30, Z * 12)),
        ),
      )
      // The butt of each tile, and the trough beside it.
      add(
        slab(x + pitch / 2, fall(z1) - 0.05, (z0 + z1) / 2, pitch * 0.62, 0.045, 0.5, shade(tone, 0.62)),
      )
    }
  add(slab(0, 8.84, 0.1, 2 * edge, 0.11, 0.28, 0xf7f2e8))
  // Rough lime thrown on the gable, dragged down in ridges and stained brown
  // below the coping.
  add(
    sheet(
      760,
      60,
      (u, v): V3 => {
        const x = (u - 0.5) * 2 * edge,
          y = 8.92 + (rooftop(x) - 8.92) * v
        const inside = Math.min(1, v * 8, (1 - v) * 8)
        return [x, y, 0.02 + inside * (0.018 * cloud(x * 21, y * 3.4) + 0.012 * cloud(x * 47, y * 11))]
      },
      (x, y) => {
        const under = Math.max(0, 1 - (rooftop(x) - y) / (0.25 + 0.5 * cloud(x * 3, 7)))
        const run = cloud(x * 27, y * 2.6)
        return mix(
          mix(0xf0e8d8, 0xb9ac97, 0.5 * run * cloud(x * 53, y * 7)),
          0x8f7d66,
          0.5 * under * cloud(x * 23, y * 3),
        )
      },
    ),
  )
  // Coping and flanks, back to the older wall.
  for (const i of both) {
    add(slab(i * (edge - 0.01), 0, -0.45, 0.02, fillet, 0.9, plaster))
    const at = (u: number, v: number): V3 => {
      const x = i < 0 ? -edge * (1 - u) : edge * u
      return [x, rooftop(x) + 0.02, 0.08 - 0.98 * v]
    }
    add(sheet(24, 1, at, 0xece4d6))
  }
  for (const i of both) {
    const [a, b] = i < 0 ? [-edge, door - gap] : [door + gap, edge]
    add(slab((a + b) / 2, 0, -0.32, b - a, soffit, 0.02, 0x9d9384))
  }
  add(slab(door, head, -0.32, 2 * gap, soffit - head, 0.02, 0x9d9384))
  for (const i of both) add(slab(door + i * (gap + 0.01), 0, -0.15, 0.02, head, 0.3, plaster))
  add(slab(door, head, -0.15, 2 * gap, 0.02, 0.3, shade(plaster, 0.9)))
  // The section of the eave at both ends.
  const cheek = [
    [-0.02, 8.1],
    [0.46, 8.17],
    [0.46, 8.3],
    [1.14, 8.32],
    [1.18, 8.4],
    [0.28, 8.76],
    [-0.02, 8.86],
  ].map(([z, y]) => new T.Vector2(-z, y))
  for (const i of both)
    add(
      painted(
        new T.ExtrudeGeometry(new T.Shape(cheek), { depth: 0.03, bevelEnabled: false })
          .rotateY(Math.PI / 2)
          .translate(i * (edge - 0.015) - 0.015, 0, 0),
        stucco,
      ),
    )
  return fuse(...parts)
}

// The door: three dark lights between thin pale bars, in the ironwork that A46158S shows
// over the door of class 7, and below them three
// leaves of small panes with a short curtain behind the topmost. The leaves are
// seen only through the fence, so their lower half continues the upper.
const transom = 2.43,
  bay = (2 * gap) / 3
const wide = bay / grilleSize.bay,
  tall = (head - transom - 0.08) / (grilleSize.head - grilleSize.foot)
function doorway() {
  const parts: T.BufferGeometry[] = [],
    frame = 0xcfccc2,
    bars = 0xc6c9c9
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  for (const k of [-1.5, -0.5, 0.5, 1.5])
    add(slab(door + k * bay * (Math.abs(k) > 1 ? 0.99 : 1), 0, -0.16, 0.035, head, 0.07, frame))
  add(
    slab(door, transom - 0.05, -0.15, 2 * gap, 0.1, 0.1, frame),
    slab(door, head - 0.035, -0.16, 2 * gap, 0.035, 0.07, frame),
  )
  for (const k of [-1, 0, 1]) {
    const x = door + k * bay,
      w = bay - 0.05
    // Bright edges on the slanting bars of the grille: the glints in A46160.
    for (const i of both)
      for (const [a, b] of [
        [
          [0.35, 5.3],
          [0.1, 4.33],
        ],
        [
          [0.1, 3.93],
          [0.35, grilleSize.foot + 0.165],
        ],
      ]) {
        const at = ([q, y]: number[]): [number, number] => [
          x + i * q * wide,
          transom + 0.05 + (y - grilleSize.foot) * tall,
        ]
        add(rod(at(a), at(b), -0.143, 0.01, 0.012, 0x9a968c))
      }
    for (const i of both)
      add(slab(x + i * (w / 2 - 0.035), 0.03, -0.165, 0.07, transom - 0.08, 0.045, bars))
    for (const [y, h] of [
      [0.03, 0.24],
      [0.62, 0.022],
      [0.97, 0.022],
      [1.32, 0.022],
      [1.67, 0.022],
      [2.12, 0.03],
      [2.31, 0.07],
    ])
      add(slab(x, y, -0.165, w, h, 0.04, bars))
    for (const i of [-1, 0, 1]) add(slab(x + (i * (w - 0.14)) / 4, 0.25, -0.165, 0.02, 2.08, 0.03, bars))
    add(slab(x + w / 2 - 0.045, 1.02, -0.128, 0.02, 0.14, 0.03, 0x8b7446))
  }
  return fuse(...parts)
}
function doorGlass() {
  const parts: T.BufferGeometry[] = []
  for (const k of [-1, 0, 1]) {
    const x = door + k * bay
    parts.push(slab(x, transom + 0.05, -0.185, bay - 0.03, head - transom - 0.08, 0.008, 0x2e2a28))
    // Pleats of the short curtain against dark panes.
    parts.push(
      sheet(
        56,
        30,
        (u, v): V3 => [x + (u - 0.5) * (bay - 0.05), 0.2 + 2.18 * v, -0.185],
        (X, y) =>
          y > 1.7
            ? mix(0x9ea3a8, 0xe6e6e2, 0.5 + 0.5 * Math.sin(X * 92 + 2 * cloud(X * 5, 1)))
            : mix(0x37383a, 0x4b4e52, cloud(X * 3, y * 2)),
      ),
    )
  }
  const g = fuse(...parts)
  g.name = 'glazed door of the dancers'
  return g
}

// Seat of cast stone with a high curved back. Bands of small tiles follow the
// curve, the edge of the seat and the foot of the arms.
function seat() {
  const half = 1.475,
    stone = (x: number, y: number, z: number) =>
      mix(0xddd4c2, 0xb9ae9b, 0.6 * cloud(x * 2.3 + z, y * 2.8) + 0.25 * cloud(x * 19 + z * 7, y * 17))
  const rise = (x: number) =>
    1.23 + 0.38 * Math.cos((Math.PI / 2) * Math.min(1, Math.abs(x) / half)) ** 0.9
  const outline = new T.Shape()
  outline.moveTo(-half, 0)
  outline.lineTo(half, 0)
  for (let k = 0; k <= 32; k++) outline.lineTo(half * (1 - k / 16), rise(half * (1 - k / 16)))
  const parts = [
    painted(
      new T.ExtrudeGeometry(outline, {
        depth: 0.13,
        bevelSize: 0.012,
        bevelThickness: 0.012,
        bevelSegments: 2,
      }).translate(0, 0, 0.015),
      stone,
    ),
  ]
  // Side section of the seat: a thick front edge over a foot that falls back.
  const side = new T.Shape(
    [
      [0.14, 0],
      [0.45, 0],
      [0.585, 0.47],
      [0.6, 0.49],
      [0.6, 0.6],
      [0.58, 0.62],
      [0.14, 0.64],
    ].map(([z, y]) => new T.Vector2(-z, y)),
  )
  const long = 2 * (half - 0.29)
  parts.push(
    painted(
      new T.ExtrudeGeometry(side, { depth: long, bevelEnabled: false })
        .rotateY(Math.PI / 2)
        .translate(-long / 2, 0, 0),
      stone,
    ),
  )
  const arm = new T.Shape(
    [
      [0.14, 0],
      [0.6, 0],
      [0.6, 0.915],
      [0.58, 0.94],
      [0.14, 0.94],
    ].map(([z, y]) => new T.Vector2(-z, y)),
  )
  const ink = 0x4a3d3a,
    blue = 0x8792a0
  for (const i of both) {
    parts.push(
      painted(
        new T.ExtrudeGeometry(arm, { depth: 0.3, bevelEnabled: false })
          .rotateY(Math.PI / 2)
          .translate(i * (half - 0.15) - 0.15, 0, 0),
        stone,
      ),
    )
    // Dark band with cream drops round the foot.
    const X = i * (half - 0.15)
    parts.push(slab(X, 0.26, 0.37, 0.306, 0.052, 0.466, ink))
    for (let k = 0; k < 7; k++) parts.push(slab(X, 0.268, 0.18 + k * 0.064, 0.31, 0.03, 0.016, 0xe5dcc6))
    for (let k = 0; k < 4; k++)
      parts.push(slab(X + (k - 1.5) * 0.07, 0.268, 0.37, 0.016, 0.03, 0.47, 0xe5dcc6))
    // One pale blue flower on the end of the arm.
    for (let k = 0; k < 3; k++)
      parts.push(
        slab(
          X,
          0.72 + k * 0.05,
          0.6,
          0.06 - 0.02 * Math.abs(k - 1),
          0.04,
          0.006,
          k === 1 ? 0xc9b48a : blue,
        ),
      )
  }
  const key = (x: number, y: number, z: number, turn: number, k: number) => {
    const tile = fuse(
      slab(0, -0.028, 0, 0.066, 0.056, 0.004, 0xe2d8c4),
      slab(k % 2 ? 0.012 : -0.012, -0.022, 0.001, 0.03, 0.024, 0.005, blue),
      slab(k % 2 ? -0.012 : 0.012, 0, 0.001, 0.03, 0.022, 0.005, 0x9a7f68),
    )
    parts.push(tile.rotateZ(turn).translate(x, y, z))
  }
  for (let k = 0; k < 35; k++) key((k - 17) * 0.068, 0.545, 0.602, 0, k)
  for (let k = 0; k < 36; k++) {
    const x = (k - 17.5) * 0.068,
      slope = Math.atan((rise(x + 0.02) - rise(x - 0.02)) / 0.04)
    key(x, rise(x) - 0.14, 0.158, slope, k)
  }
  return fuse(...parts)
}

// White paling: thin squares between two stout rails. Every other upright is
// stout, and outside it ends in a round head with a ring cut below.
const paint = 0xf6f0e4
function paling(long: number, count: number, heads = true) {
  const parts: T.BufferGeometry[] = [],
    step = long / count
  for (let k = 0; k <= count; k++) {
    const x = -long / 2 + k * step
    if (k < count) parts.push(slab(x + step / 2, 0.1, 0, 0.028, 1.5, 0.028, paint))
    if (!k || k === count) continue
    parts.push(slab(x, 0.02, 0, 0.055, heads ? 1.68 : 1.6, 0.055, paint))
    if (!heads) continue
    parts.push(
      turned(
        [
          [0.028, 1.69],
          [0.028, 1.735],
          [0.024, 1.738],
          [0.024, 1.744],
          [0.028, 1.747],
          [0.028, 1.782],
          [0.022, 1.803],
          [0.012, 1.812],
          [0, 1.815],
        ],
        12,
        paint,
      ).translate(x, 0, 0),
    )
  }
  for (const y of [0.8, 1.07, 1.34]) parts.push(slab(0, y, 0, long, 0.024, 0.024, paint))
  for (const [y, h] of [
    [0.12, 0.075],
    [0.465, 0.08],
    [1.6, 0.085],
  ])
    parts.push(slab(0, y, 0, long, h, 0.07, paint))
  return fuse(...parts)
}
// Planter of painted sheet iron, 0.42 m high.
function trough(long: number) {
  const iron = (x: number, y: number) => mix(0x7d7f76, 0x9b9c91, cloud(x * 2.1, y * 6))
  return fuse(
    slab(0, 0.02, 0, long, 0.39, 0.5, iron),
    slab(0, 0.4, 0, long + 0.03, 0.022, 0.53, 0x9d9e93),
    slab(0, 0.41, 0, long - 0.03, 0.02, 0.46, 0x3b3026),
  )
}
// Tub of upright boards held by two rails, for the fir at the corner.
function boardTub() {
  const wood = (x: number, y: number, z: number) => mix(0x5c5f50, 0x82836f, cloud(x * 3 + z * 9, y * 21))
  const parts = [slab(0, 0.06, 0, 0.86, 0.8, 0.86, wood), slab(0, 0.85, 0, 0.82, 0.02, 0.82, 0x3b3026)]
  for (const i of both)
    for (const y of [0.24, 0.45, 0.66])
      parts.push(
        slab(0, y, i * 0.431, 0.86, 0.008, 0.004, 0x3c3e34),
        slab(i * 0.431, y, 0, 0.004, 0.008, 0.86, 0x3c3e34),
      )
  for (const x of both)
    for (const z of both) parts.push(slab(x * 0.41, 0, z * 0.41, 0.08, 0.92, 0.08, wood))
  return fuse(...parts)
}

// Dark middle of a hedge 3.4 m long, uneven so that no straight edge shows.
function hedgeCore() {
  const parts = Array.from({ length: 34 }, (_, k) => {
    const t = cloud(k * 1.7, 4),
      q = cloud(k * 2.3, 9)
    return slab(
      (k - 16.5) * 0.1,
      0.12 + 0.1 * q,
      0.03 * (t - 0.5),
      0.104,
      0.5 + 0.12 * t,
      0.12 + 0.06 * q,
      mix(0x181b11, 0x23271a, q),
    )
  })
  return fuse(...parts)
}

// One long hedge in its trough, between two piers. `s` is 1 for the southern
// row, whose flowers face south, and -1 for the northern.
function hedgeRow(from: number, to: number, s: number, seed: number) {
  const roll = dice(seed),
    long = Math.abs(to - from) - 0.47,
    mid = (from + to) / 2,
    z = (d: number) => axis + s * d
  relief('bernard-paling', () => paling(3.62, 9), mid, 0.05, z(3.62), long / 3.62, 1, 1, white)
  relief('bernard-trough', () => trough(3.62), mid, 0.05, z(3.84), long / 3.62, 1, 1, white)
  // The shaded wood inside it.
  relief('bernard-hedge-core', hedgeCore, mid, 0.44, z(3.74), (long - 0.25) / 3.4, 1, 1, white)
  grow(
    'privet',
    // Clipped level, dark, and so close that hardly any light comes through.
    Array.from({ length: 84 }, (_, k) => ({
      x: mid + ((k + 0.5) / 84 - 0.5) * (long - 0.2) + 0.05 * (roll() - 0.5),
      y: 0.44,
      z: z(k % 2 ? 3.68 : 3.8) + 0.05 * (roll() - 0.5),
      size: 0.42 + 0.06 * roll(),
      height: 1.02 * (0.98 + 0.03 * roll()),
      turn: 6.3 * roll(),
      colour: 0x4e5246,
    })),
  )
  grow(
    'pelargonium',
    Array.from({ length: 13 }, (_, k) => {
      const clump = roll()
      return {
        x: mid + ((k + 0.5) / 13 - 0.5) * (long - 0.25) + 0.12 * (roll() - 0.5),
        y: 0.44,
        z: z(4.03) + 0.04 * (roll() - 0.5),
        size: 0.62 + 0.3 * clump,
        height: 0.7 + 0.8 * clump,
        turn: 6.3 * roll(),
        colour: [0xf5e4e4, 0xf7efe9, 0xf0d3d6, 0xf4e9e0][k % 4],
      }
    }),
  )
}

// The free posts before the court, in the grey and white breccia of the nearest
// one. Each length between two bands is its own stone, turned another way.
export function brecciaPost(z: number, i: number) {
  for (let k = 0; k < 4; k++)
    for (const [n, [y, h]] of [
      [0.1, 0.85],
      [0.95, 1],
      [1.95, 1.85],
      [3.8, 0.94],
    ].entries()) {
      const g = new T.PlaneGeometry(0.42, h).translate(0, y + h / 2, 0.21).rotateY((k * Math.PI) / 2)
      const uv = g.attributes.uv,
        share = h / 4.59,
        // The southern face of the southern post keeps the order of the plate.
        from = (((y - 0.1) / 4.59 + 0.37 * (k + 2 * n * (i % 2)) + (i % 3) * 0.21) % 1) * (1 - share),
        over = (k + i) % 2 > 0
      for (let q = 0; q < 4; q++)
        uv.setXY(q, over ? 1 - uv.getX(q) : uv.getX(q), from + share * uv.getY(q))
      paintedForm('bernard-post', g.translate(0, 0, z), 0xb9b5ad, 'polished')
    }
}

export function bernardCourt() {
  const plaque: [number, number][] = [
    [-0.42, 0],
    [0.42, 0],
    [0.42, 0.44],
    [-0.42, 0.44],
  ]
  // No plate shows the southern front. The air photograph has the same bright
  // eave there and the State's record has the dance in two parts, so it is drawn alike.
  // The dancers themselves are casts: bernardPanels, sculptureSites.ts.
  for (const [z, turn] of [
    [north, 0],
    [south, 180],
  ])
    group(middle, 0, z, turn, () => {
      relief('bernard-front', front, 0, 0, 0, 1, 1, 1, white)
      relief('bernard-door', doorway, 0, 0, 0, 1, 1, 1, white)
      relief(
        'gallery-grille',
        dancersGrille,
        door - grilleSize.door * wide,
        transom + 0.05 - grilleSize.foot * tall,
        0,
        wide,
        tall,
        1,
        white,
      )
      relief('bernard-door-glass', doorGlass, 0, 0, 0, 1, 1, 1, white)
      if (turn) return
      for (const [name, x] of [
        ['bernard-plaque-west', -4.83],
        ['bernard-plaque-east', 4.39],
      ] as const) {
        box(x, 3.1, 0.004, 0.88, 0.48, 0.02, 0x6d5a45)
        painting(name, plaque, x, 3.12, 0.018, { tone: 0x8d7355 })
        // The curved back of a taller seat shows over the fence below the western one.
        relief('bernard-seat', seat, x, 0.05, 0.12, 1.05, 1.12, 1, white)
      }
    })
  // The hall's roof runs out past the front above the porch. This closes its end.
  for (const z of [north - 1.1, south + 0.05])
    relief(
      'bernard-cheek',
      () => {
        const end = new T.Shape([
          new T.Vector2(-46, 5.8),
          new T.Vector2(-44.32, 5.8),
          new T.Vector2(-44.32, 7.98),
          new T.Vector2(-46, 8.57),
        ])
        return painted(new T.ExtrudeGeometry(end, { depth: 0.3, bevelEnabled: false }), stucco)
      },
      0,
      0,
      z,
      1,
      1,
      1,
      white,
    )
  box(-55.05, 0.01, axis, 17.7, 0.05, south - north, 0xd2c9b8)

  for (const s of both) {
    const z = (d: number) => axis + s * d
    // The far piers stand a little west of the near ones.
    const out = s < 0 ? -0.35 : 0
    const pier = (x: number, d: number, turn = 0) =>
      relief('gallery-gate-pier', gatePier, x, 0.02, z(d), 1.07, 1.06, 1.07, white, turn)
    pier(-47.84 + out, 3.83)
    pier(-47.73 + out, 3, 90)
    pier(-46.72, 2.9)
    for (const x of rows.slice(1)) pier(x, 3.83)
    // Low lattice from the corner pier to the bench.
    relief('bernard-link', () => paling(0.36, 1, false), -47.64 + out, 0.05, z(3.42), 1, 1, 1, white, 90)
    relief(
      'bernard-screen',
      () => paling(0.6, 2, false),
      -47.2 + out / 2,
      0.05,
      z(2.98),
      (0.58 - out) / 0.6,
      1,
      1,
      white,
    )
    hedgeRow(-47.84 + out, rows[1], s, 460 + s)
    hedgeRow(rows[2], rows[3], s, 470 + s)
    group(-47.5, 0.04, z(2), 90, () => {
      relief('gallery-clay-pot', clayPot, 0, -0.13, 0, 0.8, 0.8, 0.8, white)
      grow(
        'pelargonium',
        [0, 1, 2].map((k) => ({
          x: 0.06 * Math.sin(k * 2.1),
          y: potSoil * 0.8 - 0.13,
          z: 0.06 * Math.cos(k * 2.1),
          size: 0.42,
          height: 0.44 + 0.1 * k,
          turn: 2.1 * k + s,
          colour: [0xc4513e, 0xd46a55, 0xb8402f][k],
        })),
      )
    })
  }
  relief('bernard-back', () => paling(5.34, 12), -46.72, 0.05, axis, 1, 1, 1, white, 270)
  group(-46.48, 0.09, axis, 270, () => relief('bernard-seat', seat, 0, 0, 0, 1, 1, 1, white))

  // Fir and clipped bush in a tub where the hall meets the porch.
  for (const s of both) {
    const z = s < 0 ? north + 1 : south - 1
    relief('bernard-tub', boardTub, -46.95, 0.04, z, 1, 1, 1, white)
    // A close cone: three young firs grown into one.
    grow(
      'spruce',
      [0, 1, 2].map((k) => ({
        x: -47.08 + 0.05 * Math.sin(k * 2.1),
        y: 0.85,
        z: z + s * 0.12 + 0.05 * Math.cos(k * 2.1),
        size: 0.42,
        height: 0.39 - 0.025 * k,
        turn: 2 + s + 2.5 * k,
      })),
    )
    grow(
      'privet',
      Array.from({ length: 16 }, (_, k) => ({
        x: -46.76 + 0.24 * Math.sin(k * 2.4) * Math.sqrt(k / 16),
        y: 0.8,
        z: z - s * 0.12 + 0.24 * Math.cos(k * 2.4) * Math.sqrt(k / 16),
        size: 0.55,
        height: 1.12 - 0.03 * k,
        turn: 2.2 * k,
      })),
    )
    // The rain pipe at the corner of the porch.
    relief('gallery-pipe', downpipe, -46.4, 0, s < 0 ? north + 0.2 : south - 0.2, 1, 1, 1, white)
  }
  // The dark mass closing the court to the west, from the air photograph.
  const roll = dice(8133)
  grow(
    'laurel',
    Array.from({ length: 12 }, (_, k) => ({
      x: -63.5 + 0.5 * (roll() - 0.5),
      y: 0.03,
      z: 447.9 + k * 0.38,
      size: 0.75 + 0.2 * roll(),
      height: 0.95 + 0.25 * roll(),
      turn: 6.3 * roll(),
    })),
  )
}
