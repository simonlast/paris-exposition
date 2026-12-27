// Chaussures Cécil, plot 31. Bakes src/places/bridge/shops/cecil.bin from the report plate XXI.
// Metres in the frame of src/places/bridge/shops/cecilPlan.ts. The two inscriptions, the shoes on
// the wall and the wing were traced from the plate, laid flat on the two halves
// of the wall with the fitted camera (cecil_trace.json).
import { readFileSync } from 'node:fs'
import { ShapeUtils, Vector2 } from 'three'
import { V } from './cloth.mjs'
import { on, pose, stock } from './parts.mjs'
import { cobbler, curve } from './shoes.mjs'
import { depthAt, shoes } from '../../src/places/bridge/shops/cecilPlan.ts'

const kit = stock(new URL('./cecil.json', import.meta.url))
const { part, grid, box, tube, lathe, bake } = kit
const trace = JSON.parse(readFileSync(new URL('./cecil_trace.json', import.meta.url)))
const { fold, end, base, top, slope, recess, box: niche } = shoes
const { pump, boot } = cobbler(kit)
const tau = 2 * Math.PI

// A point on one half of the wall, d metres out from its face.
const face = (side, x, y, d = 0) => {
  const t = (side === 'left' ? -1 : 1) * slope[side],
    n = Math.hypot(1, t)
  return V(x + (t * d) / n, y, depthAt(side, x) + d / n)
}
const list = (p) => [p.x, p.y, p.z]

// Flat sheet with openings, cut to an outline of [x, y].
function sheet(
  side,
  outline,
  holes,
  d,
  region,
  { finish = 'goods', tint = 1, fill = 0, size = 1 } = {},
) {
  const wind = (q, ccw) => (ShapeUtils.area(q) > 0 === ccw ? q : [...q].reverse())
  const outer = wind(
    outline.map((p) => new Vector2(...p)),
    true,
  )
  const inner = holes.map((h) =>
    wind(
      h.map((p) => new Vector2(...p)),
      false,
    ),
  )
  const o = part(finish, region, { tint, fill })
  const ids = [...outer, ...inner.flat()].map((p) =>
    o.v(...list(face(side, p.x, p.y, d)), p.x / size, p.y / size),
  )
  for (const f of ShapeUtils.triangulateShape(outer, inner)) o.f(...f.map((i) => ids[i]))
  o.done()
  return outer.map((p) => [p.x, p.y])
}
// The cut edge of a sheet, from depth d0 back to d1.
function rim(side, outline, d0, d1, region, { finish = 'goods', tint = 1 } = {}) {
  const o = part(finish, region, { tint })
  outline.forEach(([x, y], i) => {
    const [a, b] = outline[(i + 1) % outline.length]
    if (Math.hypot(a - x, b - y) < 1e-6) return
    const q = [
      [x, y, d0, 0, 0],
      [x, y, d1, 0, 0.02],
      [a, b, d1, 0.02, 0.02],
      [a, b, d0, 0.02, 0],
    ].map(([u, v, d, s, t]) => o.v(...list(face(side, u, v, d)), u + s, v + t))
    o.f(...q)
  })
  o.done()
}

