import { BufferGeometry, Float32BufferAttribute } from 'three'
import { Form, letters, raised, type XYZ } from '../cours/form.ts'
import { line, smooth } from '../../kit/signs/pen.ts'
import { bush, globe } from '../../plants/gardens.ts'
import { annexe, basin, body, face, front, steps, tower } from '../../world/asturienne.ts'

// The pavilion of the Asturienne des Mines, clad from step to dome in the zinc that the company
// rolled. All of the front is read from A47889, the only photograph: reeded towers, the wave of the
// eave, dome, label, door with its frame of flowers, and the fountains with their shells. The
// rim of the bowed canopy on the right side shows beside the tower. The wide windows under it, the
// back and the low room behind follow plan VI in plain sheets, which is inferred.
type P = readonly [number, number]
// The large scan of A47889 shows the sheets in a neutral grey, no yellow in them.
// Weathered: beside the gilt frame of the door they are nearly as light as the gold, which is dull.
const zinc = 0x757571,
  worn = 0x6a6a6a,
  // Solder in the seams catches the light, paler than the sheets.
  joint = 0xb3b2a7,
  // Between two sheets it is darker than they are, a thin grey line (A47889).
  gap = 0x5d5e5c,
  gold = 0x897645,
  gilt = 0x8a713c,
  ochre = 0x66604e,
  iron = 0x46433d
const { PI, cos, sin, abs, hypot } = Math
const deg = 180 / PI
// The two waves: height at the ends, rise in the middle, half the length and how full the crest is.
type Wave = { low: number; rise: number; half: number; full: number }
const eave: Wave = { low: 5.41, rise: 0.83, half: 2.95, full: 0.6 }
const crown: Wave = { low: 4.91, rise: 0.52, half: 2.09, full: 1.3 }
const wave = (w: Wave, x: number) =>
  w.low + w.rise * Math.max(0, (1 + cos((PI * Math.min(abs(x), w.half)) / w.half)) / 2) ** w.full

export function asturienne() {
  const f = new Form(42)
  walls(f)
  for (const s of [-1, 1]) {
    corner(f, s)
    fountain(f, s)
  }
  label(f)
  door(f)
  flowers(f)
  for (const s of [-1, 1]) f.at(0, 0, 0, -90 * s, () => side(f, s))
  roof(f)
  f.at(0.08, 0, 0, 0, () => dome(f))
  stairs(f)
  return f
}

const sheet = (f: Form, tone = zinc) => f.use('zinc', tone, f.vary(0.2))
// Sheets of zinc over a wall that runs from 0 to `long` along x and looks along z, laid in courses.
const courses = [0.15, 0.9, 1.66, 2.42, 3.17, 3.93, 4.68] as const
function clad(f: Form, long: number, top: number, wide = 1.32) {
  f.use('zinc', gap)
  f.box(long / 2, 0, -0.1, long, top, 0.2)
  const n = Math.max(1, Math.round(long / wide))
  const rows = [...courses.filter((y) => y < top - 0.2), top]
  for (let j = 1; j < rows.length; j++)
    for (let i = 0; i < n; i++) {
      sheet(f)
      f.box(
        ((i + 0.5) * long) / n,
        rows[j - 1] + 0.004,
        0.004,
        long / n - 0.007,
        rows[j] - rows[j - 1] - 0.007,
        0.012,
        0.003,
      )
    }
}
// The same between two points of the plan, seen from outside with `a` on the left.
const wall = (f: Form, a: P, b: P, top: number) =>
  f.at(a[0], 0, a[1], Math.atan2(b[1] - a[1], b[0] - a[0]) * deg, () =>
    clad(f, hypot(b[0] - a[0], b[1] - a[1]), top),
  )

function walls(f: Form) {
  const xs = Array.from({ length: 41 }, (_, i) => -front + (i * front) / 20)
  // Behind the label and up to the soffit in one piece with the opening of the door.
  f.use('zinc', gap)
  f.slab(
    [
      [-front, 0],
      [-0.84, 0],
      [-0.84, 3.5],
      [0.84, 3.5],
      [0.84, 0],
      [front, 0],
      ...xs.map((x) => [x, wave(eave, x) - 0.12]).reverse(),
    ],
    face - 0.24,
    0.236,
  )
  for (const s of [-1, 1]) {
    for (let j = 1; j < courses.length; j++) {
      sheet(f)
      const [a, b] = [courses[j - 1], courses[j]]
      f.box(s * 2.085, a + 0.004, face - 0.004, 0.66, b - a - 0.008, 0.012, 0.003)
    }
    // From the front back to the reeds.
    sheet(f, worn)
    const [p, q]: P[] = [
      [s * front, face],
      [s * 2.6, 3.3],
    ]
    const foot: [XYZ, XYZ] = [
      [p[0], 0, p[1]],
      [q[0], 0, q[1]],
    ]
    const up: [XYZ, XYZ] = [
      [p[0], 5.4, p[1]],
      [q[0], 5.4, q[1]],
    ]
    if (s > 0) f.quad(foot[0], foot[1], up[1], up[0])
    else f.quad(foot[1], foot[0], up[0], up[1])
  }
  // Sheets above the label, cut by both waves.
  for (const [a, b] of [
    [-front, -1.55],
    [-1.55, -0.55],
    [-0.55, 0.55],
    [0.55, 1.55],
    [1.55, front],
  ]) {
    sheet(f)
    const row = Array.from({ length: 11 }, (_, i) => a + 0.004 + ((b - a - 0.008) * i) / 10)
    f.slab(
      [
        ...row.map((x) => [x, abs(x) < 2.0 ? wave(crown, x) - 0.1 : 4.684]),
        ...row.map((x) => [x, wave(eave, x) - 0.13]).reverse(),
      ],
      face - 0.01,
      0.012,
    )
  }
  const { half, cut, high } = body
  wall(f, [half, -cut], [cut, -half], high)
  wall(f, [cut, -half], [-cut, -half], high)
  wall(f, [-cut, -half], [-half, -cut], high)
  const { half: w, back, high: h } = annexe
  wall(f, [w, -half], [w, back], h)
  wall(f, [w, back], [-w, back], h)
  wall(f, [-w, back], [-w, -half], h)
  sheet(f, worn)
  f.box(0, h, (back - half) / 2, 2 * w + 0.16, 0.07, half - back - 2 * half + 0.16, 0.01)
}

// A tower of sixteen half-round reeds on a block of its own, with a flat cap.
function corner(f: Form, s: number) {
  const { x, z } = tower
  f.use('zinc', joint)
  f.lathe(
    s * x,
    z,
    [
      [1.05, 0.55],
      [6.5, 0.55],
    ],
    24,
  )
  const reed = (X: number, Z: number, from: number, to: number) => {
    for (const [a, b] of [
      [from, 3.62],
      [3.625, to],
    ]) {
      sheet(f)
      f.lathe(
        X,
        Z,
        [
          [a, 0.112],
          [b, 0.112],
        ],
        14,
      )
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) * 2 * PI) / 16
    reed(s * x + 0.535 * sin(a), z + 0.535 * cos(a), 1.12, 6.5)
    // Bright yellow lines stand in some of the furrows.
    const b = (i * 2 * PI) / 16
    f.use('metal', i % 2 ? 0x615a3d : 0x81703d)
    f.lathe(
      s * x + 0.578 * sin(b),
      z + 0.578 * cos(b),
      [
        [1.12, 0.006],
        [6.48, 0.006],
      ],
      5,
    )
  }
  reed(s * 2.6, 3.46, 0.5, 5.3)
  sheet(f)
  f.lathe(
    s * x,
    z,
    [
      [6.49, 0.5],
      [6.49, 0.66],
      [6.49, 0.66],
      [6.515, 0.66],
      [6.515, 0.605],
      [6.515, 0.605],
      [6.735, 0.605],
      [6.76, 0.58],
    ],
    40,
  )
  f.use('zinc', 0x6a6a54)
  f.lathe(
    s * x,
    z,
    [
      [6.76, 0.58],
      [6.775, 0.45],
    ],
    40,
  )
  sheet(f)
  f.lathe(
    s * x,
    z,
    [
      [6.775, 0.45],
      [6.85, 0.4],
      [6.93, 0.29],
      [6.985, 0.15],
      [7.0, 0],
    ],
    40,
  )
  // The block, cut across the corner where the shell hangs.
  const plan: P[] = [
    [2.98, 2.98],
    [2.98, 4.1],
    [3.52, 4.1],
    [4.1, 3.52],
    [4.1, 2.98],
  ]
  // Its face there is left out here: the shell is hollowed into it, see fountain().
  if (s > 0) prism(f, plan, 0, 1.62, 2)
  else prism(f, plan.map(([a, b]): P => [-a, b]).reverse(), 0, 1.62, 1)
  f.use('zinc', worn)
  f.box(s * 2.8, 0, 3.55, 0.44, 1.12, 0.6, 0.006)
}
// A block over an outline that runs anticlockwise as drawn with x to the right and z up.
function prism(f: Form, plan: readonly P[], low: number, high: number, open = -1) {
  plan.forEach(([x, z], i) => {
    if (i === open) return
    const [X, Z] = plan[(i + 1) % plan.length]
    sheet(f)
    f.quad([x, low, z], [X, low, Z], [X, high, Z], [x, high, z])
  })
  for (let i = 1; i < plan.length - 1; i++) {
    const [a, b, c] = [plan[0], plan[i], plan[i + 1]]
    f.tri([a[0], high, a[1]], [b[0], high, b[1]], [c[0], high, c[1]])
  }
}

