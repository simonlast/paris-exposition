import { Vector3 } from 'three'
import { Form, raised } from '../cours/form.ts'
import { facing } from '../albert/tousShell.ts'
import { grassPlot, soil } from '../../plants/gardens.ts'
import { grow, thicket } from '../../plants/bedding.ts'
import { setLine } from '../../kit/signs/block.ts'
import { bed, benches, inside, lawns, porch, posts, wall, walls } from './roseraiePlan.ts'

// The rose garden of Luxembourg by Van Werveke, planted by Vacherot: a porch of white tiles over the
// east way, low tiled walls with roses over them, and a bed of standard roses in the middle. From
// notices 00159162 and 00159272, both black and white, and from A46206S and A46207S, which show the
// north side, the west end and a corner of the west panel in colour.
type P = [number, number]
const white = 0xf0ede3
const joint = 0x8f8b80
const dark = 0x262b36
const blue = 0x2b3160
const putty = 0xa9a08c
const rect = (l: number, b: number, r: number, t: number): P[] => [
  [l, b],
  [r, b],
  [r, t],
  [l, t],
]
export function roseraie() {
  const f = new Form(88)
  facing(f, [porch.x[1], porch.z + porch.half], [porch.x[1], porch.z - porch.half], () => arch(f))
  for (const line of walls)
    for (let i = 1; i < line.length; i++) {
      facing(f, line[i - 1], line[i], (long) => lowWall(f, long))
      if (i > 1) {
        // The corner between two lengths of wall.
        const [x, z] = line[i - 1]
        f.use('stone', white, 0.98)
        f.lathe(
          x,
          z,
          [
            [0, 0.1],
            [wall.top, 0.1],
            [wall.top + 0.001, 0],
          ],
          14,
        )
      }
    }
  for (const [x, z] of posts) post(f, x, z)
  for (const b of benches) f.at(b.x, 0, b.z, b.turn, () => bench(f))
  return f
}

// One tile: a glazed face a little proud of its joint.
function tile(f: Form, l: number, b: number, r: number, t: number, z: number, colour = white) {
  f.use('tile', colour, 0.92 + 0.11 * f.random())
  f.box((l + r) / 2, b, z, r - l, t - b, 0.012, 0.003)
}
// Tiles over a rectangle, broken where `free` says so.
function tiled(
  f: Form,
  [l, b, r, t]: readonly number[],
  z: number,
  wide: number,
  high: number,
  free: (x: number, y: number) => boolean = () => false,
) {
  const [n, m] = [Math.max(1, Math.round((r - l) / wide)), Math.max(1, Math.round((t - b) / high))]
  const [w, h] = [(r - l) / n, (t - b) / m]
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      if (free(l + (i + 0.5) * w, b + (j + 0.5) * h)) continue
      tile(f, l + i * w + 0.003, b + j * h + 0.003, l + (i + 1) * w - 0.003, b + (j + 1) * h - 0.003, z)
    }
}

