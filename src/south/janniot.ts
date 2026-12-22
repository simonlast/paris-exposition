// « À la gloire de Jean Goujon » by Janniot, before the Collectionneur. Poses and
// proportions follow A46723S. The hidden back is simplified. Front +z, 2 m high.
import { ball, blend, fuse, limb, model, slab, type Field, type V3 } from '../southKit.ts'
import { mix, noise } from './plumet.ts'

const plaster = (x: number, y: number, z: number) =>
  mix(0xf4efe2, 0xd3cbb8, 0.75 * noise(x * 11 + z * 7, y * 9) + (y < 0.12 ? 0.25 : 0))
// Cloth: shallow folds hung from a body, fading out toward the shoulder.
const cloth =
  (f: Field, x0: number, z0: number, top: number, folds: number): Field =>
  (x, y, z) =>
    f(x, y, z) +
    0.012 * Math.min(1, Math.max(0, top - y) * 3) * Math.sin(Math.atan2(x - x0, z - z0) * folds)
const head = (x: number, y: number, z: number, turn: number): Field[] => [
  ball([x, y, z], 0.098, [0.84, 1.16, 0.95]),
  ball([x + 0.03 * turn, y - 0.05, z + 0.05], 0.06, [0.8, 1, 0.9]),
  limb([x + 0.045 * turn, y + 0.02, z + 0.09], [x + 0.055 * turn, y - 0.025, z + 0.105], 0.012, 0.016),
  limb([x, y - 0.1, z], [x, y - 0.22, z - 0.01], 0.052, 0.062),
]

function raised() {
  // Left: weight on one leg, both arms folded over the head, hair to the hip.
  const f = blend(
    0.035,
    limb([-0.52, 0.04, 0.08], [-0.55, 0.48, 0.06], 0.045, 0.062),
    limb([-0.55, 0.48, 0.06], [-0.6, 0.93, 0.01], 0.064, 0.098),
    limb([-0.4, 0.04, 0.12], [-0.47, 0.46, 0.13], 0.043, 0.062),
    limb([-0.45, 0.46, 0.13], [-0.45, 0.92, 0.03], 0.064, 0.098),
    limb([-0.53, 0.98, 0], [-0.52, 1.2, 0], 0.135, 0.09),
    limb([-0.52, 1.18, 0], [-0.5, 1.44, 0.01], 0.1, 0.135),
    limb([-0.6, 1.5, 0], [-0.69, 1.84, 0.02], 0.052, 0.045),
    limb([-0.69, 1.84, 0.02], [-0.44, 1.97, 0.02], 0.042, 0.032),
    limb([-0.4, 1.5, 0], [-0.32, 1.74, 0.02], 0.05, 0.042),
    limb([-0.32, 1.74, 0.02], [-0.42, 1.95, 0.03], 0.04, 0.03),
    ...head(-0.49, 1.78, 0.03, -1),
  )
  const hair = blend(
    0.03,
    ball([-0.48, 1.83, -0.025], 0.104, [1, 1, 1]),
    limb([-0.4, 1.8, 0.0], [-0.37, 1.24, 0.09], 0.045, 0.036),
  )
  return (x: number, y: number, z: number) =>
    Math.min(f(x, y, z), hair(x, y, z) + 0.006 * Math.sin(y * 90 + x * 60))
}
function robed() {
  const gown = cloth(
    blend(
      0.06,
      limb([0.02, 0.05, -0.04], [0.02, 1.05, -0.06], 0.21, 0.165),
      limb([0.02, 1.05, -0.06], [0.01, 1.48, -0.05], 0.165, 0.155),
      limb([-0.15, 1.52, -0.05], [0.17, 1.52, -0.05], 0.085),
      limb([-0.17, 1.5, -0.04], [-0.25, 1.24, 0.06], 0.075, 0.085),
      limb([0.19, 1.5, -0.04], [0.23, 1.22, 0.04], 0.07, 0.07),
    ),
    0.02,
    -0.05,
    1.35,
    15,
  )
  const body = blend(
    0.03,
    limb([-0.25, 1.24, 0.08], [-0.35, 1.25, 0.24], 0.042, 0.034),
    ball([-0.36, 1.25, 0.27], 0.045),
    ...head(0, 1.85, -0.03, 0.2),
  )
  const locks = blend(
    0.03,
    ball([0, 1.895, -0.085], 0.118, [1.05, 1, 1]),
    limb([-0.11, 1.86, -0.05], [-0.16, 1.62, 0], 0.045, 0.055),
    limb([0.11, 1.86, -0.05], [0.16, 1.62, 0], 0.045, 0.055),
  )
  return (x: number, y: number, z: number) =>
    Math.min(
      gown(x, y, z),
      body(x, y, z),
      locks(x, y, z) + 0.01 * Math.sin(y * 70 + 3 * Math.sin(x * 40)),
    )
}
function seated() {
  // Right: half turned away behind a long shield, one hand on its rim.
  const f = blend(
    0.05,
    limb([0.46, 0.08, -0.12], [0.45, 0.9, -0.12], 0.13, 0.13),
    limb([0.45, 0.92, -0.12], [0.43, 1.12, -0.12], 0.13, 0.1),
    limb([0.43, 1.12, -0.12], [0.44, 1.4, -0.1], 0.1, 0.135),
    limb([0.56, 1.46, -0.1], [0.61, 1.16, -0.02], 0.052, 0.042),
    limb([0.61, 1.16, -0.02], [0.49, 0.94, 0.12], 0.04, 0.03),
    limb([0.33, 1.46, -0.1], [0.22, 1.58, -0.04], 0.048, 0.036),
    ...head(0.48, 1.76, -0.08, 1),
  )
  const hair = blend(
    0.03,
    ball([0.455, 1.805, -0.115], 0.108),
    limb([0.38, 1.76, -0.1], [0.32, 1.5, -0.12], 0.05, 0.032),
  )
  const shield = blend(
    0.02,
    ball([0.55, 0.55, 0.06], 0.17, [1, 3, 0.55]),
    ball([0.55, 0.92, 0.1], 0.1, [1.2, 0.9, 0.5]),
  )
  return (x: number, y: number, z: number) =>
    Math.min(
      f(x, y, z),
      hair(x, y, z) + 0.006 * Math.sin(y * 80),
      shield(x, y, z) + 0.006 * Math.cos(Math.hypot(x - 0.55, (y - 0.55) / 3) * 90),
    )
}
const antelope = blend(
  0.05,
  ball([0.84, 0.2, 0.12], 0.17, [1.15, 1, 0.9]),
  limb([0.8, 0.2, 0.12], [0.3, 0.2, 0.3], 0.12, 0.13),
  ball([0.18, 0.3, 0.36], 0.18, [0.95, 1.25, 0.9]),
  limb([0.17, 0.42, 0.38], [0.21, 0.66, 0.4], 0.125, 0.082),
  limb([0.21, 0.66, 0.4], [0.33, 0.92, 0.36], 0.08, 0.056),
  ball([0.32, 1.0, 0.37], 0.082, [0.9, 1.1, 0.9]),
  limb([0.28, 0.98, 0.4], [0.16, 0.78, 0.48], 0.066, 0.036),
  ball([0.15, 0.77, 0.48], 0.042),
  limb([0.39, 1.02, 0.34], [0.45, 1.16, 0.3], 0.03, 0.01),
  limb([0.25, 1.05, 0.36], [0.2, 1.16, 0.32], 0.026, 0.01),
  // One foreleg folded upright, the other stretched along the plinth.
  limb([0.12, 0.2, 0.44], [0.05, 0.4, 0.53], 0.075, 0.06),
  limb([0.05, 0.4, 0.53], [0.2, 0.05, 0.56], 0.05, 0.03),
  limb([0.02, 0.17, 0.42], [-0.42, 0.19, 0.48], 0.075, 0.045),
  limb([-0.42, 0.19, 0.48], [-0.86, 0.04, 0.5], 0.04, 0.024),
  limb([0.95, 0.1, 0.24], [0.62, 0.05, 0.4], 0.062, 0.035),
)
// Flowers and scrolls climbing beside the central figure.
const garland: Field = (x, y, z) =>
  limb([-0.33, 0.08, 0.18], [-0.32, 1.12, 0.2], 0.085, 0.07)(x, y, z) * 0.7 +
  0.022 * Math.sin(x * 62 + 2 * Math.sin(y * 21)) * Math.sin(y * 48) * Math.sin(z * 50 + 1)
