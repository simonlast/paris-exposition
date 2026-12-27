// Fers émaillés, plot 13. Bakes src/places/bridge/shops/enamel.bin from the 1925 plate: the
// pierced name board, the iron front and the display behind the glass. Metres
// in the shop's own frame: x to the right, y up from the deck and z towards the
// street. Every size on the front was read from the plate straightened at z = 0.
// The pots come from enamel-ware.json: position, bearing to the camera and
// outline. Usage: node tools/storefront/enamel.mjs
import { readFileSync } from 'node:fs'
import { ShapeUtils, Vector2 } from 'three'
import { V, drape, floor, plane } from './cloth.mjs'
import { pose, stock } from './parts.mjs'
import { front } from '../../src/places/bridge/shops/enamelPlan.ts'

const here = (f) => new URL(f, import.meta.url)
const { part, grid, box, tube, emit, random, bake } = stock(here('./enamel.json'))
const ware = JSON.parse(readFileSync(here('./enamel-ware.json')))
const { half, seams, stage, head, ceiling, lintel, sill, board } = front

// The front. Everything outside the glass takes daylight only.
const out = 'wood'
const plate = (x0, y0, x1, y1, z, region = 'white', tint = 1) => {
  const o = part(out, region, { tint, fill: 0.55 })
  grid(
    o,
    Math.ceil((x1 - x0) / 0.09),
    Math.ceil((y1 - y0) / 0.09),
    (u, v) => [x0 + (x1 - x0) * u, y1 + (y0 - y1) * v, z],
    (u, v) => [u * (x1 - x0) * 0.9 + x0, v * (y1 - y0) * 0.9 + y0],
  )
  o.done()
}
const bar = (x0, y0, x1, y1, d, region = 'iron', z = 0, tint = 1) =>
  box(pose((x0 + x1) / 2, y0, z + d / 2), x1 - x0, y1 - y0, d, region, region, 0.0022, out, tint)
// A slanting bar between two points.
const strut = (a, b, w, d, region = 'iron', z = 0) => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1]
  const f = pose(a[0], a[1], z + d / 2, 0, 0, -Math.atan2(dx, dy))
  box(f, w, Math.hypot(dx, dy), d, region, region, 0.0022, out)
}

// Fascia, apron and the door leaf in white stove enamel.
plate(-half, lintel[1], half, front.top, -0.012)
plate(front.stile[1], 0.2, half, sill[0], -0.012)
plate(-1.7, 0.2, -0.64, 2.56, -0.012)
for (const x of seams) {
  bar(x - 0.0145, lintel[1] - 0.004, x + 0.0145, board.y0 + 0.004, 0.009)
  bar(x - 0.0145, board.y1 - 0.004, x + 0.0145, front.top, 0.009)
  if (x > -0.1) bar(x - 0.0145, 0.2, x + 0.0145, sill[0] + 0.003, 0.009)
}
for (const [a, b] of [
  [
    [board.x0 + 0.012, board.y0 + 0.012],
    [-half, 2.683],
  ],
  [
    [board.x0 + 0.012, board.y1 - 0.012],
    [-1.642, front.top],
  ],
  [
    [board.x1 - 0.012, board.y0 + 0.012],
    [1.735, 2.69],
  ],
  [
    [board.x1 - 0.012, board.y1 - 0.012],
    [1.6, front.top],
  ],
])
  strut(a, b, 0.029, 0.011)
// The two long rails, the uprights and the foot.
bar(-half, lintel[0], half, lintel[1], 0.022)
bar(front.stile[1], sill[0], half, sill[1], 0.024)
bar(1.715, 0.2, half, front.top, 0.018)
bar(front.stile[0], 0.2, front.stile[1], lintel[0], 0.02)
bar(-half, 0.2, -1.762, lintel[0], 0.02)
bar(front.stile[1], 0.232, 1.715, 0.243, 0.01)
bar(-1.7, 0.252, -0.665, 0.264, 0.01)

