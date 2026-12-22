// Bronzes and carved panels for the Cour des Métiers.
import * as T from 'three'
import atlas from './liftAtlas.json' with { type: 'json' }
import { lifted } from './lifts.ts'
import { Path, Shape, ExtrudeGeometry } from 'three'
import {
  ball,
  blend,
  block,
  clamp,
  dice,
  ease,
  figure,
  frieze,
  fuse,
  limb,
  model,
  painted,
  sheet,
  slab,
} from '../southKit.ts'

const mix = (a: number, b: number, t: number) => {
  t = clamp(t)
  const f = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s
  return f(16) | f(8) | f(0)
}
// Straight prism with true arrises. Profile in [radius to the corner, y] pairs.
export function prism(profile: [number, number][], sides: number, paint: number, turn = 0) {
  const parts = []
  for (let k = 0; k < sides; k++) {
    const a = turn + (k / sides) * Math.PI * 2,
      b = turn + ((k + 1) / sides) * Math.PI * 2
    for (let i = 1; i < profile.length; i++) {
      const [r, y] = profile[i - 1],
        [R, Y] = profile[i]
      parts.push(
        sheet(
          1,
          1,
          (u, v) => {
            const q = r + (R - r) * v,
              c = u ? b : a
            return [q * Math.sin(c), y + (Y - y) * v, q * Math.cos(c)]
          },
          paint,
        ),
      )
    }
  }
  return fuse(...parts)
}

