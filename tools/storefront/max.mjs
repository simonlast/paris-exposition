// Fourrures MAX, plot WN6. Bakes src/max.bin from the 1925 plate. Metres in
// the shop's own frame: x to the right, y up from the deck and z towards the
// avenue, with 0 at the jamb faces and the river front at -5.5. Positions come
// from the plate through the fitted camera. See research/storefronts.md.
import { readFileSync } from 'node:fs'
import { CatmullRomCurve3, ShapeUtils, Vector2 } from 'three'
import { V, drape, floor, ellipsoid } from './cloth.mjs'
import { blend, capsule, egg, mesh } from './figure.mjs'
import { pose, on, stock } from './parts.mjs'
import { salon } from '../../src/maxPlan.ts'

const kit = stock(new URL('./max.json', import.meta.url))
const { parts, part, grid, box, tube, lathe, emit, random, bake } = kit
const { half, posts, transom, door, stage, ground, depth, top, sill, pane } = salon
const sign = JSON.parse(readFileSync(new URL('./max-sign.json', import.meta.url)))
const tau = 2 * Math.PI

// The two fronts and their windows are alike, each read from its own side.
// The photograph sees the river front from within, as a half turn of this one.
function turned(list) {
  for (const g of list)
    parts.push({
      ...g,
      p: g.p.map((q) => V(-q.x, q.y, -depth - q.z)),
      index: [...g.index],
      uv: [...g.uv],
    })
}

// What stands at both fronts, and what the plate shows at one of them only.
const both = []
const pair = (make) => {
  const from = parts.length
  make()
  both.push(...parts.slice(from))
}

const bar = (x0, x1, y0, y1, z0, z1, region = 'nickel', finish = 'gloss', tint = 1, bevel = 0.0025) =>
  box(
    pose((x0 + x1) / 2, y0, (z0 + z1) / 2),
    x1 - x0,
    y1 - y0,
    z1 - z0,
    region,
    region,
    bevel,
    finish,
    tint,
  )

// White metal glazing bars. Each post has a broad face, a quirk and a bead.
pair(() => {
  for (const x of posts) {
    bar(x - 0.026, x + 0.01, sill, top, -0.05, 0.012)
    bar(x + 0.01, x + 0.018, sill, top, -0.05, 0.0, 'iron')
    bar(x + 0.018, x + 0.028, sill, top, -0.05, 0.01)
  }
  for (const s of [-1, 1]) {
    // Stepped iron jamb, with a bright fillet on each arris.
    const at = (a, b, z0, z1, region, finish = 'gloss') =>
      s < 0
        ? bar(-half - b, -half - a, 0.2, top, z0, z1, region, finish)
        : bar(half + a, half + b, 0.2, top, z0, z1, region, finish)
    at(-0.004, 0.006, -0.05, 0.008, 'nickel')
    at(0.006, 0.04, -0.05, 0.002, 'iron')
    at(0.04, 0.056, -0.05, 0.034, 'nickel')
    at(0.056, 0.088, -0.05, 0.022, 'iron')
    at(0.088, 0.096, -0.05, 0.05, 'mount')
  }
  // Transom of the side lights, then the deeper head of the door.
  for (const [a, b] of [
    [-half, posts[0]],
    [posts[1], half],
  ]) {
    bar(a, b, transom - 0.024, transom, -0.045, 0.01)
    bar(a, b, transom - 0.036, transom - 0.024, -0.045, -0.004, 'iron')
    bar(a, b, transom - 0.044, transom - 0.036, -0.045, 0.004)
  }
  bar(posts[0] + 0.028, posts[1] - 0.026, door.head, transom - 0.004, -0.045, 0.014)
  bar(posts[0] + 0.028, posts[1] - 0.026, door.head - 0.014, door.head, -0.045, -0.006, 'iron')
  // Door leaf: a slim bright edge inside a dark rebate.
  const [l, r] = door.leaf
  bar(posts[0] + 0.028, l, sill + 0.01, door.head - 0.014, -0.045, -0.012, 'iron')
  bar(r, posts[1] - 0.026, sill + 0.01, door.head - 0.014, -0.045, -0.012, 'iron')
  bar(l, l + 0.009, sill + 0.01, door.head - 0.014, -0.045, 0.004)
  bar(r - 0.009, r, sill + 0.01, door.head - 0.014, -0.045, 0.004)
  bar(l, r, door.head - 0.024, door.head - 0.014, -0.045, 0.004)
  bar(l, r, sill, sill + 0.034, -0.045, 0.006)
  // Lever and its rose, 1.34 m up on the left of the leaf.
  bar(l - 0.022, l + 0.002, 1.29, 1.4, -0.012, 0.006)
  tube([V(l - 0.01, 1.345, 0), V(l - 0.01, 1.345, 0.05)], 0.0085, 'nickel', {
    finish: 'gloss',
    sides: 10,
  })
  tube(
    [
      V(l - 0.026, 1.345, 0.05),
      V(l + 0.03, 1.347, 0.053),
      V(l + 0.085, 1.345, 0.05),
      V(l + 0.118, 1.341, 0.045),
    ],
    (t) => 0.0088 - 0.002 * t,
    'nickel',
    { finish: 'gloss', sides: 10 },
  )
  // Sill: a bright rail, a hollow and the foot rail on the stone.
  bar(-half, half, sill - 0.034, sill, -0.05, 0.018)
  bar(-half, half, 0.236, sill - 0.034, -0.05, -0.002, 'mount', 'goods')
  bar(-half, half, 0.212, 0.236, -0.05, 0.03)
})

// The bars of the fanlight spell M A X. Each is a thin iron strip on edge,
// strung along its front with glass beads.
pair(() => {
  const y0 = transom + 0.004,
    y1 = top - 0.03
  const letters = [
    [
      [-1.7, y1],
      [-1.7, y0],
    ],
    [
      [-1.66, y1],
      [-1.214, y0],
    ],
    [
      [-1.214, y0],
      [-0.752, y1],
    ],
    [
      [-0.7, y1],
      [-0.7, y0],
    ],
    [
      [-0.543, y0],
      [-0.052, y1],
    ],
    [
      [-0.02, y1],
      [0.478, y0],
    ],
    [
      [-0.476, 2.777],
      [0.415, 2.777],
    ],
    [
      [0.645, y0],
      [1.606, y1],
    ],
    [
      [1.645, y0],
      [0.66, y1],
    ],
  ]
  for (const [a, b] of letters) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      turn = Math.atan2(b[0] - a[0], b[1] - a[1])
    box(pose(a[0], a[1], -0.004, 0, 0, -turn), 0.024, l, 0.05, 'iron', 'iron', 0.002, 'gloss')
    const n = Math.floor(l / 0.0152)
    const o = part('gloss', 'glass', { fill: 0.75, tint: 1.12 })
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        x = a[0] + (b[0] - a[0]) * t,
        y = a[1] + (b[1] - a[1]) * t,
        z = 0.0275,
        r = 0.0066
      const c = 0.5 + 0.3 * random()
      const q = [
        [r, 0, 0],
        [0, r, 0],
        [-r, 0, 0],
        [0, -r, 0],
      ].map(([u, v]) => o.v(x + u, y + v, z, c, c))
      const front = o.v(x, y, z + r * 1.1, c + 0.1, c)
      for (let k = 0; k < 4; k++) o.f(q[k], q[(k + 1) % 4], front)
    }
    o.done()
  }
})

