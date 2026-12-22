// Laprade's Jardin des Nymphéas. Sizes from A45494 (fixed camera), A45492,
// A46215S and A46334S. The photographed garden sits a step or two below the
// court. The court stays level here, so its inner floor meets grade instead.
import * as T from 'three'
import { beam, both, box, group, relief } from '../kit.ts'
import {
  ball,
  blend,
  dice,
  fuse,
  limb,
  model,
  painted,
  sheet,
  slab,
  turned,
  type V3,
} from '../southKit.ts'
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
        (x, y, z) => mix(griotte(z * 2 + 3, y), 0xb58c74, 0.4),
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

function roseBush(seed: number) {
  const roll = dice(seed)
  const p: number[] = [],
    n: number[] = [],
    c: number[] = [],
    index: number[] = []
  const tone = new T.Color(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    o = new T.Vector3(),
    out = new T.Vector3()
  const canes: T.BufferGeometry[] = []
  for (let i = 0; i < 14; i++) {
    const x = (roll() - 0.5) * 0.86,
      z = (roll() - 0.5) * 0.42,
      h = 0.6 + 0.5 * roll()
    const cane = new T.CylinderGeometry(0.006, 0.009, h, 4, 1, true).translate(0, h / 2, 0)
    cane
      .rotateZ((roll() - 0.5) * 0.24)
      .rotateX((roll() - 0.5) * 0.2)
      .translate(x, 0, z)
    canes.push(painted(cane, i % 3 ? 0x5d5a35 : 0x8b7a55))
    for (let k = 0; k < 96; k++) {
      const y = h * (0.1 + 0.98 * Math.sqrt(roll())),
        t = roll() * 6.283,
        r = 0.12 * Math.sqrt(roll()) * (1.25 - 0.4 * y)
      o.set(x + r * Math.sin(t), y, z + r * Math.cos(t))
      out.set(Math.sin(t) + x, 0.7, Math.cos(t) + z).normalize()
      const flower = y > 0.45 && roll() < 0.045
      tone.setHex(
        flower ? [0xf0e7cf, 0xe8cf6a, 0xe9d9a0][k % 3] : [0x44552b, 0x536638, 0x35451f, 0x66733f][k % 4],
      )
      const s = flower ? 0.042 : 0.017 + 0.015 * roll()
      a.set(roll() - 0.5, roll() - 0.5, roll() - 0.5)
        .cross(out)
        .normalize()
      b.crossVectors(out, a)
      const j = p.length / 3
      for (const [u, v] of [
        [0, -0.8],
        [0.62, 0],
        [0, 0.9],
        [-0.62, 0],
      ]) {
        p.push(
          o.x + (a.x * u + b.x * v) * s,
          o.y + (a.y * u + b.y * v) * s,
          o.z + (a.z * u + b.z * v) * s,
        )
        n.push(out.x, out.y, out.z)
        const l = 0.7 + 0.4 * y
        c.push(
          Math.min(255, tone.r * l * 255),
          Math.min(255, tone.g * l * 255),
          Math.min(255, tone.b * l * 255),
          255,
        )
      }
      for (const q of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) index.push(j + q)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
  g.setAttribute('color', new T.BufferAttribute(Uint8Array.from(c), 4, true))
  g.setIndex(index)
  return fuse(g, ...canes)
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
function pads() {
  const roll = dice(414)
  const parts: T.BufferGeometry[] = []
  for (let i = 0; i < 95; i++) {
    const cluster = i % 9,
      a = cluster * 2.4 + (roll() - 0.5) * 0.9,
      d = pool * (0.22 + 0.16 * (cluster % 4)) + (roll() - 0.5) * 0.75
    const r = 0.075 + 0.075 * roll()
    const leaf = new T.CircleGeometry(r, 9, roll() * 6, 5.7).rotateX(-Math.PI / 2)
    parts.push(
      painted(
        leaf.translate(d * Math.sin(a), 0.006 + roll() * 0.006, d * Math.cos(a)),
        [0x5f7a45, 0x7c8d55, 0x4c6a3d, 0x8a7a4a][i % 4],
      ),
    )
    if (i % 8 === 0)
      parts.push(
        painted(
          new T.ConeGeometry(0.06, 0.07, 7, 1, true)
            .rotateX(Math.PI)
            .translate(d * Math.sin(a) + 0.1, 0.05, d * Math.cos(a)),
          0xf3e3e2,
        ),
      )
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
    [ring, height, 0.3, 0.035, 0x4a3a34],
    [ring, height + 0.03, 0.11, 0.03, 0x231f1d],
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
      // Two slack chains close the threshold.
      for (const [y, sag] of [
        [0.98, 0.34],
        [0.93, 0.42],
      ]) {
        const at = (t: number): V3 => [(t * 2 - 1) * open, y - sag * 4 * t * (1 - t), ring]
        for (let k = 0; k < 10; k++) beam(...at(k / 10), ...at((k + 1) / 10), 0.018, 0.018, 0x54473e)
      }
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
        const k = (q + i + 4) % 2
        relief(
          'nym-rose' + k,
          () => roseBush(51 + k * 19),
          0,
          0.04,
          r,
          1.05 + 0.08 * (i % 2),
          0.93 + 0.07 * ((q + i + 4) % 3),
          1.1,
          0xffffff,
          i % 2 ? 180 : 0,
        )
      })
    }
}
