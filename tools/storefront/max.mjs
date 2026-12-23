// Fourrures MAX, plot WN6. Bakes src/max.bin from the 1925 plate. Metres in
// the shop's own frame: x to the right, y up from the deck and z towards the
// avenue, with 0 at the jamb faces and the river front at -5.5. Positions come
// from the plate through the fitted camera. See research/storefronts.md.
import { ShapeUtils, Vector2 } from 'three'
import { V, drape, floor, ellipsoid } from './cloth.mjs'
import { blend, capsule, egg } from './figure.mjs'
import { mannequins } from './mannequin.mjs'
import { maxSign } from './max_sign.mjs'
import { pose, on, stock } from './parts.mjs'
import { salon } from '../../src/maxPlan.ts'

const kit = stock(new URL('./max.json', import.meta.url))
const { parts, part, grid, box, tube, lathe, emit, random, bake } = kit
const { half, posts, transom, door, stage, ground, depth, top, sill, pane } = salon
const tau = 2 * Math.PI
const {
  solid,
  head,
  legs,
  hand,
  lay,
  shells,
  outward: OUT,
  yoke,
} = mannequins(kit, { floor: ground + 0.001, front: pane - 0.012 })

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
  maxSign(kit, f)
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

// Awning. Its front edge stands 0.55 m out at 3.42 m: the plate shows that
// edge twice, over the glass and mirrored in it, which fixes both numbers. On
// the river front the plate shows open sky, so nothing hangs there.
{
  const [a, b] = [-1.73, 1.75]
  tube([V(-1.86, 3.773, 0.03), V(1.8, 3.773, 0.03)], 0.0115, 'nickel', { finish: 'gloss', sides: 10 })
  const line = [
    [0.012, 3.772],
    [0.1, 3.728],
    [0.2, 3.672],
    [0.3, 3.614],
    [0.4, 3.553],
    [0.49, 3.497],
    [0.54, 3.466],
    [0.55, 3.457],
    [0.551, 3.44],
    [0.549, 3.422],
  ]
  // Two faces, so that the glass can show the one turned to it.
  for (const lift of [0.0015, -0.0015]) {
    const o = part('cloth', 'stripe')
    grid(
      o,
      122,
      line.length - 1,
      (u, v) => {
        const w = lift > 0 ? u : 1 - u
        const i = Math.round(v * (line.length - 1)),
          x = a + (b - a) * w
        const slack = Math.sin((Math.PI * i) / 7)
        const sag = i < 7 ? slack * (0.006 * Math.sin(w * 23) + 0.004 * Math.sin(w * 61 + i * 0.3)) : 0
        const flap = i > 7 ? (i - 7) * 0.002 * Math.sin(w * 90 + 2 * Math.sin(w * 31)) : 0
        return [x, line[i][1] + sag + lift, line[i][0] + flap + lift]
      },
      (u, v) => [((lift > 0 ? u : 1 - u) * (b - a) + 0.05) / 0.24, v * 3],
    )
    o.done()
  }
  // The iron that holds it out. The mirrored corner shows one end of each arm.
  tube([V(a, 3.45, 0.542), V(b, 3.45, 0.542)], 0.009, 'iron', { finish: 'gloss', sides: 8 })
  for (const x of [a + 0.006, b - 0.006])
    tube([V(x, 3.45, 0.542), V(x, 3.4, 0.5), V(x, 3.16, 0.03)], 0.008, 'iron', {
      finish: 'gloss',
      sides: 7,
    })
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
}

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
        points[0].map((_, d) => {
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

// Round bases, one under each figure. The plate shows pale leaf strokes on the
// dark top, so each carries a disc of the same carpet as the floor.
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
  const o = part('goods', 'mat'),
    e = r - 0.012,
    turn = 2.3 * x
  grid(
    o,
    48,
    3,
    (u, v) => [
      x + e * v * Math.sin(tau * u),
      y + 0.0405 - 0.002 * v ** 12,
      z + e * v * Math.cos(tau * u),
    ],
    (u, v) => [0.5 + 0.485 * v * Math.sin(tau * u + turn), 0.5 + 0.485 * v * Math.cos(tau * u + turn)],
  )
  o.done()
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

// A soft skin round a line of [x, y, z, radius], with its hair standing off it.
function hide(points, { pile = 0.02, flat = 1, tint = 1.1, sides = 28, seed = 0 } = {}) {
  const line = spline(points, 5),
    ny = line.length - 1
  const at = line.map(([x, y, z]) => V(x, y, z))
  const ring = []
  const up = V(0, 1, 0)
  for (let j = 0; j <= ny; j++) {
    const along = at[Math.min(ny, j + 1)]
      .clone()
      .sub(at[Math.max(0, j - 1)])
      .normalize()
    const side = along.clone().cross(up).normalize(),
      top = side.clone().cross(along).normalize()
    for (let i = 0; i < sides; i++) {
      const a = (tau * i) / sides,
        r =
          Math.max(0.002, line[j][3]) *
          (1 + 0.05 * Math.sin(3 * a + 0.5 * j + seed) + 0.04 * Math.sin(5 * a - 0.8 * j + 2 * seed))
      const p = at[j]
        .clone()
        .addScaledVector(side, r * Math.cos(a))
        .addScaledVector(top, r * flat * Math.sin(a))
      ring.push(p)
    }
  }
  const length = at.slice(1).reduce((t, p, i) => t + p.distanceTo(at[i]), 0)
  shells(lay(ring, sides, ny, true), 'fox', {
    n: 6,
    pile,
    su: Math.max(1, Math.round((2 * tau * points[Math.floor(points.length / 2)][3]) / 0.09)),
    sv: length / 0.09,
    droop: 0.35,
    tint,
    root: 0.92,
    fill: 0.85,
    out: OUT(ring, sides, ny),
  })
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
    { top: 0.325, region: 'wax', shoe: 'satin' },
  )
  const look = on(f, 0.012, 1.65, 0.082, 0.27, 0.42, -0.19)
  head(look, { hat: true, sheen: 'goods' })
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
        r = 0.048 + 0.155 * Math.min(1, v * 5.5) ** 0.7 + 0.03 * v
      return at(r * (1 + 0.02 * v * Math.sin(5 * a)), a, 1.495 - 1.185 * v ** 1.04, 0.66 + 0.1 * v)
    },
    rest: (a, b, w) => {
      const i = Math.min(Math.abs((a % w) - (b % w)), w - Math.abs((a % w) - (b % w))),
        v = (Math.floor(a / w) + Math.floor(b / w)) / 2 / ny
      const girth = 0.32 + 0.82 * Math.min(1, v * 5.2) ** 0.75 + 0.1 * v
      return Math.hypot((girth * i) / w, ((Math.floor(a / w) - Math.floor(b / w)) * 1.17) / ny)
    },
    pins: Array.from({ length: nx }, (_, i) => [i, 0]),
    solids: body,
  })
  // Where the cape covers it, the coat lies a finger deeper.
  gown.p.forEach((p) => {
    const a = Math.atan2(p.x, p.z)
    const under = Math.max(0, Math.min(1, (Math.max(a - 0.42, -a - 0.68) + 0.04) / 0.12))
    const l = Math.hypot(p.x, p.z)
    p.x *= 1 - (0.014 * under) / l
    p.z *= 1 - (0.014 * under) / l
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
  const upper = capsule(V(0.15, 1.385, -0.01), elbow, 0.055, 0.05)
  const other = capsule(V(-0.15, 1.385, -0.01), V(-0.235, 1.05, -0.02), 0.055, 0.048)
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
      ellipsoid(V(0, 1.35, 0), V(0.2, 0.125, 0.115)),
      ellipsoid(V(0, 1.16, 0), V(0.195, 0.24, 0.142)),
      ellipsoid(V(0, 0.75, 0), V(0.2, 0.36, 0.16)),
      push(limb, 0.008),
      push(upper, 0.008),
      push(other, 0.008),
    ],
  })
  // Where the edge is held the cloth gathers in soft folds, not in a knot.
  for (let k = 0; k < 40; k++) {
    const old = cape.p.map((p) => p.clone()),
      mid = Math.round(hem * cy)
    for (let j = mid - 9; j <= mid + 12; j++)
      for (let i = 0; i < 16; i++) {
        const w = 0.6 * (1 - i / 16) * Math.min(1, (j - mid + 10) / 5, (mid + 13 - j) / 5)
        const near = [old[cape.id(i, j - 1)], old[cape.id(i, j + 1)]]
        if (i) near.push(old[cape.id(i - 1, j)], old[cape.id(i + 1, j)])
        const m = near.reduce((a, q) => a.add(q), V(0, 0, 0)).multiplyScalar(1 / near.length)
        cape.p[cape.id(i, j)].lerp(m, w)
      }
  }
  cape.p.forEach((p) => p.applyMatrix4(f))
  emit(cape, 'cape', (u, v) => [u * 3, v], { tint: 1.2, fill: 0.25 })
  // Lining, piped front edges and a rolled hem.
  const col = (i) => Array.from({ length: cy + 1 }, (_, j) => cape.p[cape.id(i, j)].clone())
  tube(col(0), 0.0042, 'piping', { finish: 'cloth', sides: 6 })
  tube(col(cx), 0.0042, 'piping', { finish: 'cloth', sides: 6 })
  tube(
    Array.from({ length: cx + 1 }, (_, i) => cape.p[cape.id(i, cy)].clone()),
    0.0062,
    'cape',
    { finish: 'cloth', sides: 6 },
  )
  // Collar in close white fur. It lies broad and flat over her right shoulder,
  // runs out in the cape, passes behind the neck and ends in a plump lobe by
  // the chin.
  const rope = [
    [-0.1, 1.415, 0.094, 0.012],
    [-0.118, 1.44, 0.08, 0.024],
    [-0.128, 1.462, 0.045, 0.032],
    [-0.122, 1.482, 0.0, 0.037],
    [-0.095, 1.504, -0.045, 0.04],
    [-0.05, 1.526, -0.076, 0.041],
    [0.015, 1.536, -0.084, 0.041],
    [0.076, 1.53, -0.054, 0.042],
    [0.106, 1.518, 0.0, 0.045],
    [0.106, 1.518, 0.05, 0.046],
  ]
  const fleece = blend(
    0.03,
    ...rope.slice(1).map(([x, y, z, r], i) => {
      const [a, b, c, q] = rope[i]
      return capsule(V(a, b, c), V(x, y, z), q, r)
    }),
    egg(V(0.094, 1.535, 0.088), V(0.047, 0.064, 0.05)),
  )
  solid(
    (p) =>
      fleece(p) +
      0.0012 * Math.sin(p.x * 75 + 3 * Math.sin(p.y * 60)) * Math.sin(p.y * 70 + p.z * 50) +
      0.0009 * Math.sin(p.x * 260 + p.z * 210 + 4 * Math.sin(p.y * 90)) * Math.sin(p.y * 230),
    V(-0.2, 1.36, -0.16),
    V(0.2, 1.63, 0.18),
    'cape',
    {
      frame: f,
      cell: 0.0058,
      finish: 'cloth',
      tint: 1.25,
      fill: 0.45,
      uv: (p) => [p.x * 5 + p.z * 4, p.y * 5],
    },
  )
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
          0.085 * r * Math.sin(a),
          0.026 +
            0.112 * Math.sin(t) +
            0.02 * Math.sin(-a) * v -
            0.016 * v ** 5 +
            0.028 * Math.max(0, Math.cos(a)) * v ** 3,
          -0.074 + 0.103 * r * Math.cos(a),
        ).applyMatrix4(look),
      )
    }
  const hat = lay(cap, 56, 18, true)
  emit(hat, 'ocelot', (u, v) => [u * 2 + 0.5, v * 0.8], { finish: 'cloth', tint: 0.55 })
  tube(
    Array.from({ length: 57 }, (_, i) => cap[18 * 56 + (i % 56)].clone()),
    0.0055,
    'ocelot',
    { finish: 'cloth', sides: 6 },
  )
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
  head(look, { small: cell > 1 && 'skin', sheen: 'goods', build: cell > 1 ? [0.98, 0.99, 1] : undefined })
  const at = (r, a, h, k = 0.66) => V(r * Math.sin(a), h, k * r * Math.cos(a))
  const nx = 120,
    ny = 44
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
  emit(coat, 'black', (u, v) => [u * 3, v * 2], { tint: 0.8, fill: 0.12 })
  const arms = [-1, 1].map((s) => [V(s * 0.222, 1.17, -0.03), V(s * 0.135, 1.08, 0.16)])
  yoke(f, arms, 1.532, 0.8 * cell)
  for (const s of [-1, 1])
    hand(f, V(s * 0.116, 1.062, 0.202), V(s * 0.068, 1.012, 0.305), { cell: 0.0066 * cell })
  // Long fur at the hem: one full flounce that swells and turns in below, and
  // over its head a thin fall of hair that dies away into the cloth.
  const deck = stage + 0.038
  const round = (height) => {
    const row = Math.min(ny, Math.max(0, ((1.54 - height) / 1.07) ** (1 / 1.03) * ny))
    const j = Math.min(ny - 1, Math.floor(row))
    return (i) => coat.p[coat.id(i, j)].clone().lerp(coat.p[coat.id(i, j + 1)], row - j)
  }
  const flounce = (from, to, swell, rows, tuck) => {
    const p = [],
      across = 96
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i < across; i++) {
        const v = j / rows,
          a = (i / across) * nx,
          i0 = Math.floor(a)
        const edge =
          0.012 * Math.sin((i * tau * 7) / across + from * 9) + 0.01 * Math.sin((i * tau * 17) / across)
        const height = from + (to - from) * v + edge * (1 - 0.4 * v)
        const ringAt = round(Math.max(0.5, height))
        const q = ringAt(i0 % nx).lerp(ringAt((i0 + 1) % nx), a - i0)
        const d = q
          .clone()
          .sub(V(x, q.y, z))
          .setY(0)
        const r = d.length()
        const lock =
          1 +
          0.16 * Math.sin((i * tau * 13) / across + 2 * v) +
          0.11 * Math.sin((i * tau * 29) / across - 3 * v)
        const out = 0.006 + swell * Math.sin(Math.PI * Math.min(1, v * 0.94 + 0.03)) ** 0.8 * lock
        const turnIn = tuck * Math.max(0, (v - 0.6) / 0.4) ** 2
        d.multiplyScalar(((r + out) * (1 - turnIn)) / r)
        p.push(V(x + d.x, deck + height, z + d.z))
      }
    return p
  }
  for (const [from, to, swell, rows, tuck, first, pile] of [
    [0.8, 0.3, 0.05, 16, 0.3, 0, 0.026],
    [0.9, 0.68, 0.02, 8, 0, 2, 0.016],
  ]) {
    const p = flounce(from, to, swell, rows, tuck)
    shells(lay(p, 96, rows, true), 'monkey', {
      n: 6,
      pile,
      from: first,
      su: 13,
      sv: (from - to) * 5,
      droop: 1.1,
      tint: 0.36,
      root: 0.35,
      out: OUT(p, 96, rows),
    })
  }
  {
    // The fur that lines the slit shows as a narrow pale strip.
    const i = nx / 2,
      strip = []
    for (let k = 0; k <= 14; k++) {
      const height = 1.1 - 0.024 * k,
        ringAt = round(height),
        w = 0.35 + 0.35 * Math.sin((Math.PI * k) / 14)
      for (const s of [-1, 0, 1]) {
        const p = ringAt(i + s).clone()
        const mid = ringAt(i).clone()
        const q = mid.lerp(p, w)
        const d = q
          .clone()
          .sub(V(x, q.y, z))
          .setY(0)
          .normalize()
        strip.push(q.addScaledVector(d, 0.004))
      }
    }
    const sim = lay(strip, 2, 14, false)
    shells(sim, 'monkey', {
      n: 5,
      from: 1,
      pile: 0.008,
      su: 0.25,
      sv: 1.2,
      tint: 1.5,
      root: 0.8,
      droop: 0.6,
    })
  }
}
{
  const [x, z] = [1.17, -0.56]
  base(x, z, 0.32)
  darkCoat(x, z, Math.PI + 0.42)
  // The plate shows the foot of the lamp post through the other end of the
  // room, so nobody stood at her place there.
}

