// Laprade's Jardin des Nymphéas. Sizes from A45494 (fixed camera), A45492,
// A46215S and A46334S. The garden lies a quarter of a metre below the road.
import * as T from 'three'
import { both, box, group, relief } from '../kit.ts'
import {
  ball,
  blend,
  dice,
  ease,
  fuse,
  jointed,
  limb,
  model,
  painted,
  sheet,
  slab,
  turned,
} from '../southKit.ts'
import { earth, roseClump } from '../flowerBeds.ts'
import { basin } from './sevresSites.ts'
import { mix, noise } from './faience.ts'
import {
  archTop,
  castBlock,
  castStep,
  dottedFloat,
  marbleArch,
  marbleWall,
  poolRim,
  thresholdChain,
} from './sevresMarble.ts'

const { leg, ring, pool, kerb, disc, arch, landing, top, tread, floor } = basin

// Black water with floating leaves. The edge shades toward the sunk wall.
function water() {
  const g = turned(
    [
      [pool - 0.1, 0],
      [pool * 0.6, 0.001],
      [0, 0.002],
    ],
    64,
    (x, _y, z) => mix(0x0f1512, 0x222b20, 0.9 * noise(x * 1.1, z * 1.1)),
  )
  g.name = 'glazed-water nympheas'
  return g
}
// A lily pad: a disc cut to the middle, a little wavy, its rim just off the
// water in places, with pale veins that fork from the stalk.
function pad(r: number, seed: number, tone: number) {
  const cut = 0.05 + 0.1 * noise(seed, 3)
  const wave = (a: number) => noise(1.4 * Math.sin(a) + seed, 1.4 * Math.cos(a))
  return sheet(
    26,
    3,
    (u, v) => {
      const a = -(cut + (2 * Math.PI - 2 * cut) * u)
      // The two lobes beside the cut are rounded.
      const lobe = 1 - 0.16 * Math.max(0, 1 - Math.min(u, 1 - u) / 0.05) ** 2
      const reach = r * v ** 0.8 * lobe * (0.95 + 0.1 * wave(a))
      return [
        reach * Math.sin(a),
        0.007 * v ** 4 * Math.max(0, wave(a + 2) - 0.45) * 2,
        reach * Math.cos(a),
      ]
    },
    (x, _y, z) => {
      const out = Math.hypot(x, z) / r,
        vein = Math.abs(Math.sin(6.5 * Math.atan2(x, z)))
      const green = mix(tone, 0xa3a878, 0.45 * Math.max(0, 1 - out - 0.5 * vein))
      return mix(green, 0x6f5a3c, 0.55 * ease(0.7, 1.05, out) * noise(9 * x + seed, 9 * z))
    },
  )
}
// One pointed petal from the heart of a lily, cupped along its length.
const petal = (turn: number, long: number, wide: number, rise: number, tone: number, tip: number) =>
  [false, true].map((back) =>
    sheet(
      2,
      4,
      (u, v) => {
        const s = 1 - 2 * u,
          half = wide * Math.sin(Math.PI * (0.12 + 0.86 * v)) ** 0.8
        const out = 0.004 + long * v * Math.cos(rise),
          up = long * (v * Math.sin(rise) + 0.18 * v * v) + 0.5 * half * s * s
        return [
          out * Math.sin(turn) + half * s * Math.cos(turn),
          up,
          out * Math.cos(turn) - half * s * Math.sin(turn),
        ]
      },
      (_x, y) => mix(tone, tip, Math.min(1, y / (0.6 * long))),
      back,
    ),
  )