// The name board is one sheet with the letters cut through it, held off its
// frame by small white tabs. Narrow bridges tie the loose parts of the S and R.
{
  const { x0, x1, y0, y1 } = board
  bar(x0, y1 - 0.029, x1, y1, 0.03)
  bar(x0, y0, x1, y0 + 0.034, 0.03)
  for (const x of [x0, x1 - 0.028]) bar(x, y0 + 0.034, x + 0.028, y1 - 0.029, 0.03)
  plate(x0 + 0.02, y0 + 0.02, x1 - 0.02, y1 - 0.02, -0.011, 'iron', 0.62)
  const [a, b, c, d] = [x0 + 0.034, y0 + 0.052, x1 - 0.034, y1 - 0.044]
  for (const x of [...seams, -0.385])
    for (const y of [b - 0.022, d - 0.004])
      bar(x - 0.0125, y, x + 0.0125, y + 0.026, 0.026, 'white', 0.002)
  const face = 0.03,
    base = 3.135,
    tall = 0.222
  const t = 0.004 // half a bridge
  const arc = (cx, cy, r, from, to, n = 14) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const q = ((from + ((to - from) * i) / n) * Math.PI) / 180
      return [cx + r * Math.cos(q), cy + r * Math.sin(q)]
    })
  const k = 0.216
  // Drawn in heights, with x also in heights. Each letter is a list of holes.
  const E = (w, arm) => [
    [
      [0, 0],
      [0, 1],
      [w, 1],
      [w, 1 - 0.13],
      [0.13, 1 - 0.13],
      [0.13, 0.565],
      [arm, 0.565],
      [arm, 0.435],
      [0.13, 0.435],
      [0.13, 0.13],
      [w, 0.13],
      [w, 0],
    ],
  ]
  const S = () => {
    const o = 0.285,
      i = 0.155,
      left = 0.285,
      right = 0.6
    const up = 1 - o,
      low = o
    const g = t / tall / o
    const deg = (g * 180) / Math.PI
    return [
      [
        ...arc(left, up, o, 90, 180 - deg),
        ...arc(left, up, i, 180 - deg, 90),
        [0.86, 1 - 0.13],
        [0.86, 1],
      ],
      [
        ...arc(left, up, o, 180 + deg, 270),
        ...arc(right, low, i, 90, 0 + deg),
        ...arc(right, low, o, 0 + deg, 90),
        ...arc(left, up, i, 270, 180 + deg),
      ],
      [...arc(right, low, o, -deg, -90), [0, 0], [0, 0.13], ...arc(right, low, i, -90, -deg)],
    ]
  }
  const letters = {
    F: [
      [
        [0, 0],
        [0, 1],
        [0.86, 1],
        [0.86, 0.87],
        [0.13, 0.87],
        [0.13, 0.565],
        [0.56, 0.565],
        [0.56, 0.435],
        [0.13, 0.435],
        [0.13, 0],
      ],
    ],
    E: E(0.86, 0.55),
    R: [
      [
        [0, 0],
        [0, 1],
        [0.5, 1],
        ...arc(0.5, 0.72, 0.28, 90, 2),
        [0.65, 0.73],
        ...arc(0.5, 0.72, 0.15, 2, 90),
        [0.13, 0.87],
        [0.13, 0],
      ],
      [
        [0.18, 0.44],
        [0.18, 0.57],
        [0.5, 0.57],
        ...arc(0.5, 0.72, 0.15, -90, -4),
        ...arc(0.5, 0.72, 0.28, -4, -66),
        [0.8, 0],
        [0.65, 0],
        [0.47, 0.44],
      ],
    ],
    S: S(),
    M: [
      [
        [0, 0],
        [0, 1],
        [0.16, 1],
        [0.48, 0.55],
        [0.8, 1],
        [0.96, 1],
        [0.96, 0],
        [0.83, 0],
        [0.83, 0.77],
        [0.48, 0.3],
        [0.13, 0.77],
        [0.13, 0],
      ],
    ],
    A: [
      [
        [0, 0],
        [0.4, 1],
        [0.53, 1],
        [0.95, 0],
        [0.8, 0],
        [0.47, 0.82],
        [0.14, 0],
      ],
      [
        [0.31, 0.29],
        [0.36, 0.42],
        [0.58, 0.42],
        [0.63, 0.29],
      ],
    ],
    I: [
      [
        [0, 0],
        [0, 1],
        [0.13, 1],
        [0.13, 0],
      ],
    ],
    L: [
      [
        [0, 0],
        [0, 1],
        [0.13, 1],
        [0.13, 0.13],
        [0.78, 0.13],
        [0.78, 0],
      ],
    ],
    "'": [
      [
        [0.38, 1.05],
        [0.48, 1.12],
        [0.66, 1.12],
        [0.52, 1.05],
      ],
    ],
  }
  // Left edges read on the straightened plate.
  const name = [
    ['F', -1.309],
    ['E', -1.093],
    ['R', -0.886],
    ['S', -0.664],
    ['E', -0.285],
    ["'", -0.285],
    ['M', -0.076],
    ['A', 0.161],
    ['I', 0.394],
    ['L', 0.478],
    ['L', 0.676],
    ['E', 0.888],
    ["'", 0.888],
    ['S', 1.092],
  ]
  const holes = []
  for (const [l, x] of name)
    for (const path of letters[l]) {
      const p = path.map(([u, v]) => new Vector2(x + u * k, base + v * tall))
      if (!ShapeUtils.isClockWise(p)) p.reverse()
      holes.push(p)
    }
  // Two sheets of enamelled iron meet in a dark open joint before the É.
  for (const [l, r] of [
    [a, -0.309],
    [-0.303, c],
  ]) {
    const mine = holes.filter((q) => q[0].x > l && q[0].x < r)
    const rim = [new Vector2(l, b), new Vector2(r, b), new Vector2(r, d), new Vector2(l, d)]
    const all = [...rim, ...mine.flat()]
    const o = part(out, 'white', { fill: 0.7 })
    const ids = all.map((p) => o.v(p.x, p.y, face, p.x * 0.5 + 1, p.y))
    for (const [i, j, q] of ShapeUtils.triangulateShape(rim, mine)) o.f(ids[i], ids[j], ids[q])
    o.done()
    for (const ring of [rim, ...mine])
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % ring.length]
        // The sun stands high on the right, so upper and left cuts lie in shade.
        const l = p.distanceTo(q) || 1
        const s = ring === rim ? -1 : 1
        const [fx, fy] = [(s * (q.y - p.y)) / l, (-s * (q.x - p.x)) / l]
        const shade = Math.max(0, -fy, 0.8 * fx)
        const e = part(out, 'white', { tint: 0.86 - 0.66 * shade, fill: 0.6 })
        grid(
          e,
          1,
          1,
          (u, v) => [q.x + (p.x - q.x) * u, q.y + (p.y - q.y) * u, face - 0.041 * v],
          (u, v) => [0.4 + 0.1 * u, 0.4 + 0.1 * v],
        )
        e.done()
      })
  }
  // A hairline joint after the first word.
  bar(-0.4705, b, -0.469, d, 0.0006, 'black', face)
}