// The wrought panel on the door, hung from two rods.
{
  const f = pose(-0.033, 1.518, 0.022)
  const mm = 0.001
  const layer = {
    pale: [0, 0.0052, 'gilt', 1.3],
    guess: [0, 0.0052, 'gilt', 1.26],
    dark: [-0.005, 0.0026, 'iron', 1],
  }
  const cross = (p, a, b) => (a.x - p.x) * (b.y - p.y) - (a.y - p.y) * (b.x - p.x)
  for (const s of sign.shapes) {
    const [z0, rise, region, tint] = layer[s.kind]
    const o = part('gloss', region, { frame: f, tint })
    const ring = (q, solid) => {
      const v = q.map(([x, y]) => new Vector2(x, y))
      if (ShapeUtils.isClockWise(v) === solid) v.reverse()
      return v
    }
    const loops = [ring(s.outline, true), ...s.holes.map((h) => ring(h, false))]
    const every = loops.flat()
    // How far the hammered edge rolls in before it meets the opposite side.
    const inset = loops.map((v) =>
      v.map((p, i) => {
        const a = v[(i + v.length - 1) % v.length],
          b = v[(i + 1) % v.length]
        const n = new Vector2(a.y - b.y, b.x - a.x).normalize()
        let room = 4.4
        for (const w of loops)
          for (let k = 0; k < w.length; k++) {
            const c = w[k],
              d = w[(k + 1) % w.length]
            if (c === p || d === p) continue
            const e = new Vector2().subVectors(d, c),
              den = n.x * e.y - n.y * e.x
            if (Math.abs(den) < 1e-6) continue
            const t = ((c.x - p.x) * e.y - (c.y - p.y) * e.x) / den,
              u = ((c.x - p.x) * n.y - (c.y - p.y) * n.x) / den
            if (t > 0.05 && u >= 0 && u <= 1) room = Math.min(room, t * 0.42)
          }
        return { p, n, room }
      }),
    )
    const rows = [
      [0, -0.002],
      [0, 0.0006],
      [0.42, 0.72],
      [1, 1],
    ].map(([k, h], level) =>
      inset.map((v) =>
        v.map(({ p, n, room }) =>
          o.v(
            (p.x + n.x * room * k) * mm,
            (p.y + n.y * room * k) * mm,
            level < 2 ? z0 + h : z0 + 0.0006 + h * rise * Math.min(1, 0.3 + room / 4),
            0.2 + p.x / 900 + 0.3 * k,
            0.3 + p.y / 1200,
          ),
        ),
      ),
    )
    for (let l = 1; l < rows.length; l++)
      rows[l].forEach((v, j) => {
        const w = rows[l - 1][j]
        for (let i = 0; i < v.length; i++) {
          const k = (i + 1) % v.length
          o.f(w[i], w[k], v[k], v[i])
        }
      })
    const cap = rows.at(-1).flat(),
      foot = rows[0].flat()
    for (const t of ShapeUtils.triangulateShape(loops[0], loops.slice(1))) {
      const q = cross(every[t[0]], every[t[1]], every[t[2]]) > 0 ? t : [t[0], t[2], t[1]]
      o.f(...q.map((i) => cap[i]))
      o.f(...[...q].reverse().map((i) => foot[i]))
    }
    o.done()
  }
  for (const s of sign.stems)
    tube(
      s.map(([x, y]) => V(x * mm, y * mm, -0.0035)),
      0.0019,
      'iron',
      { finish: 'gloss', sides: 5, frame: f },
    )
  // The plate shows sky right up to the frame and none between the leaves, so
  // the figures stand on a solid dark sheet.
  {
    const head = Array.from({ length: 33 }, (_, i) => {
      const t = 1 - i / 32
      return new Vector2(-0.283 + 0.566 * t, 0.778 + 0.086 * Math.sin(Math.PI * t) ** 1.5)
    })
    const loop = [new Vector2(-0.283, 0.002), new Vector2(0.283, 0.002), ...head]
    for (const [z, flip] of [
      [-0.0062, false],
      [-0.0085, true],
    ]) {
      const o = part('gloss', 'iron', { frame: f, tint: 0.8 })
      const ids = loop.map((q) => o.v(q.x, q.y, z, q.x * 1.7 + 0.5, q.y))
      for (const t of ShapeUtils.triangulateShape(loop, []))
        o.f(
          ...(ShapeUtils.area(t.map((i) => loop[i])) > 0 !== flip ? t : [...t].reverse()).map(
            (i) => ids[i],
          ),
        )
      o.done()
    }
  }
  // Frame, its segmental head, the ledge over the name and two pairs of rods.
  const [x0, x1, y0, y1, crown] = [-0.283, 0.283, 0.002, 0.778, 0.864]
  const edge = (points, r = 0.0046) => tube(points, r, 'gilt', { finish: 'gloss', sides: 6, frame: f })
  edge([V(x0, y0, 0), V(x0, y1, 0)])
  edge([V(x1, y0, 0), V(x1, y1, 0)])
  edge([V(x0 - 0.0046, y0, 0), V(x1 + 0.0046, y0, 0)])
  edge([V(x0, 0.139, 0), V(x1, 0.139, 0)], 0.0026)
  // The head swells in the middle and turns out again at both shoulders.
  edge(
    Array.from({ length: 33 }, (_, i) => {
      const t = i / 32
      return V(x0 + (x1 - x0) * t, y1 + (crown - y1) * Math.sin(Math.PI * t) ** 1.5, 0)
    }),
  )
  const [l, r] = door.leaf
  for (const y of [1.627, 2.186]) {
    for (const [a, b] of [
      [l, -0.316],
      [0.25, r],
    ])
      tube([V(a, y, 0.02), V(b, y, 0.02)], 0.0052, 'nickel', { finish: 'gloss', sides: 7 })
    for (const x of [l, r]) bar(x - 0.007, x + 0.007, y - 0.03, y + 0.03, 0, 0.03)
  }
}

// Awning, drawn up. A bright front rail, the loop of canvas behind it and a
// short straight valance.
pair(() => {
  const [a, b] = [-1.86, 1.8]
  tube([V(a, 3.748, 0.139), V(b, 3.748, 0.139)], 0.0115, 'nickel', { finish: 'gloss', sides: 10 })
  const o = part('cloth', 'stripe')
  const line = [
    [0.012, 3.772],
    [0.07, 3.768],
    [0.124, 3.752],
    [0.131, 3.737],
    [0.118, 3.722],
    [0.085, 3.706],
    [0.055, 3.697],
    [0.048, 3.686],
    [0.047, 3.655],
    [0.049, 3.628],
  ]
  grid(
    o,
    122,
    line.length - 1,
    (u, v) => {
      const i = Math.round(v * (line.length - 1)),
        x = a + (b - a) * u
      const sag = i > 2 ? 0.004 * Math.sin(u * 47) + 0.003 * Math.sin(u * 113 + i * 0.4) : 0
      return [x, line[i][1] + (i > 3 ? sag : 0), line[i][0] + sag * 0.8]
    },
    (u, v) => [(u * (b - a) + 0.05) / 0.24, v * 3],
  )
  o.done()
  // Cord with its turned acorn beside the right jamb.
  tube([V(1.79, 3.72, 0.09), V(1.795, 3.0, 0.094), V(1.802, 2.33, 0.092)], 0.0032, 'cord', { sides: 5 })
  lathe(
    pose(1.803, 2.18, 0.092),
    [
      [0.0, 0],
      [0.012, 0.006],
      [0.02, 0.03],
      [0.021, 0.075],
      [0.013, 0.11],
      [0.015, 0.125],
      [0.006, 0.15],
      [0, 0.155],
    ],
    'shoe',
    10,
    'gloss',
  )
})

