// Laprade's Jardin des Nymphéas. Sizes from A45494 (fixed camera), A45492,
// A46215S and A46334S. The photographed garden sits a step or two below the
// court. The court stays level here, so its inner floor meets grade instead.
import * as T from 'three'
import { beam, both, box, group, relief } from '../kit.ts'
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
  type V3,
} from '../southKit.ts'
import { earth, roseClump } from '../flowerBeds.ts'
import { basin } from './sevresSites.ts'
import { griotte, mix, noise } from './faience.ts'

const { open, leg, thick, ring, pool, kerb, arch } = basin
// Stepped extrados, half width and top of each tier. A45494 far arch.
const S = 0.94
const tiers: [number, number][] = (
  [
    [1.8, 0.5],
    [1.71, 0.89],
    [1.61, 1.27],
    [1.475, 1.64],
    [1.28, 1.98],
    [1.02, 2.26],
    [0.74, 2.45],
    [0.46, 2.58],
  ] as const
).map(([w, y]) => [w * S, y * S])
const spring = 1.3 * S,
  apex = 2.39 * S
const jamb = (y: number) =>
  y < spring ? open : y >= apex ? 0 : open * Math.sqrt(1 - ((y - spring) / (apex - spring)) ** 2)

function stoneArch() {
  const parts: T.BufferGeometry[] = []
  let low = 0
  for (const [half, top] of tiers) {
    const base = low
    for (const side of both)
      for (const face of both)
        parts.push(
          sheet(
            Math.max(6, Math.round((half - jamb(top)) / 0.022)),
            Math.max(5, Math.round((top - base) / 0.02)),
            (u, v) => {
              const y = base + (top - base) * v,
                x = jamb(y) + (half - jamb(y)) * u
              return [side * x, y, (face * thick) / 2]
            },
            (x, y) => griotte(x + face * 5, y),
            side * face < 0,
          ),
        )
    const above = tiers[tiers.findIndex((t) => t[1] === top) + 1]?.[0] ?? 0
    for (const side of both) {
      // The risers carry a dark glazed trough with raised lips for the lights.
      parts.push(slab(side * (half - 0.012), base, 0, 0.03, top - base + 0.03, thick - 0.05, 0x7b6c60))
      for (const s of both)
        parts.push(
          slab(
            side * (half + 0.012),
            base,
            (s * (thick - 0.03)) / 2,
            0.05,
            top - base + 0.04,
            0.03,
            0x75604f,
          ),
        )
      parts.push(
        slab(
          side * ((half + above) / 2 - 0.01),
          top - 0.012,
          0,
          half - above + 0.03,
          0.03,
          thick,
          0x87705f,
        ),
      )
      // A drift of tiny bulbs falls from the ledge across each riser.
      const count = Math.round((top - base) / 0.014)
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count,
          across = 0.09 * Math.cos(t * 2.6) + 0.12 * (noise(i * 3.7, half * 9) - 0.5)
        parts.push(
          painted(
            new T.TetrahedronGeometry(0.0085 + 0.004 * noise(i * 9.1, 4)).translate(
              side * (half + 0.012),
              top - (top - base) * t,
              across,
            ),
            i % 3 ? 0xd9cba8 : 0xf4eacb,
          ),
        )
      }
    }
    low = top
  }
  // Intrados, lighter where the plates show sun on a honed return.
  const line: [number, number][] = [
    [open, 0],
    [open, 0.65],
    [open, spring],
  ]
  for (let i = 1; i <= 24; i++)
    line.push([
      open * Math.cos((i / 24) * (Math.PI / 2)),
      spring + (apex - spring) * Math.sin((i / 24) * (Math.PI / 2)),
    ])
  for (const side of both)
    parts.push(
      sheet(
        line.length - 1,
        9,
        (u, v) => {
          const [x, y] = line[Math.round(u * (line.length - 1))]
          return [side * x, y, (v - 0.5) * thick]
        },
        // Pale honed stone, veined along the arch, A45501S.
        (x, y, z) =>
          mix(
            mix(0xdfcfb4, 0xb99b78, 0.9 * noise(z * 16, y * 1.7 + x)),
            0x9a7a5c,
            0.5 * ease(0.06, 0.015, Math.abs(noise(z * 9 + 5, y * 2.2) - 0.5)),
          ),
        side < 0,
      ),
    )
  return fuse(...parts)
}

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

