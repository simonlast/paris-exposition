// Fourrures Weil, plot 5. Bakes src/places/bridge/shops/weil.bin from the 1925 plate. Metres in
// the shop's own frame: x to the right, y up from the deck and z towards the
// street, with 0 at the jamb faces. Positions come from the plate rectified
// through the fitted camera. See research/storefronts.md.
// Usage: node tools/storefront/weil.mjs <panels.json from weil_prints.py>
import { readFileSync } from 'node:fs'
import { V } from './cloth.mjs'
import { stuffs } from './drape.mjs'
import { hung } from './tailor.mjs'
import { blend, capsule, egg, mesh } from './figure.mjs'
import { pose, on, stock } from './parts.mjs'
import { bow, stage } from '../../src/places/bridge/shops/weilPlan.ts'

const { parts, part, grid, box, tube, emit, bake } = stock(new URL('./weil.json', import.meta.url))
const panels = JSON.parse(readFileSync(process.argv[2]))

// Joinery. A profile is a list of strips, each strip a smooth run of
// [offset, depth], so that the quirk between two reeds stays sharp.
const reed = (a, b, z, rise) =>
  Array.from({ length: 6 }, (_, i) => {
    const t = (Math.PI * i) / 5
    return [(a + b) / 2 - ((b - a) / 2) * Math.cos(t), z + rise * Math.sin(t)]
  })
const reeds = (n, a, b, z, rise) =>
  Array.from({ length: n }, (_, i) => reed(a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, z, rise))
const flat = (a, b, z, e = z) => [
  [a, z],
  [b, e],
]
let board = 0
// One length of moulding between two mitres. The ends may slide with offset.
function length(profile, from, to, { region = 'wood', finish = 'wood', tint = 1, wide = 0.3 } = {}) {
  board += 0.377
  for (const strip of profile) {
    const o = part(finish, region, { tint })
    const [a, b] = [from(strip[0][0]), to(strip[0][0])],
      run = Math.hypot(a[0] - b[0], a[1] - b[1])
    const n = Math.max(1, Math.round(run / 0.75))
    // Whole lengths of grain, turned at the board's end, keep the sheet joined.
    grid(
      o,
      strip.length - 1,
      n,
      (u, v) => {
        const [off, z] = strip[Math.round(u * (strip.length - 1))]
        const p = from(off),
          q = to(off)
        return [p[0] + (q[0] - p[0]) * v, p[1] + (q[1] - p[1]) * v, z]
      },
      (u, v) => {
        const i = Math.round(u * (strip.length - 1))
        return [
          0.1 + ((board + strip[i][0] / wide) % 0.7),
          n === 1 ? 0.5 * (board % 1) + v * Math.min(0.5, run / 1.3) : v * n,
        ]
      },
    )
    o.done()
  }
}
// A rectangular frame, mitred at its corners. Offsets grow inwards.
function framed(x0, y0, x1, y1, profile, opts) {
  const c = (sx, sy) => (o) => [sx < 0 ? x0 + o : x1 - o, sy < 0 ? y0 + o : y1 - o]
  length(profile, c(-1, 1), c(-1, -1), opts)
  length(profile, c(1, 1), c(-1, 1), opts)
  length(profile, c(1, -1), c(1, 1), opts)
  length(profile, c(-1, -1), c(1, -1), opts)
}
const across = (x0, x1, profile, opts) =>
  length(
    profile,
    (o) => [x0, o],
    (o) => [x1, o],
    opts,
  )
const upright = (y0, y1, profile, opts) =>
  length(
    profile,
    (o) => [o, y1],
    (o) => [o, y0],
    opts,
  )
const slab = (x, y, z, w, h, d, region = 'wood', finish = 'wood', tint = 1, bevel = 0.002) =>
  box(pose(x, y, z), w, h, d, region, region, bevel, finish, tint)

// The name board. Fine reeds run round the letters and each carved plaque,
// and four more carry the whole length above the windows.
{
  slab(0, 2.47, -0.066, 3.02, 0.605, 0.168, 'wood', 'wood', 0.8)
  across(-1.515, 1.515, reeds(4, 2.474, 2.592, 0.032, 0.022))
  across(-1.515, 1.515, reeds(3, 3.006, 3.072, 0.032, 0.019))
  // Field of the name, then a shadow line, then the letters.
  slab(0.004, 2.59, 0.025, 1.95, 0.42, 0.01, 'ink', 'gloss')
  framed(-0.975, 2.59, 0.983, 3.008, [
    ...reeds(1, 0.0, 0.022, 0.033, 0.017),
    flat(0.022, 0.024, 0.034, 0.03),
  ])
  for (const s of [-1, 1]) {
    // Paired reeds between name and plaque run past the frames at both ends.
    const c = s * 1.0225
    upright(2.548, 3.046, reeds(2, c - 0.021, c + 0.021, 0.036, 0.024))
    upright(2.59, 3.008, reeds(1, c + s * 0.031 - 0.0095, c + s * 0.031 + 0.0095, 0.034, 0.015))
    upright(2.59, 3.008, reeds(1, c - s * 0.031 - 0.0095, c - s * 0.031 + 0.0095, 0.034, 0.015))
    const [a, b] = s < 0 ? [-1.473, -1.063] : [1.063, 1.473]
    framed(a, 2.592, b, 3.006, [...reeds(2, 0, 0.022, 0.034, 0.014), flat(0.022, 0.036, 0.046, 0.026)])
    slab((a + b) / 2, 2.62, 0.012, b - a - 0.06, 0.36, 0.022, 'wood', 'wood', 0.8)
    upright(2.548, 3.046, reeds(2, s * 1.494 - 0.02, s * 1.494 + 0.02, 0.034, 0.02))
    slab(s * 1.516, 2.474, -0.03, 0.004, 0.6, 0.13, 'wood', 'wood', 0.7)
    plaque(s < 0 ? 'L' : 'R', pose(s * 1.268, 2.8, 0.0385), 1)
  }
}
function plaque(k, frame, scale) {
  const g = panels[k]
  const o = part('wood', 'panel-' + k, { frame, tint: 1.12 })
  const ids = []
  for (let i = 0; i < g.p.length / 3; i++)
    ids.push(
      o.v(g.p[3 * i] * scale, g.p[3 * i + 1] * scale, g.p[3 * i + 2], g.uv[2 * i], g.uv[2 * i + 1]),
    )
  for (let i = 0; i < g.index.length; i += 3)
    o.f(ids[g.index[i]], ids[g.index[i + 1]], ids[g.index[i + 2]])
  o.done()
}