// Seen from the east: x runs from the south side of the porch to the north side, and z is 0 at its
// east face.
function arch(f: Form) {
  const { half, eave, top, cut, frame, inner, plinth, out, slots, open, panel } = porch
  const [wide, deep] = [2 * half, porch.x[1] - porch.x[0]]
  const outer: P[] = [
    [0, eave],
    [cut, top],
    [wide - cut, top],
    [wide, eave],
  ]
  const under: P[] = [
    [wide - frame, inner.eave],
    [wide - inner.cut, inner.top],
    [inner.cut, inner.top],
    [frame, inner.eave],
  ]
  // The vault, in three parts with open bands between them.
  const parts = [
    [0, open[0][0]],
    [open[0][1], open[1][0]],
    [open[1][1], deep],
  ]
  for (const [a, b] of parts) {
    f.use('plaster', joint)
    const ring: P[] = [[0, 3.95], ...outer, [wide, 3.95], [wide - frame, 3.95], ...under, [frame, 3.95]]
    f.slab(ring, -b, b - a, [], true)
  }
  // Bars across the bands, three to a side of the arch.
  f.use('oak', 0x4a463c)
  for (let i = 1; i < 4; i++)
    for (let k = i > 1 ? 1 : 0; k < 4; k++) {
      const [p, q] = [outer[i - 1], outer[i]]
      const [c, d] = [under[4 - i], under[3 - i]]
      const at = (a: P, b: P) => [a[0] + ((b[0] - a[0]) * k) / 3, a[1] + ((b[1] - a[1]) * k) / 3]
      const [m, n] = [at(p, q), at(c, d)]
      const [x, y] = [(m[0] + n[0]) / 2, (m[1] + n[1]) / 2]
      for (const [a, b] of open) f.box(x, y - 0.04, -(a + b) / 2, 0.06, 0.08, b - a + 0.04, 0.004)
    }
  for (const s of [0, 1]) side(f, s ? wide - frame / 2 : frame / 2, s ? 1 : -1, deep)
  // Tiles outside on the slopes and the flat, and inside under them.
  const skins: [P, P, number][] = []
  for (let i = 1; i < 4; i++) {
    skins.push([outer[i - 1], outer[i], 1])
    skins.push([under[i - 1], under[i], 1])
  }
  for (const [a, b] of skins) for (const [near, far] of parts) slope(f, a, b, near, far)
  // Raised courses over the pillars, which step the outline from the side.
  f.use('tile', white, 0.95)
  for (const z of [-0.2, -0.98, -1.74]) {
    const lift = 0.045
    const over: P[] = [
      [-lift, eave - 0.02],
      [-lift, eave + 0.02],
      [cut - 0.02, top + lift],
      [wide - cut + 0.02, top + lift],
      [wide + lift, eave + 0.02],
      [wide + lift, eave - 0.02],
      [wide - 0.01, eave - 0.02],
      [wide - cut, top - 0.01],
      [cut, top - 0.01],
      [0.01, eave - 0.02],
    ]
    f.slab(over, z - 0.13, 0.13, [], true)
  }
  // Both ends in long tiles. Small dark squares stand in them on the side of the avenue only.
  for (const back of [false, true])
    f.at(back ? wide : 0, 0, back ? -deep : 0, back ? 180 : 0, () => {
      for (const s of [0, 1]) {
        const [l, r] = s ? [wide - frame, wide] : [0, frame]
        if (back) {
          coffered(f, [l, plinth, r, 4.12])
          continue
        }
        tiled(f, [l, plinth, r, 2.87], 0.004, frame, 0.36)
        tiled(f, [l, 2.87, r, 4.05], 0.004, frame, 0.295)
        tile(f, l + 0.003, 4.053, r - 0.003, 4.12, 0.004)
        for (let k = 0; k < 4; k++) mark(f, (l + r) / 2, 3.018 + 0.295 * k, 1, 0)
      }
      const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      const line: P[] = [
        mid(outer[0], under[3]),
        mid(outer[1], under[2]),
        mid(outer[2], under[1]),
        mid(outer[3], under[0]),
      ]
      for (let i = 1; i < line.length; i++)
        if (back) sunkBand(f, line[i - 1], line[i])
        else band(f, line[i - 1], line[i], i === 3 ? 4 : 3)
    })
  // The panel with the name of the garden across the way.
  const face: P[] = [[wide - frame, panel.foot], ...under, [frame, panel.foot]]
  f.use('plaster', 0xc9c4b6)
  f.slab(face, -panel.x - panel.deep, panel.deep, [], true)
  for (const back of [false, true])
    f.at(back ? wide : 0, 0, back ? -panel.x - panel.deep : -panel.x, back ? 180 : 0, () =>
      mosaic(f, face, wide, back),
    )
  // Plinths, with earth on top between the pillars.
  for (const s of [0, 1]) {
    const x = s ? wide + (out - frame) / 2 : (frame - out) / 2
    f.use('stone', 0xd9d4c6)
    f.box(x, 0, -deep / 2, frame + out, plinth, deep + 0.08, 0.012)
    f.use('stone', 0x4a3f33)
    for (const [a, b] of slots)
      f.box(x, plinth - 0.02, -(a + b) / 2, frame + out - 0.08, 0.045, b - a, 0.01)
  }
}
function side(f: Form, x: number, s: 1 | -1, deep: number) {
  const { frame, plinth, slots, head, proud } = porch
  // Seen along the garden side: x runs from the east end inwards on one side and back on the other.
  const holes = slots.map(([a, b]): P[] => [
    [a, plinth],
    [b, plinth],
    [b, head - 0.17],
    [b - 0.08, head],
    [a + 0.08, head],
    [a, head - 0.17],
  ])
  const free = (u: number, y: number) =>
    y > plinth && y < head && slots.some(([a, b]) => u > a - 0.07 && u < b + 0.07)
  for (const out of [true, false]) {
    // The face that looks away from the way in, then the one that looks into it.
    const turn = s < 0 === out ? 90 : -90
    const at = (u: number) => (turn > 0 ? deep - u : u)
    f.at(x + (out ? s : -s) * (frame / 2), 0, turn > 0 ? -deep : 0, turn, () => {
      f.use('plaster', joint)
      f.slab(
        [
          [0, plinth - 0.05],
          [deep, plinth - 0.05],
          [deep, 4.1],
          [0, 4.1],
        ],
        -frame / 2,
        frame / 2 - (out ? proud : 0),
        holes.map((h) => h.map(([u, y]): P => [at(u), y])),
      )
      if (out) return ribs(f, at, deep)
      tiled(f, [0, plinth, deep, head], 0.004, 0.085, 0.61, (u, y) => free(at(u), y))
      tiled(f, [0, head, deep, 4.06], 0.004, 0.085, 0.5)
      // Narrow tiles beside the openings.
      for (const [a, b] of slots) {
        const [p, q] = [Math.min(at(a), at(b)), Math.max(at(a), at(b))]
        for (let y = plinth; y < head - 0.2; y += 0.36)
          for (const [l, r] of [
            [p - 0.07, p],
            [q, q + 0.07],
          ])
            tile(f, l, y + 0.003, r, Math.min(y + 0.357, head), 0.004)
      }
    })
  }
}
// The side towards the garden: three upright bands stand proud, and between them the openings go up
// into a sunk field of narrow tiles, three to a row (A46206S).
function ribs(f: Form, at: (u: number) => number, deep: number) {
  const { plinth, slots, head, proud } = porch
  const edges = [0, ...slots.flat(), deep]
  for (let i = 0; i < edges.length; i += 2) {
    const [l, r] = [at(edges[i]), at(edges[i + 1])].sort((a, b) => a - b)
    f.use('plaster', joint)
    f.slab(rect(l, plinth, r, 4.1), -proud, proud)
    const n = Math.round((r - l) / 0.09)
    for (let k = 0; k < n; k++)
      for (let j = 0; j < 4; j++) {
        const [a, b] = [l + ((r - l) * k) / n, l + ((r - l) * (k + 1)) / n]
        const [y0, y1] = [plinth + 0.72 * j, plinth + 0.72 * (j + 1)]
        f.use('tile', white, 0.97 + 0.04 * f.random())
        f.box((a + b) / 2, y0 + 0.002, 0.004, b - a - 0.007, y1 - y0 - 0.004, 0.012, 0.003)
      }
  }
  for (const [a, b] of slots) {
    const [l, r] = [at(a), at(b)].sort((p, q) => p - q)
    tiled(f, [l, head, r, 4.08], 0.004 - proud, (r - l) / 3, 0.35)
  }
}
// White stone with sunk squares, one above the other, on the west end (A46206S).
function coffered(f: Form, [l, b, r, t]: readonly number[]) {
  const m = (l + r) / 2
  f.use('tile', white, 0.97)
  f.box(m, b, -0.002, r - l, t - b, 0.004)
  const holes: P[][] = []
  for (let y = 1.62; y < t - 0.1; y += 0.307) holes.push(rect(m - 0.075, y - 0.235, m + 0.075, y))
  f.slab(rect(l, b, r, t), 0, 0.016, holes)
}
function sunkBand(f: Form, a: P, b: P) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  const [u, v] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
  const at = (t: number, o: number): P => [a[0] + u * t - v * o, a[1] + v * t + u * o]
  const plate = (l: number, r: number, h: number) => [at(l, -h), at(r, -h), at(r, h), at(l, h)]
  const n = Math.round(long / 0.31)
  const holes = Array.from({ length: n }, (_, i) => {
    const m = (long * (i + 0.5)) / n
    return plate(m - 0.115, m + 0.115, 0.06)
  })
  f.use('tile', white, 0.97)
  f.slab(plate(0, long, 0.1), -0.002, 0.004)
  f.slab(plate(0, long, 0.1), 0, 0.016, holes)
}
// Narrow tiles on one slope of the porch, between two distances from its east face.
function slope(f: Form, a: P, b: P, near: number, far: number) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n = Math.max(1, Math.round((far - near) / 0.085)),
    m = Math.round(long / 0.4)
  const [u, v] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
  const at = (t: number, z: number): [number, number, number] => [
    a[0] + u * t - v * 0.005,
    a[1] + v * t + u * 0.005,
    z,
  ]
  for (let i = 0; i < m; i++)
    for (let j = 0; j < n; j++) {
      const [t0, t1] = [(long * i) / m + 0.002, (long * (i + 1)) / m - 0.002]
      const z0 = -near - ((far - near) * (j + 1)) / n + 0.002,
        z1 = -near - ((far - near) * j) / n - 0.002
      f.use('tile', white, 0.93 + 0.1 * f.random())
      f.quad(at(t0, z1), at(t1, z1), at(t1, z0), at(t0, z0))
    }
}
function mark(f: Form, x: number, y: number, u: number, v: number) {
  const h = 0.027
  f.use('tile', dark)
  const at = (a: number, b: number): P => [x + u * a - v * b, y + v * a + u * b]
  f.slab([at(-h, -h), at(h, -h), at(h, h), at(-h, h)], 0, 0.019)
}
function band(f: Form, a: P, b: P, marks: number) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  const [u, v] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
  const at = (t: number, o: number): P => [a[0] + u * t - v * o, a[1] + v * t + u * o]
  for (let i = 0; i < 3; i++) {
    const [l, r] = [(long * i) / 3 + 0.003, (long * (i + 1)) / 3 - 0.003]
    f.use('tile', white, 0.95 + 0.07 * f.random())
    f.slab([at(l, -0.072), at(r, -0.072), at(r, 0.072), at(l, 0.072)], 0, 0.012)
  }
  for (let i = 0; i < marks; i++) mark(f, ...at((long * i) / 3, 0), u, v)
}
function mosaic(f: Form, face: P[], wide: number, back: boolean) {
  const { frame, inner, panel } = porch
  const [m, foot] = [wide / 2, panel.foot]
  // Frames that follow the arch, one inside the other.
  const shrink = (by: number): P[] => [
    [wide - frame - by, foot + by],
    [wide - frame - by, inner.eave - by * 0.4],
    [wide - inner.cut - by * 0.38, inner.top - by],
    [inner.cut + by * 0.38, inner.top - by],
    [frame + by, inner.eave - by * 0.4],
    [frame + by, foot + by],
  ]
  namePanel(f, face, shrink, m, foot, !back)
}