const base = blend(
  0.04,
  limb([-0.72, 0.03, -0.05], [-0.72, 0.8, -0.05], 0.105, 0.09),
  ball([-0.95, 0.24, 0.06], 0.13, [1, 1.1, 0.9]),
  ball([-1.0, 0.08, 0.14], 0.11, [1.3, 0.7, 1]),
  ball([-0.78, 0.86, -0.06], 0.1, [1.2, 0.6, 1]),
  limb([-1.0, 0.03, 0], [1.0, 0.03, -0.05], 0.07),
)

export function janniot() {
  const at = (f: Field, lo: V3, hi: V3, step: number) =>
    model(f, lo, hi, Math.round(Math.max(...hi.map((h, i) => h - lo[i])) / step), plaster)
  const parts = [
    at(raised(), [-0.8, -0.04, -0.2], [-0.2, 2.08, 0.26], 0.026),
    at(robed(), [-0.46, -0.04, -0.32], [0.36, 2.08, 0.36], 0.027),
    at(seated(), [0.14, -0.04, -0.34], [0.8, 1.98, 0.28], 0.028),
    at(antelope, [-0.95, -0.04, -0.1], [1.2, 1.22, 0.66], 0.027),
    at(garland, [-0.47, 0.0, 0.05], [-0.2, 1.22, 0.32], 0.02),
    at(base, [-1.18, -0.06, -0.22], [1.12, 1.0, 0.34], 0.036),
  ]
  // Ringed horns, still bronze-coloured in the plate.
  for (const x of [0.28, 0.35])
    for (let i = 0; i < 13; i++)
      parts.push(
        slab(
          x + 0.05 * Math.sin(i * 0.16),
          1.06 + i * 0.033,
          0.35 - 0.0025 * i * (i - 4),
          0.03 - i * 0.0016,
          0.03,
          0.03 - i * 0.0016,
          i % 2 ? 0x8d7654 : 0xa38c68,
        ),
      )
  return fuse(...parts)
}