// The door leaf: a tall black light with clipped points, its frame and ties.
{
  const x = -1.187,
    m = 1.568
  const ring = (w, top, side, flat) => [
    [-flat, top],
    [flat, top],
    [w, side],
    [w, -side],
    [flat, -top],
    [-flat, -top],
    [-w, -side],
    [-w, side],
  ]
  const outer = ring(0.425, 0.896, 0.101, 0.087),
    inner = ring(0.396, 0.866, 0.094, 0.066)
  const o = part(out, 'black')
  const c = o.v(x, m, 0.002, 0.5, 0.5),
    ids = inner.map(([u, v]) => o.v(x + u, m + v, 0.002, 0.5 + u, 0.5 + v / 2))
  ids.forEach((id, i) => o.f(c, ids[(i + 1) % 8], id))
  o.done()
  outer.forEach((p, i) => {
    const j = (i + 1) % 8
    for (const [r, q, z0, z1] of [
      [outer, inner, 0.013, 0.013],
      [outer, outer, -0.012, 0.013],
      [inner, inner, 0.013, 0.0],
    ]) {
      const f = part(out, 'iron', { tint: z0 === z1 ? 1 : 0.85 })
      const at = ([u, v], z) => f.v(x + u, m + v, z, u + 1, v + 1)
      const a = at(r[i], z0),
        b = at(r[j], z0),
        e = at(q[j], z1),
        g = at(q[i], z1)
      f.f(b, a, g, e)
      f.done()
    }
  })
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      const [l, r] = s < 0 ? [-1.68, -1.6] : [-0.775, -0.69]
      bar(l, m + k * 0.099 - 0.0085, r, m + k * 0.099 + 0.0085, 0.012)
      const tx = x + k * 0.077
      const [t0, t1] = s > 0 ? [m + 0.88, 2.53] : [0.558, m - 0.88]
      bar(tx - 0.0085, t0, tx + 0.0085, t1, 0.012)
    }
  }
  // Fine inner beads.
  for (const q of [-1.678, -0.692]) bar(q - 0.006, 0.264, q + 0.006, 2.53, 0.012)
  for (const y of [2.527, 0.506]) bar(-1.7, y - 0.006, -0.67, y + 0.006, 0.012)
  tube([V(-0.662, 1.345, 0), V(-0.662, 1.345, 0.056)], 0.011, 'black', { finish: out, sides: 12 })
  tube(
    [V(-0.655, 1.347, 0.055), V(-0.7, 1.333, 0.058), V(-0.768, 1.303, 0.055)],
    (t) => 0.0105 + 0.0035 * t,
    'black',
    { finish: out, sides: 12 },
  )
}
// Rolled iron, waved along its length, frames the door.
function wave(a, b, width = 0.0085, z = 0.016) {
  const n = Math.round(a.distanceTo(b) / 0.0563),
    dir = b.clone().sub(a).normalize(),
    side = V(-dir.y, dir.x, 0)
  const o = part(out, 'black')
  const cut = [
    [-1, 0],
    [-1, z * 0.75],
    [-0.55, z],
    [0.55, z],
    [1, z * 0.75],
    [1, 0],
  ]
  const steps = n * 10
  const rows = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps,
      w = 0.0042 * Math.sin(2 * Math.PI * n * t)
    const p = a.clone().lerp(b, t)
    return cut.map(([s, d], j) => {
      const q = p.clone().addScaledVector(side, w + s * width)
      return o.v(q.x, q.y, d, j / 5, t * n * 0.2)
    })
  })
  for (let i = 0; i < steps; i++)
    for (let j = 0; j < 5; j++) o.f(rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1])
  o.done()
}
wave(V(-1.72, 0.2, 0), V(-1.72, 2.575, 0))
wave(V(-0.652, 0.2, 0), V(-0.652, 2.56, 0))
wave(V(-1.72, 0.548, 0), V(-0.652, 0.548, 0))
wave(V(-1.72, 2.583, 0), V(-0.652, 2.583, 0), 0.012)