// Small square stones over a field, kept clear of its edge.
function tesserae(f: Form, field: P[], m: number, arms = false) {
  const size = 0.052
  const [y0, y1] = [field[0][1], field[2][1]]
  for (let y = y0 + size / 2; y < y1; y += size)
    for (let x = m - 1.4; x < m + 1.4; x += size) {
      if (
        ![-1, 1].every(
          (s) =>
            inside(field, x + (s * size) / 2, y - size / 2) &&
            inside(field, x + (s * size) / 2, y + size / 2),
        )
      )
        continue
      if (arms && onLion(x - m, y, 0.55 * size)) {
        finer(f, x, y, size, m)
        continue
      }
      f.use('tile', 0xd9d5c9, 0.9 + 0.16 * f.random())
      const h = size / 2 - 0.002
      f.quad([x - h, y - h, 0.004], [x + h, y - h, 0.004], [x + h, y + h, 0.004], [x - h, y + h, 0.004])
    }
}
// The lion of Luxembourg with its forked tail, as strokes of [x from the middle, height, half width].
// The legs, the lower paw and the loop of the tail are traced from plate XCIV of the report's volume on
// gardens. Head, raised paw and the end of the tail lie in shade there and follow the arms.
const lion: [number, number, number][][] = [
  [
    [0.03, 4.25, 0.05],
    [-0.02, 4.15, 0.075],
    [-0.03, 4.03, 0.065],
    [-0.01, 3.94, 0.05],
    [0.02, 3.87, 0.055],
  ],
  [
    [0.03, 4.26, 0.048],
    [-0.045, 4.245, 0.026],
  ],
  [
    [-0.02, 4.31, 0.013],
    [-0.03, 4.355, 0.009],
  ],
  [
    [0.01, 4.31, 0.013],
    [0.01, 4.365, 0.011],
  ],
  [
    [0.04, 4.31, 0.013],
    [0.05, 4.355, 0.009],
  ],
  [
    [-0.06, 4.14, 0.045],
    [-0.2, 4.17, 0.032],
    [-0.29, 4.24, 0.028],
    [-0.37, 4.27, 0.014],
  ],
  [
    [-0.29, 4.24, 0.024],
    [-0.39, 4.22, 0.012],
  ],
  [
    [-0.29, 4.24, 0.02],
    [-0.33, 4.31, 0.011],
  ],
  [
    [-0.07, 4.0, 0.04],
    [-0.21, 3.925, 0.026],
    [-0.3, 3.89, 0.026],
    [-0.37, 3.86, 0.013],
  ],
  [
    [-0.3, 3.89, 0.022],
    [-0.32, 3.94, 0.011],
  ],
  [
    [-0.3, 3.89, 0.022],
    [-0.31, 3.84, 0.011],
  ],
  [
    [-0.12, 3.96, 0.022],
    [-0.15, 3.885, 0.014],
    [-0.2, 3.85, 0.012],
  ],
  [
    [0, 3.86, 0.05],
    [-0.12, 3.75, 0.05],
    [-0.2, 3.71, 0.032],
    [-0.29, 3.68, 0.022],
    [-0.365, 3.7, 0.013],
  ],
  [
    [-0.29, 3.68, 0.022],
    [-0.365, 3.62, 0.012],
  ],
  [
    [-0.21, 3.7, 0.026],
    [-0.225, 3.61, 0.019],
    [-0.25, 3.53, 0.012],
  ],
  [
    [-0.24, 3.57, 0.014],
    [-0.35, 3.515, 0.013],
  ],
  [
    [-0.12, 3.73, 0.035],
    [-0.09, 3.66, 0.011],
  ],
  [
    [-0.2, 3.66, 0.016],
    [-0.145, 3.6, 0.024],
  ],
  [
    [0.04, 3.86, 0.05],
    [0.14, 3.75, 0.047],
    [0.23, 3.7, 0.036],
    [0.265, 3.6, 0.023],
    [0.225, 3.51, 0.023],
    [0.14, 3.52, 0.013],
  ],
  [
    [0.22, 3.72, 0.022],
    [0.32, 3.74, 0.011],
  ],
  [
    [0.2, 3.69, 0.03],
    [0.1, 3.66, 0.019],
    [0.03, 3.695, 0.013],
  ],
  [
    [0.1, 3.66, 0.018],
    [0.04, 3.615, 0.018],
    [0.075, 3.58, 0.013],
  ],
  [
    [0.05, 3.89, 0.018],
    [0.17, 3.875, 0.016],
    [0.26, 3.915, 0.018],
    [0.295, 3.99, 0.018],
    [0.27, 4.07, 0.018],
    [0.18, 4.11, 0.017],
    [0.13, 4.18, 0.016],
    [0.15, 4.26, 0.016],
    [0.23, 4.28, 0.018],
    [0.3, 4.23, 0.01],
  ],
  [
    [0.18, 4.11, 0.016],
    [0.24, 4.16, 0.016],
    [0.31, 4.16, 0.01],
  ],
  [
    [0.19, 3.96, 0.012],
    [0.13, 3.99, 0.015],
    [0.1, 4.04, 0.01],
  ],
]
const onLion = (x: number, y: number, near = 0) =>
  lion.some((stroke) =>
    stroke.slice(1).some(([c, d, q], i) => {
      const [a, b, p] = stroke[i]
      const [u, v] = [c - a, d - b]
      const t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v)))
      return Math.hypot(x - a - t * u, y - b - t * v) < p + (q - p) * t + near
    }),
  )