// A shell of beaten zinc on the cut corner, a scalloped bowl under it and the great basin below.
function fountain(f: Form, s: number) {
  f.at(0, 0, 0, -45 * s, () => {
    const back = 5.388
    const niche = {
      x: 0,
      base: 0.42,
      spring: 1.08,
      apex: 1.42,
      half: 0.3,
      out: 0.055,
      lip: 0.1,
      deep: 0.13,
    }
    hollow(f, back, niche)
    pierced(f, back, niche)
    // Two small ones stand side by side in it, their heads bent forward like hooks.
    for (const e of [-1, 1])
      hollow(f, back, {
        x: 0.112 * e,
        base: 0.42,
        spring: 0.74,
        apex: 0.865,
        half: 0.106,
        out: 0.035,
        lip: 0.1,
        deep: 0.08,
      })
    // Scrolls where the shell meets the bowl.
    for (const e of [-1, 1]) {
      f.use('zinc', 0x67665d)
      f.tube(
        Array.from({ length: 22 }, (_, i): XYZ => {
          const a = (i / 21) * 3.4 * PI,
            r = 0.066 * (1 - 0.8 * (i / 21))
          return [e * (0.335 + r * cos(a)), 0.56 + r * sin(a), back + 0.03]
        }),
        0.016,
        7,
      )
    }
    const z = back + 0.24
    sheet(f, worn)
    f.lathe(
      0,
      z,
      [
        [0.08, 0.258],
        [0.14, 0.267],
        [0.36, 0.335],
        [0.4, 0.344],
      ],
      32,
    )
    f.lathe(
      0,
      z,
      [
        [0.4, 0.344],
        [0.415, 0.396],
        [0.45, 0.421],
        [0.475, 0.417],
        [0.48, 0.396],
        [0.46, 0.361],
        [0.43, 0.258],
        [0.42, 0],
      ],
      72,
      0.035,
      12,
    )
    // Pale drops on the tips of the scallops.
    for (let i = 0; i < 12; i++) {
      const a = (i * 2 * PI) / 12
      f.use('metal', 0x8a8164)
      f.tube(
        [
          [0.405 * sin(a), 0.483, z + 0.405 * cos(a)],
          [0.437 * sin(a), 0.468, z + 0.437 * cos(a)],
          [0.442 * sin(a), 0.43, z + 0.442 * cos(a)],
        ],
        (t) => 0.011 + 0.006 * sin(PI * t),
        6,
      )
    }
  })
  const rim = s > 0 ? basin : basin.map(([x, z]): P => [-x, z]).reverse()
  const mid: P = [s * 4.12, 4.12]
  const inner = rim.map(([x, z]): P => [mid[0] + 0.89 * (x - mid[0]), mid[1] + 0.89 * (z - mid[1])])
  const [low, high] = [0.05, 0.24]
  for (let i = 0; i < rim.length - 1; i++) {
    const [a, b, c, d] = [rim[i], rim[i + 1], inner[i + 1], inner[i]]
    f.use('stone', 0xbab199, f.vary(0.05))
    f.quad([a[0], high, a[1]], [b[0], high, b[1]], [c[0], high, c[1]], [d[0], high, d[1]])
    f.quad([d[0], high, d[1]], [c[0], high, c[1]], [c[0], 0, c[1]], [d[0], 0, d[1]])
    f.tube(
      [
        [a[0], high - 0.012, a[1]],
        [b[0], high - 0.012, b[1]],
      ],
      0.016,
      8,
    )
    // The outside is run and stained, light and rust brown in upright streaks.
    const n = Math.round(hypot(b[0] - a[0], b[1] - a[1]) / 0.055)
    for (let k = 0; k < n; k++) {
      const p = (t: number, y: number): XYZ => [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t]
      f.use(
        'stone',
        [0xa59d86, 0xada48c, 0x948b72, 0xb2a991, 0x9c937b][Math.floor(5 * f.random())],
        f.vary(0.08),
      )
      f.quad(p(k / n, 0), p((k + 1) / n, 0), p((k + 1) / n, high), p(k / n, high))
    }
  }
  // Bottom, dark with zinc.
  f.use('zinc', 0x5a5b50)
  for (let i = 1; i < inner.length - 1; i++)
    f.tri(
      [inner[0][0], low, inner[0][1]],
      [inner[i][0], low, inner[i][1]],
      [inner[i + 1][0], low, inner[i + 1][1]],
    )
  // Low netting of wire that keeps feet off: loops along the top, lozenges under them, thin posts.
  f.use('metal', 0x5e5c52)
  const far = rim.map(([x, z]): P => [mid[0] + 1.32 * (x - mid[0]), mid[1] + 1.32 * (z - mid[1])])
  for (let i = 1; i < far.length - 1; i++) {
    const [a, b] = [far[i - 1], far[i]]
    const long = hypot(b[0] - a[0], b[1] - a[1])
    const n = Math.max(1, Math.round(long / 0.11))
    for (let k = 0; k < n; k++)
      f.tube(
        Array.from({ length: 9 }, (_, j): XYZ => {
          const t = (k + (2 * j) / 8) / n
          return [
            a[0] + (b[0] - a[0]) * t,
            0.2 + 0.1 * sin((PI * j) / 8) ** 0.7,
            a[1] + (b[1] - a[1]) * t,
          ]
        }),
        0.0028,
        4,
      )
    const on = (t: number, y: number): XYZ => [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t]
    for (let k = -2; k <= n; k++)
      for (const [from, to] of [
        [0.02, 0.2],
        [0.2, 0.02],
      ]) {
        const [u, v] = [Math.max(0, k / n), Math.min(1, (k + 2) / n)]
        const y = (t: number) => from + ((to - from) * (t * n - k)) / 2
        if (v > u) f.tube([on(u, y(u)), on(v, y(v))], 0.0022, 3)
      }
    for (let k = 0; k <= Math.round(long); k++)
      f.tube(
        [on(k / Math.max(1, Math.round(long)), 0), on(k / Math.max(1, Math.round(long)), 0.34)],
        0.007,
        5,
      )
  }
}
// A hollow with a round head in the plane `back`, its rim `out` before it and `lip` at the top, and
// `deep` behind it in the middle. The sheet is beaten in faint upright furrows (A47889).
type Hollow = Record<'x' | 'base' | 'spring' | 'apex' | 'half' | 'out' | 'lip' | 'deep', number>
const [straight, round] = [5, 10]
// Height, half the width, how far the rim stands out and the depth, row by row from the foot.
const rowOf = (h: Hollow, j: number) => {
  const a = (Math.max(0, j - straight) / round) * (PI / 2)
  const up = sin(a)
  return {
    y:
      j < straight ? h.base + ((h.spring - h.base) * j) / straight : h.spring + (h.apex - h.spring) * up,
    wide: h.half * Math.max(0.001, cos(a)),
    rim: h.out + (h.lip - h.out) * up * up,
    deep: h.deep * cos(a),
  }
}
function hollow(f: Form, back: number, h: Hollow) {
  const rows = straight + round,
    n = 20
  const at = (i: number, j: number, thick = 0): XYZ => {
    const { y, wide, rim, deep } = rowOf(h, j),
      a = (PI * i) / n
    const furrow = 0.004 * cos(9 * a) * sin(a)
    return [h.x - wide * cos(a), y, back + rim - (rim + deep + furrow) * sin(a) + thick]
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < rows; j++) {
      f.use('zinc', worn, 1 - 0.12 * (j / rows))
      f.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1))
      f.quad(at(i + 1, j, -0.01), at(i, j, -0.01), at(i, j + 1, -0.01), at(i + 1, j + 1, -0.01))
    }
  // The rim is rolled over a wire and rubbed bright.
  f.use('metal', 0x817250)
  f.tube(
    [
      ...Array.from({ length: rows }, (_, j) => at(0, j)),
      ...Array.from({ length: rows + 1 }, (_, j) => at(n, rows - j)),
    ],
    0.04 * h.half ** 0.6,
    6,
  )
}
// The cut face of the block round such a hollow, and the sheet from there out to its rim.
function pierced(f: Form, back: number, h: Hollow) {
  const wide = 0.41,
    high = 1.62,
    rows = straight + round
  sheet(f)
  f.quad([-wide, 0, back], [wide, 0, back], [wide, h.base, back], [-wide, h.base, back])
  for (let j = 0; j < rows; j++) {
    const [a, b] = [rowOf(h, j), rowOf(h, j + 1)]
    // Points of the outline go up the side and in along the top.
    const edge = (k: number): P => {
      const t = Math.max(0, k - straight) / round
      if (k <= straight) return [wide, rowOf(h, k).y]
      return t < 0.5 ? [wide, h.spring + (high - h.spring) * 2 * t] : [wide * (2 - 2 * t), high]
    }
    const [p, q] = [edge(j), edge(j + 1)]
    f.quad([-p[0], p[1], back], [-a.wide, a.y, back], [-b.wide, b.y, back], [-q[0], q[1], back])
    f.quad([a.wide, a.y, back], [p[0], p[1], back], [q[0], q[1], back], [b.wide, b.y, back])
    f.quad(
      [-a.wide, a.y, back],
      [-a.wide, a.y, back + a.rim],
      [-b.wide, b.y, back + b.rim],
      [-b.wide, b.y, back],
    )
    f.quad(
      [a.wide, a.y, back + a.rim],
      [a.wide, a.y, back],
      [b.wide, b.y, back],
      [b.wide, b.y, back + b.rim],
    )
  }
}