// Each joint carries a thin pale square with a dark clover: one large boss and
// three small ones that touch it.
const quarter = [
  [0.004, -0.006, 0.0205],
  [-0.0165, 0.0165, 0.0135],
  [0.0145, 0.02, 0.0125],
  [-0.0205, -0.0165, 0.0105],
]
function boss(x, y, turn, z = 0.022, k = 1) {
  const w = 0.036 * k
  bar(x - w, y - w, x + w, y + w, 0.004, 'white', z, 0.9)
  for (const [u, v, r] of quarter) {
    const c = Math.cos((turn * Math.PI) / 2),
      s = Math.sin((turn * Math.PI) / 2)
    const f = pose(x + (c * u - s * v) * k, y + (s * u + c * v) * k, z + 0.007)
    const o = part(out, 'black', { frame: f })
    const n = 16
    grid(
      o,
      n,
      5,
      (p, q) => {
        const a = -2 * Math.PI * p,
          b = (Math.PI / 2) * q
        return [
          r * k * Math.cos(a) * Math.cos(b),
          r * k * Math.sin(a) * Math.cos(b),
          r * k * 0.8 * Math.sin(b),
        ]
      },
      (p, q) => [p, q],
    )
    o.done()
  }
}
for (const [x, y, turn, k = 1] of [
  [-0.585, 2.648, 3],
  [0.575, 2.648, 0],
  [1.75, 2.648, 3],
  [-1.72, 1.565, 1, 0.92],
  [-0.652, 1.565, 2, 0.92],
  [-0.584, 1.555, 0, 0.92],
  [1.75, 1.555, 3],
  [-1.72, 0.548, 2, 0.92],
  [-0.652, 0.552, 1, 0.92],
  [-0.584, 0.535, 0, 0.92],
  [0.577, 0.537, 3],
  [1.75, 0.533, 1],
])
  boss(x, y, turn, 0.023, k)