// WEIL. Each stroke is three mouldings, a thin raised reed on both edges
// and a broad band between, mitred where the strokes meet.
{
  const w = 0.041,
    z = 0.029
  const stroke = [
    flat(-w, -w, z, z + 0.026),
    reed(-w, -w + 0.017, z + 0.026, 0.01),
    flat(-w + 0.017, -w + 0.02, z + 0.02, z + 0.013),
    [
      [-w + 0.02, z + 0.013],
      [-w + 0.023, z + 0.026],
      [w - 0.023, z + 0.026],
      [w - 0.02, z + 0.013],
    ].map((q) => q),
    flat(w - 0.02, w - 0.017, z + 0.013, z + 0.02),
    reed(w - 0.017, w, z + 0.026, 0.01),
    flat(w, w, z + 0.026, z),
  ]
  // The band's arrises are sharp, so its three faces are cut apart.
  const band = stroke.splice(3, 1)[0]
  stroke.push([band[0], band[1]], [band[1], band[2]], [band[2], band[3]])
  const [y0, y1] = [2.604, 2.972],
    tint = 1.1
  const cap = (x, y, horizontal, out) => {
    // Sawn ends of the reeds.
    const o = part('wood', 'wood', { tint: 0.95 })
    grid(
      o,
      1,
      1,
      (u, v) => {
        const s = (u - 0.5) * 2 * w * out,
          d = z + 0.027 * (1 - v)
        return horizontal ? [x, y - s, d] : [x + s, y, d]
      },
      (u, v) => [0.2 + u * 0.2, 0.3 + v * 0.04],
    )
    o.done()
  }
  const line = (from, to) => length(stroke, from, to, { tint })
  // E and L, offsets measured from the centre of each stroke, right to left
  // of its direction so that the strips face the street.
  function corner(x, top) {
    const bend = (y, s) => (o) => [x + o, y + s * o]
    line(top ? bend(y1 - w, -1) : (o) => [x + o, y1], bend(y0 + w, 1))
    if (!top) cap(x, y1, false, 1)
  }
  const arm = (x0, x1, y, mitre) => {
    line(
      (o) => [x0 + (mitre ? mitre * o : w), y + o],
      (o) => [x1, y + o],
    )
    cap(x1, y, true, 1)
  }
  const e = -0.224
  corner(e, true)
  arm(e, 0.092, y1 - w, -1)
  arm(e, 0.112, y0 + w, 1)
  arm(e, -0.106, 2.8, 0)
  line(
    (o) => [0.26 + o, y1],
    (o) => [0.26 + o, y0],
  )
  cap(0.26, y1, false, 1)
  const l = 0.434
  corner(l, false)
  arm(l, 0.79, y0 + w, 1)
  // W. Slanting strokes stop on the level lines and meet on vertical mitres.
  const feet = [-0.664, -0.497],
    top = -0.5805,
    k = 1.06
  const slant = (xa, xb, meet, cutLow, cutHigh) => {
    const run = (xb - xa) / (y1 - y0)
    const at = (o, y) => xa + run * (y - y0) + o * k
    const low = (o) => {
      let y = y0
      if (cutLow && (at(o, y0) - cutLow[0]) * cutLow[1] > 0) y = y0 + (cutLow[0] - at(o, y0)) / run
      return [at(o, y), y]
    }
    const high = (o) => {
      let y = y1
      if (cutHigh && (at(o, y1) - cutHigh[0]) * cutHigh[1] > 0) y = y1 + (cutHigh[0] - at(o, y1)) / run
      return [at(o, y), y]
    }
    line(high, low)
  }
  slant(feet[0], -0.79, 0, [feet[0], 1], null)
  slant(feet[0], top, 0, [feet[0], -1], [top, 1])
  slant(feet[1], top, 0, [feet[1], 1], [top, -1])
  slant(feet[1], -0.386, 0, [feet[1], -1], null)
  cap(-0.79, y1, false, 1.06)
  cap(-0.386, y1, false, 1.06)
}

// Flat jambs with a fine bead beside the glass, standing on black plinths.
for (const s of [-1, 1]) {
  const m = s * 1.418
  slab(m, 0.375, -0.09, 0.155, 2.1, 0.18)
  for (const i of [0, 1])
    upright(
      0.375,
      2.47,
      reeds(
        1,
        m - s * (0.0785 + 0.011 * i) - 0.0055,
        m - s * (0.0785 + 0.011 * i) + 0.0055,
        -0.012 - 0.01 * i,
        0.007,
      ),
    )
  slab(m, 0.12, -0.09, 0.168, 0.262, 0.194, 'ink', 'gloss')
  // The inner stiles turn back to the door.
  const q = s * 0.482
  slab(q, 0.375, -0.86, 0.108, 2.1, 0.12)
  for (const i of [0, 1])
    upright(
      0.46,
      2.37,
      reeds(
        1,
        q + s * (0.06 + 0.011 * i) - 0.0055,
        q + s * (0.06 + 0.011 * i) + 0.0055,
        -0.812 - 0.01 * i,
        0.007,
      ),
    )
  slab(q, 0.12, -0.86, 0.116, 0.262, 0.13, 'ink', 'gloss')
  slab(s * 0.446, 0.12, -0.945, 0.036, 2.35, 0.09)
}
slab(0, 2.352, -0.86, 0.86, 0.12, 0.12)