// Shallow stages under pale carpet. Each has a rounded edge and a free end
// that swings back in a curve. Both outlines were read from the plate.
function platform(outline, region, k) {
  const n = outline.length,
    r = 0.028
  const c = outline.map(([x, z], i) => {
    const a = outline[Math.max(0, i - 1)],
      b = outline[Math.min(n - 1, i + 1)]
    const t = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [x, z, -(b[1] - a[1]) / t, (b[0] - a[0]) / t]
  })
  const o = part('goods', region)
  const lip = [
    [0, ground],
    [0, stage - r],
    [r * 0.3, stage - r * 0.3],
    [r, stage],
  ]
  grid(
    o,
    n - 1,
    3,
    (u, v) => {
      const [x, z, nx, nz] = c[Math.round(u * (n - 1))],
        [d, y] = lip[3 - Math.round(v * 3)]
      return [x - nx * d, y, z - nz * d]
    },
    (u, v) => [(u * n * 0.08) / k, (v * 0.25) / k],
  )
  o.done()
  const t = part('goods', region)
  const rim = c.map(([x, z, nx, nz]) => new Vector2(x - nx * r, -(z - nz * r)))
  const wall = outline[0][0] < 0 ? -1.8 : 1.8
  const back = [new Vector2(wall, -outline.at(-1)[1]), new Vector2(wall, 0.045)]
  if (wall > 0) back.reverse()
  const loop = [...rim, ...back]
  const ids = loop.map((p) => t.v(p.x, stage, -p.y, p.x / k, p.y / k))
  for (const f of ShapeUtils.triangulateShape(loop, []))
    t.f(...(ShapeUtils.area(f.map((i) => loop[i])) > 0 ? f : [...f].reverse()).map((i) => ids[i]))
  t.done()
}
const spline = (points, n) => {
  const out = []
  for (let i = 0; i < points.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const p = (k) => points[Math.max(0, Math.min(points.length - 1, k))]
      const t = j / n
      out.push(
        [0, 1].map((d) => {
          const [a, b, c, e] = [p(i - 1)[d], p(i)[d], p(i + 1)[d], p(i + 2)[d]]
          return (
            0.5 *
            (2 * b +
              (c - a) * t +
              (2 * a - 5 * b + 4 * c - e) * t * t +
              (3 * b - a - 3 * c + e) * t ** 3)
          )
        }),
      )
    }
  out.push(points.at(-1))
  return out
}
const left = spline(
  [
    [-1.8, -0.05],
    [-1.2, -0.05],
    [-0.66, -0.055],
    [-0.53, -0.08],
    [-0.5, -0.2],
    [-0.628, -0.46],
    [-0.85, -0.88],
    [-1.06, -1.1],
    [-1.4, -1.3],
    [-1.8, -1.38],
  ],
  6,
)
const right = spline(
  [
    [0.62, -0.06],
    [0.66, -0.07],
    [0.72, -0.14],
    [0.76, -0.24],
    [0.8, -0.444],
    [0.84, -0.56],
    [0.97, -0.85],
    [1.2, -1.12],
    [1.5, -1.28],
    [1.8, -1.34],
  ],
  6,
)
pair(() => {
  platform(left, 'pile', 0.42)
  // The right one also runs along the glass to the wall.
  const o = [
    ...spline(
      [
        [1.8, -0.05],
        [1.2, -0.05],
        [0.7, -0.05],
      ],
      8,
    ).slice(0, -1),
    ...right.slice(1),
  ]
  platform([...o].reverse(), 'pile', 0.42)
})

// Round bases in black lacquer, one under each figure.
function base(x, z, r, y = stage) {
  lathe(
    pose(x, y, z),
    [
      [r - 0.004, 0],
      [r, 0.006],
      [r, 0.026],
      [r - 0.005, 0.034],
      [r - 0.018, 0.0375],
      [r - 0.02, 0.0375],
      [r * 0.5, 0.0378],
      [0, 0.038],
    ],
    'lacquer',
    48,
    'gloss',
  )
}

// Show card on its strut, leaning back a little.
pair(() => {
  const f = pose(0.022, ground + 0.004, -0.5, -0.13, 0.02)
  box(f, 0.5, 0.87, 0.012, 'cardback', 'card', 0.002)
  // Easel legs behind.
  for (const s of [-1, 1])
    tube([V(s * 0.17, 0.78, -0.014), V(s * 0.235, 0.0, -0.05)], 0.008, 'shoe', { frame: f, sides: 5 })
  tube([V(0, 0.7, -0.012), V(0, 0.03, -0.26)], 0.008, 'shoe', { frame: f, sides: 5 })
})
box(pose(-1.625, stage, -0.095, -0.2, 0.18), 0.195, 0.112, 0.004, 'cape', 'label', 0.001)