// Thin shelves on nickelled rods: one long, and two short steps at each side.
const step = (x0, x1, y) =>
  box(pose((x0 + x1) / 2, y - 0.012, -0.615), x1 - x0, 0.012, 0.235, 'nickel', 'nickel', 0.002, 'goods')
step(-0.462, 1.708, front.shelves[0])
for (const y of front.shelves.slice(1)) {
  step(-0.4, 0.196, y)
  step(1.209, 1.708, y)
}
// The rods stand behind the pots and end in a dark knob above the top step.
for (const x of [-0.165, 0.162, 1.316, 1.646]) {
  tube([V(x, stage, -0.726), V(x, 1.598, -0.726)], 0.0052, 'nickel', { sides: 10 })
  tube(
    [V(x, 1.594, -0.726), V(x, 1.602, -0.726), V(x, 1.612, -0.726), V(x, 1.62, -0.726)],
    (t) => 0.0035 + 0.0068 * Math.sin(Math.PI * t),
    'black',
    { sides: 12 },
  )
}

// Pots. The outline is turned, then pressed to flat sides where the plate shows
// facets. A dark or pale inside follows the open ones.
const facets = {
  ewer: [8, 0.03],
  dark: [8, 0.0525],
  stripe: [8, -0.05],
  tureen: [8, -0.045],
  jug: [6, 1 / 12 - 0.012],
  octo: [8, 0.05],
  label: [8, 0.056],
  rings: [8, 0.056],
  boot: [6, -0.045],
}
const shut = /^(c\d|label|tureen)$/
for (const [name, p] of Object.entries(ware)) {
  const [n, phase] = facets[name] ?? [0, 0]
  // The middle of the picture looks at the photographer.
  const f = pose(p.x, p.y, -p.z, 0, p.face)
  const lengths = [0]
  p.prof
    .slice(1)
    .forEach((q, i) => lengths.push(lengths[i] + Math.hypot(q[0] - p.prof[i][0], q[1] - p.prof[i][1])))
  const total = lengths.at(-1),
    fine = 3
  const rows = []
  const sharp = /^(c\d|label|octo|rings)$/.test(name)
  p.prof.slice(1).forEach((_, i) => {
    const q = (j) => p.prof[Math.max(0, Math.min(p.prof.length - 1, j))]
    for (let s = i ? 1 : 0; s <= fine; s++) {
      const g = s / fine
      const mix = (c) => {
        if (sharp) return q(i)[c] + (q(i + 1)[c] - q(i)[c]) * g
        const [a, b, d, e] = [q(i - 1)[c], q(i)[c], q(i + 1)[c], q(i + 2)[c]]
        return (
          0.5 *
          (2 * b + (d - a) * g + (2 * a - 5 * b + 4 * d - e) * g * g + (3 * b - a - 3 * d + e) * g ** 3)
        )
      }
      rows.push([mix(0), mix(1), 1 - (lengths[i] + (lengths[i + 1] - lengths[i]) * g) / total])
    }
  })
  const sides = n ? n * 6 : p.prof[0][0] > 0.05 ? 40 : 30
  const flat = (a, y) => {
    if (!n) return 1
    // Necks and lips stay round.
    const soft = sharp ? 1 : Math.min(1, Math.max(0, (p.prof.at(-1)[1] - y) / (0.32 * p.prof.at(-1)[1])))
    const w = (2 * Math.PI) / n
    let d = (((a - 2 * Math.PI * phase) % w) + 1.5 * w) % w
    d = Math.min(Math.abs(d - w / 2), w / 2 - 0.022)
    const r = (Math.cos(w / 2) / Math.cos(d)) * (1 + 0.62 * (1 / Math.cos(w / 2) - 1))
    return 1 + (r - 1) * soft
  }
  const point = (r, y, u) => {
    const a = 2 * Math.PI * (u - 0.5),
      q = r * flat(a, y)
    return [q * Math.sin(a), y, q * Math.cos(a)]
  }
  const o = part('glaze', name, { frame: f })
  grid(
    o,
    sides,
    rows.length - 1,
    (u, v) => {
      const [r, y] = rows[rows.length - 1 - Math.round(v * (rows.length - 1))]
      return point(r, y, u)
    },
    (u, v) => [u, rows[rows.length - 1 - Math.round(v * (rows.length - 1))][2]],
  )
  o.done()
  const [R, Y] = p.prof.at(-1)
  if (shut.test(name)) {
    const c = part('glaze', name === 'tureen' ? 'inside' : name, { frame: f })
    const dome =
      name === 'tureen'
        ? [
            [R, Y],
            [R * 0.98, Y + 0.004],
            [R * 0.7, Y + 0.012],
            [R * 0.3, Y + 0.018],
            [0.0005, Y + 0.02],
          ]
        : [
            [R, Y],
            [R * 0.6, Y + R * 0.4],
            [0.0002, Y + R * 0.5],
          ]
    grid(
      c,
      32,
      dome.length - 1,
      (u, v) => point(...dome[dome.length - 1 - Math.round(v * (dome.length - 1))], u),
      () => [0.2, 0.02],
    )
    c.done()
  } else {
    // Rolled lip, then down inside to the floor of the pot.
    const wall = 0.0032
    const inner = rows
      .filter((q) => q[1] > 0.008)
      .reverse()
      .map(([r, y]) => [Math.max(0.004, r - wall), y])
    if (name === 'tazza') inner.splice(inner.findIndex((q) => q[0] < 0.05))
    const last = inner.at(-1)
    const path = [[R, Y], [R - wall / 2, Y + 0.0014], ...inner, [0.0005, last[1] - 0.001]]
    const c = part('glaze', /dots|ewer|octo|rings|boot|dark|tazza/.test(name) ? 'black' : 'inside', {
      frame: f,
    })
    grid(
      c,
      sides,
      path.length - 1,
      (u, v) => point(...path[Math.round(v * (path.length - 1))], 1 - u),
      (u, v) => [u, v],
    )
    c.done()
  }
  const loop = (pts, r, region) => {
    // A smooth handle through the given points.
    const line = Array.from({ length: 19 }, (_, i) => {
      const s = (i / 18) * (pts.length - 1),
        a = Math.min(pts.length - 2, Math.floor(s)),
        g = s - a
      const q = (j) => pts[Math.max(0, Math.min(pts.length - 1, j))]
      return V(
        ...[0, 1, 2].map((c) => {
          const [w, x, y, z] = [q(a - 1)[c], q(a)[c], q(a + 1)[c], q(a + 2)[c]]
          return (
            0.5 *
            (2 * x +
              (y - w) * g +
              (2 * w - 5 * x + 4 * y - z) * g * g +
              (3 * x - w - 3 * y + z) * g ** 3)
          )
        }),
      )
    })
    tube(line, r, region, { frame: f, finish: 'glaze', sides: 9 })
  }
  if (name === 'jug')
    loop(
      [
        [0.08, 0.17, 0],
        [0.115, 0.172, 0],
        [0.143, 0.14, 0],
        [0.128, 0.105, 0],
        [0.1, 0.09, 0],
      ],
      0.0062,
      'inside',
    )
  if (name === 'tureen') {
    loop(
      [
        [-0.03, Y + 0.012, 0],
        [-0.022, Y + 0.027, 0],
        [0, Y + 0.031, 0],
        [0.022, Y + 0.027, 0],
        [0.03, Y + 0.012, 0],
      ],
      0.0055,
      'inside',
    )
  }
  if (name === 'tureen' || name === 'sugarL')
    for (const s of [-1, 1]) {
      const r = name === 'tureen' ? 0.088 : 0.069,
        y = name === 'tureen' ? 0.084 : 0.05
      loop(
        [
          [s * r, y + 0.012, 0],
          [s * (r + 0.014), y + 0.011, 0],
          [s * (r + 0.016), y - 0.006, 0],
          [s * (r - 0.006), y - 0.014, 0],
        ],
        0.0036,
        name === 'tureen' ? 'black' : 'inside',
      )
    }
}