// Where the lion runs the stones are a quarter as wide. Dull red after the arms.
function finer(f: Form, x: number, y: number, size: number, m: number) {
  const n = 4,
    part = size / n
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const [a, b] = [x - size / 2 + (i + 0.5) * part, y - size / 2 + (j + 0.5) * part]
      f.use('tile', onLion(a - m, b) ? 0x96392f : 0xd9d5c9, 0.9 + 0.16 * f.random())
      const h = part / 2 - 0.0006
      f.quad([a - h, b - h, 0.004], [a + h, b - h, 0.004], [a + h, b + h, 0.004], [a - h, b + h, 0.004])
    }
}
// The panel has a putty-coloured frame with a chequer of blue and white in it, and the name in blue on
// white. A46206S and A46207S show the side of the garden, plate XCIV the side of the avenue.
function namePanel(
  f: Form,
  face: P[],
  shrink: (by: number) => P[],
  m: number,
  foot: number,
  arms: boolean,
) {
  // The frame has no lower side.
  const open = (by: number) => shrink(by).map(([x, y], i): P => [x, i % 5 ? y : foot])
  const [a, b, c] = [0.21, 0.33, 0.47]
  f.use('tile', putty)
  f.slab(face, 0, 0.03, [open(a)])
  f.slab(open(b), 0, 0.03, [open(c)])
  const [outer, inner] = [open(a), open(b)]
  const size = 0.041
  for (let j = 0; j < 44; j++)
    for (let i = -34; i < 34; i++) {
      const [x, y] = [m + (i + 0.5) * size, foot + (j + 0.5) * size]
      if (!inside(outer, x, y) || inside(inner, x, y)) continue
      f.use('tile', (i + j) % 2 ? blue : white, 0.94 + 0.1 * f.random())
      const h = size / 2 - 0.001
      f.quad([x - h, y - h, 0.026], [x + h, y - h, 0.026], [x + h, y + h, 0.026], [x - h, y + h, 0.026])
    }
  // One dark square on each slope of the frame.
  for (const s of [-1, 1]) f.at(m + s * 1.03, 4.53, 0.018, 0, () => mark(f, 0, 0, 1, 0))
  tesserae(f, open(c), m, arms)
  const cut = { s: 0.026, t: 0.022 }
  f.use('tile', blue)
  raised(f, setLine('ROSERAIE', m - 0.76, m + 0.76, foot + 0.26, 0.15, cut, 0.35), 0.004, 0.012)
  raised(f, setLine('LUXEMBOURGEOISE', m - 0.88, m + 0.88, foot + 0.06, 0.14, cut, 0.3), 0.004, 0.012)
}