// A moulding that follows a wave: its section as [below the wave, z], from the back over the front.
function moulding(f: Form, w: Wave, section: readonly (readonly [number, number, number?])[], n = 72) {
  for (let i = 0; i < n; i++) {
    const [a, b] = [-w.half + (2 * w.half * i) / n, -w.half + (2 * w.half * (i + 1)) / n]
    const [ya, yb] = [wave(w, a), wave(w, b)]
    for (let k = 1; k < section.length; k++) {
      const [[d, z, c], [D, Z]] = [section[k - 1], section[k]]
      f.use('zinc', c ?? zinc)
      f.quad([a, ya - D, Z], [b, yb - D, Z], [b, yb - d, z], [a, ya - d, z])
    }
  }
  for (const s of [-1, 1]) {
    const y = wave(w, w.half)
    f.use('zinc', zinc)
    for (let k = 1; k < section.length - 1; k++) {
      const p = (j: number): XYZ => [s * w.half, y - section[j][0], section[j][1]]
      if (s > 0) f.tri(p(0), p(k + 1), p(k))
      else f.tri(p(0), p(k), p(k + 1))
    }
  }
}
// Place on a wave with the slope there: `t` along it, `up` across it.
const along = (w: Wave, x: number, t: number, up: number, drop: number, z: number): XYZ => {
  const g = (wave(w, x + 0.02) - wave(w, x - 0.02)) / 0.04,
    k = 1 / hypot(1, g)
  return [x + (t - g * up) * k, wave(w, x) - drop + (g * t + up) * k, z]
}
const bead = (f: Form, [x, y, z]: XYZ, r: number) =>
  f.lathe(
    x,
    z,
    [
      [y - r, 0],
      [y - 0.6 * r, 0.8 * r],
      [y + 0.1 * r, r],
      [y + 0.7 * r, 0.7 * r],
      [y + r, 0],
    ],
    7,
  )

function label(f: Form) {
  const row = Array.from({ length: 41 }, (_, i) => -1.89 + (3.78 * i) / 40)
  sheet(f)
  f.slab(
    [[-1.89, 3.88], [1.89, 3.88], ...row.map((x) => [x, wave(crown, x) - 0.2]).reverse()],
    face,
    0.17,
  )
  // Seams, and the mitred border of the ends. Paler than the sheets, no white lines.
  f.use('zinc', 0x9c9b93)
  // The solder is rubbed flat, 2 cm wide on the broad sheets.
  for (const x of [-0.48, 0.48, -1.26, 1.26])
    f.box(x, 3.9, face + 0.17, 0.014, wave(crown, x) - 4.14, 0.001)
  for (const s of [-1, 1])
    f.bar([s * 1.76, 4.06, face + 0.171], [s * 1.89, 3.88, face + 0.171], 0.005, 0.002)
  moulding(f, crown, [
    [0, face, worn],
    [0, 4.27],
    [0.035, 4.27, worn],
    [0.045, 4.245],
    [0.185, 4.225, worn],
    [0.195, 4.25],
    [0.23, 4.25, worn],
    [0.23, face],
  ])
  // A twisted cord of leaves runs along it.
  for (let i = 0; i < 66; i++) {
    const x = -2.03 + (4.06 * (i + 0.5)) / 66
    f.use('metal', gold, f.vary(0.15))
    f.tube(
      [
        along(crown, x, -0.036, -0.026, 0.12, 4.236),
        along(crown, x, 0, 0.002, 0.12, 4.252),
        along(crown, x, 0.036, 0.028, 0.12, 4.236),
      ],
      (t) => 0.006 + 0.011 * sin(PI * t),
      6,
    )
  }
  const z = face + 0.175
  // Raised and washed with a dull ochre, hardly lighter than the zinc. Both lines were set by
  // hand: the S reaches over and under its neighbours in one long sweep (the scan of A47889).
  f.use('zinc', 0x908870)
  letters(f, 'COMPAGNIE', -0.41, 4.61, z, 1.06, 0.2, 0.021, 0.014)
  letters(f, 'ROYALE', 0.56, 4.61, z, 0.74, 0.2, 0.021, 0.014)
  letters(f, 'A', -1.115, 4.19, z, 0.13, 0.235, 0.024, 0.014)
  letters(f, 'TURIENNE', -0.375, 4.19, z, 1.07, 0.235, 0.024, 0.014)
  letters(f, 'DES', 0.34, 4.19, z, 0.25, 0.11, 0.015, 0.014)
  letters(f, 'MINE', 0.79, 4.19, z, 0.53, 0.235, 0.024, 0.014)
  for (const x of [-0.98, 1.115]) {
    const sweep = [
      [0.062, 0.243],
      [0.02, 0.252],
      [-0.036, 0.222],
      [-0.04, 0.168],
      [0.006, 0.112],
      [0.038, 0.052],
      [0.026, -0.018],
      [-0.022, -0.052],
      [-0.062, -0.046],
    ] as const
    const path = smooth(
      sweep.map(([u, v]) => [x + u, 4.19 + v]),
      5,
    )
    raised(f, [line(path, 0.022)], z - 0.007, z + 0.007)
  }
  for (const s of [-1, 1]) star(f, s * 1.51, 4.31, face + 0.17)
}
// The star of the company in a square of beaded tendrils.
function star(f: Form, x: number, y: number, z: number) {
  f.use('zinc', ochre)
  f.box(x, y - 0.235, z, 0.47, 0.47, 0.004)
  f.use('metal', gold)
  for (const e of [-1, 1]) {
    f.box(x + e * 0.232, y - 0.24, z + 0.004, 0.012, 0.48, 0.012)
    f.box(x, y + (e > 0 ? 0.228 : -0.24), z + 0.004, 0.476, 0.012, 0.012)
    // Little leaves up the sides, and two scrolls that meet at the top.
    for (let i = 0; i < 13; i++) {
      f.use('metal', gold, f.vary(0.12))
      const h = y - 0.2 + 0.031 * i
      f.tube(
        [
          [x + e * 0.22, h, z + 0.008],
          [x + e * 0.16, h + 0.012, z + 0.012],
        ],
        (t) => 0.009 * (1 - 0.6 * t),
        5,
      )
    }
    f.tube(
      Array.from({ length: 18 }, (_, i): XYZ => {
        const a = PI / 2 + (i / 17) * 2.6 * PI,
          r = 0.055 * (1 - 0.7 * (i / 17))
        return [x + e * (0.09 - r * cos(a)), y + 0.15 + r * sin(a), z + 0.012]
      }),
      0.008,
      6,
    )
    f.tube(
      Array.from({ length: 14 }, (_, i): XYZ => {
        const a = (i / 13) * 2.2 * PI,
          r = 0.045 * (1 - 0.7 * (i / 13))
        return [x + e * (0.09 + r * cos(a)), y - 0.175 + r * sin(a), z + 0.012]
      }),
      0.008,
      6,
    )
  }
  // Five points with a ridge down each.
  f.use('zinc', 0x818181)
  const p = (i: number): XYZ => {
    const a = (i * PI) / 5,
      r = i % 2 ? 0.062 : 0.145
    return [x + r * sin(a), y + r * cos(a) - 0.01, z + 0.006]
  }
  for (let i = 0; i < 10; i++) f.tri([x, y - 0.01, z + 0.038], p(i + 1), p(i))
}