// Bowed sill, toe and head, cut to the curve of the glass.
function curved(s, profile, { region = 'wood', finish = 'wood', tint = 1 } = {}) {
  for (const strip of profile) {
    const o = part(finish, region, { tint })
    const n = 24
    grid(
      o,
      n,
      strip.length - 1,
      (u, v) => {
        const [out, y] = strip[Math.round(v * (strip.length - 1))]
        const [x, z, nx, nz] = bow(s, s > 0 ? u : 1 - u)
        return [x + nx * out, y, z + nz * out]
      },
      (u, v) => [0.2 + v * 0.25, u],
    )
    o.done()
  }
}
const roll = (y0, y1, out, rise) =>
  reed(0, 1, 0, 1).map(([t, h]) => [out + rise * h, y1 + (y0 - y1) * t])
for (const s of [-1, 1]) {
  curved(s, [
    roll(0.452, 0.47, 0.014, 0.01),
    [
      [-0.03, 0.4705],
      [0.016, 0.4705],
    ],
    [
      [0.018, 0.452],
      [0.018, 0.344],
    ],
    [
      [0.018, 0.344],
      [0.004, 0.338],
    ],
  ])
  curved(
    s,
    [
      [
        [0.004, 0.34],
        [0.004, 0.12],
      ],
    ],
    { region: 'ink', finish: 'gloss' },
  )
  curved(s, [
    roll(2.4, 2.422, 0.012, 0.012),
    roll(2.378, 2.4, 0.006, 0.012),
    roll(2.357, 2.378, 0, 0.01),
    [
      [0.012, 2.474],
      [0.012, 2.422],
    ],
  ])
}

// The door. Dark matched veneers divided by fine joints, with the three
// plaques one above another, a bright lever and its lock.
{
  const z = -0.93
  const cols = [-0.428, -0.19, 0.19, 0.428],
    rows = [0.14, 0.46, 0.95, 1.12, 1.53, 1.7, 2.12, 2.352]
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 7; j++) {
      const o = part('gloss', 'ebony', { tint: 0.92 + (0.16 * ((i * 5 + j * 3) % 4)) / 3 })
      const [x0, x1, y0, y1] = [
        cols[i] + 0.0014,
        cols[i + 1] - 0.0014,
        rows[j] + 0.0014,
        rows[j + 1] - 0.0014,
      ]
      const turn = (i + j) % 2
      grid(
        o,
        1,
        1,
        (u, v) => [x0 + (x1 - x0) * u, y1 + (y0 - y1) * v, z],
        (u, v) => {
          const a = [((x1 - x0) * u) / 0.62 + 0.1 * j, ((y1 - y0) * v) / 1.3 + 0.13 * i]
          return turn ? a : [a[1] * 1.6, a[0] * 0.6 + 0.2]
        },
      )
      o.done()
    }
  slab(0, 0.13, z - 0.03, 0.87, 2.24, 0.05, 'ink', 'gloss')
  for (const [k, y] of [
    ['d1', 1.914],
    ['d2', 1.34],
    ['d3', 0.77],
  ]) {
    const g = panels[k],
      scale = 0.335 / g.width
    slab(0, y - (g.height * scale) / 2, z + 0.008, 0.335, g.height * scale, 0.018, 'wood', 'wood', 0.9)
    plaque(k, pose(0, y, z + 0.032), scale)
    // Its sawn edge.
    const h = g.height * scale
    framed(-0.1675, y - h / 2, 0.1675, y + h / 2, [flat(0, 0, z, z + 0.032)], { tint: 0.9 })
  }
  tube([V(-0.345, 1.31, z), V(-0.345, 1.31, z + 0.048)], 0.008, 'opal', { finish: 'gloss', sides: 10 })
  tube(
    [V(-0.352, 1.31, z + 0.046), V(-0.3, 1.313, z + 0.05), V(-0.235, 1.306, z + 0.046)],
    (t) => 0.0085 - 0.003 * t,
    'opal',
    { finish: 'gloss', sides: 10 },
  )
  slab(-0.345, 1.215, z + 0.003, 0.03, 0.045, 0.006, 'bronze', 'gloss')
}

// Iron signs on brackets, one at each end: a five-sided plate, seen nearly
// edge-on in the plate, with a small lantern hung below it.
for (const s of [-1, 1]) {
  const x = s * 1.517
  const face = [
    [0.8, 3.06],
    [1.1, 2.868],
    [0.945, 2.655],
    [0.655, 2.655],
    [0.5, 2.868],
  ]
  const bar = (a, b, r = 0.0095) =>
    tube([V(x, a[1], a[0]), V(x, b[1], b[0])], r, 'ink', { finish: 'gloss', sides: 4 })
  face.forEach((p, i) => bar(p, face[(i + 1) % 5], 0.0125))
  bar([0.05, 3.052], [0.8, 3.06], 0.0115)
  bar([0.05, 2.522], [0.61, 3.045], 0.0115)
  for (const y of [3.05, 2.522]) {
    const o = pose(x, y, 0.04, 0, 0, Math.PI / 4)
    box(on(o, 0, -0.036, 0), 0.072, 0.072, 0.03, 'ink', undefined, 0.004, 'gloss')
  }
  for (const side of [-1, 1]) {
    const o = part('gloss', 'sign')
    const c = [0.8, 2.86]
    const at = ([z, y]) =>
      o.v(x + side * 0.004, y, z, 0.5 + ((side > 0 ? -1 : 1) * (z - 0.8)) / 0.6, (3.06 - y) / 0.42)
    const m = at(c),
      ring = face.map(at)
    ring.forEach((a, i) => (side < 0 ? o.f(m, ring[(i + 1) % 5], a) : o.f(m, a, ring[(i + 1) % 5])))
    o.done()
  }
  // Lantern: an opal rim over a dark metal pyramid.
  const l = pose(x, 0, 0.8)
  box(on(l, 0, 2.628, 0), 0.262, 0.012, 0.29, 'opal', undefined, 0.003, 'gloss', 1.1)
  const o = part('gloss', 'ink')
  const top = [
    [-0.136, -0.15],
    [0.136, -0.15],
    [0.136, 0.15],
    [-0.136, 0.15],
  ]
  top.forEach((a, i) => {
    const b = top[(i + 1) % 4],
      nudge = i * 0.0002
    o.f(
      o.v(x + a[0], 2.628 + nudge, 0.8 + a[1], 0, 0),
      o.v(x + b[0], 2.628 + nudge, 0.8 + b[1], 1, 0),
      o.v(x, 2.462 + nudge, 0.8, 0.5, 1),
    )
    // Riveted straps cover the four seams.
    tube([V(x + a[0], 2.628, 0.8 + a[1]), V(x, 2.462, 0.8)], 0.005, 'ink', { finish: 'gloss', sides: 4 })
  })
  o.done()
}