function lowWall(f: Form, long: number) {
  const { top, thick, tiles, pitch } = wall
  const [low, high] = tiles
  f.use('stone', 0xd3cdbf)
  f.box(long / 2, 0, 0, long, low, thick + 0.03, 0.01)
  f.use('plaster', 0x9b968a)
  f.box(long / 2, low, 0, long, high - low, thick - 0.03)
  f.use('stone', white)
  f.box(long / 2, high, 0, long, top - high, thick + 0.02, 0.012)
  const n = Math.max(1, Math.round(long / pitch)),
    w = long / n
  const row = (high - low) / 2
  for (const turn of [0, 180])
    f.at(turn ? long : 0, 0, 0, turn, () => {
      for (let i = 0; i < n; i++)
        for (const j of [0, 1])
          tile(
            f,
            i * w + 0.006,
            low + j * row + 0.006,
            (i + 1) * w - 0.006,
            low + (j + 1) * row - 0.006,
            thick / 2 - 0.012,
          )
    })
}
function post(f: Form, x: number, z: number) {
  f.use('stone', 0xd9d4c6)
  f.box(x, 0, z, 0.34, 0.92, 0.34, 0.012)
  f.box(x, 0.92, z, 0.4, 0.06, 0.4, 0.014)
}
// Plain garden benches, only known from the plan.
function bench(f: Form) {
  f.use('wood', 0xb9b3a2)
  for (const z of [-0.14, 0, 0.14]) f.box(0, 0.42, z, 1.6, 0.035, 0.12, 0.006)
  for (const y of [0.6, 0.76]) f.box(0, y, -0.25, 1.6, 0.1, 0.03, 0.006)
  for (const x of [-0.65, 0.65]) {
    f.box(x, 0, 0.14, 0.05, 0.42, 0.05, 0.005)
    f.box(x, 0, -0.24, 0.05, 0.86, 0.05, 0.005)
    f.box(x, 0.36, -0.04, 0.045, 0.06, 0.4, 0.005)
  }
}