// The white cloth was thrown down loose and pushed up between the pots.
{
  const x0 = -0.532,
    x1 = 1.722,
    z0 = -1.02,
    z1 = -0.034
  const nx = 176,
    ny = 78
  const pots = Object.values(ware)
    .filter((p) => p.y < 0.7)
    .map((p) => [p.x, -p.z, p.prof[0][0] + 0.004, p.prof[1][0] + 0.006])
  const wide = 1.2,
    deep = 1.24
  const noise = Array.from({ length: 26 }, () => [
    random() * 56 - 28,
    random() * 56 - 28,
    random() * 6.28,
    0.4 + random(),
  ])
  const under = (p, q) => {
    for (const [x, z, r, R] of pots) {
      const dx = p.x - x,
        dz = p.z - z,
        l = Math.hypot(dx, dz) || 1e-6
      if (l < r) {
        // Trapped below the foot.
        if (p.y > stage + 0.003) p.y = stage + 0.003
        q.copy(p)
      } else if (l < R && p.y > stage + 0.012) {
        p.x = x + (dx / l) * R
        p.z = z + (dz / l) * R
        q.lerp(p, 0.4)
      }
    }
    if (p.y > stage + 0.052) p.y = stage + 0.052
  }
  const sim = drape({
    nx,
    ny,
    steps: 200,
    bend: 0.07,
    at: (u, v) => {
      const x = x0 + (x1 - x0) * u,
        z = z0 + (z1 - z0) * v
      let h = 0
      for (const [a, b, c, w] of noise) h += w * Math.sin(a * x + b * z + c)
      return V(x + 0.004 * Math.sin(h * 3), stage + 0.016 + 0.006 * h, z + 0.004 * Math.cos(h * 2))
    },
    rest: (i, j, w) =>
      Math.hypot(
        (((i % w) - (j % w)) * (x1 - x0) * wide) / nx,
        ((Math.floor(i / w) - Math.floor(j / w)) * (z1 - z0) * deep) / ny,
      ),
    // Its near edge is tucked straight along the sill.
    pins: Array.from({ length: nx + 1 }, (_, i) => [
      i,
      ny,
      V(x0 + ((x1 - x0) * i) / nx, stage + 0.004, z1),
    ]),
    solids: [
      floor(stage, 0.002),
      under,
      plane(V(1, 0, 0), x0),
      plane(V(-1, 0, 0), -x1),
      plane(V(0, 0, -1), -z1),
      plane(V(0, 0, 1), z0),
    ],
  })
  emit(sim, 'linen', (u, v) => [u * 5.2, v * 2.4], { tint: 1.45, fill: 0.3 })
}