// Inside the windows. Velvet hangs in deep, uneven folds behind the figures.
for (const s of [-1, 1]) {
  const o = part('cloth', 'velvet')
  // From the outer lining, along the back and forward to the inner stile.
  const path = [
    V(s * 1.31, 0, -0.1),
    V(s * 1.31, 0, -0.95),
    V(s * 1.2, 0, -1.16),
    V(s * 0.72, 0, -1.2),
    V(s * 0.57, 0, -1.1),
    V(s * 0.565, 0, -0.86),
  ]
  if (s > 0) path.reverse()
  const cum = [0]
  path.slice(1).forEach((p, i) => cum.push(cum[i] + p.distanceTo(path[i])))
  const total = cum.at(-1)
  grid(
    o,
    240,
    8,
    (u, v) => {
      const d = u * total
      let i = 0
      while (i < path.length - 2 && cum[i + 1] < d) i++
      const t = (d - cum[i]) / (cum[i + 1] - cum[i]),
        a = path[i],
        b = path[i + 1]
      const n = V(b.z - a.z, 0, a.x - b.x).normalize()
      const phase = u * 118 + 1.5 * Math.sin(u * 23 + s) + 0.7 * Math.sin(u * 57)
      const open = 0.017 + 0.011 * v + 0.006 * Math.sin(u * 31)
      const f = open * (Math.sin(phase) + 0.28 * Math.sin(2 * phase + 1.2 + 0.8 * v))
      return [
        a.x + (b.x - a.x) * t + n.x * f,
        2.45 - (2.45 - stage) * v,
        a.z + (b.z - a.z) * t + n.z * f,
      ]
    },
    (u, v) => [u * 40, v * 8],
  )
  o.done()
}

