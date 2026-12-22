// Les Sources de France. Seventeen tiers of pressed-glass figures in an
// octagonal shaft on a tiled base. Ring heights and widths come from A45486.
import { BufferGeometry, Float32BufferAttribute } from 'three'
import { box, group, oval, relief, sized } from '../kit.ts'
import { blend, dice, ease, figure, fuse, limb, model, painted, sheet } from '../southKit.ts'
import { grassGround, turfed } from '../gardens.ts'
import { prism } from './courtArt.ts'
import { fountain, frames } from './courtSites.ts'

const rings = [
  1.43, 2.4, 3.35, 4.26, 5.15, 6.03, 6.88, 7.67, 8.49, 9.31, 10.05, 10.75, 11.43, 12.13, 12.8, 13.4,
  13.98,
]
const radius = (y: number) => 1.01 - ((y - 1.43) / 12.55) * 0.5

// Pressed glass: figure, water-worn drapery and the frame in one casting.
function nymph() {
  const body = figure(0.92, 0.04, [0.25, 0.4], true)
  const folds = [-0.13, -0.05, 0.05, 0.13].map((x) =>
    limb([x, 0.02, 0.05], [x * 0.55, 0.62, 0.06], 0.022, 0.01),
  )
  return model(blend(0.03, body, ...folds), [-0.3, -0.02, -0.16], [0.3, 1, 0.2], 26, 0xffffff)
}
function panel() {
  const g = sheet(
    18,
    20,
    (u, v) => [
      (u - 0.5) * 0.96,
      v,
      0.03 * Math.cos(u * 44) * Math.min(1, 8 * v * (1 - v)) + 0.05 * ease(0.42, 0.5, Math.abs(u - 0.5)),
    ],
    (x, y) =>
      Math.abs(x) > 0.42
        ? 0xdde2db
        : (Math.floor((x + 1) * 21) + Math.floor(y * 9)) % 2
          ? 0xa9aea7
          : 0xbcc1ba,
  )
  g.name = 'glazed glass panel'
  return g
}
const ledge = () =>
  prism(
    [
      [0.88, 0],
      [1.1, 0.35],
      [1.1, 0.8],
      [0.86, 1],
    ],
    8,
    0xffffff,
    Math.PI / 8,
  )