// Pads gathered in rafts with open water between. A45492 shows them pale, about
// two thirds as wide as the checkered blocks. No bloom can be told apart there,
// so the few white lilies are inferred.
function pads() {
  const roll = dice(414)
  const parts: T.BufferGeometry[] = []
  const laid: [number, number, number][] = []
  for (let i = 0; i < 240; i++) {
    const cluster = i % 13,
      a = cluster * 2.4 + (roll() - 0.5) * 1.1,
      d = Math.min(pool - 0.25, pool * (0.2 + 0.17 * (cluster % 5)) + (roll() - 0.5) * 0.7)
    const x = d * Math.sin(a),
      z = d * Math.cos(a)
    // Pads push each other aside and only touch at the rim.
    const r = 0.045 + 0.05 * roll()
    if (laid.some(([a, b, c]) => Math.hypot(a - x, b - z) < 0.86 * (r + c))) continue
    laid.push([x, z, r])
    parts.push(
      pad(r, i, [0x8a9470, 0x9ba381, 0x768260, 0xa09a76][i % 4])
        .rotateY(6.3 * roll())
        .translate(x, 0.005 + 0.004 * (i % 4), z),
    )
    if (laid.length % 14) continue
    const open = 0.75 + 0.35 * roll()
    const lily = [
      [8, 0.058, 0.013, 0.3],
      [7, 0.052, 0.012, 0.65],
      [5, 0.042, 0.01, 1.05],
    ].flatMap(([n, long, wide, rise], ring) =>
      Array.from({ length: n }, (_, k) =>
        petal(
          ((k + 0.5 * ring + 0.25 * (roll() - 0.5)) * 2 * Math.PI) / n,
          long * (0.92 + 0.16 * roll()),
          wide,
          rise / open + 0.15 * (roll() - 0.5),
          0xe2dfd7,
          0xf4f1ed,
        ),
      ).flat(),
    )
    for (let k = 0; k < 11; k++)
      lily.push(...petal(k * 2.4, 0.026, 0.0022, 0.7 + 0.6 * roll(), 0xd09a20, 0xeec24a))
    parts.push(
      ...lily.map((g) => g.translate(x + (r + 0.03) * Math.sin(a), 0.014, z + (r + 0.03) * Math.cos(a))),
    )
  }
  // Drawn by the pond's material, which knows their wax.
  const g = fuse(...parts)
  g.name = 'glazed-water leaves'
  return g
}
const rad = Math.PI / 180
export function nympheas() {
  const pale = 0xdfdbd3
  // Paved garden floor, then the low kerb round the outside.
  relief(
    'nym-floor',
    () => {
      // Slabs in two rings, their joints on radii. The number is inferred.
      const g = jointed(
        turned(
          [
            [ring, floor],
            [pool, floor],
          ],
          72,
          0xccc0aa,
        ),
        ([x, , z], i) => {
          const r = Math.hypot(x, z),
            n = Math.round((Math.PI * (ring + pool)) / 1.1)
          return [
            ((i % 73) / 72) * n,
            (2 * Math.PI * r) / n,
            ((r - pool) / (ring - pool)) * 2,
            (ring - pool) / 2,
          ]
        },
      )
      g.name = 'jointed floor'
      return g
    },
    0,
    0,
    0,
    1,
    1,
    1,
    0xffffff,
  )
  const rounded = (r: number, h: number): [number, number][] => [
    [r, 0],
    [r, h - 0.022],
    [r - 0.007, h - 0.007],
    [r - 0.022, h],
    [0, h],
  ]
  // Four runs, each hidden at its ends under the round steps before the arches.
  for (const b of [0, 90, 180, 270])
    relief(
      'nym-kerb',
      () =>
        castStep(
          [...rounded(kerb, top - 0.004).slice(0, 4), [ring, top - 0.002]],
          40,
          -35.5 * rad,
          71 * rad,
        ),
      ...([0, 0, 0, 1, 1, 1, 0xffffff, b] as const),
    )
  const down = floor - 0.03
  relief('nym-water', water, 0, down + 0.045, 0, 1, 1, 1, 0xffffff)
  relief('nym-pads', pads, 0, down + 0.05, 0, 1, 1, 1, 0xffffff)
  relief('nym-coping', () => poolRim(pool), 0, down, 0, 1, 1, 1, 0xffffff)
  // Four dotted floats in a square, and two white tablets leaning back. Both
  // are placed where A45501S and A45492 agree.
  for (const [x, z] of [
    [-1.07, 1.07],
    [1.07, 1.07],
    [-1.07, -1.07],
    [1.07, -1.07],
  ])
    relief('nym-float', dottedFloat, x, down + 0.07, z, 1, 1, 1, 0xffffff, 3 * x + 45 * z)
  for (const [x, z, turn] of [
    [0.95, -1.4, 180],
    [-0.6, 2.15, 40],
  ])
    relief(
      'nym-tablet',
      () => castBlock(0.2, 0.22, 0.018).rotateX(-0.35),
      x,
      down - 0.02,
      z,
      1,
      1,
      1,
      0xffffff,
      turn,
    )
  const gap = Math.atan2(leg - 0.03, ring) * (180 / Math.PI)
  for (const [i, b] of [0, 90, 180, 270].entries())
    relief(
      'nym-wall' + i,
      () => marbleWall(((arch - gap) * Math.PI) / 180, i),
      0,
      0,
      0,
      1,
      1,
      1,
      0xffffff,
      b,
    )

  for (const [i, bearing] of [arch, 180 - arch, 180 + arch, -arch].entries())
    group(0, 0, 0, bearing, () => {
      relief('nym-arch' + i, () => marbleArch(i), 0, 0, ring, 1, 1, 1, 0xffffff)
      // The round step in the road with the landing sunk in it, then the landing's
      // other half and one more step down inside.
      const half = (key: string, line: [number, number][], from: number) =>
        relief(key, () => castStep(line, 48, from, Math.PI), 0, 0, ring, 1, 1, 1, 0xffffff)
      half(
        'nym-step',
        [
          [disc, -0.02],
          [disc, top - 0.022],
          [disc - 0.007, top - 0.007],
          [disc - 0.022, top],
          [landing.r + 0.012, top],
          [landing.r, top - 0.012],
          [landing.r, landing.y],
          [0, landing.y],
        ],
        -Math.PI / 2,
      )
      const inside = (r: number, y: number, to: number): [number, number][] => [
        [r, to],
        [r, y - 0.022],
        [r - 0.007, y - 0.007],
        [r - 0.022, y],
        [0, y],
      ]
      half('nym-stair-high', inside(landing.r, landing.y, tread), Math.PI / 2)
      half('nym-stair-low', inside(disc, tread, floor), Math.PI / 2)
      // The step ends in a block on each side, just inside the marble.
      for (const s of both)
        relief(
          'nym-block',
          () => castBlock(0.24, top - tread, 0.21),
          s * 0.97,
          tread,
          ring - 0.105,
          1,
          1,
          1,
          0xffffff,
        )
      // A slack chain closes the threshold.
      relief('nym-chain', () => painted(thresholdChain(), 0x8a7c60), 0, 0, ring, 1, 1, 1, 0xffffff)
    })
  // The clumps in full flower beside the south-west arch and across the pool from
  // it: salmon next to the arch, then blush white, as each was planted. A45501S, and
  // A45520S from the road.
  // The other plates show the rest pale yellow, with a flower here and there.
  const salmon = [0xe0a294, 0xe8b9ac, 0xd98d80, 0xf0dcd2],
    blush = [0xf6ece6, 0xf2ddd6, 0xf5f2ef, 0xecc4ba]
  const inFlower: Record<string, { colours: number[]; share: number }> = {
    '0 -2': { colours: salmon, share: 0.55 },
    '0 -1': { colours: blush, share: 0.85 },
    '0 0': { colours: blush, share: 0.2 },
    '0 1': { colours: blush, share: 0.45 },
    '2 -1': { colours: blush, share: 0.3 },
    '3 2': { colours: blush, share: 0.15 },
  }
  // Five trellised rose clumps in each interval, with a few before the pool.
  for (let q = 0; q < 4; q++)
    for (let i = -2; i <= 2; i++) {
      const b = q * 90 + i * 11.6 + (i % 2) * 1.2
      group(0, down, 0, b, () => {
        const r = ring - 0.6
        for (const s of both) {
          box(s * 0.425, 0.03, r, 0.03, 0.034, 0.64, pale)
          box(0, 0.03, r + s * 0.305, 0.88, 0.034, 0.03, pale)
        }
        earth(
          [
            [-0.432, -0.312],
            [0.432, -0.312],
            [0.432, 0.312],
            [-0.432, 0.312],
          ],
          0.045,
          0,
          r,
          // Level with the frame at its foot, and heaped a little behind it.
          (x, z) =>
            0.012 * Math.min(1, 12 * Math.min(0.432 - Math.abs(x), 0.312 - Math.abs(z))) +
            0.018 * (noise(9 * x + 5, 9 * z) - 0.35),
          0.03,
        )
        // The five nearest the camera of A45492 stand well over the wall before
        // them, the middle ones as high as those by the arches.
        roseClump(
          11 * q + i + 3,
          0.05,
          r,
          inFlower[`${q} ${i}`],
          q === 2 ? 1.13 - 0.03 * Math.abs(i) : undefined,
        )
      })
    }
}