// A skin with its lining: heavy and slow to bend, so it falls in few, round folds.
const skin = { weight: 0.7, bend: 6e-5, shear: 60, thick: 0.002, grip: 0.6 }
const under = (list) => (x, y, z) => {
  const p = V(x, y, z)
  return Math.min(...list.map((f) => f(p)))
}
// Hair stands off a hide in shells: the same strands, thinner at each step.
function shells(
  sim,
  kind,
  { n = 6, pile = 0.012, su, sv, droop = 0.35, tint = 1, comb = V(0, -1, 0), turned = true },
) {
  const { p, nx, ny, id, closed } = sim
  const normal = p.map(() => V(0, 0, 0)),
    a = V(0, 0, 0),
    b = V(0, 0, 0)
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const q = [id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i + 1, j)]
      a.subVectors(p[q[2]], p[q[0]])
      b.subVectors(p[q[3]], p[q[1]])
      const c = a.clone().cross(b)
      for (const k of q) normal[k].add(c)
    }
  // Rings run clockwise from above unless told otherwise.
  normal.forEach((v) => v.normalize().multiplyScalar(turned ? -1 : 1))
  // The strands hide the facets, so every second point is enough.
  const [mx, my] = [nx / 2, ny / 2]
  for (let k = 0; k < n; k++) {
    const h = k / (n - 1)
    const o = part('fur', kind + k, { tint: tint * (0.5 + 0.62 * h), fill: 0.55 })
    grid(
      o,
      mx,
      my,
      (u, v) => {
        const round = Math.round((turned ? 1 - u : u) * nx)
        const i = id(closed && round === nx ? 0 : round, Math.round(v * ny))
        const q = p[i]
          .clone()
          .addScaledVector(normal[i], pile * h)
          .addScaledVector(comb, pile * droop * h * h)
        // Hair that meets the glass or the outer lining lies flat against it.
        const x = Math.min(Math.abs(q.x), 1.33),
          along = 1 - (2 / Math.PI) * Math.asin(Math.max(0, Math.min(1, (1.336 - x) / 0.8)))
        return [
          Math.sign(q.x) * x,
          Math.max(q.y, stage + 0.001),
          Math.min(q.z, bow(1, along)[1] - 0.008),
        ]
      },
      (u, v) => [u * su, v * sv],
    )
    o.done()
  }
}
const lay = (p, nx, ny, closed = false) => ({
  p,
  nx,
  ny,
  closed,
  id: (i, j) => j * (closed ? nx : nx + 1) + (closed ? i % nx : i),
})
function ring(nx, ny, at) {
  const p = []
  for (let j = 0; j <= ny; j++) for (let i = 0; i < nx; i++) p.push(at((2 * Math.PI * i) / nx, j / ny))
  return lay(p, nx, ny, true)
}
function wax(solid, low, high, region, { frame, cell = 0.0042, finish = 'wax', tint = 1 } = {}) {
  const g = mesh(solid, low, high, cell * 1.4),
    o = part(finish, region, { frame, tint })
  const ids = g.p.map((p) => o.v(p.x, p.y, p.z, p.x * 7 + p.z * 5, p.y * 6))
  for (let i = 0; i < g.index.length; i += 3)
    o.f(ids[g.index[i]], ids[g.index[i + 1]], ids[g.index[i + 2]])
  o.done()
}
// Small display figures by Siégel & Stockmann, about 75 cm tall. Their heads
// are smooth wax with a bob, and they stand on narrow court shoes.
function mannequin(frame, { height, stance, turn = 0, arm }) {
  const k = height / 0.75
  const P = (x, y, z) => V(x * k, y * k, z * k)
  // Head, neck and shoulders face +z.
  const hy = 0.672,
    tilt = turn
  const head = on(frame, 0, 0, 0, 0, tilt)
  const eyes = [-1, 1].map((s) => egg(P(s * 0.0155, hy + 0.004, 0.0405), P(0.0082, 0.0062, 0.0062)))
  const face = blend(
    0.014 * k,
    egg(P(0, hy + 0.01, -0.004), P(0.041, 0.052, 0.048)),
    egg(P(0, hy - 0.022, 0.012), P(0.029, 0.034, 0.033)),
    egg(P(0, hy - 0.046, 0.024), P(0.012, 0.011, 0.012)),
    capsule(P(0, hy + 0.006, 0.041), P(0, hy - 0.009, 0.0515), 0.0034 * k, 0.0052 * k),
    capsule(P(-0.007, hy - 0.0245, 0.0415), P(0.007, hy - 0.0245, 0.0415), 0.0036 * k),
    capsule(P(0, hy - 0.03, 0), P(0, hy - 0.115, -0.008), 0.0175 * k, 0.021 * k),
    egg(P(0, hy - 0.15, -0.008), P(0.085, 0.036, 0.045)),
  )
  const carved = (p) => Math.max(face(p), -Math.min(...eyes.map((e) => e(p))) - 0.0022 * k)
  wax(carved, P(-0.1, hy - 0.2, -0.07), P(0.1, hy + 0.07, 0.075), 'wax', {
    frame: head,
    cell: 0.0036 * k,
    tint: 1.1,
  })
  const bob = blend(
    0.012 * k,
    egg(P(0, hy + 0.016, -0.012), P(0.047, 0.055, 0.05)),
    egg(P(-0.034, hy - 0.012, 0.002), P(0.014, 0.032, 0.026)),
    egg(P(0.034, hy - 0.012, 0.002), P(0.014, 0.032, 0.026)),
  )
  for (const s of [-1, 1]) {
    // Painted lashes and a fine plucked brow.
    const paint = (pts, r, region) =>
      tube(
        pts.map((q) => P(...q)),
        (t) => r * k * (0.35 + Math.sin(Math.PI * t)),
        region,
        { frame: head, finish: 'wax', sides: 5 },
      )
    paint(
      [
        [s * 0.0075, hy + 0.0045, 0.0438],
        [s * 0.0155, hy + 0.0078, 0.0428],
        [s * 0.0235, hy + 0.0045, 0.0375],
      ],
      0.0014,
      'ink',
    )
    paint(
      [
        [s * 0.0075, hy + 0.0145, 0.0445],
        [s * 0.016, hy + 0.0175, 0.0418],
        [s * 0.026, hy + 0.0145, 0.0345],
      ],
      0.0009,
      'hair',
    )
    wax(
      egg(P(s * 0.0155, hy + 0.0035, 0.0395), P(0.0034, 0.0036, 0.0034)),
      P(s * 0.0155 - 0.006, hy - 0.003, 0.034),
      P(s * 0.0155 + 0.006, hy + 0.01, 0.046),
      'ink',
      { frame: head, cell: 0.0016 },
    )
  }
  // The fringe is cut level over the brow.
  const cutHair = (p) => Math.max(bob(p), Math.min(p.z - 0.012 * k, hy * k + 0.022 * k - p.y))
  wax(cutHair, P(-0.07, hy - 0.06, -0.075), P(0.07, hy + 0.08, 0.06), 'hair', {
    frame: head,
    cell: 0.004 * k,
  })
  for (const s of [-1, 1]) {
    const lip = on(head, ...P(0, hy - 0.0245, 0.0452).toArray())
    if (s > 0)
      tube(
        [V(-0.0065 * k, 0.0004, -0.001), V(0, -0.0006, 0.0012), V(0.0065 * k, 0.0004, -0.001)],
        0.002 * k,
        'velvet',
        { frame: lip, finish: 'wax', sides: 6, tint: 1.25 },
      )
    const [fx, fz, yaw] = stance[s < 0 ? 0 : 1]
    const foot = on(frame, fx * k, 0, fz * k, 0, yaw)
    const leg = blend(
      0.012 * k,
      capsule(P(0, 0.042, -0.01), P(0, 0.115, -0.012), 0.0125 * k, 0.0195 * k),
      capsule(P(0, 0.115, -0.012), P(0, 0.17, -0.004), 0.0205 * k, 0.017 * k),
      capsule(P(0, 0.17, -0.004), P(0, 0.33, 0), 0.0175 * k, 0.03 * k),
      egg(P(0, 0.132, -0.021), P(0.016, 0.034, 0.013)),
      capsule(P(0, 0.034, -0.006), P(0, 0.012, 0.04), 0.0125 * k, 0.0095 * k),
    )
    wax(leg, P(-0.045, 0.012, -0.05), P(0.045, 0.31, 0.075), 'hose', { frame: foot, cell: 0.0048 * k })
    const shoe = blend(
      0.008 * k,
      capsule(P(0, 0.018, -0.012), P(0, 0.0075, 0.03), 0.0125 * k, 0.012 * k),
      capsule(P(0, 0.0075, 0.03), P(0, 0.006, 0.058), 0.0122 * k, 0.006 * k),
      capsule(P(0, 0.024, -0.017), P(0, 0.003, -0.021), 0.0078 * k, 0.0046 * k),
    )
    wax(
      (p) => Math.max(shoe(p), p.y - (0.017 + 0.25 * Math.max(0, 0.004 - p.z)) * k),
      P(-0.03, -0.004, -0.04),
      P(0.03, 0.04, 0.075),
      'ink',
      { frame: foot, cell: 0.0036 * k },
    )
  }
  if (arm) {
    const [a, b, c] = arm.map((q) => P(...q))
    const dir = c.clone().sub(b).normalize(),
      side = V(0, 1, 0).cross(dir).normalize(),
      lift = dir.clone().cross(side)
    const f = (d, l, u) =>
      c
        .clone()
        .addScaledVector(dir, d * k)
        .addScaledVector(side, l * k)
        .addScaledVector(lift, u * k)
    const hand = blend(
      0.006 * k,
      capsule(a, b, 0.018 * k, 0.0145 * k),
      capsule(b, c, 0.0145 * k, 0.0088 * k),
      capsule(f(0.002, 0, 0), f(0.022, 0, 0), 0.0092 * k, 0.0105 * k),
      ...[-1.5, -0.5, 0.5, 1.5].map((q) =>
        capsule(
          f(0.024, q * 0.0052, 0),
          f(0.052 - 0.004 * Math.abs(q), q * 0.0068, -0.005 - 0.002 * q),
          0.0036 * k,
          0.0025 * k,
        ),
      ),
      capsule(f(0.008, 0.009, 0), f(0.028, 0.0185, 0.004), 0.0042 * k, 0.003 * k),
    )
    const box3 = [a, b, c, f(0.06, 0, 0)]
    const low = box3
        .reduce((m, p) => m.clone().min(p), a)
        .clone()
        .addScalar(-0.035 * k),
      high = box3
        .reduce((m, p) => m.clone().max(p), a)
        .clone()
        .addScalar(0.035 * k)
    wax(hand, low, high, 'wax', { frame, cell: 0.0032 * k, tint: 1.1 })
  }
}
// Tapering stand covered in pale cloth, with a thin moulded top.
function stand(x, z, y, top, foot, yaw) {
  const o = part('goods', 'stand', { frame: pose(x, stage, z, 0, yaw) })
  const h = y - stage
  const c = [
    [-1, 1],
    [1, 1],
    [1, -1],
    [-1, -1],
  ]
  c.forEach((a, i) => {
    const b = c[(i + 1) % 4],
      n = 0.0003 * i
    const q = [
      [a, top, h - 0.016],
      [a, foot, 0],
      [b, foot, 0],
      [b, top, h - 0.016],
    ].map(([s, w, v], j) => o.v((s[0] * w) / 2, v + n, (s[1] * w) / 2, j < 2 ? 0 : 1, v / h))
    o.f(...q)
  })
  o.done()
  box(
    pose(x, y - 0.016, z, 0, yaw),
    top + 0.016,
    0.016,
    top + 0.016,
    'stand',
    undefined,
    0.004,
    'goods',
    1.15,
  )
}