// ---- The wall ---------------------------------------------------------------
// Laid in strips round the openings, fine enough for the baked shade.
const between = (a, b, x) => a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
function strip(side, x0, x1, low, high) {
  if (x1 - x0 < 1e-4) return
  // The print turns back at every whole metre, so a row of points lies there.
  const turn = [1, 2, 3].find((y) => [x0, x1].every((x) => low(x) < y - 1e-4 && high(x) > y + 1e-4))
  if (turn) {
    strip(side, x0, x1, low, () => turn)
    strip(side, x0, x1, () => turn, high)
    return
  }
  const o = part('wood', 'hide', { tint: 1 })
  const at = (u, v) => {
    const x = x0 + (x1 - x0) * u
    return [x, low(x) + (high(x) - low(x)) * (1 - v)]
  }
  const tall = Math.max(high(x0) - low(x0), high(x1) - low(x1))
  grid(
    o,
    Math.ceil((x1 - x0) / 0.12),
    Math.ceil(tall / 0.12),
    (u, v) => list(face(side, ...at(u, v))),
    (u, v) => {
      const [x, y] = at(u, v)
      return [x + 1.9, y]
    },
  )
  o.done()
}
for (const side of ['left', 'right']) {
  const [tl, tr, br, bl] = shoes[side].frame
  const [w0, w1] = [(tl[0] + bl[0]) / 2, (tr[0] + br[0]) / 2]
  const lid = (x) => between(tl, tr, x),
    ledge = (x) => between(bl, br, x)
  const [a, b] = side === 'left' ? [-end, fold] : [fold + 0.0002, end]
  const cuts = [
    ...new Set(
      [
        a,
        b,
        w0,
        w1,
        side === 'left' ? niche.left : niche.right,
        ...[-0.9, 0.1, 1.1].filter((x) => x > a && x < b),
      ].map((x) => +x.toFixed(4)),
    ),
  ].sort((p, q) => p - q)
  for (let i = 1; i < cuts.length; i++) {
    const [x0, x1] = [cuts[i - 1], cuts[i]],
      m = (x0 + x1) / 2
    const solidAt = []
    if (m > niche.left && m < niche.right) solidAt.push([() => niche.bottom, () => niche.top])
    if (m > w0 && m < w1) solidAt.push([ledge, lid])
    let from = () => base
    for (const [low, high] of solidAt) {
      strip(side, x0, x1, from, low)
      from = high
    }
    strip(side, x0, x1, from, () => top)
  }
}
// The one seam that the plate shows, where two skins meet.
{
  const o = part('wood', 'dark')
  const x = -0.292
  grid(o, 1, 12, (u, v) => list(face('left', x + (u - 0.5) * 0.0035, top - (top - base) * v, 0.0008)))
  o.done()
}
// The fold itself is a little rounded and worn.
for (const [a, b] of [
  [base, niche.bottom],
  [niche.top, top],
])
  tube([V(fold, a, -0.0608), V(fold, b, -0.0608)], 0.0035, 'hide', {
    finish: 'wood',
    sides: 8,
    tint: 1.25,
  })

// ---- The windows ------------------------------------------------------------
// Two dark rolls round a deep reveal. The plate shows both on every side.
const profile = [
  [0, -0.004],
  [0.02, 0.007],
  [0.12, 0.012],
  [0.24, 0.012],
  [0.34, 0.006],
  [0.38, -0.001],
  [0.42, 0.001],
  [0.5, 0.006],
  [0.6, 0.006],
  [0.7, 0],
  [0.74, -0.008],
  [0.76, -recess + 0.012],
  [0.8, -recess + 0.004],
  [1, -recess + 0.0015],
]
for (const side of ['left', 'right']) {
  const { glass, frame } = shoes[side]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4,
      n = i % 2 ? 9 : 14
    const o = part('wood', 'frame', { tint: i === 2 ? 1.35 : 1 })
    grid(
      o,
      n,
      profile.length - 1,
      (u, v) => {
        const [t, d] = profile[Math.round(v * (profile.length - 1))]
        const q = [0, 1].map((k) => {
          const a = frame[i][k] + (frame[j][k] - frame[i][k]) * u
          const b = glass[i][k] + (glass[j][k] - glass[i][k]) * u
          return a + (b - a) * t
        })
        return list(face(side, ...q, d))
      },
      (u, v) => [v * 0.5, u * (i % 2 ? 2 : 3)],
    )
    o.done()
  }
  // Ground glass with clear letters. Behind them lies the pane of cecil.ts,
  // which mirrors the street, and a dark board.
  const cutouts = trace[side].filter((c) => !c.hole).map((c) => c.p)
  const islands = trace[side].filter((c) => c.hole).map((c) => c.p)
  const look = { finish: 'goods', tint: 0.92, fill: 0.35, size: 0.5 }
  sheet(side, glass, cutouts, -recess + 0.0015, 'frost', look)
  for (const p of islands) sheet(side, p, [], -recess + 0.0015, 'frost', look)
  sheet(side, glass, [], -recess - 0.02, 'dark', { finish: 'wood', tint: 0.6 })
}