// Interlocking T pattern from the turret heads, 1 by 1, modelled in depth.
export function stagger() {
  return sheet(
    56,
    64,
    (u, v) => {
      const row = Math.floor(v * 6),
        a = (u * 4 + (row % 2) * 0.5) % 1,
        b = (v * 6) % 1
      const raised = b > 0.52 ? a > 0.08 && a < 0.9 : a > 0.36 && a < 0.7
      const rim = Math.min(u, 1 - u, v, 1 - v) < 0.04
      return [u - 0.5, v, rim ? 0.05 : raised ? 0.045 - 0.02 * b : 0]
    },
    (_x, _y, z) => (z < 0.01 ? 0xc9bea8 : z > 0.045 ? 0xfaf4e8 : 0xf6efe1),
  )
}
// A braided band below it, 1 wide and 1 high.
export function braid() {
  return sheet(
    72,
    12,
    (u, v) => {
      const a = Math.abs(((u * 6) % 1) - 0.5) * 2,
        b = Math.abs(v - 0.5) * 2
      return [u - 0.5, v, b > 0.92 ? 0 : 0.026 * (Math.abs(a - b) < 0.3 ? 1 : 0.25)]
    },
    (_x, y, z) => (z > 0.02 || Math.abs(y - 0.5) > 0.44 ? 0xfaf4e8 : 0xbfb39c),
  )
}
// Craftsmen at work, cut shallow into the wall between the turrets.
export function crafts(seed: number) {
  const f = frieze(3.94, 1.45, 6, seed)
  return sheet(
    128,
    52,
    (u, v) => {
      const x = (u - 0.5) * 3.94,
        y = v * 1.45,
        edge = Math.min(1.97 - Math.abs(x), y, 1.45 - y)
      return [x, y, edge < 0.03 ? 0.06 : 0.055 * f(x, y)]
    },
    (_x, _y, z) => mix(0xdbd1bd, 0xfffaf0, clamp(z / 0.03)),
  )
}
// Gilt relief for the court pylon: a striding figure with a lifted arm and
// wind-blown drapery. 0.46 by 1.5.
export function muse(pose: number) {
  const s = pose ? -1 : 1
  const body = blend(
    0.034,
    // Weight on one leg, the other trailing.
    limb([0.07 * s, 0.06, 0], [0.055 * s, 0.4, 0], 0.026, 0.05),
    limb([0.055 * s, 0.4, 0], [0.035 * s, 0.7, 0], 0.05, 0.084),
    limb([0.07 * s, 0.05, 0], [0.13 * s, 0.04, 0], 0.021, 0.014),
    limb([-0.07 * s, 0.06, 0], [-0.005 * s, 0.4, 0], 0.025, 0.047),
    limb([-0.005 * s, 0.4, 0], [-0.015 * s, 0.7, 0], 0.047, 0.08),
    limb([-0.07 * s, 0.05, 0], [-0.015 * s, 0.035, 0], 0.02, 0.013),
    limb([0.005 * s, 0.74, 0], [0.005 * s, 0.76, 0], 0.092),
    limb([0.005 * s, 0.82, 0], [0.012 * s, 1, 0], 0.078, 0.066),
    limb([-0.015 * s, 1.04, 0], [0.045 * s, 1.05, 0], 0.07),
    limb([-0.055 * s, 1.12, 0], [0.085 * s, 1.13, 0], 0.03),
    limb([0.025 * s, 1.14, 0], [0.04 * s, 1.24, 0], 0.024),
    ball([0.058 * s, 1.295, 0], 0.052, [0.86, 1.18, 1]),
    limb([0.1 * s, 1.13, 0], [0.225 * s, 1.21, 0], 0.033, 0.027),
    limb([0.225 * s, 1.21, 0], [0.17 * s, 1.4, 0], 0.027, 0.018),
    limb([-0.07 * s, 1.11, 0], [-0.135 * s, 0.91, 0], 0.032, 0.026),
    limb([-0.135 * s, 0.91, 0], [-0.2 * s, 0.74, 0], 0.026, 0.017),
    block([-0.215 * s, 0.69, 0], [0.045, 0.035, 0.03], 0.006),
    block([0.15 * s, 1.425, 0], [0.07, 0.014, 0.03], 0.004),
  )
  return sheet(
    60,
    128,
    (u, v) => {
      const x = (u - 0.5) * 0.46,
        y = v * 1.5,
        d = body(x, y, 0),
        t = -x * s
      const cloth = ease(-0.02, 0.05, t) * ease(0.3, 0.26, t) * ease(0.98, 0.8, y) * ease(0.04, 0.2, y)
      const fold = cloth * (0.008 + 0.007 * Math.sin(70 * x + 5 * Math.sin(y * 4)))
      // Hair streams back from the brow in long parallel locks.
      const H = y - 1.31 + 0.55 * (t + 0.05) ** 2 + 0.018 * Math.sin(t * 24),
        hair = ease(-0.09, -0.02, t) * ease(0.25, 0.12, t) * ease(0.085, 0.05, Math.abs(H + 0.03))
      const lock = hair * (0.014 + 0.008 * Math.sin(150 * (H + 0.25 * t)))
      return [x, y, Math.max(d < 0 ? 0.012 + 0.034 * ease(0, 0.05, -d) : 0, fold, d < 0 ? 0 : lock)]
    },
    (x, y, z) =>
      mix(
        0x9c8550,
        0xe8d49e,
        clamp(z / 0.034) * 0.86 + 0.07 * Math.sin(x * 91 + y * 37) * Math.sin(y * 83),
      ),
  )
}
export const bronzes = [
  () =>
    model(
      blend(
        0.05,
        figure(1.28, 0.1, [0.35, 0.9]),
        limb([0.27, 0.95, 0.2], [0.34, 0.08, 0.3], 0.02),
        block([0, -0.03, 0.02], [0.3, 0.05, 0.2]),
      ),
      [-0.5, -0.1, -0.3],
      [0.55, 1.4, 0.45],
      38,
      0xffffff,
    ),
  () =>
    model(
      blend(
        0.05,
        figure(1.22, -0.12, [0.8, 0.2], true),
        block([-0.1, 0.72, 0.25], [0.14, 0.1, 0.06], 0.02),
        block([0, -0.03, 0.02], [0.3, 0.05, 0.2]),
      ),
      [-0.5, -0.1, -0.3],
      [0.5, 1.35, 0.45],
      38,
      0xffffff,
    ),
]
// Pier face with a niche under a cut-cornered head: 1.9 wide, 5 high.
export function niche() {
  const p = new Shape()
  p.moveTo(-0.95, 0).lineTo(0.95, 0).lineTo(0.95, 5).lineTo(-0.95, 5).closePath()
  const q = new Path()
  q.moveTo(-0.42, 0.02)
    .lineTo(0.42, 0.02)
    .lineTo(0.42, 3.95)
    .lineTo(0.24, 4.25)
    .lineTo(-0.24, 4.25)
    .lineTo(-0.42, 3.95)
    .closePath()
  p.holes.push(q)
  const face = painted(new ExtrudeGeometry(p, { depth: 0.36, bevelEnabled: false }), 0xf0e9da)
  // Fine spiral ground around the head of the niche, kept to low relief.
  const lace = sheet(
    46,
    34,
    (u, v) => {
      const x = (u - 0.5) * 1.7,
        y = 2.6 + v * 2.3
      const hollow =
        Math.abs(x) < 0.5 && y < 4.12 && y > 0 ? 1 : Math.abs(x) + (y - 4.12) < 0.56 && y < 4.36 ? 1 : 0
      const r = Math.sin(x * 17) * Math.sin(y * 17)
      return [x, y, hollow ? 0.1 : 0.362 + 0.018 * (Math.abs(r) > 0.4 ? 1 : 0)]
    },
    0xe9e0cd,
  )
  return fuse(
    face,
    lace,
    slab(0, 0, 0.02, 0.9, 4.3, 0.04, 0xb9ad98),
    slab(0, 0, 0.4, 1.94, 0.5, 0.06, 0xb7aa96),
  )
}
// Bird bath and big stoneware jar beside the hedges.
const silhouette = [
  [0.1, 0],
  [0.125, 0.03],
  [0.1, 0.06],
  [0.15, 0.14],
  [0.2, 0.22],
  [0.25, 0.32],
  [0.29, 0.42],
  [0.318, 0.51],
  [0.333, 0.6],
  [0.332, 0.68],
  [0.312, 0.755],
  [0.262, 0.815],
  [0.195, 0.85],
  [0.148, 0.87],
  [0.135, 0.9],
  [0.14, 0.93],
  [0.18, 0.95],
  [0.187, 0.975],
  [0.18, 1],
  [0.11, 1],
  [0.1, 0.9],
]
// The pattern covers half way round and turns over for the rest.
export const jar = (corner: 'NE' | 'NW' | 'SW' | 'SE') => {
  const n = 48,
    g = new T.LatheGeometry(
      silhouette.map(([r, y]) => new T.Vector2(r, y)),
      n,
    ),
    [u, v, U, V] = atlas[`jar${corner}`],
    { uv, position } = g.attributes
  for (let i = 0; i < uv.count; i++) {
    const t = 2 * uv.getX(i)
    uv.setXY(i, u + U * (t > 1 ? 2 - t : t), v + V * Math.min(1, position.getY(i)))
  }
  return lifted([g])
}