function door(f: Form) {
  // Three flat bands beside the flowers, each a little behind the last, on a plain foot.
  for (const s of [-1, 1]) {
    for (const [a, b, z] of [
      [1.245, 1.41, 4.0],
      [1.41, 1.575, 4.035],
      [1.575, 1.76, 4.07],
    ]) {
      sheet(f)
      f.box(s * ((a + b) / 2), 0.64, (face + z) / 2, b - a - 0.004, 3.24, z - face, 0.008)
    }
    sheet(f)
    f.box(s * 1.305, 0.13, (3.72 + 4.13) / 2, 0.93, 0.515, 0.41, 0.006)
    // The reveal, dark, and the gilt frame.
    sheet(f, worn)
    f.box(s * 0.87, 0.15, 3.84, 0.08, 3.4, 0.24)
    f.use('metal', gilt, f.vary(0.05))
    f.box(s * 0.87, 0.62, face + 0.035, 0.085, 2.94, 0.09, 0.012)
  }
  f.use('metal', gilt)
  f.box(0, 3.465, face + 0.035, 1.825, 0.095, 0.09, 0.012)
  // Nothing of the inside shows on the plate, only trees and chairs mirrored on black. The pane is
  // clear, so a dark board closes the room behind it.
  f.use('wood', 0x0b0b0a, 0.95)
  f.box(0, 0.15, 3.63, 1.72, 3.38, 0.02)
  f.use('pane', 0x1b1d1c)
  f.box(0, 0.15, 3.7, 1.7, 3.36, 0.02)
  grille(f)
}
// Wrought iron before the glass: a crown in a frame of six sides above, two leaves with waved
// bars and gilt bosses below.
function grille(f: Form) {
  const z = 3.755
  const dark = () => f.use('metal', iron, f.vary(0.06))
  dark()
  f.box(0, 0.15, z, 1.66, 0.14, 0.05, 0.005)
  for (const [y, h] of [
    [2.64, 0.035],
    [2.5, 0.06],
  ])
    f.box(0, y, z, 1.66, h, 0.05, 0.005)
  f.box(0, 0.15, z, 0.07, 2.36, 0.055, 0.008)
  for (const s of [-1, 1]) f.box(s * 0.805, 0.15, z, 0.05, 3.32, 0.05, 0.005)
  f.box(0, 3.43, z, 1.66, 0.04, 0.05, 0.005)
  const waves = (a: number, b: number, y: number) => {
    for (const d of [0, 0.045, 0.09])
      f.tube(
        Array.from({ length: 19 }, (_, i): XYZ => [
          a + ((b - a) * i) / 18,
          y + d + 0.007 * sin((i / 18) * 5 * PI),
          z + 0.01,
        ]),
        0.0085,
        6,
      )
  }
  for (const s of [-1, 1]) {
    dark()
    for (const x of [0.46, 0.53, 0.6]) {
      f.box(s * x, 0.29, z, 0.013, 2.21, 0.02, 0.002)
      f.box(s * x, 2.67, z, 0.013, 0.77, 0.02, 0.002)
    }
    waves(s * 0.36, s * 0.79, 3.03)
    waves(s * 0.2, s * 0.79, 2.1)
    waves(s * 0.2, s * 0.79, 0.7)
    // Pointed leaves climb the middle bar.
    for (let i = 0; i < 11; i++) {
      const y = 0.42 + 0.145 * i
      if (y > 2.0 && y < 2.25) continue
      dark()
      for (const e of [-1, 1])
        f.tube(
          [
            [s * 0.53, y, z + 0.012],
            [s * 0.53 + e * 0.04, y + 0.045, z + 0.02],
            [s * 0.53 + e * 0.045, y + 0.095, z + 0.012],
          ],
          (t) => 0.012 * (1 - 0.8 * t),
          5,
        )
    }
    // Curls beside the frame of the crown.
    for (const [x, r] of [
      [0.36, 0.05],
      [0.72, 0.045],
    ])
      f.tube(
        [
          ...Array.from({ length: 10 }, (_, i): XYZ => {
            const a = 0.25 * PI + (i / 9) * 1.15 * PI
            return [s * (x + 0.02 + r * cos(a)), 2.85 + r * sin(a), z + 0.012]
          })
            .reverse()
            .reverse(),
          [s * (x - 0.02), 2.67, z + 0.012],
        ],
        0.012,
        6,
      )
    for (const [y, r] of [
      [2.12, 1],
      [0.74, 0.9],
    ]) {
      const x = s * 0.135
      f.at(x, y, z + 0.03, 0, () => {
        dark()
        ringed(f, 0.078 * r, 0.009)
        ringed(f, 0.055 * r, 0.006)
        f.use('metal', 0xd0b878)
        ball(f, 0, 0, 0.02, 0.036 * r)
      })
    }
  }
  dark()
  const six: P[] = [
    [-0.34, 3.19],
    [-0.16, 3.3],
    [0.16, 3.3],
    [0.34, 3.19],
    [0.235, 2.74],
    [-0.235, 2.74],
  ]
  six.forEach(([x, y], i) => {
    const [X, Y] = six[(i + 1) % 6]
    f.bar([x, y, z + 0.012], [X, Y, z + 0.012], 0.02, 0.02)
  })
  for (const x of [-0.115, 0, 0.115]) ball(f, x, 3.365, z + 0.01, 0.03)
  // The crown, gilt.
  f.use('metal', 0xc7ab68)
  const g = z + 0.03
  f.box(0, 2.79, g, 0.33, 0.03, 0.03, 0.006)
  f.box(0, 2.835, g, 0.31, 0.016, 0.03, 0.006)
  for (let i = 0; i < 9; i++) ball(f, -0.14 + 0.035 * i, 2.827, g + 0.018, 0.011)
  for (const s of [-1, 1]) {
    f.tube(
      [
        [s * 0.15, 2.85, g],
        [s * 0.19, 2.94, g],
        [s * 0.23, 3.05, g],
        [s * 0.17, 3.1, g + 0.01],
        [0, 3.12, g + 0.01],
      ],
      0.013,
      7,
    )
    f.tube(
      [
        [s * 0.085, 2.85, g + 0.01],
        [s * 0.11, 2.94, g + 0.015],
        [s * 0.125, 3.04, g + 0.015],
        [s * 0.07, 3.1, g + 0.012],
        [0, 3.12, g + 0.01],
      ],
      0.012,
      7,
    )
    // Lilies stand on the band.
    f.tube(
      [
        [s * 0.045, 2.85, g + 0.01],
        [s * 0.055, 2.89, g + 0.012],
        [s * 0.04, 2.91, g + 0.012],
      ],
      0.009,
      6,
    )
  }
  f.tube(
    [
      [0, 2.85, g + 0.012],
      [0, 2.96, g + 0.018],
      [0, 3.12, g + 0.012],
    ],
    (t) => 0.018 - 0.008 * abs(2 * t - 1),
    7,
  )
  ball(f, 0, 3.155, g, 0.032)
  f.box(0, 3.185, g, 0.022, 0.095, 0.018, 0.004)
  f.box(0, 3.225, g, 0.07, 0.022, 0.018, 0.004)
}
const ball = (f: Form, x: number, y: number, z: number, r: number) =>
  f.lathe(
    x,
    z,
    Array.from({ length: 9 }, (_, i) => [y - r * cos((i * PI) / 8), r * sin((i * PI) / 8)]),
    14,
  )