// ---- Shoes and boots cut from thin board, laid on the wall -------------------
const clip = (p, keep) => {
  const out = []
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length],
      [ka, kb] = [keep(a), keep(b)]
    if (ka >= 0) out.push(a)
    if (ka >= 0 !== kb >= 0) out.push(a.map((v, k) => v + ((b[k] - v) * ka) / (ka - kb)))
  })
  return out
}
for (const { side: k, c } of trace.shapes) {
  const side = k < 0 ? 'left' : 'right'
  const holes = c.filter((q) => q.hole).map((q) => q.p)
  for (const { p, hole } of c) {
    if (hole) continue
    const tall = Math.max(...p.map((q) => q[1])) - Math.min(...p.map((q) => q[1]))
    const look = { finish: 'wood', tint: 1.05, size: 0.8 }
    if (side === 'left' && tall > 0.6) {
      // The foot of this boot is a shade darker, up to a seam at the ankle.
      const seam = ([x, y]) => y - 0.838 - 0.09 * (x + 1.36)
      sheet(side, clip(p, seam), [], 0.0045, 'cream', look)
      sheet(
        side,
        clip(p, (q) => -seam(q)),
        [],
        0.0045,
        'cream',
        { ...look, tint: 0.72 },
      )
    } else sheet(side, p, holes, 0.0045, 'cream', look)
    const w = p.map((q) => new Vector2(...q))
    rim(side, ShapeUtils.area(w) > 0 ? p : [...p].reverse(), 0.0042, -0.001, 'cream', {
      finish: 'wood',
      tint: 0.8,
    })
  }
}