// Smooth solids, meshed and printed. The face takes its paint from the front.
function solid(
  d,
  low,
  high,
  region,
  { frame, cell = 0.006, finish = 'wax', tint = 1, uv, fill = 0, hidden = () => false } = {},
) {
  const g = mesh(d, low, high, cell),
    o = part(finish, region, { frame, tint, fill })
  // Skin that lies under hair or cloth is never seen, so it is left out.
  const kept = new Map()
  const at = (i) => {
    const p = g.p[i]
    if (!kept.has(i)) kept.set(i, o.v(p.x, p.y, p.z, ...(uv ? uv(p) : [p.x * 5 + p.z * 4, p.y * 4])))
    return kept.get(i)
  }
  const under = g.p.map(hidden)
  for (let i = 0; i < g.index.length; i += 3) {
    const t = [0, 1, 2].map((k) => g.index[i + k])
    if (!t.every((k) => under[k])) o.f(...t.map(at))
  }
  return o.done()
}
// Head in metres from the bridge of the nose, facing +z.
function head(frame, { painted = true, hair = 'blond', bob = true, cell = 0.0048 } = {}) {
  const E = (x, y, z, a, b, c) => egg(V(x, y, z), V(a, b, c))
  const C = (a, b, r, s) => capsule(V(...a), V(...b), r, s)
  const mirrored = (f) => (p) => f(V(Math.abs(p.x), p.y, p.z))
  const skull = blend(
    0.022,
    E(0, 0.026, -0.076, 0.07, 0.092, 0.092),
    E(0, -0.012, -0.05, 0.062, 0.082, 0.066),
    E(0, -0.066, -0.034, 0.041, 0.042, 0.05),
    E(0, -0.088, -0.012, 0.0165, 0.014, 0.016),
    mirrored(E(0.033, -0.026, -0.02, 0.02, 0.018, 0.018)),
    mirrored(C([0.012, 0.02, 0.006], [0.043, 0.015, -0.013], 0.0075, 0.0065)),
  )
  const nose = blend(
    0.007,
    C([0, 0.012, 0.005], [0, -0.024, 0.019], 0.0052, 0.0064),
    E(0, -0.0275, 0.018, 0.0075, 0.0068, 0.0082),
    mirrored(E(0.0088, -0.0285, 0.0095, 0.0052, 0.0052, 0.0062)),
  )
  const mouth = blend(
    0.0035,
    mirrored(C([0.002, -0.0482, 0.0118], [0.0165, -0.0512, 0.0035], 0.0036, 0.0018)),
    C([-0.007, -0.0562, 0.0098], [0.007, -0.0562, 0.0098], 0.0045),
  )
  const lids = mirrored(E(0.031, 0.0022, -0.0078, 0.0142, 0.0102, 0.0112))
  const sockets = mirrored(E(0.031, 0.003, 0.016, 0.0185, 0.0125, 0.0165))
  const neck = blend(
    0.03,
    C([0, -0.06, -0.066], [0, -0.17, -0.078], 0.043, 0.047),
    C([0, -0.17, -0.078], [0, -0.24, -0.07], 0.05, 0.09),
  )
  const flesh = (p) => {
    const a = blend(0.009, skull, nose)(p)
    const carved = -blend(0.001, sockets)(p)
    const k = 0.008,
      h = Math.max(k - Math.abs(a - carved), 0) / k
    const hollow = Math.max(a, carved) + (h * h * k) / 4
    return blend(
      0.012,
      blend(
        0.0035,
        blend(
          0.004,
          () => hollow,
          () => lids(p),
        ),
        () => mouth(p),
      ),
      () => neck(p),
    )(p)
  }
  // Waved hair, close to the skull, with a roll at the nape.
  const wave = (p) => 0.0022 * Math.sin(p.y * 160 + 26 * Math.atan2(p.x, p.z + 0.07) * 0.16)
  const shell = blend(
    0.014,
    E(0, 0.028, -0.079, 0.0765, 0.098, 0.0965),
    mirrored(E(0.064, -0.02, -0.056, 0.0155, bob ? 0.044 : 0.03, 0.034)),
    C([-0.034, -0.066, -0.142], [0.034, -0.066, -0.142], 0.02),
    E(0, -0.03, -0.12, 0.066, 0.058, 0.05),
  )
  const covered = (p) => Math.max(shell(p), Math.min(p.z + 0.028 + 0.35 * Math.abs(p.x), 0.05 - p.y))
  solid(flesh, V(-0.1, -0.235, -0.18), V(0.1, 0.13, 0.034), painted ? 'face' : 'wax', {
    frame,
    cell,
    tint: 1.06,
    hidden: (p) => p.y < -0.19 || (hair && covered(p) < -0.008),
    // 240 by 330 pixels at 0.75 mm. The sides and back run off the paint.
    uv: painted
      ? (p) => {
          const away = Math.max(0, -0.03 - p.z) * 0.9
          return [
            Math.max(0.01, Math.min(0.99, 0.5 + (p.x + Math.sign(p.x) * away) / 0.18)),
            Math.max(0.01, Math.min(0.99, 0.5 - p.y / 0.2475)),
          ]
        }
      : undefined,
  })
  if (!hair) return
  solid((p) => covered(p) + wave(p), V(-0.1, -0.1, -0.2), V(0.1, 0.15, 0.03), hair, {
    frame,
    cell: cell * 1.15,
    finish: 'wax',
    uv: (p) => [(Math.atan2(p.x, -(p.z + 0.07)) / tau) * 3 + 0.5, p.y * 5.2],
  })
}
// Legs in silk and strapped shoes. Feet are given as [x, z, turn].
function legs(frame, feet, { knee = 0.5, top: crop = 0.44, heel = 0.055, region = 'hose', cell = 0.0095 } = {}) {
  for (const [i, [fx, fz, yaw]] of feet.entries()) {
    const f = on(frame, fx, 0, fz, 0, yaw)
    const leg = blend(
      0.02,
      capsule(V(0, 0.09, -0.012), V(0, 0.2, -0.016), 0.0285, 0.036),
      capsule(V(0, 0.2, -0.016), V(0, 0.33, -0.014), 0.036, 0.051),
      capsule(V(0, 0.33, -0.014), V(0, 0.46, 0.002), 0.05, 0.0465),
      capsule(V(0, 0.46, 0.002), V(0, knee + 0.3, 0.004), 0.0465, 0.066),
      egg(V(0, 0.335, -0.04), V(0.041, 0.09, 0.033)),
      egg(V(0, 0.475, 0.026), V(0.032, 0.042, 0.026)),
      capsule(V(0, 0.082, -0.004), V(0, 0.036, 0.084), 0.03, 0.026),
      egg(V(0.0, 0.09, -0.012), V(0.034, 0.018, 0.026)),
    )
    solid(leg, V(-0.09, 0.03, -0.11), V(0.09, crop, 0.13), region, {
      frame: f,
      cell,
      uv: (p) => [0.5 + p.x * 4, p.y * 2],
    })
    const last = blend(
      0.014,
      capsule(V(0, heel - 0.004, -0.028), V(0, 0.02, 0.062), 0.0255, 0.0285),
      capsule(V(0, 0.02, 0.062), V(i ? -0.004 : 0.004, 0.0135, 0.128), 0.0285, 0.0135),
    )
    const foot = blend(0.012, leg, () => 1)
    solid(
      (p) => {
        const outer = last(p)
        const mouth =
          p.y - (heel + 0.018 - 0.36 * Math.max(0, p.z + 0.01) + 1.1 * Math.max(0, p.z - 0.055))
        return Math.max(Math.min(outer, foot(p) - 0.0025), mouth, 0.002 - p.y)
      },
      V(-0.045, -0.004, -0.075),
      V(0.045, 0.1, 0.155),
      'shoe',
      { frame: f, cell: cell * 0.75, finish: 'gloss' },
    )
    tube(
      [V(0, heel, -0.04), V(0, 0.024, -0.043), V(0, 0.001, -0.041)],
      (t) => 0.017 - 0.0085 * Math.min(1, t * 1.5),
      'shoe',
      { frame: f, finish: 'gloss', sides: 9 },
    )
    // Strap over the instep.
    tube(
      Array.from({ length: 11 }, (_, k) => {
        const a = Math.PI * (k / 10)
        return V(0.033 * Math.cos(a), 0.063 + 0.036 * Math.sin(a), 0.018 + 0.012 * Math.sin(a))
      }),
      0.0042,
      'shoe',
      { frame: f, finish: 'gloss', sides: 5 },
    )
  }
}
function hand(frame, wrist, tip, { spread = 1, region = 'wax', cell = 0.0066 } = {}) {
  const dir = tip.clone().sub(wrist).normalize(),
    side = V(0, 1, 0).cross(dir).normalize(),
    lift = dir.clone().cross(side)
  const f = (d, l, u) =>
    wrist.clone().addScaledVector(dir, d).addScaledVector(side, l).addScaledVector(lift, u)
  const d = blend(
    0.012,
    capsule(f(-0.12, 0, 0), f(0, 0, 0), 0.032, 0.024),
    capsule(f(0, 0, 0), f(0.052, 0, 0), 0.0225, 0.0265),
    ...[-1.5, -0.5, 0.5, 1.5].flatMap((q) => {
      const l = 0.082 - 0.01 * Math.abs(q)
      return [
        capsule(f(0.058, q * 0.0135, 0), f(0.058 + l * 0.52, q * 0.0155 * spread, 0.004), 0.0092, 0.008),
        capsule(
          f(0.058 + l * 0.52, q * 0.0155 * spread, 0.004),
          f(0.058 + l, q * 0.0165 * spread, -0.01),
          0.0078,
          0.0054,
        ),
      ]
    }),
    capsule(f(0.012, 0.022, 0), f(0.062, 0.05, -0.008), 0.011, 0.0074),
  )
  const c = f(0.02, 0, 0)
  solid(d, c.clone().addScalar(-0.17), c.clone().addScalar(0.17), region, {
    frame,
    cell: 0.0062,
    tint: 1.05,
  })
}

const lay = (p, nx, ny, closed = false) => ({
  p,
  nx,
  ny,
  closed,
  w: closed ? nx : nx + 1,
  id: (i, j) => j * (closed ? nx : nx + 1) + (closed ? i % nx : i),
})
function normals({ p, nx, ny, id }) {
  const n = p.map(() => V(0, 0, 0)),
    a = V(0, 0, 0),
    b = V(0, 0, 0)
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const q = [id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i + 1, j)]
      a.subVectors(p[q[2]], p[q[0]])
      b.subVectors(p[q[3]], p[q[1]])
      const c = a.clone().cross(b)
      for (const k of q) n[k].add(c)
    }
  return n.map((v) => v.normalize())
}
// Hair stands off a hide in shells: the same strands, thinner at each step.
function shells(
  sim,
  kind,
  {
    n = 6,
    from = 0,
    pile = 0.02,
    su,
    sv,
    droop = 0.4,
    tint = 1,
    root = 0.45,
    fill = 0.5,
    comb = V(0, -1, 0),
    out = 1,
    skip = 1,
  },
) {
  const { p, nx, ny, id, closed } = sim,
    normal = normals(sim)
  for (let k = from; k < n; k++) {
    const h = k / (n - 1)
    const o = part('fur', kind + k, { tint: tint * (root + (1.12 - root) * h), fill })
    grid(
      o,
      nx / skip,
      ny / skip,
      (u, v) => {
        const round = Math.round((out < 0 ? 1 - u : u) * nx),
          i = id(closed && round === nx ? 0 : round, Math.round(v * ny))
        const q = p[i]
          .clone()
          .addScaledVector(normal[i], out * pile * h)
          .addScaledVector(comb, pile * droop * h * h)
        return [q.x, Math.max(q.y, ground + 0.001), Math.min(q.z, pane - 0.012)]
      },
      (u, v) => [u * su, v * sv],
    )
    o.done()
  }
}