// Left window: a seal cape edged with curled white lamb, and a cap to match.
{
  const x = -1.03,
    z = -0.5,
    y = 0.748
  stand(x, z, y, 0.222, 0.27, 0.12)
  const f = pose(x, y, z, 0, 0.32)
  mannequin(f, {
    height: 0.71,
    stance: [
      [-0.016, -0.012, -0.12],
      [0.017, 0.016, 0.16],
    ],
    turn: -0.18,
  })
  const at = (r, a, h, dx = 0) => V(dx + r * Math.sin(a), h, 0.74 * r * Math.cos(a)).applyMatrix4(f)
  // Closed cape with the fullness of a circular cut, hung from the shoulders.
  const nx = 96,
    ny = 30
  const sim = hung({
    nx,
    ny,
    closed: true,
    at: (u, v) => {
      const a = -2 * Math.PI * u
      const r = 0.05 + 0.1 * Math.min(1, v * 2.4) ** 0.6 + 0.035 * v * v
      return at(
        r * (1 + 0.04 * v * Math.sin(9 * a) + 0.02 * v * Math.sin(17 * a + 1)),
        a,
        0.553 - 0.3 * v ** 1.12,
      )
    },
    rest: (a, b, w) => {
      const i = Math.min(Math.abs((a % w) - (b % w)), w - Math.abs((a % w) - (b % w))),
        v = (Math.floor(a / w) + Math.floor(b / w)) / 2 / ny
      const girth = 0.3 + 0.56 * Math.min(1, v * 2.2) ** 0.7 + 0.2 * v
      return Math.hypot((girth * i) / w, ((Math.floor(a / w) - Math.floor(b / w)) * 0.35) / ny)
    },
    pins: Array.from({ length: nx }, (_, i) => [i, 0]),
    body: under([
      egg(V(0, 0.47, 0).applyMatrix4(f), V(0.1, 0.085, 0.07)),
      egg(V(0, 0.36, 0).applyMatrix4(f), V(0.09, 0.15, 0.068)),
    ]),
    stuff: skin,
    cell: 0.013,
  })
  shells(sim, 'seal', { pile: 0.009, su: 8, sv: 3, tint: 0.5 })
  // The white band follows the finished hem of the cape.
  const hem = ring(96, 12, (a, v) => {
    const i = Math.round((a / (2 * Math.PI)) * 96) % 96,
      p = sim.p[sim.id(i, ny)],
      c = V(x, p.y, z),
      d = p.clone().sub(c).setY(0).normalize()
    const t = 2 * Math.PI * v
    const lump = 1 + 0.1 * Math.sin(i * 1.7) + 0.07 * Math.sin(i * 0.6 + 7 * v)
    return p
      .clone()
      .addScaledVector(d, 0.006 + 0.019 * Math.cos(t) * lump)
      .add(V(0, -0.03 - 0.068 * Math.sin(t) * (0.94 + 0.05 * lump), 0))
  })
  shells(hem, 'lamb', { pile: 0.0105, su: 8, sv: 2, droop: 0.1 })
  const cap = ring(64, 16, (a, v) => {
    const t = (Math.PI / 2) * (1 - v) ** 0.8
    const r =
      0.079 * Math.cos(t) ** 0.7 * (1 + 0.04 * Math.sin(5 * a) + 0.025 * Math.sin(11 * a + 4 * v))
    return V(
      r * Math.sin(-a),
      0.668 + 0.06 * Math.sin(t) - 0.012 * v ** 6,
      r * 0.95 * Math.cos(a) - 0.004,
    ).applyMatrix4(f)
  })
  shells(cap, 'lamb', { pile: 0.01, su: 4, sv: 2, droop: 0.05 })
  const roll = ring(64, 8, (a, v) => {
    const t = 2 * Math.PI * v,
      r = 0.071 + 0.012 * Math.cos(t) * (1 + 0.12 * Math.sin(7 * a))
    return V(
      r * Math.sin(-a),
      0.667 + 0.013 * Math.sin(-t),
      r * 0.95 * Math.cos(a) - 0.004,
    ).applyMatrix4(f)
  })
  shells(roll, 'lamb', { pile: 0.009, su: 4, sv: 2, droop: 0.05 })
}
// A dressed skin with its tail, swept along a line and flattened.
function pelt(line, r, kind, tint = 1, lie = 0) {
  const nx = 16,
    ny = 40
  const at = (t) => {
    const s = t * (line.length - 1),
      i = Math.min(line.length - 2, Math.floor(s)),
      g = s - i
    const p = (k) => line[Math.max(0, Math.min(line.length - 1, k))]
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)]
    return V(
      ...['x', 'y', 'z'].map(
        (k) =>
          0.5 *
          (2 * b[k] +
            (c[k] - a[k]) * g +
            (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * g * g +
            (3 * b[k] - a[k] - 3 * c[k] + d[k]) * g ** 3),
      ),
    )
  }
  const p = []
  const comb = at(1).sub(at(0)).normalize()
  for (let j = 0; j <= ny; j++) {
    const v = j / ny,
      c = at(v),
      d = at(Math.min(1, v + 0.01))
        .sub(at(Math.max(0, v - 0.01)))
        .normalize()
    const s = d
        .clone()
        .cross(V(0, 1, 0))
        .normalize(),
      u = s.clone().cross(d)
    const w = r(v) * Math.min(1, 6 * v + 0.05, 7 * (1 - v) + 0.05)
    for (let i = 0; i < nx; i++) {
      const a = (-2 * Math.PI * i) / nx
      const q = c
        .clone()
        .addScaledVector(s, w * (1 + lie) * Math.cos(a))
        .addScaledVector(u, w * (1 - 0.6 * lie) * Math.sin(a))
      q.y = Math.max(q.y, stage + 0.003)
      p.push(q)
    }
  }
  const n = kind === 'fox' ? 3 : 6
  shells(lay(p, nx, ny, true), kind, {
    n,
    pile: kind === 'fox' ? 0.016 : 0.012,
    su: 2,
    sv: 5,
    droop: 0.8,
    tint,
    comb,
  })
}

