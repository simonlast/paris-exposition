// Laprade's Jardin des Nymphéas. Sizes from A45494 (fixed camera), A45492,
// A46215S and A46334S. The photographed garden sits a step or two below the
// court. The court stays level here, so its inner floor meets grade instead.
import * as T from 'three'
import { both, box, group, relief } from '../kit.ts'
import {
  ball,
  blend,
  dice,
  fuse,
  jointed,
  limb,
  model,
  painted,
  sheet,
  slab,
  turned,
} from '../southKit.ts'
import { roseClump } from '../flowerBeds.ts'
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
// Small pads gathered in rafts with open water between, and a few white lilies
// that stand just clear of them. A45492.
function pads() {
  const roll = dice(414)
  const parts: T.BufferGeometry[] = []
  for (let i = 0; i < 460; i++) {
    const cluster = i % 13,
      a = cluster * 2.4 + (roll() - 0.5) * 1.1,
      d = Math.min(pool - 0.25, pool * (0.2 + 0.17 * (cluster % 5)) + (roll() - 0.5) * 0.7)
    const x = d * Math.sin(a),
      z = d * Math.cos(a)
    const leaf = new T.CircleGeometry(0.045 + 0.06 * roll(), 14, roll() * 6, 5.9).rotateX(-Math.PI / 2)
    parts.push(
      painted(
        leaf.translate(x, 0.006 + roll() * 0.006, z),
        [0x6f7d55, 0x87926c, 0x5a6b47, 0x7d8a5f, 0x8d8a63, 0x76865a][i % 6],
      ),
    )
    if (i % 32) continue
    // Two rings of pointed petals, the inner one steeper.
    const p: number[] = []
    for (let k = 0; k < 16; k++) {
      const inner = k > 7,
        t = (k + (inner ? 0.5 : 0)) * (Math.PI / 4) + a,
        r = inner ? 0.034 : 0.052,
        h = inner ? 0.05 : 0.03
      const at = (turn: number, reach: number, up: number) => [
        x + 0.05 + reach * Math.sin(t + turn),
        0.014 + up,
        z + reach * Math.cos(t + turn),
      ]
      const root = at(0, 0.004, 0),
        left = at(-0.32, 0.6 * r, 0.45 * h),
        tip = at(0, r, h),
        right = at(0.32, 0.6 * r, 0.45 * h)
      p.push(...root, ...left, ...tip, ...root, ...tip, ...right)
      p.push(...root, ...tip, ...left, ...root, ...right, ...tip)
    }
    const lily = new T.BufferGeometry()
    lily.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    lily.setAttribute(
      'normal',
      new T.Float32BufferAttribute(
        p.map((_, k) => (k % 3 === 1 ? 1 : 0)),
        3,
      ),
    )
    lily.setIndex(Array.from({ length: p.length / 3 }, (_, k) => k))
    parts.push(painted(lily, 0xf3ece2))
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
    () => {
      // Slabs in two rings, their joints on radii. The number is inferred.
      const g = jointed(
        turned(
          [
            [ring, 0.03],
            [pool, 0.03],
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
          box(s * 0.46, 0.03, r, 0.05, 0.055, 0.66, pale)
          box(0, 0.03, r + s * 0.33, 0.96, 0.055, 0.05, pale)
        }
        box(0, 0.03, r, 0.9, 0.025, 0.62, 0x5b4a38)
        roseClump(11 * q + i + 3, 0.05, r)
      })
    }
}