// White fox laid down in the right corner: one long skin folded on itself. The
// fold shows as a dark line between two soft ridges.
hide(
  [
    [1.315, stage + 0.03, -0.2, 0.002],
    [1.34, stage + 0.045, -0.28, 0.05],
    [1.39, stage + 0.065, -0.4, 0.072],
    [1.49, stage + 0.08, -0.49, 0.082],
    [1.6, stage + 0.085, -0.53, 0.085],
    [1.68, stage + 0.08, -0.54, 0.07],
    [1.715, stage + 0.075, -0.54, 0.02],
  ],
  { pile: 0.026, flat: 0.85, seed: 1 },
)
hide(
  [
    [1.42, stage + 0.02, -0.13, 0.002],
    [1.45, stage + 0.035, -0.19, 0.05],
    [1.52, stage + 0.045, -0.27, 0.075],
    [1.6, stage + 0.05, -0.31, 0.082],
    [1.67, stage + 0.05, -0.31, 0.07],
    [1.71, stage + 0.045, -0.3, 0.02],
  ],
  { pile: 0.022, flat: 0.62, seed: 4 },
)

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
  head(on(f, 0, 1.645, 0.07, 0.1, 0.3), { hair: 'hair', small: 'skin', sheen: 'goods' })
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
  // One arm hangs easily, the other is bent across the waist.
  const arms = [
    [V(-0.232, 1.15, -0.03), V(-0.225, 0.965, 0.075)],
    [V(0.225, 1.165, -0.03), V(0.1, 1.09, 0.165)],
  ]
  yoke(f, arms, 1.555, 1.15)
  hand(f, V(-0.224, 0.92, 0.1), V(-0.216, 0.79, 0.145), { cell: 0.0075 })
  hand(f, V(0.074, 1.075, 0.206), V(0.01, 1.036, 0.3), { cell: 0.0075 })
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
  const o = part('goods', 'leaves')
  const [w, l] = [1.8, depth]
  const [mx, mz] = [6, 9]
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
  dims: [152, 150, 247],
  below: (q, p) => q.y < ground && p.y >= ground,
})
