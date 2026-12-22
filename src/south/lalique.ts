// Les Sources de France. Seventeen tiers of pressed-glass figures in an
// octagonal shaft on a tiled base. Ring heights and widths come from A45486.
import { BufferGeometry, Float32BufferAttribute } from 'three'
import { group, oval, relief } from '../kit.ts'
import { blend, dice, ease, figure, fuse, limb, model, painted, sheet } from '../southKit.ts'
import { prism } from './courtArt.ts'
import { fountain } from './courtSites.ts'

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
        ? 0x9ea59e
        : (Math.floor((x + 1) * 21) + Math.floor(y * 9)) % 2
          ? 0x6d6c63
          : 0x86857a,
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
    return [0x747d80, 0x838b8b, 0x939a95, 0x7b8587, 0xa0a49b][Math.floor(g * 5)]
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
  // The arrises stand a few degrees off the avenue.
  group(0, 0, 0, 4, standing)
}
function standing() {
  for (let i = 0; i < 4; i++) relief('lalique-base', quarter, 0, 0.1, 0, 1, 1, 1, 0xffffff, i * 90 - 2)
  // Low octagonal kerb that catches the water, and the plinth of plain glass.
  const block: [number, number][] = [
    [1, 0],
    [1, 1],
    [0, 1],
  ]
  eight('block', block, 0, 6.3, 0.1, 0xc3bbab)
  eight('block', block, 0.02, 5.75, 0.09, 0x9aa09b)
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
      0x7d817b,
    )
    relief('lalique-ledge', ledge, 0, y - 0.05, 0, r * 1.1, 0.12, r * 1.1, 0xc9ccc4)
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
            i % 2 ? 0xaab1a8 : 0x9da59e,
          )
        }
        group(0, 0, 0, 22.5, () => oval(0, -0.04, r * 1.18, 0.1, 0.12, 0.1, 0xd3d5cc))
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
    0xa9afa8,
  )
}