// One brass chain between two eyes in the jambs, its links set crosswise.
function chain() {
  const parts: T.BufferGeometry[] = []
  const hang = (t: number): V3 => [(t * 2 - 1) * (open - 0.03), 0.82 - 0.345 * 4 * t * (1 - t), 0]
  const links = 74
  for (let i = 0; i < links; i++) {
    const a = hang(i / links),
      b = hang((i + 1) / links)
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const link = new T.TorusGeometry(0.011, 0.0032, 4, 10).scale((l * 0.72) / 0.0142, 1, 1)
    parts.push(
      painted(
        link
          .rotateX(i % 2 ? Math.PI / 2 : 0.2)
          .rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0]))
          .translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0),
        i % 2 ? 0xa9956c : 0xc2ae82,
      ),
    )
  }
  for (const s of both)
    parts.push(
      painted(new T.TorusGeometry(0.02, 0.0055, 5, 14).translate(s * (open - 0.022), 0.82, 0), 0x8d7a55),
    )
  return fuse(...parts)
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
  g.name = 'glazed-nympheas'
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
          0xe6dfcd,
          0xf6f1e8,
        ),
      ).flat(),
    )
    for (let k = 0; k < 11; k++) lily.push(...petal(k * 2.4, 0.026, 0.0022, 0.7 + 0.6 * roll(), 0xd09a20, 0xeec24a))
    parts.push(...lily.map((g) => g.translate(x + (r + 0.03) * Math.sin(a), 0.014, z + (r + 0.03) * Math.cos(a))))
  }
  return fuse(...parts)
}
// Cream and slate setts around the pool, readable at both ends of A45492.
function coping() {
  const parts: T.BufferGeometry[] = []
  const count = 44
  for (let i = 0; i < count; i++) {
    const a = (i * 2 * Math.PI) / count
    parts.push(
      turned(
        [
          [pool + 0.24, 0],
          [pool + 0.24, 0.1],
          [pool - 0.08, 0.1],
          [pool - 0.08, 0.02],
        ],
        2,
        i % 2 ? 0x8a8880 : 0xe6dcc4,
        a,
        (2 * Math.PI) / count - 0.012,
      ),
    )
  }
  parts.push(
    turned(
      [
        [pool + 0.235, 0.085],
        [pool - 0.06, 0.085],
      ],
      64,
      0x9b9484,
    ),
  )
  return fuse(...parts)
}
// One quarter of the ring, between two arches.
function wallRun(half: number) {
  const parts: T.BufferGeometry[] = []
  const height = 0.56,
    w = 0.24
  for (const s of both) {
    const r = ring + (s * w) / 2
    parts.push(
      sheet(
        Math.round((2 * half * r) / 0.032),
        24,
        (u, v) => {
          const a = (u * 2 - 1) * half
          return [-r * Math.sin(a), height * v, r * Math.cos(a)]
        },
        (x, y, z) => mix(griotte(Math.atan2(x, z) * ring + s * 9, y), 0x5d473c, 0.2),
        s > 0,
      ),
    )
  }
  for (const [r, y, d, h, tone] of [
    [ring, height, 0.27, 0.014, 0x5b4a41],
    // A pale honed coping over a dark joint, A45501S and A45583S.
    [ring, height + 0.014, 0.3, 0.036, 0xd6c9b3],
  ])
    parts.push(
      turned(
        [
          [r + d / 2, y],
          [r + d / 2, y + h],
          [r - d / 2, y + h],
          [r - d / 2, y],
        ],
        36,
        tone,
        -half,
        2 * half,
      ),
    )
  return fuse(...parts)
}

export function nympheas() {
  const pale = 0xe4dbc8,
    grit = 0xd2c6b0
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
        (x, _y, z) => mix(0xd9cdb8, 0xb9ab92, 0.7 * noise(x * 2.7, z * 2.7)),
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
    'nym-kerb',
    () =>
      turned(
        [
          [kerb, 0],
          [kerb, 0.13],
          [kerb - 0.04, 0.16],
          [ring, 0.17],
        ],
        96,
        (x, y, z) => mix(0xe2dac9, 0xb5a993, 0.55 * noise(x * 2, z * 2) + (y < 0.05 ? 0.4 : 0)),
      ),
    0,
    0,
    0,
    1,
    1,
    1,
    0xffffff,
  )
  relief('nym-water', water, 0, 0.045, 0, 1, 1, 1, 0xffffff)
  relief('nym-pads', pads, 0, 0.05, 0, 1, 1, 1, 0xffffff)
  relief('nym-coping', coping, 0, 0, 0, 1, 1, 1, 0xffffff)
  // Three little chequered floats, their tops just clear of the surface.
  for (const [x, z] of [
    [-1.1, 0.9],
    [0.95, 1.05],
    [-1.0, -0.65],
  ])
    for (let i = 0; i < 9; i++) {
      const u = (i % 3) - 1,
        v = Math.floor(i / 3) - 1
      box(x + u * 0.075, 0.03, z + v * 0.075, 0.074, 0.16, 0.074, i % 2 ? 0x3e3d3a : pale)
    }
  const gap = Math.atan2(leg - 0.03, ring) * (180 / Math.PI)
  for (const b of [0, 90, 180, 270])
    relief('nym-wall', () => wallRun(((arch - gap) * Math.PI) / 180), 0, 0, 0, 1, 1, 1, 0xffffff, b)

  for (const [i, bearing] of [arch, 180 - arch, 180 + arch, -arch].entries())
    group(0, 0, 0, bearing, () => {
      relief('nym-arch', stoneArch, 0, 0, ring, 1, 1, 1, 0xffffff)
      relief('nym-child', child, 0, 2.58 * S, ring, 0.98, 0.96, 0.98, 0xffffff, i % 2 ? 108 : -17)
      // A half disc outside and two crescent steps within.
      relief(
        'nym-step',
        () =>
          turned(
            [
              [1.95, 0],
              [1.95, 0.17],
              [1.91, 0.2],
              [0, 0.2],
            ],
            28,
            (x, _y, z) => mix(0xe6ddcc, 0xb8ac98, 0.6 * noise(x * 3, z * 3)),
            -Math.PI / 2,
            Math.PI,
          ),
        0,
        0,
        ring,
        1,
        1,
        1,
        0xffffff,
      )
      for (const [r, h] of [
        [1.42, 0.1],
        [1.08, 0.2],
      ])
        relief(
          'nym-stair' + r,
          () =>
            turned(
              [
                [r, 0],
                [r, h - 0.02],
                [r - 0.03, h],
                [0, h],
              ],
              24,
              pale,
              Math.PI / 2,
              Math.PI,
            ),
          0,
          0,
          ring,
          1,
          1,
          1,
          grit,
        )
      // The threshold stands a little proud of the steps that meet under it.
      box(0, 0, ring, 2 * open, 0.208, thick - 0.012, pale)
      relief('nym-chain', chain, 0, 0, ring, 1, 1, 1, 0xffffff)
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