// Every wall, as lengths moved into the garden by `by`, away from the ways in.
function rows(by: number) {
  return walls.flatMap((line) =>
    line.slice(1).map((b, i) => {
      const a = line[i]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      const [u, v] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
      const at = (t: number): P => [a[0] + u * t + v * by, a[1] + v * t - u * by]
      return { from: at(0.1), to: at(long - 0.1), long: long - 0.2, at }
    }),
  )
}
const inward = 0.34
// The grass rises from the path to the roses, a good hand high (A46206S).
const bank = (x: number, z: number) => {
  let d = Infinity
  for (const line of walls)
    for (let i = 1; i < line.length; i++) {
      const [[a, b], [c, e]] = [line[i - 1], line[i]]
      const [u, v] = [c - a, e - b]
      const t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)))
      d = Math.min(d, Math.hypot(x - a - u * t, z - b - v * t))
    }
  const t = Math.max(0, Math.min(1, (1.25 - d) / 0.7))
  return 0.02 + 0.26 * t * t * (3 - 2 * t)
}
// Roses of every colour a border had in 1925. The photographs only show pale ones and darker ones.
const blooms = [0xf0e8da, 0xe7b8b4, 0xd98f92, 0xf3e3c0, 0xb5474c, 0xecd0cc]
const wave = (n: number) => {
  const v = Math.sin(n * 91.7) * 43758.5453
  return v - Math.floor(v)
}
export function roseraieGarden() {
  // A46206S shows four layers from the path: grass, a low pale edge of roses, a thick dark row as
  // high as the wall again, and ragged rose trees close together over it. Only a few were in flower.
  for (const { from, to, long, at } of rows(inward)) {
    thicket('leafyRose', from, to, Math.round(long * 14), {
      y: 0.26,
      depth: 0.5,
      size: 0.9,
      uneven: 0.18,
      colours: blooms,
    })
    thicket('caneRose', from, to, Math.round(long * 2), {
      y: 0.26,
      depth: 0.5,
      size: 0.8,
      uneven: 0.2,
      colours: blooms,
    })
    const n = Math.round(long * 0.8)
    grow(
      'tiedRose',
      Array.from({ length: n }, (_, i) => {
        const [x, z] = at((long * (i + 0.3 + 0.4 * wave(i + long))) / n)
        return {
          x,
          y: 0.26,
          z,
          size: 1.2,
          height: 1.25 + 0.3 * wave(i * 3 + long),
          turn: 6.3 * wave(i + 2),
          colour: blooms[(i * 5) % blooms.length],
        }
      }),
    )
  }
  const heads: [number, number][] = []
  for (const { long, at } of rows(0.5))
    for (let t = 0.3; t < long - 0.2; t += 0.45 + 0.4 * wave(t + long)) heads.push(at(t))
  // The low edge: broader and paler than the row behind it.
  for (const { from, to, long } of rows(0.72))
    thicket('leafyRose', from, to, Math.round(long * 9), {
      y: 0.22,
      depth: 0.24,
      size: 0.42,
      uneven: 0.25,
      colours: blooms,
    })
  // The bed: standard roses in loose rows, over low ones that close the ground.
  const low: [number, number][] = []
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 7; j++) {
      const x = -3.3 + 0.8 * i + 0.35 * (wave(i * 7 + j) - 0.5),
        z = -2.4 + 0.79 * j + 0.35 * (wave(i + j * 13) - 0.5)
      // None stands near the northern edge, where A46206S looks across.
      if ((i + j) % 2 && j > 1) heads.push([x, z])
      low.push([x + 0.2, z - 0.18], [x - 0.2, z + 0.2])
    }
  grow(
    'standardRose',
    heads.map(([x, z], i) => ({
      x,
      y: bank(x, z) - 0.02,
      z,
      size: 0.88 + 0.3 * wave(i),
      height: 1.05 + 0.45 * wave(i + 40),
      turn: 6.3 * wave(i + 9),
      colour: blooms[[0, 1, 5, 3, 2, 0, 5][i % 7]],
    })),
  )
  soil(
    heads.map(([x, z]) => ({ x, z })),
    0.32,
  )
  grow(
    'caneRose',
    low.flatMap(([x, z], i) =>
      [0, 1, 2].map((k) => ({
        x: x + 0.2 * Math.cos(2.1 * k + i),
        y: 0,
        z: z + 0.2 * Math.sin(2.1 * k + i),
        size: 1.15 + 0.4 * wave(i + k),
        height: 0.4 + 0.22 * wave(i * 3 + k),
        turn: 6.3 * wave(i + 5 * k),
        colour: blooms[(i + 2) % blooms.length],
      })),
    ),
  )
  lawns.forEach((line, i) => grassPlot('roseraie ' + i, line, bank, { fine: 0.35 }))
  grassPlot('roseraie bed', bed, () => 0.02)
  // Plants on the plinths of the porch, hanging into the way.
  const { slots, plinth, half, frame } = porch
  grow(
    'ivyGeranium',
    [-1, 1].flatMap((s) =>
      slots.flatMap(([a, b], i) =>
        Array.from({ length: 7 }, (_, k) => {
          const over = wave(3 * k + i + s)
          return {
            x: porch.x[1] - a - ((b - a) * (k + 0.5)) / 7,
            y: plinth + 0.02,
            z: porch.z + s * (half - frame + 0.03 + 0.12 * wave(k + 7 * i)),
            size: 0.95 + 0.4 * wave(k + 5 * i),
            turn: 6.3 * wave(k + 11 * i + s),
            tilt: new Vector3(
              0.3 * (wave(k + 4) - 0.5),
              1 - 0.75 * over,
              -s * (0.35 + 0.8 * over),
            ).normalize(),
            colour: [0xc9564f, 0xe7b8b4, 0xe9d9d2][k % 3],
          }
        }),
      ),
    ),
  )
}