// White fur is even in tone, down to the skin. Only its outer hairs stand free.
function whiteFur(sim, how) {
  const { p, nx, ny } = sim
  const flip = how.out < 0
  const q = flip ? p.map((_, i) => p[Math.floor(i / nx) * nx + ((nx - (i % nx)) % nx)]) : p
  emit(lay(q, nx, ny, true), 'cape', (u, v) => [u * 2, v * 3], { tint: 1.2, fill: 0.45 })
  shells(sim, 'fox', { ...how, from: 4, tint: 0.84, root: 1, fill: 0.45 })
}

// Figure in white, at the left. A straight coat with one line of braid, and
// over it a circular cape that her raised forearm lifts at one side.
{
  const [x, z] = [-1.225, -0.41]
  const f = pose(x, stage + 0.038, z, 0, 0.62)
  pair(() => base(x + 0.03, z, 0.32))
  legs(
    f,
    [
      [0.012, -0.075, -0.3],
      [0.0, 0.055, 0.2],
    ],
    { top: 0.325 },
  )
  const look = on(f, 0.01, 1.655, 0.075, 0.17, 0.32, -0.13)
  head(look, { cell: 0.0054 })
  const at = (r, a, h, k = 0.66) => V(r * Math.sin(a), h, k * r * Math.cos(a))
  // Coat. Hung from the neck, a little eased at the hem.
  const nx = 112,
    ny = 40
  const body = [
    ellipsoid(V(0, 1.3, 0), V(0.205, 0.17, 0.12)),
    ellipsoid(V(0, 1.03, -0.005), V(0.165, 0.2, 0.125)),
    ellipsoid(V(0, 0.8, -0.005), V(0.175, 0.2, 0.13)),
  ]
  const gown = drape({
    nx,
    ny,
    closed: true,
    steps: 230,
    bend: 0.1,
    at: (u, v) => {
      const a = tau * u - Math.PI,
        r = 0.066 + 0.15 * Math.min(1, v * 5.5) ** 0.7 + 0.03 * v
      return at(r * (1 + 0.02 * v * Math.sin(5 * a)), a, 1.475 - 1.165 * v ** 1.04, 0.66 + 0.1 * v)
    },
    rest: (a, b, w) => {
      const i = Math.min(Math.abs((a % w) - (b % w)), w - Math.abs((a % w) - (b % w))),
        v = (Math.floor(a / w) + Math.floor(b / w)) / 2 / ny
      const girth = 0.4 + 0.76 * Math.min(1, v * 5.2) ** 0.75 + 0.1 * v
      return Math.hypot((girth * i) / w, ((Math.floor(a / w) - Math.floor(b / w)) * 1.17) / ny)
    },
    pins: Array.from({ length: nx }, (_, i) => [i, 0]),
    solids: body,
  })
  gown.p.forEach((p) => p.applyMatrix4(f))
  emit(gown, 'coat', (u, v) => [u, v], { tint: 1.15, fill: 0.25 })
  // Turned-up hem, so the edge has thickness.
  const edge = Array.from({ length: nx + 1 }, (_, i) => gown.p[gown.id(i % nx, ny)].clone())
  tube(edge, 0.0065, 'cape', { finish: 'cloth', sides: 6 })

  // Cape. Its two front edges stand 26 and 40 degrees off the middle.
  const cx = 150,
    cy = 56
  const open = [0.78, 0.52]
  const ang = (u) => open[1] + (tau - open[0] - open[1]) * u // from her left, round the back, to her right
  // Her left forearm is bent across at waist height under the cape.
  const elbow = V(0.29, 1.17, 0.0),
    wrist = V(0.13, 0.99, 0.215)
  // Where the edge of the cape lies over it.
  const over = V(0.135, 1.035, 0.235)
  const limb = capsule(elbow, wrist, 0.052, 0.04)
  const upper = capsule(V(0.18, 1.4, -0.01), elbow, 0.062, 0.052)
  const other = capsule(V(-0.18, 1.4, -0.01), V(-0.255, 1.05, -0.02), 0.062, 0.05)
  const push = (sdf, skin) => {
    const e = 0.002,
      g = V(0, 0, 0)
    return (p, q) => {
      const d = sdf(p) - skin
      if (d >= 0) return
      g.set(
        sdf(V(p.x + e, p.y, p.z)) - sdf(V(p.x - e, p.y, p.z)),
        sdf(V(p.x, p.y + e, p.z)) - sdf(V(p.x, p.y - e, p.z)),
        sdf(V(p.x, p.y, p.z + e)) - sdf(V(p.x, p.y, p.z - e)),
      ).normalize()
      p.addScaledVector(g, -d)
      q.lerp(p, 0.4)
    }
  }
  const hem = 0.62
  const neck = at(0.082, open[1], 1.49, 0.72)
  const grip = (v, u) =>
    v < hem
      ? neck
          .clone()
          .lerp(over, v / hem)
          .add(V(0, 0, 0.09 * Math.sin((Math.PI * v) / hem)))
      : over
          .clone()
          .add(V(0.03 * Math.sin(u * 160), -1.235 * (v - hem), 0.02 + 0.035 * Math.cos(u * 190)))
  const cape = drape({
    nx: cx,
    ny: cy,
    steps: 250,
    bend: 0.07,
    at: (u, v) => {
      const a = ang(u)
      const e = Math.exp(-((u / 0.05) ** 2))
      const r = 0.082 + 0.175 * Math.min(1, v * 5) ** 0.75 + 0.2 * v
      const lift = 0.13 * Math.exp(-(((a - 1.0) / 0.55) ** 2)) * v
      const free = at(
        r * (1 + 0.05 * v * Math.sin(8 * a + 0.6) + 0.03 * v * Math.sin(15 * a)),
        a,
        1.49 - 1.21 * v ** 1.05 + lift,
        0.72 + 0.16 * v,
      )
      if (e < 0.02) return free
      // The front edge runs from the collar to her wrist, then falls away.
      const held = grip(v, u)
      return free.lerp(held, e)
    },
    rest: (a, b, w) => {
      const i = Math.abs((a % w) - (b % w)),
        v = (Math.floor(a / w) + Math.floor(b / w)) / 2 / cy
      const girth = 0.44 + 0.84 * Math.min(1, v * 4.6) ** 0.75 + 1.75 * v
      return Math.hypot((girth * i) / cx, ((Math.floor(a / w) - Math.floor(b / w)) * 1.235) / cy)
    },
    pins: [
      ...Array.from({ length: cx + 1 }, (_, i) => [i, 0]),
      ...[0, 1, 2, 3].map((i) => [i, Math.round(hem * cy) + i]),
    ],
    solids: [
      ellipsoid(V(0, 1.36, 0), V(0.225, 0.115, 0.12)),
      ellipsoid(V(0, 1.16, 0), V(0.195, 0.24, 0.142)),
      ellipsoid(V(0, 0.75, 0), V(0.2, 0.36, 0.16)),
      push(limb, 0.008),
      push(upper, 0.008),
      push(other, 0.008),
    ],
  })
  cape.p.forEach((p) => p.applyMatrix4(f))
  emit(cape, 'cape', (u, v) => [u * 3, v], { tint: 1.2, fill: 0.25 })
  // Lining, piped front edges and a rolled hem.
  const col = (i) => Array.from({ length: cy + 1 }, (_, j) => cape.p[cape.id(i, j)].clone())
  tube(col(0), 0.0062, 'piping', { finish: 'cloth', sides: 6 })
  tube(col(cx), 0.0062, 'piping', { finish: 'cloth', sides: 6 })
  tube(
    Array.from({ length: cx + 1 }, (_, i) => cape.p[cape.id(i, cy)].clone()),
    0.0062,
    'cape',
    { finish: 'cloth', sides: 6 },
  )
  // Collar in close white fur, ending in a thick round tail on her left.
  const collar = []
  const cnx = 26,
    cny = 60
  for (let j = 0; j <= cny; j++) {
    const v = j / cny
    const a = -0.5 - v * (tau - 1.35)
    const ball = Math.max(0, (v - 0.8) / 0.2) ** 1.3
    const drop = 0.04 * Math.cos(a) - 0.012 - 0.065 * ball
    const swell = 0.043 + 0.004 * Math.sin(9 * v) + 0.03 * ball
    const c = V(0.13 * Math.sin(a), 1.497 - drop, 0.104 * Math.cos(a) + 0.004)
    const d = V(Math.sin(a), 0, Math.cos(a) * 0.8).normalize()
    const cap = Math.min(
      1,
      Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - v * 9) ** 2)) + 0.02,
      Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - (1 - v) * 7) ** 2)) + 0.02,
    )
    for (let i = 0; i < cnx; i++) {
      const t = (tau * i) / cnx
      collar.push(
        c
          .clone()
          .addScaledVector(d, swell * cap * Math.cos(t) * 1.08)
          .add(V(0, swell * cap * Math.sin(t) * 0.86, 0))
          .applyMatrix4(f),
      )
    }
  }
  if (OUT(collar, cnx, cny) < 0)
    for (let j = 0; j <= cny; j++) {
      const row = collar.slice(j * cnx, (j + 1) * cnx)
      for (let i = 0; i < cnx; i++) collar[j * cnx + i] = row[(cnx - i) % cnx]
    }
  emit(lay(collar, cnx, cny, true), 'cape', (u, v) => [u * 2, v * 3], { tint: 1.25, fill: 0.4 })
  // Cap of ocelot, pulled down on one side, over fair waves.
  const cap = []
  for (let j = 0; j <= 18; j++)
    for (let i = 0; i < 56; i++) {
      const a = (tau * i) / 56,
        v = j / 18,
        t = (Math.PI / 2) * (1 - v)
      const flare = 1 + 0.17 * Math.max(0, Math.sin(-a + 0.5)) ** 2 * v ** 3
      const r = Math.cos(t) ** 0.62 * (1 + 0.012 * Math.sin(6 * a + 4 * v)) * flare
      cap.push(
        V(
          0.0885 * r * Math.sin(a),
          0.026 + 0.112 * Math.sin(t) + 0.02 * Math.sin(-a) * v - 0.016 * v ** 5,
          -0.072 + 0.107 * r * Math.cos(a),
        ).applyMatrix4(look),
      )
    }
  const hat = lay(cap, 56, 18, true)
  emit(hat, 'ocelot', (u, v) => [u * 3.4, v * 1.15], { finish: 'cloth', tint: 0.55 })
  tube(
    Array.from({ length: 57 }, (_, i) => cap[18 * 56 + (i % 56)].clone()),
    0.0055,
    'ocelot',
    { finish: 'cloth', sides: 6 },
  )
}
// +1 or -1, so that shells always grow away from the middle of a tube.
function OUT(p, nx, ny) {
  const sim = lay(p, nx, ny, true),
    n = normals(sim),
    j = Math.floor(ny / 2)
  const c = V(0, 0, 0)
  for (let i = 0; i < nx; i++) c.add(p[sim.id(i, j)])
  c.multiplyScalar(1 / nx)
  let s = 0
  for (let i = 0; i < nx; i++) s += n[sim.id(i, j)].dot(p[sim.id(i, j)].clone().sub(c))
  return s > 0 ? 1 : -1
}