function ringed(f: Form, r: number, thick: number, x = 0, y = 0, z = 0) {
  f.tube(
    Array.from({ length: 21 }, (_, i): XYZ => [
      x + r * cos((i * PI) / 10),
      y + r * sin((i * PI) / 10),
      z,
    ]),
    thick,
    6,
  )
}

// Round the door: stamped zinc, touched with gold. One strip repeats: hooked stems with ribs across
// them, two leaves pleated like shells, a rose with its bud. It is traced from the large scan of
// A47889 set square, in millimetres from the middle of the band and from the top of each stem.
// Both sides carry the same strip, the right one half a beat later. The head is mirrored.
type Spot = readonly [number, number]
type Put = (u: number, v: number, h: number) => XYZ
const beat = 0.955
const stemA: Spot[] = [
  [95, -62],
  [112, -30],
  [86, -2],
  [30, 2],
  [-30, -32],
  [-84, -94],
  [-117, -186],
  [-122, -284],
  [-116, -376],
  [-104, -440],
]
const stemB: Spot[] = [
  [-22, -46],
  [-34, -18],
  [18, 0],
  [84, -26],
  [126, -90],
  [152, -190],
  [166, -294],
  [166, -384],
  [156, -470],
]
const hook: Spot[] = [
  [-925, 3562],
  [-879, 3680],
  [-800, 3773],
  [-708, 3832],
  [-603, 3858],
  [-497, 3845],
  [-418, 3799],
  [-372, 3733],
  [-366, 3680],
  [-396, 3656],
]
const rise: Spot[] = [
  [-445, 3667],
  [-392, 3588],
  [-300, 3575],
  [-182, 3588],
  [-89, 3641],
  [-30, 3720],
  [-4, 3825],
]
const stalk: Spot[] = [
  [-1195, 3759],
  [-1076, 3687],
  [-997, 3628],
  [-955, 3568],
]
function flowers(f: Form) {
  const z = face + 0.02
  // Dark in its hollows, which part the stems and leaves (A47889).
  f.use('zinc', 0x504d40)
  for (const s of [-1, 1]) f.box(s * 1.077, 0.64, face, 0.335, 3.24, 0.04)
  f.box(0, 3.55, face, 1.84, 0.33, 0.04)
  for (const s of [-1, 1]) {
    // Small leaves cover the ground between.
    for (let i = 0; i < 230; i++) {
      const [u, v] = [(i * 0.618034) % 1, i / 230]
      leaflet(f, s * (0.94 + 0.275 * u), 0.7 + 2.85 * v, z - 0.003, f.random() * 2 * PI)
    }
    for (let i = 0; i < 90; i++)
      leaflet(
        f,
        s * (0.03 + 0.9 * (i / 90)),
        3.59 + 0.25 * ((i * 0.618034) % 1),
        z - 0.003,
        f.random() * 2 * PI,
      )
    const at =
      (top: number): Put =>
      (u, v, h) => [(s < 0 ? -1.107 : 1.089) + u / 1000, top + v / 1000, z + h]
    for (let k = 0; k < 4; k++) {
      const [a, b] = s < 0 ? [3.521, 3.048] : [3.004, 3.53]
      if (a - k * beat > 1) shells(f, at(a - k * beat))
      if (b - k * beat > 1.05) rose(f, at(b - k * beat))
    }
    const head: Put = (u, v, h) => [-s * (u / 1000), v / 1000, z + h]
    for (const line of [hook, rise, stalk]) ribbed(f, line, head, 0.023)
    pleats(
      f,
      head,
      [-682, 3707],
      [
        [-735, 3700],
        [-722, 3588],
        [-660, 3578],
        [-590, 3575],
        [-560, 3640],
      ],
      11,
    )
    pleats(
      f,
      head,
      [-458, 3615],
      [
        [-470, 3560],
        [-570, 3600],
        [-583, 3650],
        [-540, 3710],
        [-470, 3730],
      ],
      10,
    )
    whorl(f, head, -978, 3786, 0.058)
    whorl(f, head, -162, 3753, 0.062)
    knob(f, head, -293, 3700, 0.026)
  }
}
// The half with the two pleated leaves.
function shells(f: Form, put: Put) {
  ribbed(f, stemA, put, 0.025)
  pleats(
    f,
    put,
    [12, -96],
    [
      [-40, -60],
      [-77, -165],
      [-90, -240],
      [-72, -322],
      [44, -256],
      [140, -205],
      [168, -196],
      [134, -110],
      [84, -70],
    ],
    15,
  )
  pleats(
    f,
    put,
    [70, -268],
    [
      [14, -272],
      [-44, -330],
      [-52, -400],
      [-24, -460],
      [40, -478],
      [96, -456],
      [120, -400],
      [116, -330],
    ],
    11,
    0.012,
  )
  // A half ring of short points, and two small scrolls in gold.
  f.use('metal', gold, f.vary(0.1))
  for (let i = 0; i < 9; i++) {
    const a = 0.3 + (i / 8) * 3.6,
      [u, v] = [148 + 30 * cos(a), -402 + 34 * sin(a)]
    f.tube([put(148 + 14 * cos(a), -402 + 16 * sin(a), 0.004), put(u, v, 0.024)], 0.0065, 5)
  }
  curl(f, put, -30, -532, 30)
  for (const d of [0, 14])
    f.tube([put(-112 + d, -505, 0.008), put(-56 + d, -580, 0.018), put(-10 + d, -632, 0.008)], 0.0055, 5)
}
// The half with the rose.
function rose(f: Form, put: Put) {
  ribbed(f, stemB, put, 0.025)
  blade(
    f,
    put,
    [
      [30, -52],
      [-10, -120],
      [16, -196],
      [88, -186],
      [74, -110],
    ],
    0x858585,
  )
  whorl(f, put, -2, -280, 0.066)
  knob(f, put, -100, -372, 0.03)
  // Two leaves with a slit between them.
  blade(
    f,
    put,
    [
      [-52, -386],
      [-46, -440],
      [-20, -478],
      [66, -492],
      [20, -430],
    ],
    0x6f706e,
  )
  blade(
    f,
    put,
    [
      [-64, -420],
      [-60, -500],
      [-20, -524],
      [40, -520],
      [-14, -474],
    ],
    0x6a6a66,
  )
  curl(f, put, -104, -520, 26)
}
// A stem with ribs across it. It thins out towards both ends.
function ribbed(f: Form, line: Spot[], put: Put, r: number) {
  const path: XYZ[] = [],
    girth: number[] = []
  let run = 0
  for (let i = 0; i < line.length - 1; i++) {
    const [p, q, a, b] = [
      line[Math.max(0, i - 1)],
      line[i],
      line[i + 1],
      line[Math.min(line.length - 1, i + 2)],
    ]
    const long = hypot(a[0] - q[0], a[1] - q[1]),
      n = Math.max(2, Math.round(long / 6))
    for (let k = i ? 1 : 0; k <= n; k++) {
      const t = k / n
      const mid = (c: 0 | 1) =>
        0.5 *
        (2 * q[c] +
          (a[c] - p[c]) * t +
          (2 * p[c] - 5 * q[c] + 4 * a[c] - b[c]) * t * t +
          (3 * q[c] - p[c] - 3 * a[c] + b[c]) * t ** 3)
      path.push(put(mid(0), mid(1), 0.012))
      girth.push(run + long * t)
    }
    run += long
  }
  f.use('metal', 0x82775a, f.vary(0.08))
  const size = (t: number) => {
    const at = girth[Math.round(t * (girth.length - 1))]
    const ends = Math.min(1, 0.45 + at / 130, 0.3 + (run - at) / 150)
    return r * ends * (0.72 + 0.42 * abs(sin((PI * at) / 24)))
  }
  f.tube(path, size, 7)
}
// A leaf pleated like a shell, from its stalk to a scalloped rim that stands off the ground.
function pleats(f: Form, put: Put, [u, v]: Spot, rim: Spot[], n: number, lift = 0) {
  const lengths = rim.map((p, i) => (i ? hypot(p[0] - rim[i - 1][0], p[1] - rim[i - 1][1]) : 0))
  const total = lengths.reduce((a, b) => a + b)
  const edge = (t: number): Spot => {
    let left = t * total
    for (let i = 1; i < rim.length; i++) {
      if (left <= lengths[i] || i === rim.length - 1) {
        const k = left / lengths[i]
        return [
          rim[i - 1][0] + (rim[i][0] - rim[i - 1][0]) * k,
          rim[i - 1][1] + (rim[i][1] - rim[i - 1][1]) * k,
        ]
      }
      left -= lengths[i]
    }
    return rim[0]
  }
  f.use('zinc', 0x7b7b78, f.vary(0.08))
  const m = 2 * n
  const point = (i: number, k: number): XYZ => {
    const [a, b] = edge(i / m),
      ridge = i % 2,
      t = [0.06, 0.5, ridge ? 1.03 : 0.95][k]
    return put(
      u + (a - u) * t,
      v + (b - v) * t,
      lift + [0.012, 0.024, 0.022][k] + (ridge ? 0.008 * t : -0.004 * t),
    )
  }
  const [c, d] = [edge(0), edge(1)]
  // Counter-clockwise from the front, whichever way the rim was traced and the head is turned.
  const [p, q] = [put(...c, 0), put(...d, 0)]
  const mid = put(...edge(0.5), 0)
  const turn = (mid[0] - p[0]) * (q[1] - p[1]) - (mid[1] - p[1]) * (q[0] - p[0]) > 0
  const quad = (a: XYZ, b: XYZ, e: XYZ, g: XYZ) => (turn ? f.quad(a, b, e, g) : f.quad(g, e, b, a))
  for (let i = 0; i < m; i++) {
    for (const k of [0, 1]) quad(point(i, k), point(i, k + 1), point(i + 1, k + 1), point(i + 1, k))
    const down = (e: XYZ): XYZ => [e[0], e[1], e[2] - 0.03 - lift]
    quad(point(i, 2), down(point(i, 2)), down(point(i + 1, 2)), point(i + 1, 2))
  }
}
// A small leaf with a sharp fold along its middle: tip, one side, foot, other side.
function blade(f: Form, put: Put, outline: Spot[], tone: number) {
  f.use('zinc', tone, f.vary(0.08))
  const mean = [0, 1].map((c) => outline.reduce((t, p) => t + p[c], 0) / outline.length)
  const top = put(mean[0], mean[1], 0.032)
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length]
    f.tri(put(...p, 0.012), put(...q, 0.012), top)
    f.quad(put(...p, 0), put(...q, 0), put(...q, 0.012), put(...p, 0.012))
  })
}
// A rose: a rim of round petals, a deep gold ring and a bud.
function whorl(f: Form, put: Put, u: number, v: number, r: number) {
  const n = 40
  const rings: [number, number, number][] = [
    [1, 0, 0],
    [1, 0.016, 0],
    [0.86, 0.03, 0x7f7a62],
    [0.68, 0.034, 0x84774f],
    [0.55, 0.012, 0x6a5b34],
    [0.36, 0.014, gilt],
    [0.24, 0.03, 0x8c8160],
    [0.02, 0.034, 0x8c8160],
  ]
  const point = (i: number, k: number): XYZ => {
    const a = (i * 2 * PI) / n,
      lobe = k < 3 ? 0.93 + 0.09 * abs(cos(4.5 * a)) : 1
    const R = 1000 * r * rings[k][0] * lobe
    return put(u + R * cos(a), v + R * sin(a), rings[k][1])
  }
  const flip = put(1, 0, 0)[0] < put(0, 0, 0)[0]
  for (let k = 1; k < rings.length; k++) {
    f.use(k > 2 && k < 6 ? 'metal' : 'zinc', rings[Math.max(2, k)][2], f.vary(0.05))
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [point(i, k - 1), point(i + 1, k - 1), point(i + 1, k), point(i, k)]
      if (flip) f.quad(d, c, b, a)
      else f.quad(a, b, c, d)
    }
  }
}
function knob(f: Form, put: Put, u: number, v: number, r: number) {
  const [x, y, z] = put(u, v, 0)
  f.use('zinc', 0x868679)
  f.at(x, y, z, 0, () => ball(f, 0, 0, 0.004, r))
}
function curl(f: Form, put: Put, u: number, v: number, r: number) {
  f.use('metal', gold, f.vary(0.1))
  f.tube(
    Array.from({ length: 14 }, (_, i): XYZ => {
      const t = i / 13,
        a = 2.4 * PI * t
      return put(u + r * (1 - 0.6 * t) * cos(a), v + r * (1 - 0.6 * t) * sin(a), 0.014)
    }),
    (t) => 0.011 * (1 - 0.4 * t),
    6,
  )
}
// One small leaf with a rib, a few of them touched with gold.
function leaflet(f: Form, x: number, y: number, z: number, a: number) {
  const long = 0.095 * f.vary(0.3),
    gold = f.random() < 0.3
  f.use(gold ? 'metal' : 'zinc', gold ? 0x786c48 : 0x74736a, f.vary(0.14))
  f.tube(
    [0, 0.35, 0.7, 1].map((t): XYZ => [
      x + long * (t - 0.5) * cos(a) - 0.012 * sin(PI * t) * sin(a),
      y + long * (t - 0.5) * sin(a) + 0.012 * sin(PI * t) * cos(a),
      z + 0.001 + 0.008 * sin(PI * t),
    ]),
    (t) => 0.003 + 0.016 * sin(PI * Math.min(1, 0.1 + 0.85 * t)),
    5,
  )
}