// The base is a cross with four tapering arms. Its walls rise toward the shaft.
// Each quarter runs tip, inner wall, short face between arms.
const tip = { r: 5.06, half: 0.45, y: 0.97 }
const heart = { half: 0.72, z: 1.62, y: 1.19 }
function quarter() {
  const q = Math.SQRT1_2
  const T = (k: number) => [q * tip.r + k * tip.half * q, q * tip.r - k * tip.half * q]
  const [a, b] = [T(-1), T(1)]
  // Mosaic crests: broken white arcs over slate, breaking the other way in each course.
  const wave = (l: number, y: number, h: number) => {
    const n = 6,
      row = Math.floor((y / h) * n),
      f = (y / h) * n - row,
      p = l * 2.4 + row * 0.47 + (cell(Math.floor(l * 1.2), row) - 0.5) * 0.35,
      u = p - Math.floor(p)
    const g = cell(Math.floor(l * 26), Math.floor(y * 26))
    if (y > h - 0.07) return 0xd8d3c4
    if (Math.abs(f - 0.22 - 1.9 * (u - 0.45) ** 2) < 0.11 && u < 0.88)
      return g < 0.2 ? 0xb3b8b3 : 0xd6d6cb
    return [0x858e90, 0x969d9c, 0xa6aca6, 0x8d9698, 0xb4b8ae][Math.floor(g * 5)]
  }
  const wall = (
    x0: number,
    z0: number,
    y0: number,
    x1: number,
    z1: number,
    y1: number,
    plain = false,
  ) => {
    const run = Math.hypot(x1 - x0, z1 - z0),
      nu = Math.max(2, Math.round(run * 26)),
      dir = [(x1 - x0) / run, (z1 - z0) / run]
    return sheet(
      nu,
      28,
      (u, v) => [x0 + (x1 - x0) * u, (y0 + (y1 - y0) * u) * v, z0 + (z1 - z0) * u],
      (x, y, z) => {
        const l = (x - x0) * dir[0] + (z - z0) * dir[1]
        return plain
          ? cell(Math.floor(l * 18), Math.floor(y * 18)) < 0.3
            ? 0xcfcabb
            : 0xe2ddcf
          : wave(l + x0 * 3, y, y0 + ((y1 - y0) * l) / run)
      },
    )
  }
  const h = heart
  const top = (p: [number, number, number][]) => {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(p.flat(), 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    g.computeVertexNormals()
    return painted(g, 0xcfcabc)
  }
  return fuse(
    wall(-h.half, h.z, h.y, h.half, h.z, h.y),
    wall(h.half, h.z, h.y, a[0], a[1], tip.y),
    wall(a[0], a[1], tip.y, b[0], b[1], tip.y, true),
    wall(b[0], b[1], tip.y, h.z, h.half, h.y),
    top([
      [h.half, h.y, h.z],
      [a[0], tip.y, a[1]],
      [b[0], tip.y, b[1]],
      [h.z, h.y, h.half],
    ]),
    top([
      [0, h.y, 0],
      [-h.half, h.y, h.z],
      [h.half, h.y, h.z],
      [h.z, h.y, h.half],
    ]),
  )
}
const speck = Array.from({ length: 1021 }, dice(44))
const cell = (i: number, j: number) => speck[(((i * 73 + j * 179) % 1021) + 1021) % 1021]
const eight = (
  key: string,
  profile: [number, number][],
  y: number,
  r: number,
  h: number,
  tone: number,
) => relief('lalique-' + key, () => prism(profile, 8, 0xffffff, Math.PI / 8), 0, y, 0, r, h, r, tone)

export function lalique() {
  // The arrises stand a few degrees off the avenue. A45486 gives the shape, and
  // its lens with the report's plan the size, 13.3 m to the tip.
  group(0, 0, 0, 4, () => sized(frames.front.k, standing))
  basin()
}
// The octagonal pool of plan II, 15.7 m across, with a stone rim and a planted
// band inside a thin iron edging.
function basin() {
  const eighth = Math.PI / 8,
    arris = 1 / Math.cos(eighth),
    { rim, band } = fountain
  const ring = (points: [number, number][], tone: number) =>
    prism(
      points.map(([r, y]) => [r * arris, y]),
      8,
      tone,
      eighth,
    )
  relief(
    'lalique-rim',
    () =>
      fuse(
        ring(
          [
            [rim, 0],
            [rim, 0.3],
            [rim - 0.05, 0.34],
            [rim - 0.5, 0.34],
            [rim - 0.54, 0.3],
            [rim - 0.54, 0.05],
          ],
          0xd3ccbd,
        ),
        ring(
          [
            [band, 0],
            [band, 0.09],
            [rim - 0.02, 0.12],
          ],
          0x5f5138,
        ),
      ),
    0,
    0,
    0,
    1,
    1,
    1,
    0xffffff,
  )
  relief(
    'lalique-pool',
    () => {
      const g = ring(
        [
          [1, 0],
          [0, 0.001],
        ],
        0xffffff,
      )
      g.name = 'glazed water'
      return g
    },
    0,
    0.2,
    0,
    rim - 0.5,
    1,
    rim - 0.5,
    0x2c3a38,
  )
  const middle = (band + rim) / 2
  for (let i = 0; i < 8; i++)
    group(0, 0, 0, i * 45, () => {
      const run = 2 * middle * Math.tan(eighth)
      const wide = 0.42
      // Turf from the kerb out to the low rail, mitred at the corners.
      const side = (inner: number, outer: number): [number, number][] => [
        [-inner * Math.tan(eighth), inner],
        [inner * Math.tan(eighth), inner],
        [outer * Math.tan(eighth), outer],
        [-outer * Math.tan(eighth), outer],
      ]
      grassGround('lalique-lawn', side(rim, band - 0.02), () => 0.115)
      turfed(side(rim + 0.02, band - 0.04), () => 0.11, { tile: 0.34 })
      box(0, 0.22, band, 2 * band * Math.tan(eighth), 0.02, 0.02, 0x4c5a43)
      for (let k = 0; k < 6; k++)
        box((k / 6 - 0.5) * 2 * band * Math.tan(eighth), 0, band, 0.018, 0.25, 0.018, 0x4c5a43)
    })
}
function standing() {
  for (let i = 0; i < 4; i++) relief('lalique-base', quarter, 0, 0.1, 0, 1, 1, 1, 0xffffff, i * 90 - 2)
  // The plinth of plain glass.
  const block: [number, number][] = [
    [1, 0],
    [1, 1],
    [0, 1],
  ]
  eight('block', block, 1.2, 1.42, 0.13, 0xb4b7ae)
  eight('block', block, 1.3, 1.17, 0.16, 0xa9aea6)
  for (const [i, y] of rings.entries()) {
    const top = rings[i + 1] ?? 14,
      h = top - y,
      r = radius(y),
      R = radius(top)
    eight(
      'shaft',
      [
        [1, 0],
        [0.965, 1],
      ],
      y,
      r * 1.02,
      h,
      0xc4cac4,
    )
    relief('lalique-ledge', ledge, 0, y - 0.05, 0, r * 1.1, 0.12, r * 1.1, 0xe6e9e2)
    for (let k = 0; k < 8; k++)
      group(0, y, 0, k * 45, () => {
        const w = 0.8 * r
        if (i < 16) {
          relief('lalique-panel', panel, 0, 0.06, (r + R) * 0.47, w, h - 0.06, 1, 0xffffff)
          const s = Math.min(h * 0.98, w * 1.3)
          relief(
            'lalique-nymph',
            nymph,
            0,
            0.07,
            (r + R) * 0.485 + 0.02,
            s,
            h * 0.94,
            s * 0.8,
            i % 2 ? 0xd3d9d2 : 0xcad1ca,
          )
        }
        group(0, 0, 0, 22.5, () => oval(0, -0.04, r * 1.18, 0.1, 0.12, 0.1, 0xe8eae3))
      })
  }
  eight(
    'cap',
    [
      [1, 0],
      [0.97, 0.3],
      [0.8, 0.62],
      [0.5, 0.86],
      [0, 1],
    ],
    14.02,
    0.54,
    fountain.height - 14.02,
    0xd2d7d0,
  )
}
