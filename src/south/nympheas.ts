// Laprade's Jardin des Nymphéas. Sizes from A45494 (fixed camera), A45492,
// A46215S and A46334S. The photographed garden sits a step or two below the
// court. The court stays level here, so its inner floor meets grade instead.
import * as T from 'three'
import { both, box, group, relief } from '../kit.ts'
import {
  ball,
  blend,
  dice,
  ease,
  fuse,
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
  castStep,
  dottedFloat,
  marbleArch,
  marbleWall,
  poolRim,
  thresholdChain,
} from './sevresMarble.ts'

const { leg, ring, pool, kerb, arch } = basin
// Small gilded child leaning over the arch, knees drawn beneath.
function child() {
  // A45494: hands planted, back arched, a heavy bob of hair hanging forward.
  const f = blend(
    0.03,
    ball([-0.08, 0.15, 0], 0.092, [1.05, 0.9, 1]),
    limb([-0.07, 0.17, 0], [0.03, 0.33, 0], 0.08, 0.074),
    limb([0.03, 0.33, 0], [0.09, 0.44, 0], 0.072, 0.05),
    limb([0.09, 0.44, 0], [0.13, 0.5, 0], 0.034, 0.034),
    ...both.flatMap((s) => [
      // Thigh forward, shin folded under it, foot trailing off the ledge.
      limb([-0.08, 0.13, s * 0.06], [0.12, 0.1, s * 0.09], 0.062, 0.046),
      limb([0.12, 0.09, s * 0.09], [-0.12, 0.05, s * 0.1], 0.044, 0.03),
      limb([-0.12, 0.05, s * 0.1], [-0.25, 0.055, s * 0.095], 0.026, 0.02),
      limb([0.07, 0.42, s * 0.085], [0.09, 0.24, s * 0.12], 0.034, 0.026),
      limb([0.09, 0.24, s * 0.12], [0.15, 0.05, s * 0.09], 0.026, 0.02),
    ]),
    ball([0.18, 0.55, 0], 0.084, [1, 1.05, 0.9]),
    ball([0.17, 0.585, 0], 0.092, [1.05, 0.85, 1]),
    ...both.map((s) => limb([0.17, 0.57, s * 0.055], [0.23, 0.48, s * 0.062], 0.05, 0.026)),
  )
  // Dull gilding: warm where the light catches, browner underneath.
  const gilt = (x: number, y: number, z: number) =>
    mix(0xb3a57f, 0x6b5c40, 0.75 * noise(x * 9 + 4, y * 9 + z * 5))
  const g = fuse(
    model(f, [-0.3, 0.0, -0.18], [0.32, 0.7, 0.18], 54, gilt),
    slab(0, -0.01, 0, 0.44, 0.045, 0.3, 0x8a7446),
  )
  g.name = 'glazed-gilt child'
  return g
}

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
      return [reach * Math.sin(a), 0.007 * v ** 4 * Math.max(0, wave(a + 2) - 0.45) * 2, reach * Math.cos(a)]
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
  for (let i = 0; i < 460; i++) {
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
          0xe6dfcd,
          0xf6f1e8,
        ),
      ).flat(),
    )
    for (let k = 0; k < 11; k++) lily.push(...petal(k * 2.4, 0.026, 0.0022, 0.7 + 0.6 * roll(), 0xd09a20, 0xeec24a))
    parts.push(...lily.map((g) => g.translate(x + (r + 0.03) * Math.sin(a), 0.014, z + (r + 0.03) * Math.cos(a))))
  }
  // Drawn by the pond's material, which knows their wax.
  const g = fuse(...parts)
  g.name = 'glazed-water leaves'
  return g
}
export function nympheas() {
  const pale = 0xe4dbc8
  // Paved garden floor, then the low kerb round the outside.
  relief(
    'nym-floor',
    () =>
      turned(
        [
          [ring, 0.03],
          [pool, 0.03],
        ],
        72,
        0xccc0aa,
      ),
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
  relief(
    'nym-kerb',
    () => castStep([...rounded(kerb, 0.16).slice(0, 4), [ring, 0.17]], 120),
    ...([0, 0, 0, 1, 1, 1, 0xffffff] as const),
  )
  relief('nym-water', water, 0, 0.045, 0, 1, 1, 1, 0xffffff)
  relief('nym-pads', pads, 0, 0.05, 0, 1, 1, 1, 0xffffff)
  relief('nym-coping', () => poolRim(pool), 0, 0, 0, 1, 1, 1, 0xffffff)
  // Four dotted floats in a square, and two white tablets leaning back. Both
  // are placed where A45501S and A45492 agree.
  for (const [x, z] of [
    [-1.07, 1.07],
    [1.07, 1.07],
    [-1.07, -1.07],
    [1.07, -1.07],
  ])
    relief('nym-float', dottedFloat, x, 0.07, z, 1, 1, 1, 0xffffff, 3 * x + 45 * z)
  for (const [x, z, turn] of [
    [0.95, -1.4, 180],
    [-0.6, 2.15, 40],
  ])
    group(x, 0, z, turn, () => box(0, -0.02, 0, 0.2, 0.22, 0.012, 0xe9e5da, 0, -0.35))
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
      relief('nym-child', child, 0, archTop, ring, 0.98, 0.96, 0.98, 0xffffff, i % 2 ? 108 : -17)
      // A half disc outside and two crescent steps within.
      const half = (key: string, r: number, h: number, from: number) =>
        relief(key, () => castStep(rounded(r, h), 48, from, Math.PI), 0, 0, ring, 1, 1, 1, 0xffffff)
      half('nym-step', 1.95, 0.2, -Math.PI / 2)
      half('nym-stair-low', 1.42, 0.1, Math.PI / 2)
      half('nym-stair-high', 1.08, 0.2, Math.PI / 2)
      // A slack chain closes the threshold.
      relief('nym-chain', () => painted(thresholdChain(), 0x8a7c60), 0, 0, ring, 1, 1, 1, 0xffffff)
    })
  // Five trellised rose clumps in each interval, with a few before the pool.
  for (let q = 0; q < 4; q++)
    for (let i = -2; i <= 2; i++) {
      const b = q * 90 + i * 11.6 + (i % 2) * 1.2
      group(0, 0, 0, b, () => {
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
          (x, z) => 0.012 * Math.min(1, 12 * Math.min(0.432 - Math.abs(x), 0.312 - Math.abs(z))) + 0.018 * (noise(9 * x + 5, 9 * z) - 0.35),
          0.03,
        )
        roseClump(11 * q + i + 3, 0.05, r)
      })
    }
}