// A side, drawn with z outward: a wide window from pier to pier under a canopy bowed like a segment
// of a circle. The four edges of the canopy in A47889 agree with these numbers to a pixel.
const canopy = { y: 5.397, high: 0.222, half: 3.01, out: 1.19 } as const
function side(f: Form, s: number) {
  const { half } = body
  // The wall runs from the tower to the cut corner, which lies at the other end on the left side.
  const [from, to] = s > 0 ? [-2.75, body.cut] : [-body.cut, 2.75]
  const wide = 1.62
  const [sill, lintel] = [courses[2], courses[6]]
  f.use('zinc', joint)
  for (const [a, b, low, high] of [
    [from, -wide, 0, canopy.y],
    [wide, to, 0, canopy.y],
    [-wide, wide, 0, sill],
    [-wide, wide, lintel, canopy.y],
  ])
    f.box((a + b) / 2, low, half - 0.1, b - a, high - low, 0.2)
  const rows = [...courses, canopy.y]
  const tiles = (a: number, b: number, n: number, first: number, last: number) => {
    for (let j = first; j < last; j++)
      for (let i = 0; i < n; i++) {
        sheet(f)
        f.box(
          a + ((i + 0.5) * (b - a)) / n,
          rows[j] + 0.004,
          half + 0.004,
          (b - a) / n - 0.007,
          rows[j + 1] - rows[j] - 0.007,
          0.012,
          0.003,
        )
      }
  }
  tiles(from, -wide, 1, 0, 7)
  tiles(wide, to, 1, 0, 7)
  tiles(-wide, wide, 3, 0, 2)
  tiles(-wide, wide, 3, 6, 7)
  // Frame and bars of the window, plain.
  f.use('glass', 0x2a2e2c)
  f.box(0, sill, half - 0.2, 2 * wide, lintel - sill, 0.02)
  f.use('metal', iron)
  for (const x of [-wide + 0.03, -wide / 3, wide / 3, wide - 0.03])
    f.box(x, sill, half - 0.16, 0.05, lintel - sill, 0.06, 0.004)
  for (const y of [sill, courses[5], lintel - 0.05])
    f.box(0, y, half - 0.16, 2 * wide, 0.05, 0.06, 0.004)
  sheet(f, worn)
  f.box(0, sill - 0.05, half + 0.03, 2 * wide + 0.1, 0.05, 0.14, 0.006)

  const { y, high, half: w, out } = canopy
  const r = (w * w + out * out) / (2 * out)
  const end = Math.asin(w / r)
  // A point of the rim: `t` from end to end, `off` outward.
  const rim = (t: number, h: number, off: number): XYZ => {
    const a = end * t
    return [(r + off) * sin(a), h, half + out - r + (r + off) * cos(a)]
  }
  const n = 60
  const edge: [number, number, number?][] = [
    [y + high + 0.02, -0.12, worn],
    [y + high, -0.01],
    [y + high - 0.02, 0.012],
    [y + high - 0.035, -0.012, 0x8d8b7a],
    [y + 0.04, -0.03],
    [y + 0.028, 0.004],
    [y, 0],
    [y, -0.06, worn],
    [y + 0.05, -0.1, 0x7d7d74],
  ]
  for (let i = 0; i < n; i++) {
    const [a, b] = [-1 + (2 * i) / n, -1 + (2 * (i + 1)) / n]
    for (let k = 1; k < edge.length; k++) {
      const [[h, o, c], [H, O]] = [edge[k - 1], edge[k]]
      f.use('zinc', c ?? zinc)
      f.quad(rim(a, H, O), rim(b, H, O), rim(b, h, o), rim(a, h, o))
    }
    // Soffit and top, back to the wall.
    const [p, q] = [rim(a, y + 0.05, -0.1), rim(b, y + 0.05, -0.1)]
    const [P, Q] = [rim(a, y + high + 0.02, -0.12), rim(b, y + high + 0.02, -0.12)]
    f.use('zinc', 0x606059)
    f.quad([p[0], p[1], half - 0.6], [q[0], q[1], half - 0.6], q, p)
    sheet(f, worn)
    f.quad(P, Q, [Q[0], Q[1], half - 0.6], [P[0], P[1], half - 0.6])
  }
  // The strings of beads that show on the rim, as along the front.
  const waves = 28
  for (let i = 0; i < waves; i++) {
    const at = (u: number, h: number): XYZ => rim(-0.985 + (1.97 * (i + u)) / waves, y + h, -0.018)
    for (let k = 0; k < 4; k++) {
      f.use('zinc', 0x777667, f.vary(0.08))
      f.tube(
        [0, 0.25, 0.5, 0.75, 1].map((t) =>
          at(0.05 + 0.85 * t, 0.15 - 0.022 * k - (0.055 - 0.012 * k) * sin(PI * t)),
        ),
        0.0065,
        5,
      )
    }
    f.use('metal', gold, f.vary(0.12))
    for (let k = 0; k < 8; k++) {
      const t = k / 7
      bead(f, at(0.35 + 0.6 * t, 0.155 - 0.1 * t ** 1.5), 0.0115)
    }
  }
}