// Figure in black, at the right, with her back to the avenue. Wide sleeves,
// a slit up the back and a deep flounce of long monkey fur at the hem.
function darkCoat(x, z, yaw, { cell = 1 } = {}) {
  const f = pose(x, stage + 0.038, z, 0, yaw)
  legs(
    f,
    [
      [-0.055, -0.04, -0.1],
      [0.045, 0.045, 0.1],
    ],
    { cell: 0.011 * cell },
  )
  const look = on(f, 0.0, 1.625, 0.068, 0.12, -0.22)
  head(look, { hair: 'hair', bob: false, cell: 0.006 * cell })
  const at = (r, a, h, k = 0.66) => V(r * Math.sin(a), h, k * r * Math.cos(a))
  const nx = 120,
    ny = 44
  const arms = [-1, 1].map((s) => [
    V(s * 0.115, 1.425, -0.008),
    V(s * 0.195, 1.35, -0.012),
    V(s * 0.24, 1.13, -0.03),
    V(s * 0.185, 1.045, 0.16),
  ])
  const coat = drape({
    nx,
    ny,
    closed: true,
    steps: 230,
    bend: 0.09,
    at: (u, v) => {
      const a = tau * u
      const r = 0.07 + 0.16 * Math.min(1, v * 5.5) ** 0.7 + 0.05 * v
      return at(r * (1 + 0.03 * v * Math.sin(7 * a)), a, 1.54 - 1.07 * v ** 1.03, 0.68 + 0.1 * v)
    },
    rest: (a, b, w) => {
      const i = Math.min(Math.abs((a % w) - (b % w)), w - Math.abs((a % w) - (b % w))),
        v = (Math.floor(a / w) + Math.floor(b / w)) / 2 / ny
      const girth = 0.42 + 0.8 * Math.min(1, v * 5) ** 0.75 + 0.2 * v
      return Math.hypot((girth * i) / w, ((Math.floor(a / w) - Math.floor(b / w)) * 1.09) / ny)
    },
    pins: Array.from({ length: nx }, (_, i) => [i, 0]),
    solids: [
      ellipsoid(V(0, 1.35, 0), V(0.215, 0.165, 0.13)),
      ellipsoid(V(0, 1.1, -0.005), V(0.175, 0.2, 0.13)),
      ellipsoid(V(0, 0.82, -0.005), V(0.19, 0.26, 0.14)),
    ],
  })
  coat.p.forEach((p) => p.applyMatrix4(f))
  emit(coat, 'black', (u, v) => [u * 3, v * 2], { tint: 1.25, fill: 0.12 })
  // Pagoda sleeves. Each hangs from the shoulder, bends and opens wide.
  for (const [t0, s, e, w] of arms) {
    const sleeve = []
    const n = 32,
      rows = 30
    const path = new CatmullRomCurve3([t0, s, e, w], false, 'centripetal')
    for (let j = 0; j <= rows; j++) {
      const v = j / rows
      const b = path.getPoint(v),
        dir = path.getTangent(v)
      const side = dir
          .clone()
          .cross(V(0, 0, 1))
          .normalize(),
        up = side.clone().cross(dir)
      // Closed under the collar, full at the shoulder and wide at the cuff.
      const r =
        0.092 * Math.sqrt(1 - Math.max(0, 1 - v * 5) ** 2) -
        0.02 * Math.sin(Math.PI * Math.min(1, v * 1.5)) +
        0.03 * Math.max(0, v - 0.55) * 2 +
        0.002
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n
        const fold =
          1 +
          0.07 * v * Math.sin(5 * a + 3 * v) +
          0.05 * Math.exp(-(((v - 0.6) / 0.1) ** 2)) * Math.sin(3 * a)
        const q = b
          .clone()
          .addScaledVector(side, r * fold * Math.cos(a))
          .addScaledVector(up, r * fold * Math.sin(a) * 0.92)
        q.y -= 0.05 * Math.max(0, v - 0.7) * (1 - Math.sin(a))
        sleeve.push(q.applyMatrix4(f))
      }
    }
    const g = lay(sleeve, n, rows, true)
    if (OUT(sleeve, n, rows) < 0) {
      for (let j = 0; j <= rows; j++) {
        const row = sleeve.slice(j * n, (j + 1) * n)
        for (let i = 0; i < n; i++) sleeve[j * n + i] = row[(n - i) % n]
      }
    }
    emit(g, 'black', (u, v) => [u, v * 1.4], { tint: 1.25, fill: 0.1 })
    const cuff = Array.from({ length: n + 1 }, (_, i) => sleeve[rows * n + (i % n)].clone())
    tube(cuff, 0.011, 'black', { finish: 'cloth', sides: 6, tint: 1.5 })
    hand(f, w.clone().add(V(0, -0.015, 0.02)), w.clone().add(V(-0.5 * w.x, -0.02, 0.16)), {
      cell: 0.0066 * cell,
    })
  }
  // Standing collar.
  const roll = []
  for (let j = 0; j <= 48; j++) {
    const a = (tau * j) / 48
    for (let i = 0; i < 14; i++) {
      const t = (tau * i) / 14,
        r = 0.043 + 0.004 * Math.sin(5 * a)
      roll.push(
        V(
          (0.092 + r * Math.cos(t)) * Math.sin(a),
          1.55 + r * 1.35 * Math.sin(t) - 0.014 * Math.cos(a),
          (0.078 + r * Math.cos(t)) * Math.cos(a) - 0.01,
        ).applyMatrix4(f),
      )
    }
  }
  if (OUT(roll, 14, 48) < 0)
    for (let j = 0; j <= 48; j++) {
      const row = roll.slice(j * 14, (j + 1) * 14)
      for (let i = 0; i < 14; i++) roll[j * 14 + i] = row[(14 - i) % 14]
    }
  emit(lay(roll, 14, 48, true), 'black', (u, v) => [u, v * 4], { tint: 1.2, fill: 0.1 })
  // Flounce: three tiers of long hair, each falling over the next.
  for (const [k, [h, len]] of [
    [0.5, 0.17],
    [0.58, 0.17],
    [0.66, 0.16],
  ].entries()) {
    const tier = []
    const row = Math.round(((1.54 - h) / 1.07) ** (1 / 1.03) * ny)
    for (let j = 0; j <= 10; j++)
      for (let i = 0; i < 80; i++) {
        const v = j / 10,
          a = (i / 80) * nx,
          i0 = Math.floor(a),
          t = a - i0
        const p = coat.p[coat.id(i0, Math.min(ny, row))]
          .clone()
          .lerp(coat.p[coat.id(i0 + 1, Math.min(ny, row))], t)
        const c = V(x, p.y, z),
          d = p.clone().sub(c).setY(0).normalize()
        const out =
          0.005 +
          0.02 *
            Math.sin(Math.PI * Math.min(1, 0.62 * v + 0.06)) *
            (1 + 0.22 * Math.sin(i * 0.94 + k) + 0.16 * Math.sin(i * 0.39 + 2 * k))
        tier.push(
          p.addScaledVector(d, out).add(V(0, 0.015 - len * v - 0.012 * Math.sin(i * 0.62 + k) * v, 0)),
        )
      }
    const g = lay(tier, 80, 10, true)
    shells(g, 'monkey', {
      n: 5,
      pile: 0.02,
      su: 12,
      sv: 1,
      droop: 1.1,
      tint: 0.95,
      out: OUT(tier, 80, 10),
    })
  }
  {
    // The lining shows as two pale threads down the slit.
    const i = nx / 2
    for (const d of [-1.4, 1.2]) {
      const line = []
      for (let j = Math.round(ny * 0.42); j <= ny * 0.86; j++) {
        const a = coat.p[coat.id(i + Math.floor(d), j)]
          .clone()
          .lerp(coat.p[coat.id(i + Math.floor(d) + 1, j)], d - Math.floor(d))
        const c = V(x, a.y, z)
        line.push(a.add(a.clone().sub(c).setY(0).normalize().multiplyScalar(0.004)))
      }
      tube(line, 0.0042, 'satin', { finish: 'cloth', sides: 5 })
    }
  }
}
{
  const [x, z] = [1.17, -0.56]
  pair(() => base(x, z, 0.32))
  darkCoat(x, z, Math.PI + 0.42)
  // Her counterpart at the river front is only a dark shape behind the panel
  // in the plate. She is given the same coat.
  darkCoat(-x, -depth - z, 0.42, { cell: 1.6 })
}