// ---- The wing on the fold ----------------------------------------------------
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
{
  const R = (x, y, d) => face('right', x, y, d)
  const line = (points, d, r, region = 'bronze', tint = 1, n = 6) =>
    tube(
      spline(points, n).map(([x, y], i, all) =>
        R(x, y, typeof d === 'function' ? d(i / (all.length - 1)) : d),
      ),
      r,
      region,
      { finish: 'gloss', sides: 8, tint },
    )
  const spine = [
    [0.146, 2.952],
    [0.251, 3.002],
    [0.367, 3.063],
    [0.485, 3.141],
    [0.59, 3.238],
    [0.666, 3.327],
    [0.726, 3.437],
  ]
  const rail = [
    [0.186, 2.94],
    [0.295, 2.989],
    [0.426, 3.066],
    [0.53, 3.146],
    [0.636, 3.252],
    [0.708, 3.34],
    [0.73, 3.42],
  ]
  const edge = [
    [0.73, 3.43],
    [0.749, 3.355],
    [0.743, 3.283],
    [0.724, 3.198],
    [0.69, 3.064],
    [0.658, 2.932],
    [0.605, 2.833],
  ]
  // Feathers: the ridge of each one, from the rail down to its free tip.
  const ribs = [
    [
      [0.19, 2.94],
      [0.192, 2.72],
      [0.196, 2.47],
    ],
    [
      [0.288, 2.978],
      [0.255, 2.817],
      [0.238, 2.534],
    ],
    [
      [0.346, 3.017],
      [0.305, 2.821],
      [0.288, 2.571],
    ],
    [
      [0.404, 3.05],
      [0.377, 2.872],
      [0.376, 2.575],
    ],
    [
      [0.445, 3.075],
      [0.437, 2.889],
      [0.453, 2.626],
    ],
    [
      [0.493, 3.115],
      [0.505, 2.883],
      [0.535, 2.712],
    ],
    [
      [0.553, 3.167],
      [0.556, 2.981],
      [0.598, 2.827],
    ],
    [
      [0.606, 3.217],
      [0.627, 3.093],
      [0.667, 3.021],
    ],
    [
      [0.73, 3.42],
      [0.746, 3.29],
      [0.7, 3.1],
    ],
  ].map((r) => spline(r, 8))
  // The skin sinks between the ridges and stands off the wall.
  const o = part('gloss', 'bronze', { tint: 0.82 })
  const across = 8 * (ribs.length - 1)
  const skin = (u, v) => {
    const a = u * (ribs.length - 1),
      i = Math.min(ribs.length - 2, Math.floor(a)),
      t = a - i
    const j = Math.round(v * 16)
    const p = ribs[i][j].map((q, k) => q + (ribs[i + 1][j][k] - q) * t)
    const hollow = Math.sin(Math.PI * t)
    // Between two tips the skin is cut back in a small arc.
    p[1] += 0.03 * hollow * v ** 6
    return R(...p, 0.034 + 0.016 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)) - 0.011 * hollow)
  }
  grid(
    o,
    across,
    16,
    (u, v) => list(skin(u, v)),
    (u, v) => [u * 3, v * 2],
  )
  o.done()
  const back = part('gloss', 'dark')
  grid(
    back,
    across,
    16,
    (u, v) => list(skin(1 - u, v).add(V(0, 0, -0.002))),
    (u, v) => [u * 3, v * 2],
  )
  back.done()
  ribs.slice(1, -1).forEach((r, i) =>
    tube(
      r.map(([x, y], j) => {
        const u = (i + 1) / (ribs.length - 1)
        return R(x, y, 0.037 + 0.016 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)) + 0.002 * (j / 16))
      }),
      (t) => 0.0062 - 0.0026 * t,
      'bronze',
      { finish: 'gloss', sides: 8, tint: 1.1 },
    ),
  )
  line(spine, 0.04, (t) => 0.0125 - 0.006 * t, 'bronze', 1.05)
  line(rail, 0.045, (t) => 0.008 - 0.003 * t, 'bronze', 1.2)
  line(edge, 0.04, 0.005, 'gilt', 0.95)
  // The upright on the fold: two dark rods with a row of pale points between.
  for (const x of [0.144, 0.19])
    line(
      [
        [x, 2.95],
        [x + 0.004, 2.68],
        [x + 0.008, 2.413],
      ],
      0.03,
      0.0072,
      'bronze',
      0.7,
      8,
    )
  {
    const p = part('gloss', 'dark')
    grid(p, 1, 14, (u, v) => list(R(0.146 + 0.044 * u + 0.008 * v, 2.95 - 0.537 * v, 0.026)))
    p.done()
  }
  const count = 19
  for (let i = 0; i < count; i++) {
    const y = 2.935 - (0.508 * (i + 0.5)) / count,
      x = 0.168 + (0.008 * i) / count,
      r = 0.0118
    const q = part('gloss', 'gilt', { tint: 1.1 })
    // A little pyramid that points away from the fold, as the plate shows.
    const [a, b, c, tip] = [
      [x - r * 0.8, y + r, 0.027],
      [x - r * 0.8, y - r, 0.027],
      [x + r, y, 0.027],
      [x - r * 0.2, y, 0.037],
    ].map((s) => list(R(...s)))
    for (const [m, n] of [
      [a, b],
      [b, c],
      [c, a],
    ])
      q.f(q.v(...m, 0.1, 0.1), q.v(...n, 0.3, 0.1), q.v(...tip, 0.2, 0.3))
    q.done()
  }
  // Below, the first feathers curl under and show their dark hollow.
  const curl = part('gloss', 'dark', { tint: 1.4 })
  const outer = spline(
    [
      [0.368, 2.575],
      [0.35, 2.52],
      [0.318, 2.468],
      [0.262, 2.428],
      [0.198, 2.413],
    ],
    6,
  )
  const inner = spline(
    [
      [0.236, 2.55],
      [0.232, 2.51],
      [0.222, 2.47],
      [0.21, 2.44],
      [0.198, 2.413],
    ],
    6,
  )
  grid(curl, 6, 24, (u, v) => {
    const j = Math.round(v * 24),
      p = inner[j].map((q, k) => q + (outer[j][k] - q) * u)
    return list(R(...p, 0.038 - 0.016 * Math.sin(Math.PI * u)))
  })
  curl.done()
  line(
    [
      [0.368, 2.575],
      [0.35, 2.52],
      [0.318, 2.468],
      [0.262, 2.428],
      [0.198, 2.413],
    ],
    0.04,
    0.0052,
    'gilt',
    0.95,
  )
  line(
    [
      [0.288, 2.571],
      [0.277, 2.51],
      [0.246, 2.45],
      [0.2, 2.416],
    ],
    0.034,
    0.0034,
    'gilt',
    0.85,
  )
}