function roof(f: Form) {
  // The front eave, a wave from tower to tower, and the roof that runs back from it to the dome.
  moulding(f, eave, [
    [0, 2.1, worn],
    [0, 4.31, worn],
    [-0.012, 4.35],
    [0.012, 4.37],
    [0.024, 4.35],
    [0.142, 4.335, 0x77725c],
    [0.155, 4.36],
    [0.175, 4.35, worn],
    [0.19, 4.3, worn],
    [0.13, 3.99, 0x606059],
    [0.17, 3.97, 0x606059],
    [0.17, 3.93],
  ])
  // Flat blocks under it, half a metre apart, and waves of leaves with a string of beads on each along its edge.
  for (let i = -5; i < 5; i++) {
    const x = (i + 0.5) * 0.51
    sheet(f)
    // They lie on the wave, not level.
    const at = (t: number, drop: number, z: number): XYZ => {
      const [px, py] = along(eave, x, t, 0, drop, z)
      return [px, py, z]
    }
    const [l, r] = [-0.16, 0.16]
    f.quad(at(l, 0.182, 4.02), at(r, 0.182, 4.02), at(r, 0.182, 4.2), at(l, 0.182, 4.2))
    f.quad(at(l, 0.182, 4.2), at(r, 0.182, 4.2), at(r, 0.15, 4.2), at(l, 0.15, 4.2))
    f.quad(at(l, 0.182, 4.02), at(l, 0.182, 4.2), at(l, 0.15, 4.2), at(l, 0.15, 4.02))
    f.quad(at(r, 0.182, 4.2), at(r, 0.182, 4.02), at(r, 0.15, 4.02), at(r, 0.15, 4.2))
  }
  const n = 25
  for (let i = 0; i < n; i++) {
    const x = -2.9 + (5.8 * (i + 0.5)) / n
    // A running wave: each leaf hangs from the last bead of the one before it to its own last bead,
    // with two folds along its edge.
    const hang = (t: number, up: number, out: number): XYZ =>
      along(
        eave,
        x,
        -0.116 + 0.232 * t,
        0.02 - 0.05 * t + up - (0.052 - 0.5 * up) * sin(PI * t),
        0.076,
        out,
      )
    sheet(f)
    for (let j = 0; j < 12; j++)
      for (let k = 0; k < 2; k++) {
        const at = (t: number, c: number) => hang(t, 0.05 * c, 4.366 - 0.012 * c)
        f.quad(
          at(j / 12, k / 2),
          at((j + 1) / 12, k / 2),
          at((j + 1) / 12, (k + 1) / 2),
          at(j / 12, (k + 1) / 2),
        )
      }
    for (let k = 0; k < 3; k++) {
      f.use('zinc', k ? 0x5d5c55 : 0x47463f, f.vary(0.08))
      f.tube(
        Array.from({ length: 9 }, (_, j) => hang(j / 8, 0.018 * k, 4.362)),
        k ? 0.0045 : 0.007,
        5,
      )
    }
    // Beads that grow towards its end fall over it from the upper edge.
    f.use('metal', gold, f.vary(0.12))
    for (let k = 0; k < 8; k++) {
      const t = k / 7
      bead(
        f,
        along(eave, x, -0.035 + 0.145 * t, 0.056 - 0.02 * t - 0.07 * t ** 2.4, 0.08, 4.374),
        0.0115 + 0.0075 * t,
      )
    }
  }
  // A plain cornice round the rest, and the flat roof within.
  const { half, cut, high } = body
  const line: P[] = [
    [half, 2.8],
    [half, -cut],
    [cut, -half],
    [-cut, -half],
    [-half, -cut],
    [-half, 2.8],
  ]
  for (let i = 2; i < line.length - 1; i++) {
    const [a, b] = [line[i - 1], line[i]]
    const long = hypot(b[0] - a[0], b[1] - a[1])
    f.at(a[0], 0, a[1], Math.atan2(b[1] - a[1], b[0] - a[0]) * deg, () => {
      sheet(f, worn)
      f.box(long / 2, high - 0.02, 0.06, long + 0.14, 0.05, 0.34, 0.008)
      sheet(f)
      f.box(long / 2, high + 0.03, 0.1, long + 0.2, 0.13, 0.42, 0.012)
    })
  }
  sheet(f, worn)
  const deck: P[] = [[3.2, 3.0], ...line, [-3.2, 3.0]]
  for (let i = 1; i < deck.length - 1; i++) {
    const [a, b, c] = [deck[0], deck[i], deck[i + 1]]
    f.tri([a[0], high + 0.12, a[1]], [b[0], high + 0.12, b[1]], [c[0], high + 0.12, c[1]])
  }
}