// White fox laid down in the right corner: one long skin folded on itself.
{
  const skin = (line, w, h, seed) => {
    const nx = 24,
      ny = 44,
      p = []
    for (let j = 0; j <= ny; j++) {
      const v = j / ny,
        q = (t) => {
          const s = Math.max(0, Math.min(1, t)) * (line.length - 1),
            i = Math.min(line.length - 2, Math.floor(s))
          return line[i].clone().lerp(line[i + 1], (s - i) ** 2 * (3 - 2 * (s - i)))
        }
      const c = q(v),
        d = q(v + 0.05)
          .sub(q(v - 0.05))
          .normalize(),
        s = V(d.z, 0, -d.x).normalize()
      const r = Math.min(
        1,
        Math.sqrt(1 - Math.max(0, 1 - 7 * v) ** 2) + 0.03,
        Math.sqrt(1 - Math.max(0, 1 - 6 * (1 - v)) ** 2) + 0.03,
      )
      const lump = 1 + 0.12 * Math.sin(9 * v + seed) + 0.07 * Math.sin(21 * v)
      for (let i = 0; i < nx; i++) {
        const t = (tau * i) / nx
        const o = c
          .clone()
          .addScaledVector(s, w * r * lump * Math.cos(t))
          .add(V(0, h * r * lump * (0.55 + Math.sin(t)), 0))
        o.y = Math.max(o.y, stage + 0.004)
        p.push(o)
      }
    }
    const out = OUT(p, nx, ny)
    whiteFur(lay(p, nx, ny, true), {
      pile: 0.02,
      su: 4,
      sv: 11,
      droop: 0.3,
      out,
      comb: V(-0.3, -0.7, 0.4),
    })
  }
  const y = stage + 0.012
  skin(
    [V(1.33, y, -0.26), V(1.42, y + 0.03, -0.42), V(1.58, y + 0.055, -0.5), V(1.74, y + 0.05, -0.5)],
    0.066,
    0.06,
    0,
  )
  skin(
    [V(1.42, y, -0.16), V(1.52, y + 0.012, -0.25), V(1.64, y + 0.018, -0.3), V(1.76, y + 0.02, -0.26)],
    0.085,
    0.062,
    2,
  )
}

