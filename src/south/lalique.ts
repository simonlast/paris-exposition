// Les Sources de France. Seventeen tiers of pressed-glass figures in an
// octagonal shaft on a tiled base. Ring heights and widths come from A45486.
import { BufferGeometry, Float32BufferAttribute } from 'three'
import { box, group, oval, relief, sized } from '../kit.ts'
import { blend, dice, ease, figure, fuse, limb, model, painted, sheet } from '../southKit.ts'
import { prism } from './courtArt.ts'
import { fountain, frames } from './courtSites.ts'

const rings = [
  1.43, 2.4, 3.35, 4.26, 5.15, 6.03, 6.88, 7.67, 8.49, 9.31, 10.05, 10.75, 11.43, 12.13, 12.8,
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
  // Slate mosaic under white crests that dip, run and curl over at the end, six
  // courses of them. Read from A45486 at full size.
  const wave = (l: number, y: number, h: number) => {
    if (y > h - 0.05) return 0xd8d3c4
    const g = cell(Math.floor(l * 26), Math.floor(y * 26))
    return [0x59656b, 0x66727a, 0x6d7877, 0x525f69, 0x7a837f, 0x5f6b66][Math.floor(g * 6)]
  }
  const crest: [number, number][] = [
    [0, 0.1],
    [0.06, 0.082],
    [0.14, 0.038],
    [0.23, 0.006],
    [0.32, 0],
    [0.4, 0.022],
    [0.45, 0.062],
    [0.445, 0.096],
    [0.415, 0.1],
    [0.402, 0.078],
  ]
  const crests = (x: number, z: number, y0: number, y1: number, run: number, dir: number[]) => {
    const p: number[] = [],
      index: number[] = []
    const put = (l: number, y: number) =>
      p.push(x + dir[0] * l - dir[1] * 0.004, y, z + dir[1] * l + dir[0] * 0.004) / 3 - 1
    for (let row = 0; row < 6; row++)
      for (let k = -1; k * 0.56 < run; k++) {
        const g = cell(k + 7, row * 5 + Math.round(x * 9)),
          from = k * 0.56 + (row % 2) * 0.27 + 0.07 * g + 0.04,
          foot = 0.05 + row * 0.175 + 0.03 * cell(row, k + 3),
          size = 0.88 + 0.22 * g
        const line = crest.map(([a, b]): [number, number] => [from + a * size, foot + b * size])
        const fits = ([l, y]: [number, number]) =>
          l > 0.03 && l < run - 0.03 && y < y0 + ((y1 - y0) * l) / run - 0.08
        line.forEach((point, i) => {
          if (!i || !fits(point) || !fits(line[i - 1])) return
          const [[a, b], [c, d]] = [line[i - 1], point],
            long = Math.hypot(c - a, d - b)
          // Broad where the wave runs, thin at both ends.
          const half = (q: number) => 0.005 + 0.011 * Math.sin((q / (line.length - 1)) * Math.PI)
          const nx = -(d - b) / long,
            ny = (c - a) / long
          const v = [
            put(a - nx * half(i - 1), b - ny * half(i - 1)),
            put(c - nx * half(i), d - ny * half(i)),
            put(c + nx * half(i), d + ny * half(i)),
            put(a + nx * half(i - 1), b + ny * half(i - 1)),
          ]
          index.push(v[0], v[1], v[2], v[0], v[2], v[3])
        })
      }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(p, 3))
    g.setIndex(index)
    g.computeVertexNormals()
    return painted(g, 0xe2e1d6)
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
    const face = sheet(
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
    return plain ? face : fuse(face, crests(x0, z0, y0, y1, run, dir))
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
// The octagon of plan II, 15.7 m across, is the thin iron edging. In A45486 the
// chairs stand on level paving inside it, and the pool with its low rim begins
// behind them.
function basin() {
  const eighth = Math.PI / 8,
    arris = 1 / Math.cos(eighth),
    { rim, edge } = fountain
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
            [rim, 0.15],
            [rim - 0.03, 0.18],
            [rim - 0.42, 0.18],
            [rim - 0.45, 0.15],
            [rim - 0.45, 0.02],
          ],
          0xd3ccbd,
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
    0.07,
    0,
    rim - 0.44,
    1,
    rim - 0.44,
    0x2c3a38,
  )
  for (let i = 0; i < 8; i++)
    group(0, 0, 0, i * 45, () => {
      const run = 2 * edge * Math.tan(eighth)
      for (const y of [0.1, 0.2]) box(0, y, edge, run, 0.014, 0.014, 0x3d4a39)
      for (let k = 0; k < 9; k++) box((k / 9 - 0.5) * run, 0, edge, 0.018, 0.24, 0.018, 0x3d4a39)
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
    const top = rings[i + 1] ?? 13.4,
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
    // A ribbed ogive over the last ring of figures (A45486).
    [
      [1, 0],
      [0.985, 0.03],
      [0.93, 0.05],
      [0.91, 0.24],
      [0.87, 0.42],
      [0.89, 0.44],
      [0.8, 0.5],
      [0.71, 0.66],
      [0.57, 0.8],
      [0.38, 0.91],
      [0.18, 0.975],
      [0, 1],
    ],
    13.4,
    0.545,
    fountain.height - 13.4,
    0xd2d7d0,
  )
}
