import * as T from 'three'
import type { Place } from '../model.ts'
import { backedPane, both, box, group, relief } from '../kit.ts'
import { blooms, ease, fuse, hedge, painted, planting, sheet, slab, turned, vase } from '../southKit.ts'
import { garden, urns } from './sevresSites.ts'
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
  const flutes = 104
  parts.push(
    sheet(
      flutes * 4,
      9,
      (u, v) => {
        const a = u * tau,
          y = 2.53 + 0.66 * v ** 1.25,
          r = bowl(y) + 0.01 * Math.cos(a * flutes) * ease(0, 0.08, v) * ease(1.0, 0.96, v)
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
    eye: [number, number],
    R: number,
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
      10,
      lines,
      (u, v) => {
        const i = Math.round(v * lines),
          [r, y] = path[i],
          [ra, ya] = path[Math.max(0, i - 1)],
          [rb, yb] = path[Math.min(lines, i + 1)]
        const l = Math.hypot(rb - ra, yb - ya) || 1,
          lift = Math.round(u * 10) % 2 ? 0.03 : 0.002
        return [r + ((yb - ya) / l) * -lift, y + ((rb - ra) / l) * lift, (u - 0.5) * w]
      },
      (_x, y, z) =>
        mix(white, 0xa39c8e, (Math.round((z / w + 0.5) * 10) % 2 ? 0 : 0.6) + 0.2 * noise(y * 3, w * 9)),
      true,
    )
    // Ribs coil into a volute on either cheek.
    const curls = both.flatMap((s) =>
      [1, 0.72, 0.44].map((k) =>
        painted(
          new T.TorusGeometry(R * k - 0.012, 0.014, 3, 12, Math.PI * (k === 1 ? 1 : 2)),
          white,
        ).translate(eye[0], eye[1], s * w * 0.49),
      ),
    )
    parts.push(fuse(painted(cheek, white), ribs, ...curls).rotateY(bearing))
  }
  const hook = (r: number, y: number, R: number, end: [number, number], close: [number, number][]) => {
    const path: [number, number][] = [[r - R * 0.8, y - R * 1.1]]
    for (let i = 0; i <= 9; i++) {
      const a = Math.PI - (i / 9) * Math.PI * 0.94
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
    for (let i = 0; i < n; i++) frond((i * tau) / n + turn, hook(r, y, R, end, close), w, [r, y], R)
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
  const { pitch, reach, floor } = garden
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
  const back = reach - 0.75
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
  // Lamp posts beside the central gap (x478 and 540 in A46334S).
  for (const s of both) {
    for (const x of [-1.05, 1.05]) {
      const z = s * 4
      box(x, floor, z, 0.5, 1.84, 0.5, white)
      box(x, floor + 0.32, z + s * 0.3, 0.42, 0.62, 0.22, white)
      box(x, floor + 1.84, z, 0.56, 0.05, 0.56, pave)
      box(x - Math.sign(x) * 0.27, floor + 0.82, z + s * 0.02, 0.06, 0.24, 0.22, 0x2c2925)
    }
    for (const x of [-3.9, 3.9]) {
      box(x, floor, s * 4, 5.1, 0.28, 0.6, white)
      hedge(x, floor + 0.26, s * 4, 4.9, 0.62, 0.46)
    }
    for (const x of [-7.4, 7.4]) box(x, floor, s * 4, 0.45, 1.5, 0.45, white)
    for (const x of [-7.4, 7.4]) planting('ball', x, floor + 1.5, s * 4, 0.62, 0.62, 0.62)
  }
  // Rapin's cross beds with a turned stoneware fountain at the centre.
  for (const u of both)
    for (const v of both)
      group(u * 3.4, floor, v * 1.95, 0, () => {
        for (const s of both) {
          box(0, 0, s * 1.02, 4.2, 0.16, 0.12, 0xe9e2d2)
          box(s * 2.04, 0, 0, 0.12, 0.16, 2.16, 0xe9e2d2)
        }
        box(0, 0, 0, 4, 0.06, 1.95, 0x5a4a37)
        hedge(0, 0.04, 0.78 * v, 3.9, 0.3, 0.3)
        blooms(0, 0.05, -0.05 * v, 3.7, 0.34, 0.6, [0xe9e4d8, 0xd98f7d, 0xc64f3d])
        blooms(0, 0.05, -0.6 * v, 3.7, 0.24, 0.45, [0x7d86b8, 0xe9e4d8])
        planting('cone', 1.7, 0.05, 0.2 * v, 0.62, 1.4, 0.62)
        planting('cone', -1.7, 0.05, 0.2 * v, 0.62, 1.4, 0.62)
      })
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
    1,
    1,
    1,
    0xffffff,
  )
}

// Flowered faience panel, 1.5 by 2.7 m.
const panel = () => {
  const n = 1.5,
    h = 2.7
  return sheet(
    62,
    108,
    (u, v) => {
      const x = (u - 0.5) * n,
        y = v * h
      return [
        x,
        y,
        0.02 * flowers(x, y) * ease(0, 0.03, Math.min(u, 1 - u)) * ease(0, 0.02, Math.min(v, 1 - v)),
      ]
    },
    (x, y) => mix(white, 0x9fb4c4, 0.32 * (1 - flowers(x, y))),
  )
}
// One wing, its front turned to the garden (local -x). Heights from the parts
// visible between u1 and u3: fascia 3.85 to 4.8 m, with a deep dark opening.
function wing(side: number) {
  const w = 16.9,
    d = 15.3,
    wall = 0xf0ebdf,
    shade = 0xd8d0c0,
    bronze = 0x4a3f30
  group(0, 0, 0, side > 0 ? 0 : 180, () => {
    const front = -w / 2
    // The entrance bay is recessed below a continuous fascia.
    box(0.9, 0, 0, w - 1.8, 3.9, d - 0.5, wall)
    for (const s of both) box(front + 0.95, 0, s * 5.55, 1.9, 3.9, 3.7, wall)
    box(front + 1.72, 0.5, 0, 0.1, 3.35, 7.4, 0x2a2825)
    for (let i = -3; i <= 3; i++) box(front + 1.6, 0.5, i * 1.05, 0.09, 3.35, 0.07, bronze)
    for (const y of [1.45, 2.7]) box(front + 1.6, y, 0, 0.08, 0.05, 7.3, bronze)
    for (const s of both) {
      box(front + 0.42, 0.5, s * 2.05, 0.55, 3.4, 0.55, white)
      relief('sevres-panel', panel, front - 0.02, 0.75, s * 5.55, 1, 1, 1, 0xffffff, 90)
      box(front - 0.02, 0.55, s * 5.55, 0.12, 0.14, 1.9, white)
      box(front - 0.02, 3.52, s * 5.55, 0.12, 0.14, 1.9, white)
    }
    box(front + 0.9, 0, 0, 2.2, 0.52, 7.6, 0xe7e0d2)
    // Roof slab with a shadow line and a set-back lantern behind it.
    box(0, 3.88, 0, w + 0.1, 0.1, d - 0.1, shade)
    box(0, 3.98, 0, w + 0.7, 0.72, d + 0.5, wall)
    box(0, 4.7, 0, w + 0.86, 0.1, d + 0.66, white)
    box(1.4, 4.8, 0, w - 6, 1.15, d - 5, wall)
    box(1.4, 5.95, 0, w - 5.6, 0.12, d - 4.6, white)
    for (const s of both)
      for (let i = 0; i < 7; i++) {
        backedPane(-2.2 + i * 1.2, 5.0, s * ((d - 5) / 2 + 0.01), 0.95, 0.7, 0.06, 0x4a5a5c)
        box(-2.8 + i * 1.2, 4.9, s * ((d - 5) / 2 + 0.05), 0.12, 0.95, 0.12, white)
      }
    // Long sides: paired pilasters, stepped window reveals and planting.
    for (const s of both)
      group(0, 0, (s * (d - 0.5)) / 2, s > 0 ? 0 : 180, () => {
        box(0, 0, 0.09, w - 0.2, 0.42, 0.24, shade)
        for (let i = 0; i < 4; i++) {
          const x = -5.1 + i * 3.55
          for (const k of [0, 1, 2]) {
            const q = 0.13 * k
            for (const e of both)
              box(x + e * (0.96 - q), 0.95 - 0.02 * k, 0.17 - 0.05 * k, 0.13, 2.55 - q, 0.18, white)
            box(x, 3.42 - q, 0.17 - 0.05 * k, 2.05 - 2 * q, 0.13, 0.18, white)
          }
          relief(
            'sevres-curtain',
            () => {
              const g = sheet(
                56,
                1,
                (u, v) => [(u - 0.5) * 1.34, v * 2.16, 0.018 * Math.sin(u * 88)],
                (x) => mix(0xb9b6a6, 0x6b6f69, 0.5 + 0.5 * Math.sin((x / 1.34 + 0.5) * 88 + 1.2)),
              )
              g.name = 'glazed-sevres'
              return g
            },
            x,
            0.98,
            0.045,
            1,
            1,
            1,
            0xffffff,
          )
          for (const e of [-0.67, 0, 0.67]) box(x + e, 0.98, 0.075, 0.045, 2.16, 0.05, bronze)
          for (const y of [0.98, 2.4, 3.1]) box(x, y, 0.075, 1.38, 0.045, 0.05, bronze)
          box(x, 0.66, 0.34, 2, 0.24, 0.42, white)
          blooms(x, 0.86, 0.36, 1.8, 0.3, 0.36, [0xc64f3d, 0xe9e4d8, 0xd98f7d], true)
          if (i < 3) planting('cone', x + 1.78, 0, 0.55, 0.75, 1.9, 0.75)
        }
        hedge(0.4, 0, 0.72, w - 2.6, 0.48, 0.4)
      })
    for (const z of [-1, 1]) {
      relief('sevres-panel', panel, w / 2 + 0.02, 0.75, z * 5.1, 1, 1, 1, 0xffffff, 270)
      for (const y of [0.55, 3.5]) box(w / 2 + 0.05, y, z * 5.1, 0.12, 0.14, 1.9, white)
      for (const q of [-1, 1]) box(w / 2 + 0.05, 0.4, z * 5.1 + q * 1.5, 0.2, 3.48, 0.34, white)
    }
    box(w / 2 + 0.04, 0, 0, 0.22, 0.42, d - 0.5, shade)
    // Outer end: a shallow curved bay on the west wing in the plan, a door east.
    relief(
      'sevres-apse',
      () => {
        const parts = [
          turned(
            [
              [3.4, 0],
              [3.4, 3.88],
            ],
            30,
            wall,
            0,
            Math.PI,
          ),
          turned(
            [
              [3.5, 3.6],
              [3.5, 3.9],
            ],
            30,
            white,
            0,
            Math.PI,
          ),
        ]
        for (let i = 1; i < 12; i++) {
          const a = (i / 12) * Math.PI
          parts.push(
            turned(
              [
                [0.11, 0.4],
                [0.11, 3.6],
              ],
              6,
              white,
            ).translate(3.42 * Math.sin(a), 0, 3.42 * Math.cos(a)),
          )
        }
        return fuse(...parts)
      },
      w / 2 - 0.1,
      0,
      0,
      0.42,
      1,
      1,
      0xffffff,
    )
  })
}

export function sevres(p: Place): boolean {
  if (p.ref === '37a') court()
  else if (p.ref === '37b') nympheas()
  else if (p.ref === '37') wing(p.x > 0 ? 1 : -1)
  else if (p.ref === '18') appliedArts()
  else return false
  return true
}