// Height and radius of the dome from its foot to the collar, fitted to both sides of its outline.
const curve: P[] = [
  [5.3, 3.62],
  [5.6, 3.49],
  [5.9, 3.33],
  [6.2, 3.16],
  [6.5, 2.96],
  [6.8, 2.75],
  [7.1, 2.54],
  [7.3, 2.4],
  [7.5, 2.25],
  [7.7, 2.07],
  [7.9, 1.82],
  [8.0, 1.67],
  [8.1, 1.52],
  [8.2, 1.38],
  [8.3, 1.24],
  [8.4, 1.07],
  [8.51, 0.88],
]
const reach = (y: number) => {
  const i = Math.max(
    1,
    curve.findIndex(([h]) => h >= y),
  )
  const [[a, r], [b, R]] = [curve[i - 1], curve[i]]
  return r + ((R - r) * (y - a)) / (b - a)
}
function dome(f: Form) {
  // Three tiers of sheets, lapped, then a collar of tongues and three rings.
  const tiers = [
    [5.3, 6.62],
    [6.62, 7.22],
    [7.22, 8.0],
    [8.0, 8.51],
  ]
  for (const [i, [low, high]] of tiers.entries()) {
    sheet(f)
    const k = 1 - 0.0025 * i
    f.lathe(
      0,
      0,
      [
        [low, reach(low) * k + 0.012],
        ...Array.from({ length: 10 }, (_, j) => {
          const y = low + ((high - low) * (j + 1)) / 10
          return [y, reach(y) * k + 0.012]
        }),
      ],
      108,
    )
  }
  // The laps show as dark lines from below (A47889).
  for (const y of [6.62, 7.22]) {
    f.use('zinc', 0x4c4d49)
    f.tube(
      Array.from({ length: 65 }, (_, j): XYZ => {
        const a = (j * PI) / 32
        return [(reach(y) + 0.013) * sin(a), y, (reach(y) + 0.013) * cos(a)]
      }),
      0.0075,
      4,
    )
  }
  for (let i = 0; i < 16; i++) {
    const a = ((11.25 + 22.5 * i) * PI) / 180
    const at = (y: number, out: number): XYZ => [(reach(y) + out) * sin(a), y, (reach(y) + out) * cos(a)]
    // Round and darker than the sheets, so that they stand out from below (A47889).
    f.use('zinc', 0x5c5d59, f.vary(0.1))
    f.tube(
      Array.from({ length: 15 }, (_, j) => at(5.4 + (2.42 * j) / 14, 0.024)),
      0.036,
      7,
    )
    f.use('metal', 0x6b6343)
    f.tube(
      Array.from({ length: 15 }, (_, j) => {
        const p = at(5.4 + (2.42 * j) / 14, 0.02)
        return [p[0] + 0.033 * cos(a), p[1], p[2] - 0.033 * sin(a)] as const
      }),
      0.005,
      5,
    )
    // Ribs with two bosses and with one take turns from the middle of the front to both sides.
    for (const y of Math.min(i, 15 - i) % 2 ? [6.9] : [7.37, 6.65]) {
      const r = reach(y)
      f.at(0, 0, 0, -(11.25 + 22.5 * i), () => {
        f.use('zinc', 0x4c4d49)
        f.box(0, y - 0.1, r + 0.05, 0.115, 0.12, 0.15, 0.01)
        sheet(f)
        f.box(0, y + 0.005, r + 0.055, 0.155, 0.032, 0.2, 0.01)
        f.box(0, y + 0.037, r + 0.045, 0.12, 0.024, 0.16, 0.01)
      })
    }
  }
  // Four tongues between two ribs.
  const n = 64
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * PI) / n
    const p = (t: number, y: number, out: number): XYZ => {
      const w = a + (t * PI) / n
      const r = reach(y) + out
      return [r * sin(w), y, r * cos(w)]
    }
    sheet(f)
    const rows: [number, number, number][] = [
      [8.49, 0.94, 0.03],
      [8.1, 0.94, 0.045],
      [7.81, 0.9, 0.06],
      [7.765, 0.55, 0.062],
    ]
    for (let k = 1; k < rows.length; k++) {
      const [[y, w, o], [Y, W, O]] = [rows[k - 1], rows[k]]
      f.quad(p(-W, Y, O), p(W, Y, O), p(w, y, o), p(-w, y, o))
      f.quad(p(W, Y, O), p(W, Y, 0), p(w, y, 0), p(w, y, o))
      f.quad(p(-W, Y, 0), p(-W, Y, O), p(-w, y, o), p(-w, y, 0))
    }
    f.quad(p(-0.55, 7.765, 0), p(0.55, 7.765, 0), p(0.55, 7.765, 0.062), p(-0.55, 7.765, 0.062))
    // Each has a raised border that runs round its tip.
    f.tube(
      [
        p(-0.72, 8.44, 0.04),
        p(-0.72, 8.1, 0.05),
        p(-0.68, 7.85, 0.064),
        p(-0.4, 7.805, 0.066),
        p(0.4, 7.805, 0.066),
        p(0.68, 7.85, 0.064),
        p(0.72, 8.1, 0.05),
        p(0.72, 8.44, 0.04),
      ],
      0.011,
      4,
    )
  }
  sheet(f)
  f.lathe(
    0,
    0,
    [
      [8.49, 0.74],
      [8.52, 0.74],
      [8.52, 0.74],
      [8.53, 0.66],
      [8.6, 0.66],
      [8.61, 0.71],
      [8.61, 0.71],
      [8.7, 0.715],
      [8.7, 0.715],
      [8.71, 0.69],
      [8.725, 0.69],
      [8.735, 0.72],
      [8.735, 0.72],
      [8.82, 0.725],
      [8.82, 0.725],
      [8.83, 0.7],
      [8.845, 0.7],
      [8.855, 0.735],
      [8.855, 0.735],
      [8.905, 0.735],
      [8.92, 0.715],
      [8.92, 0.715],
      [8.96, 0.5],
      [8.98, 0],
    ],
    56,
  )
}

function stairs(f: Form) {
  for (const { y, z, wide, short } of steps) {
    f.use('stone', 0xa9a291, f.vary(0.04))
    const line: P[] = [
      [-wide, 3.7],
      [-wide, z - 0.32],
      [-short, z],
      [short, z],
      [wide, z - 0.32],
      [wide, 3.7],
    ]
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]]
      f.quad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], y, b[1]], [a[0], y, a[1]])
    }
    for (let i = 1; i < line.length - 1; i++) {
      const [a, b, c] = [line[0], line[i], line[i + 1]]
      f.tri([a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]])
    }
  }
}

export function asturiennePlants() {
  for (const s of [-1, 1]) globe(s * 2.33, 5, 1.26, 1.18, 0.03)
  // Shrubs drawn on the plan beside and behind it, dark on the right of the plate, with small
  // leaves and hardly higher than the block of the fountain.
  for (const [x, z, r, h] of [
    [5.5, -1.8, 0.8, 2.3],
    [6.6, -0.4, 0.9, 2.2],
    [7.4, -1.5, 0.9, 2.4],
    [4.9, -3.6, 0.8, 2.1],
    [4.1, -4.9, 0.8, 2.0],
    [6.3, -2.9, 0.9, 2.4],
    [7.9, 0.5, 0.8, 1.9],
  ])
    bush(x, z, r, 0.8 * h, 0, true)
}

// The water in the two basins, as flat fans that end under the rim.
export const asturienneWater = () =>
  [-1, 1].map((s) => {
    const rim = (s > 0 ? basin : basin.map(([x, z]): P => [-x, z]).reverse()).map(([x, z]): P => [
      s * 4.12 + 0.93 * (x - s * 4.12),
      4.12 + 0.93 * (z - 4.12),
    ])
    const at: number[] = [],
      up: number[] = [],
      uv: number[] = []
    for (let i = 1; i < rim.length - 1; i++)
      for (const [x, z] of [rim[0], rim[i], rim[i + 1]]) {
        at.push(x, 0, z)
        up.push(0, 1, 0)
        uv.push(x, z)
      }
    const shape = new BufferGeometry()
    shape.setAttribute('position', new Float32BufferAttribute(at, 3))
    shape.setAttribute('normal', new Float32BufferAttribute(up, 3))
    shape.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    return { level: 0.17, shape }
  })
