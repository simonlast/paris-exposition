import type { Form, XYZ } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { pantiles, worn } from '../outer/espagneTile.ts'
import { dim } from './bourgeois.ts'
import { back, eave, half, loft, ridge } from './mairiePlan.ts'
import { brick, ink, knob, pinnacle, refine, white } from './mairieShell.ts'

// Roofs, gables, gutters and downpipes of the town hall. Pale brown tiles of the French
// pattern (A47996S), cast gutters and embossed pipes from two close views of 1925.
const clay = [0x85786a, 0x8f8170, 0x7b7063, 0x988a78, 0x81756b, 0x8a7a66]
const both = [-1, 1]
const run = -ridge.z + eave.out,
  up = ridge.y - eave.y
const pitch = Math.atan2(up, run),
  long = Math.hypot(up, run)
const inside = half - 0.22
// Height of the roof at a depth of the plan.
export const roofAt = (z: number) => ridge.y - (up / run) * Math.abs(z - ridge.z)
const sides = (f: Form, fn: () => void) => {
  fn()
  f.at(0, 0, back, 180, fn)
}
export function roofs(f: Form) {
  const wing = (inside - 2.45) / 2
  for (const s of both)
    f.at(s * (2.45 + wing), eave.y + 0.02, eave.out, 0, () => pantiles(f, wing, pitch, () => long, clay))
  // Behind the hood the tiles start higher up.
  const skip = 1.5
  f.at(0, eave.y + 0.02 + (skip * up) / run, eave.out - skip, 0, () =>
    pantiles(f, 2.45, pitch, () => long * (1 - skip / run), clay),
  )
  f.at(0, 0, back, 180, () => {
    for (const s of both)
      f.at(s * (3.1 + (inside - 3.1) / 2), eave.y + 0.02, eave.out, 0, () =>
        pantiles(f, (inside - 3.1) / 2, pitch, () => long, clay),
      )
    // Over the lifted eaves the slope begins where the skirt meets it.
    f.at(0, roofAt(-0.35) + 0.02, -0.35, 0, () =>
      pantiles(f, 3.1, pitch, () => long * (1 - (eave.out + 0.35) / run), clay),
    )
    canopyRoof(f)
  })
  // Boards under the tiles, so that no light comes through.
  f.use('wood', 0x3b332b)
  sides(f, () => {
    const mid = 3.42
    for (const [l, r, z] of [
      [-inside, -mid, eave.out],
      [-mid, mid, -0.75],
      [mid, inside, eave.out],
    ])
      for (const under of [0, 0.03]) {
        const [a, b] = [roofAt(z) - 0.03 - under, ridge.y - 0.05 - under]
        if (under) f.quad([r, a, z], [l, a, z], [l, b, ridge.z], [r, b, ridge.z])
        else f.quad([l, a, z], [r, a, z], [r, b, ridge.z], [l, b, ridge.z])
      }
  })
  // Half-round ridge tiles.
  const n = 28
  for (let i = 0; i < n; i++) {
    const x = -inside + (2 * inside * (i + 0.5)) / n
    const w = inside / n + 0.02
    f.use('tile', clay[i % clay.length], f.vary(0.1))
    f.tube(
      [
        [x - w, ridge.y - 0.02, ridge.z],
        [x + w, ridge.y + 0.0 + 0.012 * (i % 2), ridge.z],
      ],
      0.125,
      12,
    )
  }
  gables(f)
  gutters(f)
  for (const s of both) dormer(f, s)
  loftRoof(f)
}
// Over the great window the eaves lift and stand out further.
export const lift: P[] = [
  [0, 7.98],
  [0.9, 7.93],
  [1.9, 7.86],
  [2.62, 7.78],
  [2.9, 7.62],
  [3.2, 7.24],
  [3.38, 7.0],
]
export const liftOut = 0.88
const edgeAt = (x: number) => {
  const a = Math.abs(x)
  for (let i = 1; i < lift.length; i++)
    if (a <= lift[i][0]) {
      const [[p, q], [r, t]] = [lift[i - 1], lift[i]]
      return q + ((t - q) * (a - p)) / (r - p)
    }
  return 7
}
function canopyRoof(f: Form) {
  // Seen from the river: a flatter skirt from the lifted edge back to the main slope.
  const n = 44,
    wide = 3.38
  for (let i = 0; i < n; i++) {
    const [a, b] = [-wide + (2 * wide * i) / n, -wide + (2 * wide * (i + 1)) / n]
    const m = (a + b) / 2
    const e = edgeAt(m)
    // Where a rise of 0.42 in 1 meets the main slope.
    const s = up / run,
      g = 0.42
    const zin = Math.min(0.3, liftOut - (e - (eave.y + s * (eave.out - liftOut))) / (s - g))
    const y1 = e + g * (liftOut - zin)
    const L = Math.hypot(liftOut - zin, y1 - e)
    const steps = Math.max(1, Math.round(L / 0.34))
    for (let k = 0; k < steps; k++) {
      const [t, u] = [k / steps, Math.min(1, (k + 1.1) / steps)]
      const at = (x: number, q: number, h: number): XYZ => [
        x,
        edgeAt(x) + (y1 - e) * q + h + 0.02,
        liftOut + (zin - liftOut) * q,
      ]
      f.use('tile', clay[Math.floor(f.random() * clay.length)], f.vary(0.12))
      // Each tile is one soft wave.
      const c = 5
      for (let j = 0; j < c; j++) {
        const [p, q] = [a + ((b - a) * j) / c, a + ((b - a) * (j + 1)) / c]
        const w = (v: number) => 0.022 * Math.sin(v * Math.PI)
        f.quad(
          at(p, t, 0.022 + w(j / c)),
          at(q, t, 0.022 + w((j + 1) / c)),
          at(q, u, w((j + 1) / c)),
          at(p, u, w(j / c)),
        )
        f.quad(
          at(p, t, -0.004),
          at(q, t, -0.004),
          at(q, t, 0.022 + w((j + 1) / c)),
          at(p, t, 0.022 + w(j / c)),
        )
      }
    }
  }
  // A deep cove of render under it, back to the wall over the window.
  const line = refine([...lift].reverse().map(([x, y]): P => [-x, y])).concat(refine(lift).slice(1))
  const seat = 0.13
  const section = (x: number, y: number): XYZ[] => {
    const foot = Math.min(y - 0.3, 7.56) - Math.max(0, Math.abs(x) - 2.7) * 0.6
    return Array.from({ length: 8 }, (_, i): XYZ => {
      const a = (i / 7) * (Math.PI / 2)
      const d = liftOut - 0.06 - seat
      return [
        x * (1 - 0.03 * (1 - Math.sin(a))),
        foot + (y - 0.05 - foot) * Math.sin(a),
        seat + d * (1 - Math.cos(a)),
      ]
    })
  }
  const tone = worn(4, 6)
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [
      section(...(line[i - 1] as [number, number])),
      section(...(line[i] as [number, number])),
    ]
    for (let k = 1; k < 8; k++) {
      f.use('plaster', white, 0.98 * tone(line[i][0], line[i][1]))
      f.quad(p[k - 1], q[k - 1], q[k], p[k])
    }
    // Fascia, and the row of glazed studs that ends the tiles.
    const [a, b] = [line[i - 1], line[i]]
    f.use('plaster', white, 1.04)
    f.quad(
      [a[0], a[1] - 0.05, liftOut - 0.06],
      [b[0], b[1] - 0.05, liftOut - 0.06],
      [b[0], b[1] + 0.03, liftOut],
      [a[0], a[1] + 0.03, liftOut],
    )
    const m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.24))
    for (let k = 0; k < m; k++) {
      const t = (k + 0.5) / m
      f.at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.01, liftOut + 0.01, 0, () => {
        f.use('glaze', 0xd8d5cb)
        knob(f, 0.05)
      })
    }
  }
}
// Gable walls that rise above the tiles in small steps, with a post at each end.
// The west gable is in A47999 and in notice 00159580: steps along the tiles up to a raised block
// with a low rounded crest between two posts, pale strips down the wall and a window of three
// lights under a small canopy with a blue edge. The east gable is taken to be the same, but no
// picture shows a window there.
const crest = {
  half: 1.21,
  block: 1.41,
  y: 12.34,
  step: 12.52,
  y1: 12.69,
  top: 12.8,
  arc: 0.53,
  post: 13.3,
}
const attic = { half: 0.57, foot: 8.96, head: 10.71, transom: 10.2 }
function gables(f: Form) {
  const steps = 12
  // Low enough for A47996S to see the pointed roofs beyond them.
  const above = 0.28
  const stop = -ridge.z - crest.block
  for (const s of both) {
    // One half, from the corner to the foot of the raised middle. The other mirrors it.
    const near: number[][] = [[0, 0]]
    // The first metre is level, as A45613S and A47989S show it from the river side.
    const level = 1
    near.push([0, roofAt(-level) + above], [-level, roofAt(-level) + above])
    for (let i = 0; i < steps; i++) {
      const [z, zz] = [i, i + 1].map((k) => -level + (k / steps) * (level - stop))
      const y = roofAt(zz) + above
      near.push([z, y], [zz, y])
    }
    near.push([-stop, crest.y], [ridge.z + 0.98, crest.y], [ridge.z + 0.74, crest.y + 0.06])
    near.push([ridge.z + crest.arc, crest.step], [ridge.z + crest.arc, crest.y1])
    const flat = near.length
    for (let i = 1; i < 12; i++) {
      const a = (i / 24) * Math.PI
      near.push([ridge.z + crest.arc * Math.cos(a), crest.y1 + (crest.top - crest.y1) * Math.sin(a)])
    }
    const line = [...near, [ridge.z, crest.top], ...near.map(([z, y]) => [back - z, y]).reverse()]
    f.at(s * half, 0, 0, s > 0 ? -90 : 90, () => {
      // In this frame x runs along the wall: back to front for the left one.
      const turned = line.map(([z, y]) => [s > 0 ? -z : z, y])
      const m = (s * -back) / 2
      const hole =
        s > 0
          ? [
              [m - attic.half, attic.foot],
              [m + attic.half, attic.foot],
              [m + attic.half, attic.head],
              [m - attic.half, attic.head],
            ]
          : undefined
      f.use('cladding', brick)
      f.slab(turned, -0.22, 0.22, hole ? [hole] : [], true)
      f.use('plaster', white, 1.02)
      for (let i = 1; i < line.length; i++) {
        const [[z0, y0], [z1, y1]] = [line[i - 1], line[i]]
        if (Math.abs(y1 - y0) > 1e-6 || Math.abs(z1 - z0) < 0.01 || y0 < 1) continue
        const mid = (z0 + z1) / 2
        f.box(s > 0 ? -mid : mid, y0 - 0.005, -0.11, Math.abs(z1 - z0) + 0.05, 0.06, 0.3, 0.012)
      }
      // The rounded crest has a border of its own.
      const bend = turned.slice(flat - 1, line.length - flat + 1)
      const rim = bend.map(([x, y]) => [m + (x - m) * 1.05, y + 0.055])
      f.slab([...bend, ...rim.reverse()], -0.25, 0.29, [], true)
      // Strips down the wall, the middle one only over the window.
      const strip = (x: number, low: number, top: number, w = 0.3) =>
        f.box(m + x, low, 0.012, w, top - low, 0.05, 0.01)
      for (const j of both) {
        strip(j * 3.3, 1.36, roofAt(ridge.z + 3.5) + 0.02)
        strip(j * crest.half, 1.36, crest.y)
      }
      strip(0, attic.head + 0.8, crest.step, 0.24)
      if (hole) attics(f, m)
      // Cladding round the foot of the wall.
      f.use('plaster', 0xa5a29a)
      f.box(m, 0, 0, -back, 1.36, 0.03)
    })
    for (const z of [-0.12, back + 0.12]) {
      f.at(s * (half - 0.12), 0, z, 0, () => {
        f.use('plaster', white, 1.03)
        f.box(0, 6.6, 0, 0.42, 1.1, 0.42, 0.05)
        pinnacle(f, 7.68, z > -1 ? 9.05 : 9.15, 0.165)
      })
    }
    // Square posts with a small rounded cap, on both sides of the crest.
    for (const j of both)
      f.at(s * (half - 0.12), 0, ridge.z + j * crest.half, 0, () => {
        f.use('plaster', white, 1.03)
        f.box(0, crest.y - 0.7, 0, 0.34, crest.post - 0.5 - crest.y + 0.7, 0.34, 0.04)
        // A thicker head, slightly rounded.
        f.box(0, crest.post - 0.52, 0, 0.42, 0.36, 0.42, 0.07)
        f.lathe(
          0,
          0,
          [
            [crest.post - 0.17, 0.19],
            [crest.post - 0.1, 0.15],
            [crest.post - 0.04, 0.06],
            [crest.post, 0.002],
          ],
          20,
        )
      })
  }
}
// Three upright lights in two rows, set back in the wall, dark behind. No picture shows a loft.
function attics(f: Form, m: number) {
  const { half: w, foot, head } = attic
  f.use('plaster', white, 1.02)
  f.box(m, head, 0.015, 2 * w + 0.36, 0.4, 0.07, 0.012)
  f.box(m, foot - 0.1, 0.03, 2 * w + 0.2, 0.1, 0.12, 0.015)
  f.at(m, 0, 0, 0, () => dim(f, -w, w, foot, head, 0.6))
  f.use('plaster', white, 0.95)
  for (const x of [-w / 3, w / 3]) f.box(m + x, foot, -0.14, 0.17, head - foot, 0.09, 0.008)
  f.box(m, attic.transom - 0.02, -0.14, 2 * w, 0.04, 0.07, 0.008)
  // The canopy: a slab with a blue edge on a console that narrows to a point.
  f.use('plaster', 0x5f72a6)
  f.box(m, 11.43, 0.24, 1.32, 0.12, 0.48, 0.01)
  f.use('plaster', white, 1.02)
  f.box(m, 11.26, 0.22, 1.28, 0.17, 0.44, 0.012)
  f.slab(
    [
      [m - 0.6, 11.26],
      [m, 10.86],
      [m + 0.6, 11.26],
    ],
    0,
    0.3,
  )
  f.use('pane', 0x7d898c)
  f.quad([m - w, foot, -0.16], [m + w, foot, -0.16], [m + w, head, -0.16], [m - w, head, -0.16])
}
function gutters(f: Form) {
  const reach = (a: number, b: number) => {
    const z = eave.out + 0.02,
      y = eave.y
    const profile: P[] = [
      [0.13, 0.08],
      [0.15, 0.06],
      [0.13, 0.0],
      [0.1, -0.07],
      [0.02, -0.115],
      [-0.06, -0.1],
    ]
    f.use('zinc', 0x34363a)
    for (let k = 1; k < profile.length; k++) {
      const [p, q] = [profile[k - 1], profile[k]]
      f.quad(
        [a, y + q[1], z + q[0]],
        [b, y + q[1], z + q[0]],
        [b, y + p[1], z + p[0]],
        [a, y + p[1], z + p[0]],
      )
    }
    f.quad(
      [a, y + 0.02, z - 0.04],
      [a, y + 0.08, z + 0.13],
      [b, y + 0.08, z + 0.13],
      [b, y + 0.02, z - 0.04],
    )
    f.use('metal', ink)
    f.tube(
      [
        [a, y + 0.08, z + 0.135],
        [b, y + 0.08, z + 0.135],
      ],
      0.014,
      6,
    )
    for (const [x, s] of [
      [a, 1],
      [b, -1],
    ]) {
      f.box(x, y - 0.1, z + 0.03, 0.03, 0.2, 0.2, 0.006)
      // A spray of leaves lies over the rim at both ends.
      for (let i = 0; i < 4; i++) {
        const u = x + s * (0.06 + i * 0.085)
        const h = 0.075 - i * 0.013
        f.tube(
          Array.from({ length: 8 }, (_, k): XYZ => {
            const t = (k / 7) * 4.4
            const r = h * (1 - k / 11)
            return [u + s * r * Math.cos(t), y + 0.1 + r * Math.sin(t) * 0.8, z + 0.15]
          }),
          (t) => 0.013 * (1 - 0.6 * t),
          5,
        )
      }
    }
    f.use('plaster', white, 1.03)
    f.box((a + b) / 2, y - 0.19, z - 0.11, b - a, 0.07, 0.26, 0.012)
    f.use('glaze', 0xd8d5cb)
    const n = Math.round((b - a) / 0.17)
    for (let i = 0; i < n; i++)
      f.at(a + ((b - a) * (i + 0.5)) / n, y - 0.16, z + 0.03, 0, () => knob(f, 0.034))
  }
  for (const s of both)
    reach(...((s > 0 ? [2.62, half - 0.02] : [-half + 0.02, -2.62]) as [number, number]))
  // The left one comes down where the Maison de Tous begins.
  downpipe(f, half - 0.13, 0.09)
  downpipe(f, -half - 0.1, 0.12)
  f.at(0, 0, back, 180, () => {
    for (const s of both)
      reach(...((s > 0 ? [3.42, half - 0.02] : [-half + 0.02, -3.42]) as [number, number]))
    for (const s of both) downpipe(f, s * (half - 0.13), 0.09)
  })
}
function downpipe(f: Form, x: number, z: number) {
  const r = 0.058
  f.use('metal', 0x2f3236)
  f.tube(
    [
      [x, eave.y - 0.1, eave.out + 0.02],
      [x, eave.y - 0.24, eave.out],
      [x, eave.y - 0.42, eave.out * 0.62],
      [x, eave.y - 0.62, z + 0.03],
      [x, eave.y - 0.8, z],
    ],
    r * 0.95,
    10,
  )
  f.at(x, 0, z, 0, () => {
    const top = eave.y - 0.74
    const n = 6
    for (let i = 0; i < n; i++) {
      const [a, b] = [0.12 + ((top - 0.12) * i) / n, 0.12 + ((top - 0.12) * (i + 1)) / n]
      f.lathe(
        0,
        0,
        [
          [a, r * 1.05],
          [b - 0.11, r],
          [b - 0.11, r * 1.24],
          [b - 0.1, r * 1.36],
          [b - 0.085, r * 1.36],
          [b - 0.075, r * 1.22],
          [b - 0.03, r * 1.22],
          [b - 0.022, r * 1.4],
          [b - 0.005, r * 1.4],
          [b, r * 1.2],
          [b, r],
        ],
        14,
      )
      // Curled leaves lie over each other like scales, three rows round the pipe, and a
      // broader one closes each length under its collar (A47117S).
      const rows = Math.floor((b - a - 0.2) / 0.1)
      for (let c = 0; c < 3; c++)
        for (let k = 0; k <= rows; k++) {
          const last = k === rows
          const g = (c * 2 * Math.PI) / 3 + (k % 2) * 0.16 + 0.5
          const y = a + 0.06 + k * 0.1
          const spread = last ? 1.0 : 0.86
          const leaf = Array.from({ length: 11 }, (_, m): XYZ => {
            const t = m / 10
            const v = g - spread + 2 * spread * t
            const q = r * (1.03 + 0.12 * Math.sin(Math.PI * t))
            return [
              Math.sin(v) * q,
              y + 0.105 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.02)), 0.7) + 0.02 * t,
              Math.cos(v) * q,
            ]
          })
          f.tube(leaf, (t) => 0.0095 * (1 - 0.35 * t), 5)
          f.tube(
            Array.from({ length: 6 }, (_, m): XYZ => {
              const t = m / 5
              const v = g - 0.45 + 0.85 * t
              return [Math.sin(v) * r * 1.05, y + 0.005 + 0.07 * Math.sqrt(t), Math.cos(v) * r * 1.05]
            }),
            (t) => 0.007 * (1 - 0.5 * t),
            4,
          )
          for (const [o, up, q] of [
            [-0.42, 0.045, 0.021],
            [-0.22, 0.062, 0.015],
            [-0.5, 0.022, 0.014],
          ])
            f.at(Math.sin(g + o) * r * 1.06, y + up, Math.cos(g + o) * r * 1.06, 0, () => knob(f, q))
        }
    }
    f.lathe(
      0,
      0,
      [
        [0, r * 1.5],
        [0.1, r * 1.35],
        [0.14, r],
      ],
      12,
    )
  })
}
// The roof behind the tower. Tiles slope to both sides from a ridge that starts at the tower and
// runs level into the main slope. Under its eaves a white window follows the slope of the tiles
// below (seen from the side in A47996S, from the west in A47999).
function loftRoof(f: Form) {
  const { out, from } = loft
  const deep = (y: number) => ridge.z + (ridge.y - y) / (up / run)
  const far = deep(loft.ridge)
  const rise = loft.ridge - loft.eave
  const angle = Math.atan2(rise, out)
  const [mid, wide] = [(from + far) / 2, (from - far) / 2]
  const foot = (z: number) => roofAt(z) + 0.17
  const low = -2.0
  for (const s of both) {
    f.at(s * out, loft.eave, mid, -90 * s, () =>
      pantiles(f, wide, angle, () => Math.hypot(rise, out), clay),
    )
    f.use('wood', 0x3b332b)
    const [a, b, c, d]: XYZ[] = [
      [s * out, loft.eave - 0.03, from],
      [s * out, loft.eave - 0.03, far],
      [0, loft.ridge - 0.05, far],
      [0, loft.ridge - 0.05, from],
    ]
    f.quad(a, b, c, d)
    f.quad(d, c, b, a)
    f.at(s * loft.wall, 0, 0, -90 * s, () => {
      // Along the wall, from a depth of the plan.
      const u = (z: number) => -s * z
      const end = deep(loft.eave)
      f.use('plaster', white, 0.98)
      f.slab(
        [
          [u(from), 7.6],
          [u(end), 7.6],
          [u(end), loft.eave + 0.1],
          [u(from), loft.eave + 0.1],
        ],
        -0.16,
        0.16,
        [
          [
            [u(from - 0.06), foot(from - 0.06)],
            [u(low), foot(low)],
            [u(low), loft.head],
            [u(from - 0.06), loft.head],
          ],
        ],
      )
      const post = (z: number, w: number) => {
        const y = foot(z)
        f.box(u(z), y, -0.05, w, loft.head - y, 0.07, 0.008)
      }
      f.use('plaster', white, 1.03)
      for (const z of [-0.84, -1.22, -1.6, -1.97]) post(z, z === -1.97 ? 0.08 : 0.06)
      f.box(u((from + low) / 2), loft.head - 0.02, 0.0, from - low + 0.1, 0.07, 0.1, 0.01)
      f.bar([u(from), foot(from) - 0.02, 0.02], [u(low - 0.05), foot(low - 0.05) - 0.02, 0.02], 0.09)
      f.use('glass', 0x2f383b)
      f.quad(
        ...((s > 0
          ? [
              [u(from), foot(from), -0.09],
              [u(low), foot(low), -0.09],
              [u(low), loft.head, -0.09],
              [u(from), loft.head, -0.09],
            ]
          : [
              [u(low), foot(low), -0.09],
              [u(from), foot(from), -0.09],
              [u(from), loft.head, -0.09],
              [u(low), loft.head, -0.09],
            ]) as [XYZ, XYZ, XYZ, XYZ]),
      )
      // A dark gutter along the eaves.
      f.use('zinc', 0x4a4238)
      f.box(
        u((from + end) / 2),
        loft.eave - 0.09,
        out - loft.wall + 0.02,
        from - end + 0.1,
        0.08,
        0.09,
        0.02,
      )
    })
  }
  const n = 11
  for (let i = 0; i < n; i++) {
    const z = from + ((far - from) * (i + 0.5)) / n
    const w = (from - far) / n / 2 + 0.02
    f.use('tile', clay[(i * 5) % clay.length], f.vary(0.1))
    f.tube(
      [
        [0, loft.ridge - 0.02, z - w],
        [0, loft.ridge - 0.02 + 0.012 * (i % 2), z + w],
      ],
      0.115,
      12,
    )
  }
}
// A little pointed roof over a loft light, on each side of the tower. Its ridge runs level from
// the main slope and reaches out over the light like a beak (A47996S from the side).
function dormer(f: Form, s: number) {
  const z = -1.5
  f.at(s * 3.8, roofAt(z) - 0.1, z, 0, () => {
    const [w, h, d] = [0.78, 0.88, 1.45]
    // Two slopes with a sagging edge, dark beneath.
    for (const t of both) {
      const out: XYZ[] = [
        [0, h, 1.12],
        [t * w * 0.62, h * 0.44, 0.86],
        [t * w, 0.12, 0.5],
      ]
      for (let i = 1; i < out.length; i++) {
        const [p, q] = [out[i - 1], out[i]]
        const n = 6
        for (let k = 0; k < n; k++) {
          const at = (a: XYZ, g: number, l: number): XYZ => [a[0], a[1] + l, a[2] - (a[2] + d) * g]
          f.use('tile', clay[Math.floor(f.random() * clay.length)], f.vary(0.1) * 0.9)
          const list: XYZ[] = [
            at(p, k / n, 0.02),
            at(q, k / n, 0.02),
            at(q, (k + 1.12) / n, 0),
            at(p, (k + 1.12) / n, 0),
          ]
          if (t > 0) f.quad(list[0], list[1], list[2], list[3])
          else f.quad(list[3], list[2], list[1], list[0])
        }
        f.use('wood', 0x3c3228)
        const under: XYZ[] = [
          [p[0], p[1] - 0.05, p[2]],
          [q[0], q[1] - 0.05, q[2]],
          [q[0] * 0.8, q[1] - 0.05, -0.2],
          [p[0] * 0.8, p[1] - 0.05, -0.2],
        ]
        if (t > 0) f.quad(under[3], under[2], under[1], under[0])
        else f.quad(under[0], under[1], under[2], under[3])
        const edge: XYZ[] = [
          [p[0], p[1] - 0.06, p[2]],
          [q[0], q[1] - 0.06, q[2]],
          [q[0], q[1] + 0.03, q[2]],
          [p[0], p[1] + 0.03, p[2]],
        ]
        if (t > 0) f.quad(edge[0], edge[1], edge[2], edge[3])
        else f.quad(edge[1], edge[0], edge[3], edge[2])
      }
    }
    // Tiles over them, column by column. In front each column starts higher, along the beak.
    const [tall, slant] = [h - 0.12, Math.atan2(h - 0.12, w)]
    const long = Math.hypot(tall, w)
    for (const t of both)
      for (let z = -d; z < 1.08; z += 0.158) {
        const q = z < 0.5 ? 0 : z < 0.86 ? ((z - 0.5) / 0.36) * 0.42 : 0.42 + ((z - 0.86) / 0.26) * 0.58
        if (q > 0.93) continue
        f.at(t * w * (1 - q), 0.15 + tall * q, z, -90 * t, () =>
          pantiles(f, 0.079, slant, () => long * (1 - q), clay),
        )
      }
    f.use('wood', 0x4a4238)
    f.slab(
      [
        [-0.6, -0.3],
        [0.6, -0.3],
        [0.52, 0.2],
        [0, 0.68],
        [-0.52, 0.2],
      ],
      -0.2,
      0.02,
    )
    // The triangular light.
    f.use('plaster', white, 0.9)
    f.slab(
      [
        [-0.27, 0.2],
        [0.27, 0.2],
        [0, 0.46],
      ],
      -0.18,
      0.05,
    )
    f.use('glass', 0x2f383b)
    f.slab(
      [
        [-0.18, 0.235],
        [0.18, 0.235],
        [0, 0.405],
      ],
      -0.129,
      0.004,
    )
    f.use('tile', clay[1])
    f.at(0, h + 0.03, 0.27, 0, () =>
      f.lathe(
        0,
        0,
        [
          [0, 0.05],
          [0.05, 0.065],
          [0.12, 0.03],
          [0.22, 0.004],
        ],
        8,
      ),
    )
  })
}