// Right window: the taller figure in a long dark coat, one hand held out.
{
  const x = 0.965,
    z = -0.44,
    y = 0.785
  stand(x, z, y, 0.31, 0.375, -0.1)
  const f = pose(x, y, z, 0, -0.42)
  mannequin(f, {
    height: 0.755,
    stance: [
      [-0.036, -0.006, -0.25],
      [0.032, 0.014, 0.2],
    ],
    turn: -0.35,
    arm: [
      [-0.08, 0.5, 0.01],
      [-0.112, 0.41, 0.045],
      [-0.155, 0.445, 0.1],
    ],
  })
  const at = (r, a, h, dx = 0) => V(dx + r * Math.sin(a), h, 0.74 * r * Math.cos(a)).applyMatrix4(f)
  const nx = 96,
    ny = 40
  const sim = hung({
    nx,
    ny,
    closed: true,
    at: (u, v) => {
      const a = -2 * Math.PI * u
      const r = 0.052 + 0.058 * Math.min(1, v * 3) ** 0.6 + 0.012 * v
      return at(
        r * (1 + 0.05 * v * Math.sin(7 * a) + 0.025 * v * Math.sin(15 * a + 2)),
        a,
        0.585 - 0.4 * v ** 1.08,
      )
    },
    rest: (a, b, w) => {
      const i = Math.min(Math.abs((a % w) - (b % w)), w - Math.abs((a % w) - (b % w))),
        v = (Math.floor(a / w) + Math.floor(b / w)) / 2 / ny
      const girth = 0.31 + 0.31 * Math.min(1, v * 2.6) ** 0.7 + 0.06 * v
      return Math.hypot((girth * i) / w, ((Math.floor(a / w) - Math.floor(b / w)) * 0.43) / ny)
    },
    pins: Array.from({ length: nx }, (_, i) => [i, 0]),
    body: under([
      egg(V(0, 0.5, 0).applyMatrix4(f), V(0.09, 0.08, 0.064)),
      egg(V(0, 0.36, 0).applyMatrix4(f), V(0.078, 0.17, 0.06)),
      egg(V(-0.09, 0.46, 0.025).applyMatrix4(f), V(0.035, 0.05, 0.036)),
    ]),
    stuff: skin,
    cell: 0.013,
  })
  shells(sim, 'seal', { pile: 0.0085, su: 8, sv: 4, tint: 0.42 })
  // Shawl collar and deep cuff.
  const collar = ring(64, 12, (a, v) => {
    const t = 2 * Math.PI * v,
      r = 0.058 + 0.024 * Math.cos(t)
    return at(
      r * (1 + 0.05 * Math.sin(3 * a)),
      -a,
      0.583 + 0.034 * Math.sin(-t) - 0.03 * Math.cos(a) + 0.012,
    )
  })
  shells(collar, 'seal', { pile: 0.013, su: 8, sv: 2, tint: 0.55, droop: 0.2 })
  const [e, w] = [V(-0.1, 0.44, 0.035), V(-0.134, 0.43, 0.074)].map((p) => p.applyMatrix4(f))
  pelt([e, e.clone().lerp(w, 0.5), w], () => 0.026, 'seal', 0.5)
  // The hat sits low, a turned-up brim in the same dark skin.
  const h = on(f, 0, 0, 0, 0, -0.35)
  const cap = ring(56, 12, (a, v) => {
    const t = (Math.PI / 2) * (1 - v) ** 0.8,
      r = 0.056 * Math.cos(t) ** 0.6
    return V(
      r * Math.sin(-a),
      0.716 + 0.052 * Math.sin(t) - 0.018 * v ** 5,
      r * 1.06 * Math.cos(a) - 0.008,
    ).applyMatrix4(h)
  })
  shells(cap, 'seal', { pile: 0.005, su: 4, sv: 2, tint: 0.6, droop: 0.1 })
}