// ---- Board at the foot -------------------------------------------------------
for (const side of ['left', 'right']) {
  const [a, b] = side === 'left' ? [-end, fold] : [fold, end]
  const o = part('wood', 'deal', { tint: 0.95 })
  const d = 0.012
  grid(
    o,
    10,
    3,
    (u, v) =>
      list(
        face(
          side,
          (side === 'left' ? a : a - 0.004) + (b - a + 0.004) * u,
          base - (base - 0.226) * v,
          d,
        ),
      ),
    (u, v) => [0.02 + v * 0.96, u * 3],
  )
  grid(
    o,
    10,
    1,
    (u, v) =>
      list(
        face(
          side,
          (side === 'left' ? a : a - 0.004) + (b - a + 0.004) * u,
          base,
          -0.004 + (d + 0.004) * v,
        ),
      ),
    (u, v) => [v * 0.05, u * 3],
  )
  o.done()
  // Nail heads, about 45 cm apart near both edges.
  for (let i = 0; i < 4; i++)
    for (const y of [0.52, 0.285]) {
      const p = face(side, a + ((b - a) * (i + 0.6)) / 4, y + 0.004 * Math.sin(9 * i + y * 40), d)
      lathe(on(pose(...list(p)), 0, 0, 0, Math.PI / 2), [[0.0042, 0], [0.0036, 0.0011], [0, 0.0014]], 'bronze', 7, 'gloss', 0.7) // prettier-ignore
    }
}