// Heavy lined curtains, gathered unevenly, wrap both returns and the back. Two
// twisted cords hang in front of them.
{
  const o = part('cloth', 'curtain', { tint: 0.74 })
  const path = [V(-0.54, 0, -0.06), V(-0.54, 0, -1.24), V(1.72, 0, -1.26), V(1.72, 0, -0.06)]
  const cum = [0]
  path.slice(1).forEach((p, i) => cum.push(cum[i] + p.distanceTo(path[i])))
  const total = cum.at(-1)
  // Pleats of many widths, some folded flat and some deep.
  const cuts = [0]
  while (cuts.at(-1) < total) cuts.push(cuts.at(-1) + 0.06 + 0.12 * random() ** 1.4)
  const depth = cuts.map(() => 0.35 + 0.65 * random()),
    lean = cuts.map(() => random() - 0.5)
  grid(
    o,
    520,
    16,
    (u, v) => {
      const d = u * total
      let i = 0
      while (i < 2 && cum[i + 1] < d) i++
      const t = (d - cum[i]) / (cum[i + 1] - cum[i]),
        a = path[i],
        b = path[i + 1],
        n = V(a.z - b.z, 0, b.x - a.x).normalize()
      const s = d + 0.012 * v * Math.sin(d * 9 + 2)
      let k = 0
      while (k < cuts.length - 2 && cuts[k + 1] < s) k++
      const g = Math.max(0, Math.min(1, (s - cuts[k]) / (cuts[k + 1] - cuts[k])))
      // Rounded crowns with a tight dark valley between them.
      const crown = Math.sin(Math.PI * g ** (1 + 0.5 * lean[k])) ** 0.62
      // Near the glass on the right it is pressed flat behind the large jar.
      const room =
        i === 2 ? 0.12 + 0.88 * Math.min(1, Math.max(0, (-0.24 - a.z - (b.z - a.z) * t) / 0.16)) : 1
      const f =
        (0.012 + (0.044 + 0.008 * v) * depth[k] * crown + 0.004 * Math.sin(g * 9 + k + 3 * v)) * room
      return [
        a.x + (b.x - a.x) * t + n.x * f,
        ceiling - (ceiling - stage) * v,
        a.z + (b.z - a.z) * t + n.z * f,
      ]
    },
    // Stay off the rim of the print, or each repeat ends in a dark line.
    (u, v) => [
      u * 17,
      Math.round(v * 16) % 8 < 4
        ? 0.02 + 0.96 * ((Math.round(v * 16) % 4) / 4)
        : 0.98 - 0.96 * ((Math.round(v * 16) % 4) / 4),
    ],
  )
  o.done()
  for (const x of [0.206, 0.988])
    for (const s of [0, 1])
      tube(
        Array.from({ length: 151 }, (_, i) => {
          const y = ceiling - 0.02 - (i / 150) * (ceiling - 0.02 - 1.07),
            a = y * 46 + s * Math.PI
          return V(x + 0.0105 * Math.cos(a), y, -1.165 + 0.0105 * Math.sin(a))
        }),
        0.0115,
        'linen',
        { sides: 6, tint: x < 0.5 ? 0.24 : 0.5 },
      )
}

bake(new URL('../../src/places/bridge/shops/enamel.bin', import.meta.url), {
  finishes: ['wood', 'glaze', 'goods', 'cloth'],
  low: V(-1.85, 0.15, -1.36),
  dims: [170, 166, 66],
  below: (q) => q.y < 0.17 || (q.z < -0.02 && (q.y < stage - 0.01 || q.y > ceiling)),
})
