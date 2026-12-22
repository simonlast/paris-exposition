import * as T from 'three'
import type { Place } from '../model.ts'
import { both, box, group, relief, sized } from '../kit.ts'
import { ease, fuse, painted, sheet, slab, turned, vase } from '../southKit.ts'
import { back, fit, garden, urns } from './sevresSites.ts'
import { sevresFlags, sevresHall, sevresTerrace } from './sevresHalls.ts'
import { mix, noise, streaked, white } from './faience.ts'
import { nympheas } from './nympheas.ts'
import { appliedArts } from './appliedArts.ts'

const tau = Math.PI * 2
// Overlapping flower heads in half-drop repeat, pressed about 2 cm into each tile.
function flowers(x: number, y: number) {
  let r = 0
  const c = 0.31
  for (const o of [0, 1]) {
    const i = Math.round(x / c - o / 2) + o / 2,
      j = Math.round(y / c - o / 2) + o / 2
    const spin = 5 + ((Math.round(i * 2) * 7 + Math.round(j * 2) * 3) % 3)
    const u = x - i * c,
      v = y - j * c,
      d = Math.hypot(u, v) / (c * 0.56),
      a = Math.atan2(v, u)
    const edge = 0.86 + 0.14 * Math.cos(spin * a)
    if (d < edge)
      r = Math.max(
        r,
        d < 0.26 ? 1 : 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, (d - 0.26) / (edge - 0.26))),
      )
  }
  return r
}
// Heights are above the ground beside the plinth. Radii from the silhouettes
// at u2 and u3 in A46334S.
function urn() {
  const parts: T.BufferGeometry[] = []
  const N = 220
  const joint = (a: number, n: number) => {
    const t = (a / tau) * n
    return Math.abs(t - Math.round(t)) * (tau / n) * 1.38 < 0.011 ? 0.016 : 0
  }
  const skin = (
    y0: number,
    y1: number,
    rows: number,
    radius: (a: number, y: number) => number,
    tint: (a: number, y: number) => number = () => 0,
  ) =>
    sheet(
      N,
      rows,
      (u, v) => {
        const a = u * tau,
          y = y0 + (y1 - y0) * v,
          r = radius(a, y)
        return [r * Math.sin(a), y, r * Math.cos(a)]
      },
      (x, y, z) => {
        const a = (Math.atan2(x, z) + tau) % tau
        return mix(
          white,
          0x9c9587,
          (joint(a, 11) ? 0.55 : 0) + tint(a, y) + 0.25 * noise(a * 6 + 20, y * 5) ** 2,
        )
      },
    )
  // Ringed foot, three quirks turned into it.
  parts.push(
    vase(
      [
        [1.12, 2.12],
        [1.13, 2.2],
        [1.1, 2.22],
        [1.13, 2.24],
        [1.13, 2.3],
        [1.1, 2.32],
        [1.13, 2.34],
        [1.13, 2.42],
        [1.1, 2.44],
        [1.12, 2.46],
        [1.12, 2.53],
        [1.05, 2.54],
      ],
      72,
      white,
    ),
  )
  // Gadrooned bowl. Ridges die into a plain band.
  const bowl = (y: number) =>
    1.06 + 0.35 * Math.sin(Math.min(1, (y - 2.53) / 0.74) * (Math.PI / 2)) ** 0.8
  const flutes = 148
  parts.push(
    sheet(
      flutes * 4,
      9,
      (u, v) => {
        const a = u * tau,
          y = 2.53 + 0.66 * v ** 1.25,
          r = bowl(y) + 0.0055 * Math.cos(a * flutes) * ease(0, 0.08, v) * ease(1.0, 0.96, v)
        return [r * Math.sin(a), y, r * Math.cos(a)]
      },
      white,
    ),
  )
  parts.push(skin(3.19, 3.48, 2, (a) => 1.405 - joint(a, 11)))
  // Beaded string course.
  parts.push(
    vase(
      [
        [1.39, 3.47],
        [1.425, 3.49],
        [1.425, 3.52],
        [1.38, 3.54],
      ],
      72,
      white,
    ),
  )
  for (let i = 0; i < 128; i++) {
    const a = (i / 128) * tau
    parts.push(slab(1.425 * Math.sin(a), 3.486, 1.425 * Math.cos(a), 0.03, 0.036, 0.03, white))
  }
  // The drum: flower panels on alternate tiles, loose festoons between.
  parts.push(
    skin(
      3.53,
      5.08,
      42,
      (a, y) => {
        const t = (a / tau) * 11,
          panel = ((Math.floor(t) % 11) + 11) % 11
        const bloom = flowers(a * 1.4, y)
        // Scalloped festoons, no more than scratched into the glaze.
        const row = (y - 3.6) % 0.52,
          swag = ease(0.035, 0.005, Math.abs(row - 0.17 - 0.1 * Math.abs(Math.sin(a * 11))))
        return 1.375 + (panel % 3 === 1 ? 0.017 * bloom : 0.006 * swag) - joint(a, 11)
      },
      // Glaze pools thinner in the hollows, which is what the plate records.
      (a, y) => (Math.floor((a / tau) * 11) % 3 === 1 ? 0.34 * (1 - flowers(a * 1.4, y)) : 0),
    ),
  )
  parts.push(
    vase(
      [
        [1.38, 5.07],
        [1.4, 5.09],
        [1.4, 5.13],
        [1.35, 5.17],
        [1.29, 5.2],
      ],
      72,
      white,
    ),
  )
  for (let i = 0; i < 112; i++) {
    const a = (i / 112) * tau
    parts.push(slab(1.392 * Math.sin(a), 5.095, 1.392 * Math.cos(a), 0.032, 0.036, 0.032, white))
  }
  // Ribbed lid in two lapped cones.
  for (const [r0, y0, r1, y1] of [
    [1.31, 5.19, 0.98, 5.42],
    [0.95, 5.45, 0.3, 6.2],
  ])
    parts.push(
      sheet(
        168,
        1,
        (u, v) => {
          const a = u * tau,
            r = r0 + (r1 - r0) * v + (Math.round(u * 168) % 2 ? 0.012 : 0)
          return [r * Math.sin(a), y0 + (y1 - y0) * v, r * Math.cos(a)]
        },
        white,
      ),
      turned(
        [
          [r0 - 0.02, y0 - 0.05],
          [r0 + 0.012, y0 - 0.035],
          [r0 + 0.012, y0],
        ],
        60,
        0xd9d3c6,
      ),
    )
  parts.push(
    vase(
      [
        [0.24, 6.0],
        [0.23, 6.5],
        [0.215, 6.93],
        [0.19, 6.975],
        [0, 6.985],
      ],
      24,
      white,
    ),
  )
  // Falling fronds. Each is a ribbed ribbon folded over a rounded cheek.
  const frond = (
    bearing: number,
    path: [number, number][],
    w: number,
  ) => {
    const shape = new T.Shape(path.map(([r, y]) => new T.Vector2(r, y)))
    const cheek = new T.ExtrudeGeometry(shape, { depth: w * 0.98, bevelEnabled: false }).translate(
      0,
      0,
      -w * 0.49,
    )
    const lines = path.length - 3
    // Last three points only close the cheek inside the lid.
    const ribs = sheet(
      28,
      lines,
      (u, v) => {
        const i = Math.round(v * lines),
          [r, y] = path[i],
          [ra, ya] = path[Math.max(0, i - 1)],
          [rb, yb] = path[Math.min(lines, i + 1)]
        const l = Math.hypot(rb - ra, yb - ya) || 1,
          lift = Math.round(u * 28) % 2 ? 0.014 : 0.002
        return [r + ((yb - ya) / l) * -lift, y + ((rb - ra) / l) * lift, (u - 0.5) * w]
      },
      (_x, y, z) =>
        mix(white, 0xa39c8e, (Math.round((z / w + 0.5) * 28) % 2 ? 0 : 0.4) + 0.2 * noise(y * 3, w * 9)),
      true,
    )
    parts.push(fuse(painted(cheek, white), ribs).rotateY(bearing))
  }
  const hook = (r: number, y: number, R: number, end: [number, number], close: [number, number][]) => {
    const path: [number, number][] = [[r - R * 0.8, y - R * 1.1]]
    for (let i = 0; i <= 18; i++) {
      const a = Math.PI - (i / 18) * Math.PI * 0.94
      path.push([r + R * Math.cos(a), y + R * Math.sin(a)])
    }
    const [x0, y0] = path.at(-1)!
    for (let i = 1; i <= 5; i++) {
      const t = i / 5
      path.push([x0 + (end[0] - x0) * t ** 2.2, y0 + (end[1] - y0) * t])
    }
    return [...path, ...close]
  }
  // Three staggered tiers, stepping down from the post to the rim.
  const tier = (
    n: number,
    turn: number,
    w: number,
    r: number,
    y: number,
    R: number,
    end: [number, number],
    close: [number, number][],
  ) => {
    for (let i = 0; i < n; i++) frond((i * tau) / n + turn, hook(r, y, R, end, close), w)
  }
  tier(
    4,
    0.2,
    0.25,
    0.45,
    6.4,
    0.26,
    [0.92, 5.5],
    [
      [0.7, 5.5],
      [0.4, 5.6],
      [0.2, 6],
    ],
  )
  tier(
    4,
    0.985,
    0.23,
    0.52,
    6.02,
    0.2,
    [0.97, 5.42],
    [
      [0.8, 5.42],
      [0.45, 5.6],
      [0.3, 5.9],
    ],
  )
  tier(
    8,
    0.59,
    0.24,
    0.99,
    5.58,
    0.19,
    [1.3, 5.19],
    [
      [1.1, 5.2],
      [0.95, 5.25],
      [0.82, 5.35],
    ],
  )
  return fuse(...parts)
}
// Local +z faces the avenue.
function plinth() {
  const parts: T.BufferGeometry[] = []
  const block = (w: number, d: number, y: number, h: number, seed: number) => {
    for (const [i, a] of [0, 1, 2, 3].entries()) {
      const half = (i % 2 ? d : w) / 2,
        out = (i % 2 ? w : d) / 2
      parts.push(
        sheet(
          34,
          14,
          (u, v) => [(u - 0.5) * 2 * half, y + h * v ** 0.7, out],
          (x, q) => {
            const seam = Math.abs(x - half * 0.42) < 0.02 || Math.abs(x + half * 0.5) < 0.02
            return mix(
              streaked(x + seed + i * 7, y + h - q),
              0x9d968a,
              seam ? 0.35 : 0.32 * ease(0.35, 0, q),
            )
          },
        ).rotateY((a * Math.PI) / 2),
      )
    }
    parts.push(slab(0, y + h - 0.02, 0, w, 0.02, d, 0xe4dfd2))
  }
  block(2 * garden.plinth, 2 * garden.foot, 0, 1.93, 3)
  block(2.0, 1.95, 1.93, 0.2, 12)
  return fuse(...parts)
}