// The figure at the river front, dark against the sky: a loose jacket with
// long pale fringe, over a narrow figured skirt. She looks along the window.
{
  const [x, z] = [1.225, -depth + 0.46]
  const f = pose(x, stage + 0.038, z, 0, Math.PI + 0.95)
  legs(
    f,
    [
      [-0.06, -0.05, -0.1],
      [0.05, 0.05, 0.2],
    ],
    { cell: 0.013 },
  )
  head(on(f, 0, 1.645, 0.07, 0.1, 0.3), { hair: 'hair', painted: true, cell: 0.0065 })
  const at = (r, a, h, k = 0.68) => V(r * Math.sin(a), h, k * r * Math.cos(a)).applyMatrix4(f)
  // A point on the outside of the jacket.
  const cape = (a, h) => {
    const t = Math.max(0, Math.min(1, (1.38 - h) / 0.62))
    const w = 0.012 + 0.04 * t
    const r = 0.232 + 0.033 * t
    return at(
      r * (1 + w * Math.sin(8 * a) + w * 0.6 * Math.sin(13 * a + 1)),
      a,
      h,
      0.6 + 0.14 * t,
    ).toArray()
  }
  const cone = (rows, n, region, uv, tint = 1.2) => {
    const p = []
    for (const [h, r, k, wave] of rows)
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n
        p.push(at(r * (1 + wave * Math.sin(8 * a) + wave * 0.6 * Math.sin(13 * a + 1)), a, h, k))
      }
    emit(lay(p, n, rows.length - 1, true), region, uv, { tint, fill: 0.15 })
  }
  cone(
    [
      [0.98, 0.19, 0.76, 0.01],
      [0.8, 0.185, 0.76, 0.015],
      [0.55, 0.178, 0.78, 0.02],
      [0.3, 0.18, 0.8, 0.03],
    ],
    48,
    'brocade',
    (u, v) => [u * 3, v * 2],
  )
  cone(
    [
      [1.5, 0.085, 0.85, 0],
      [1.45, 0.15, 0.62, 0],
      [1.38, 0.225, 0.58, 0],
      [1.22, 0.24, 0.64, 0.012],
      [1.0, 0.25, 0.7, 0.03],
      [0.76, 0.262, 0.74, 0.05],
    ],
    72,
    'black',
    (u, v) => [u * 3, v * 2],
  )
  // Pale satin catches the light in a few long folds of the back.
  for (const [k, a] of [1.86, 2.02, 2.1, 2.3, 2.42, 2.6].entries()) {
    const l = 0.3 + 0.07 * Math.sin(k * 2.4),
      h = 1.3 - 0.05 * Math.sin(k * 1.7)
    tube(
      Array.from({ length: 9 }, (_, i) => {
        const t = i / 8
        return V(...cape(a + 0.05 * Math.sin(3 * t + k), h - l * t * 1.35))
      }),
      (t) => 0.0025 + 0.0075 * Math.sin(Math.PI * (0.08 + 0.88 * t)),
      'satin',
      { finish: 'cloth', sides: 6 },
    )
  }
  // A dark scarf tied round the head falls to her shoulders.
  tube(
    [V(0, 1.72, -0.055), V(0, 1.62, -0.085), V(0, 1.52, -0.105), V(0.01, 1.4, -0.16)],
    (t) => 0.05 - 0.02 * t,
    'black',
    { finish: 'cloth', sides: 12, frame: f, tint: 1.2 },
  )
  for (const s of [-1, 1]) {
    const line = [
      V(s * 0.19, 1.38, 0),
      V(s * 0.27, 1.2, -0.02),
      V(s * 0.31, 1.04, 0.0),
      V(s * 0.25, 0.96, 0.12),
      V(s * 0.16, 0.95, 0.2),
    ]
    tube(line, (t) => 0.072 + 0.022 * Math.sin(Math.PI * Math.min(1, t * 1.15)) - 0.012 * t, 'black', {
      finish: 'cloth',
      sides: 14,
      frame: f,
      tint: 1.3,
    })
    hand(f, V(s * 0.155, 0.95, 0.21), V(s * 0.06, 0.945, 0.3), { cell: 0.009 })
  }
}
turned(both)
// Figured cloth hangs over the front of her stage, towards the room.
{
  const o = part('goods', 'carpet')
  const line = [...left].map(([x, z]) => [-x, -depth - z]).slice(18)
  grid(
    o,
    line.length - 1,
    2,
    (u, v) => {
      const [x, z] = line[Math.round((1 - u) * (line.length - 1))]
      return [
        x + (v ? -0.006 : 0.05),
        stage + 0.006 - (stage - ground) * (v ? v : 0),
        z + (v ? 0.012 : -0.05),
      ]
    },
    (u, v) => [u * 1.6, 0.1 + v * 0.35],
  )
  o.done()
}

// Velvet on both side walls, hung full height in deep uneven folds.
for (const s of [-1, 1]) {
  const o = part('cloth', 'velvet', { tint: 1.05 })
  const [z0, z1] = [-0.09, -depth + 0.09]
  grid(
    o,
    420,
    7,
    (u, v) => {
      const t = s < 0 ? 1 - u : u
      const zz = z0 + (z1 - z0) * t
      const phase = t * 236 + 1.6 * Math.sin(t * 31 + s) + 0.8 * Math.sin(t * 83)
      const open = 0.022 + 0.012 * v + 0.007 * Math.sin(t * 47)
      const g = open * (Math.sin(phase) + 0.3 * Math.sin(2 * phase + 1.2 + 0.7 * v))
      return [s * (1.765 - 0.028 - g - 0.01 * v), 3.52 - (3.52 - ground) * v, zz]
    },
    (u, v) => [u * 46, v * 9],
  )
  o.done()
}

// Hanging lamp: a wide dark drum on four rods, with an opal dish below.
{
  const y = 2.39,
    r = 0.31
  const f = pose(0.18, y, -depth / 2)
  lathe(
    f,
    [
      [r - 0.05, 0.004],
      [r - 0.012, 0.0],
      [r, 0.02],
      [r, 0.062],
      [r - 0.014, 0.078],
      [r - 0.09, 0.084],
      [0, 0.086],
    ],
    'iron',
    48,
    'gloss',
  )
  const o = part('gloss', 'opal', { frame: f, fill: 0.9, tint: 1.15 })
  const c = o.v(0, -0.018, 0, 0.5, 0.5)
  let last
  for (const [k, h] of [
    [0.5, -0.013],
    [0.85, -0.003],
    [1, 0.006],
  ]) {
    const ring = Array.from({ length: 41 }, (_, i) =>
      o.v(
        (r - 0.05) * k * Math.cos((tau * i) / 40),
        h,
        (r - 0.05) * k * Math.sin((tau * i) / 40),
        0.5 + 0.4 * k * Math.cos((tau * i) / 40),
        0.5 + 0.4 * k * Math.sin((tau * i) / 40),
      ),
    )
    for (let i = 0; i < 40; i++)
      last ? o.f(last[i], ring[i], ring[i + 1], last[i + 1]) : o.f(c, ring[i], ring[i + 1])
    last = ring
  }
  o.done()
  for (const a of [0.5, 2.1, 3.6, 5.2])
    tube(
      [
        V(0.15 * Math.cos(a), 0.083, 0.15 * Math.sin(a)),
        V(0.055 * Math.cos(a), top + 0.01 - y, 0.055 * Math.sin(a)),
      ],
      0.0085,
      'iron',
      { finish: 'gloss', sides: 7, frame: f },
    )
  lathe(
    pose(0.18, top - 0.02, -depth / 2),
    [
      [0.085, 0],
      [0.085, 0.02],
    ],
    'iron',
    32,
    'gloss',
  )
}

// Floor: the figured carpet, with a pale border laid at each front.
{
  const o = part('goods', 'carpet')
  const [w, l] = [1.8, depth]
  const [mx, mz] = [6, 18]
  const rows = []
  for (let j = 0; j <= mz; j++) {
    rows.push([])
    for (let i = 0; i <= mx; i++)
      rows[j].push(o.v(-w + (2 * w * i) / mx, ground, -l + (l * j) / mz, i % 2 ? 1 : 0, j % 2 ? 1 : 0))
  }
  for (let j = 0; j < mz; j++)
    for (let i = 0; i < mx; i++) o.f(rows[j][i], rows[j + 1][i], rows[j + 1][i + 1], rows[j][i + 1])
  o.done()
  const border = spline(
    [
      [-1.0, -1.22],
      [-0.78, -1.1],
      [-0.38, -0.9],
      [0, -0.7],
      [0.35, -0.55],
      [0.66, -0.44],
      [0.86, -0.38],
    ],
    5,
  )
  for (const s of [1, -1]) {
    const p = part('goods', 'pile')
    grid(
      p,
      border.length - 1,
      1,
      (u, v) => {
        const [x, z] = border[Math.round(u * (border.length - 1))]
        const q = v ? -0.04 : z
        return s > 0 ? [x, ground + 0.004, q] : [-x, ground + 0.004, -depth - q]
      },
      (u, v) => [u * 4.4, v * 2.4],
    )
    p.done()
  }
}

bake(new URL('../../src/max.bin', import.meta.url), {
  finishes: ['gloss', 'goods', 'wax', 'cloth', 'fur'],
  cell: 0.026,
  low: V(-1.95, 0.05, -5.8),
  dims: [152, 150, 236],
  below: (q, p) => q.y < ground && p.y >= ground,
})