// Loose goods on the floor of the cases.
// A lozenge-pattern lining is spread over a stand behind the left figure.
{
  const nx = 24,
    ny = 34
  const c = V(-0.76, 0.93, -0.72)
  const sim = hung({
    nx,
    ny,
    at: (u, v) =>
      V(c.x - 0.1 + 0.2 * u, c.y + 0.02 - 0.44 * v, c.z + 0.02 * Math.sin(u * 14 + v) + 0.05 * v),
    rest: (a, b, w) =>
      Math.hypot(
        ((a % w) - (b % w)) * (0.26 / nx),
        (Math.floor(a / w) - Math.floor(b / w)) * (0.55 / ny),
      ),
    pins: [0, 6, 12, 18, 24].map((i) => [i, 0]),
    body: (_x, y) => y - stage - 0.006,
    stuff: stuffs.silk,
    cell: 0.014,
  })
  emit(sim, 'harlequin', (u, v) => [u * 0.95, v * 1.5], { tint: 0.85 })
  tube([V(c.x - 0.115, c.y + 0.02, c.z), V(c.x + 0.115, c.y + 0.02, c.z)], 0.005, 'bronze', {
    finish: 'gloss',
  })
  for (const s of [-1, 1])
    tube([V(c.x + s * 0.11, c.y + 0.02, c.z), V(c.x + s * 0.11, stage, c.z - 0.02)], 0.005, 'bronze', {
      finish: 'gloss',
    })
}
// White tails fan out from one knot below it, bright points in the plate.
for (let i = 0; i < 9; i++) {
  const a = -1.35 + (2.7 * i) / 8,
    c = V(-0.845, stage + 0.05, -0.43),
    l = 0.1 + 0.02 * Math.sin(i * 2.7)
  const tip = c.clone().add(V(l * Math.sin(a), 0.03 + l * 0.75 * Math.cos(a), 0.02 * Math.cos(i * 3)))
  tube(
    [
      c,
      c
        .clone()
        .lerp(tip, 0.55)
        .add(V(0, 0.012, 0)),
      tip,
    ],
    (t) => 0.004 + 0.007 * Math.sin(Math.PI * Math.min(1, t * 1.1)),
    'silk',
    { finish: 'cloth', sides: 6, rough: 0.25, tint: 1.2 },
  )
  tube([tip, tip.clone().add(tip.clone().sub(c).multiplyScalar(0.16))], 0.0045, 'ink', {
    finish: 'cloth',
    sides: 5,
  })
}
// Skins thrown across the floor, heads and tails overlapping.
const at = (x, z, y = 0.024) => V(x, stage + y, z)
pelt(
  [at(-1.235, -0.6, 0.05), at(-1.215, -0.42), at(-1.2, -0.27), at(-1.12, -0.19), at(-1.02, -0.185)],
  (t) => 0.062 - 0.022 * t,
  'seal',
  0.8,
  0.6,
)
pelt(
  [at(-1.12, -0.3, 0.05), at(-0.98, -0.25), at(-0.84, -0.27), at(-0.74, -0.35, 0.03), at(-0.66, -0.5)],
  (t) => 0.058 + 0.012 * Math.sin(3 * t),
  'fox',
  0.72,
  0.7,
)
pelt(
  [at(-0.63, -0.72, 0.08), at(-0.7, -0.6, 0.06), at(-0.8, -0.55), at(-0.92, -0.6)],
  () => 0.05,
  'seal',
  0.9,
  0.5,
)
pelt(
  [at(-1.29, -0.16, 0.03), at(-1.25, -0.19, 0.09), at(-1.2, -0.22, 0.05), at(-1.14, -0.24, 0.05)],
  (t) => 0.022 * (1 - 0.5 * t),
  'lamb',
  0.9,
)
// A pale-lined muff lies open near the outer jamb.
{
  const f = pose(-1.24, stage + 0.09, -0.62, 0.35, 0.5)
  const m = ring(40, 12, (a, v) => {
    const t = 2 * Math.PI * v
    return V(
      (0.062 + 0.028 * Math.cos(t)) * Math.sin(-a) * 1.35,
      (0.062 + 0.028 * Math.cos(t)) * Math.cos(a) * 0.8,
      0.075 * Math.sin(-t),
    ).applyMatrix4(f)
  })
  shells(m, 'lamb', { pile: 0.009, su: 4, sv: 2, tint: 0.95, turned: false })
}
pelt(
  [at(0.66, -0.8, 0.05), at(0.72, -0.62), at(0.84, -0.42), at(0.98, -0.23), at(1.14, -0.17)],
  (t) => 0.066 - 0.014 * t,
  'seal',
  0.8,
  0.7,
)
pelt(
  [at(1.27, -0.55, 0.06), at(1.25, -0.4), at(1.16, -0.27), at(1.02, -0.2, 0.045), at(0.88, -0.25, 0.04)],
  (t) => 0.054 + 0.01 * Math.sin(4 * t),
  'fox',
  0.66,
  0.7,
)
// Gilt cord lies in loose loops across the skins.
{
  const line = Array.from({ length: 90 }, (_, i) => {
    const t = i / 89
    return V(
      0.8 + 0.42 * t + 0.05 * Math.sin(t * 27),
      stage + 0.075 + 0.012 * Math.sin(t * 41),
      -0.21 + 0.055 * Math.cos(t * 27) - 0.05 * Math.sin(t * 3),
    )
  })
  tube(line, 0.0032, 'bronze', { finish: 'gloss', sides: 5 })
}

bake(new URL('../../src/places/bridge/shops/weil.bin', import.meta.url), {
  finishes: ['wood', 'gloss', 'goods', 'wax', 'cloth', 'fur'],
  cell: 0.018,
  low: V(-1.75, 0, -1.4),
  dims: [195, 190, 150],
  below: (q, p) => q.y < stage && p.y >= stage && q.z < -0.03,
})