function court() {
  const { pitch, floor } = garden
  const pave = 0xe7e0d2
  for (const { x, z, s } of urns)
    group(x, 0, z, s > 0 ? 0 : 180, () => {
      relief('sevres-urn', urn, 0, 0, 0, 1, 1, 1, 0xffffff, (Math.round(x) * 47) % 360)
      relief('sevres-plinth', plinth, 0, 0, 0, 1, 1, 1, 0xffffff)
      // Low return beside the outer plinths, cut by the left edge of A46215S.
      if (Math.abs(x) > pitch) {
        const out = Math.sign(x) * s
        box(out * 1.72, 0, -0.35, 1.36, 0.62, 1.2, white)
        box(out * 1.72, 0.62, -0.35, 1.42, 0.05, 1.26, pave)
      }
    })
  // Platform and four risers in every gap, climbing toward the garden.
  box(0, 0, 0, 3 * pitch, floor, 2 * back, pave)
  for (const s of both)
    for (const i of [-1, 0, 1])
      for (let k = 1; k < 4; k++) {
        const run = 0.38 * k
        box(
          i * pitch,
          0,
          s * (back + run / 2),
          pitch - 2 * garden.plinth,
          floor - 0.13 * k,
          run,
          k % 2 ? 0xeee8dc : pave,
        )
      }
  // The basin reads 3.8 m across in the air photograph.
  relief(
    'sevres-fountain',
    () => {
      const glaze = (x: number, y: number) => mix(0xb9bfae, 0x6d7a6b, 1.4 * noise(x * 7, y * 6) - 0.2)
      const dark = turned(
        [
          [1.02, 0.29],
          [0, 0.292],
        ],
        32,
        0x26302a,
      )
      const g = fuse(
        vase(
          [
            [1.25, 0],
            [1.25, 0.32],
            [1.2, 0.36],
            [1.05, 0.36],
            [1.02, 0.28],
          ],
          32,
          0xe5dccb,
        ),
        dark,
        vase(
          [
            [0.3, 0.25],
            [0.22, 0.5],
            [0.16, 0.8],
            [0.3, 0.94],
            [0.72, 1.08],
            [0.75, 1.13],
            [0.68, 1.12],
            [0.2, 1.04],
            [0.12, 1.3],
            [0.32, 1.44],
            [0.33, 1.48],
            [0.08, 1.46],
            [0.06, 1.68],
            [0, 1.72],
          ],
          28,
          glaze,
        ),
      )
      g.name = 'glazed-fountain'
      return g
    },
    0,
    floor,
    0,
    1.28,
    1.1,
    1.28,
    0xffffff,
  )
}

export function sevres(p: Place): boolean {
  if (p.ref === '37a') {
    sized(fit.scale, court)
    sevresTerrace()
    sevresFlags()
  } else if (p.ref === '37b') sized(fit.scale, nympheas)
  else if (p.ref === '37') sevresHall(p.x > 0 ? 1 : -1, flowers)
  else if (p.ref === '18') appliedArts()
  else return false
  return true
}