// ---- The lit case ------------------------------------------------------------
{
  const { left, right, bottom, top: head, lip, back, pane } = niche
  // Pale lip that follows the fold.
  const ledge = (side, x0, x1, y0, y1) => {
    const outline = [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ]
    sheet(side, outline, [], 0.016, 'cream', { finish: 'wood', size: 0.6, tint: 1.02 })
    rim(side, outline, 0.0157, -0.03, 'cream', { finish: 'wood', tint: 0.9 })
  }
  ledge('left', left, left + lip, bottom, head)
  ledge('right', right - lip, right, bottom, head)
  for (const [y0, y1] of [
    [bottom, bottom + lip],
    [head - lip, head],
  ]) {
    ledge('left', left + lip, fold + 0.003, y0, y1)
    ledge('right', fold - 0.003, right - lip, y0, y1)
  }
  // Inside: a lamp-lit felt at the back, pale boards at the sides.
  // The boards start a hair behind the lip.
  const [x0, x1, y0, y1] = [
    left + lip - 0.002,
    right - lip + 0.002,
    bottom + lip - 0.002,
    head - lip + 0.002,
  ]
  const wall = (region, at, uv, options) => {
    const o = part('goods', region, options)
    grid(o, 8, 10, at, uv)
    o.done()
  }
  wall('felt', (u, v) => [x0 + (x1 - x0) * u, y1 - (y1 - y0) * v, back], (u, v) => [0.01 + 0.98 * u, 0.01 + 0.98 * v], { tint: 1.15, fill: 0.6 }) // prettier-ignore
  const front = (x) => depthAt(x < fold ? 'left' : 'right', x) - 0.02
  wall('board', (u, v) => [x0, y1 - (y1 - y0) * v, front(x0) + (back - front(x0)) * u], (u, v) => [u * 2, v * 3], { tint: 0.85, fill: 0.35 }) // prettier-ignore
  wall('board', (u, v) => [x1, y1 - (y1 - y0) * v, back + (front(x1) - back) * u], (u, v) => [u * 2, v * 3], { tint: 0.95, fill: 0.5 }) // prettier-ignore
  wall('board', (u, v) => { const x = x0 + (x1 - x0) * u; return [x, y0, back + (front(x) - back) * v] }, (u, v) => [u * 3, v * 2], { tint: 0.95, fill: 0.45 }) // prettier-ignore
  wall('board', (u, v) => { const x = x0 + (x1 - x0) * u; return [x, y1, front(x) + (back - front(x)) * v] }, (u, v) => [u * 3, v * 2], { tint: 0.6, fill: 0.2 }) // prettier-ignore
  // Glass shelf on the left, held by an upright plate and a wire at its corner.
  const shelf = 1.607
  box(pose((x0 + 0.198) / 2, shelf, (back + pane) / 2 - 0.02), 0.198 - x0, 0.007, pane - back - 0.05, 'board', 'board', 0.001, 'gloss', 1) // prettier-ignore
  tube([V(0.196, shelf, pane - 0.05), V(0.196, y1, pane - 0.05)], 0.0024, 'gilt', {
    finish: 'gloss',
    sides: 6,
  })
  tube([V(0.196, shelf, back + 0.03), V(0.196, y1, back + 0.03)], 0.0024, 'gilt', {
    finish: 'gloss',
    sides: 6,
  })
  // Slanting plate under the pale shoe.
  tube([V(0.2, shelf - 0.004, -0.42), V(0.42, y0, -0.4)], 0.0022, 'gilt', { finish: 'gloss', sides: 6 })
  // The lamp: a bare bulb on its cord, in a wire cage.
  const lamp = pose(0.4, 1.915, -0.4)
  lathe(lamp, [[0, 0], [0.011, 0.0015], [0.02, 0.006], [0.029, 0.0145], [0.0365, 0.028], [0.0405, 0.042], [0.0412, 0.055], [0.0392, 0.071], [0.034, 0.088], [0.0265, 0.105], [0.019, 0.12], [0.0155, 0.133], [0, 0.136]], 'opal', 30, 'goods', 1.35) // prettier-ignore
  lathe(lamp, [[0.016, 0.132], [0.0175, 0.136], [0.0175, 0.176], [0.01, 0.186], [0, 0.187]], 'gilt', 12, 'gloss', 0.8) // prettier-ignore
  tube([V(0.4, 2.095, -0.4), V(0.401, y1, -0.4)], 0.0032, 'dark', { sides: 6 })
  for (let i = 0; i < 4; i++) {
    const a = (tau * (i + 0.4)) / 4
    tube([[0.017, 0.17], [0.043, 0.12], [0.047, 0.06], [0.046, 0.05]].map(([r, y]) => V(0.4 + r * Math.cos(a), 1.915 + y, -0.4 + r * Math.sin(a))), 0.0013, 'gilt', { finish: 'gloss', sides: 5 }) // prettier-ignore
  }

  // --- Shoes, by tools/storefront/shoes.mjs.
  // Boot on the shelf, turned a little to the street: a pale strip round the
  // foot under a dark seam, a row of dark teeth, lozenges cut in the leg and
  // tall leaf-shaped points at the top.
  boot(pose(-0.015, shelf + 0.0075, -0.37, 0, Math.PI / 2 - 0.8), {
    h: 0.064,
    region: 'kid',
    foxing: 'cream',
    points: 5,
    drop: 0.17,
    rows: [
      [[0.1318, 0.0125], [0.1318, 0.0085], 0.0015],
      [[0.124, 0.0265], [0.127, 0.0055], 0.0185],
      [[0.1, 0.0345], [0.105, 0.004], 0.027],
      [[0.068, 0.0475], [0.075, 0.0035], 0.0355],
      [[0.04, 0.067], [0.04, 0.0045], 0.0365],
      [[0.018, 0.09], [0.004, 0.018], 0.0335],
      [[0.002, 0.118], [-0.04, 0.045], 0.03],
      [[-0.007, 0.146], [-0.085, 0.066], 0.029],
      [[-0.01, 0.174], [-0.1125, 0.09], 0.0295],
      [[-0.009, 0.206], [-0.106, 0.142], 0.0315],
      [[-0.005, 0.24], [-0.1035, 0.19], 0.0365],
      [[0.0, 0.275], [-0.107, 0.236], 0.0425],
      [[0.0045, 0.312], [-0.1125, 0.284], 0.0475],
      [[0.0075, 0.35], [-0.117, 0.332], 0.0505],
      [[0.009, 0.388], [-0.1195, 0.38], 0.0515],
    ],
    seam: curve([[-0.115, 0.1], [-0.085, 0.099], [-0.045, 0.082], [0, 0.053], [0.04, 0.0415], [0.075, 0.0395], [0.1, 0.0335]]), // prettier-ignore
    teeth: [[-0.096, 0.0085, 0.017], [-0.074, 0.009, 0.018], [-0.05, 0.0095, 0.02], [-0.025, 0.01, 0.022], [0.001, 0.0105, 0.024]], // prettier-ignore
    lozenges: [0.1, 0.3, 0.5, 0.7, 0.9].flatMap((turn) => [
      { s: 0.79, turn, long: 0.036 },
      { s: 0.69, turn: turn + 0.1, long: 0.03, wide: 0.21 },
    ]),
  })
  // Pale strapped shoe, laid on the slanting plate with its toe down.
  pump(pose(0.385, 1.392, -0.34, 0, 0, -0.33).multiply(pose(0, 0, 0, 0, Math.PI / 2 - 0.12)), {
    h: 0.054,
    top: curve([[-0.112, 0.116], [-0.085, 0.108], [-0.045, 0.084], [-0.01, 0.062], [0.02, 0.0545], [0.042, 0.058], [0.052, 0.09]]), // prettier-ignore
    region: 'kid',
    tint: 1.08,
    heel: 'cream',
    straps: [
      { z: 0.022, rise: 0.021, half: 0.004, button: 'gilt' },
      { z: 0.002, rise: 0.029, half: 0.004, button: 'gilt' },
    ],
  })
  // Evening shoe of dark kid with pale stones: a tall pointed back and a strap.
  pump(pose(0.2, y0 + 0.004, -0.33, 0, Math.PI / 2 - 1.05), {
    h: 0.07,
    top: curve([[-0.112, 0.186], [-0.1, 0.168], [-0.075, 0.122], [-0.045, 0.096], [-0.01, 0.07], [0.02, 0.054], [0.044, 0.058], [0.054, 0.09]]), // prettier-ignore
    region: 'beaded',
    tint: 1.1,
    heel: 'dark',
    piping: 'cream',
    pipingTint: 0.95,
    straps: [{ z: 0.008, rise: 0.026, half: 0.006, region: 'cream', button: 'gilt' }],
  })
  // At the left edge, half behind the lip: a pale shoe that looks out at the
  // street, with a dark spotted toe.
  pump(pose(-0.125, y0 + 0.004, -0.33, 0, 0.3), {
    h: 0.07,
    top: curve([[-0.112, 0.15], [-0.085, 0.146], [-0.05, 0.126], [-0.015, 0.1], [0.012, 0.08], [0.028, 0.076], [0.036, 0.1]]), // prettier-ignore
    crest: 0.006,
    region: 'kid',
    tint: 1.05,
    toecap: { at: 0.74, region: 'beaded', tint: 1.1 },
    heel: 'dark',
  })
  // The card.
  box(
    pose(0.03, y0, -0.37, -0.12, 0.08, 0.02),
    0.075,
    0.142,
    0.0025,
    'cream',
    'card',
    0.0005,
    'goods',
    1.05,
  )
}

bake(new URL('../../src/places/bridge/shops/cecil.bin', import.meta.url), {
  finishes: ['gloss', 'wood', 'goods', 'wax'],
  cell: 0.02,
  low: V(-1.9, 0.15, -0.75),
  dims: [188, 182, 42],
  below: (q, p) => q.y < 0.2 && p.y >= 0.2,
})
