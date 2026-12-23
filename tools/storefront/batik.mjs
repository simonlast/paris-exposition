// Le Batik Français, plot WSEnd2. Bakes src/batik.bin. Metres in the shop's own
// frame, see src/batikPlan.ts. The front is read from the photograph EALP 0 223
// and the display from the report plate XV, both through a fitted camera.
import { readFileSync } from 'node:fs'
import { Matrix4 } from 'three'
import { V, drape, floor as ground, ellipsoid, block } from './cloth.mjs'
import { blend, capsule, egg } from './figure.mjs'
import { mannequins } from './mannequin.mjs'
import { pose, on, stock } from './parts.mjs'
import { cut } from './wrought.mjs'
import { atelier } from '../../src/batikPlan.ts'
import { deckSlope } from '../../src/model.ts'

const kit = stock(new URL('./batik.json', import.meta.url))
const { parts, part, grid, box, tube, lathe, emit, random, bake } = kit
const { half, plinth, floor, top, pane, depth, uprights, rails } = atelier
const iron = JSON.parse(readFileSync(new URL('./batik-iron.json', import.meta.url)))
const { solid, head, legs, hand } = mannequins(kit, { floor, front: pane - 0.01 })
const tau = 2 * Math.PI
const since = (n) => process.env.TIMES && console.log(n, Math.round(performance.now()))
// Heights in the photograph start at the plinth.
const up = (y) => plinth + y

// Timber and plaster of the front, with the grain along the longer side.
const prints = { wood: [0.26, 0.8], beaten: [0.16, 0.27], deck: [0.3, 1.2], mat: [0.3, 0.2] }
function slab(x0, x1, y0, y1, z0, z1, region = 'wood', finish = 'wood', tint = 1, bevel = 0.003) {
  const [w, h, d] = [x1 - x0, y1 - y0, z1 - z0]
  const z = (z0 + z1) / 2
  const look = [region, region, bevel, finish, tint, prints[region]]
  if (w > h) box(pose(x1, (y0 + y1) / 2, z, 0, 0, Math.PI / 2), h, w, d, ...look)
  else box(pose((x0 + x1) / 2, y0, z), w, h, d, ...look)
}

// A flat bar hammered across, from a to b in the plane of the front.
function ribbed(a, b, { width = 0.032, z = 0, thick = 0.009, tint = 0.6 } = {}) {
  const [ax, ay] = a,
    [bx, by] = b
  const l = Math.hypot(bx - ax, by - ay),
    tx = (bx - ax) / l,
    ty = (by - ay) / l
  // The print is mirrored at every whole metre, so set a row of points there.
  const start = random() * 3,
    w = width / 2,
    e = 0.0016
  const along = [0, l]
  for (let k = Math.ceil(start + 0.01); k < start + l - 0.01; k++) along.push(k - start)
  along.sort((p, q) => p - q)
  const n = along.length - 1
  const o = part('gloss', 'ribs', { tint })
  // Side, rolled edge, face, rolled edge, side.
  const rows = [
    [-w, z - thick, 0],
    [-w, z - e, 0.08],
    [-w + e, z, 0.12],
    [w - e, z, 0.88],
    [w, z - e, 0.92],
    [w, z - thick, 1],
  ]
  const ids = rows.map(([s, d, v]) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = along[i]
      return o.v(ax + tx * t - ty * s, ay + ty * t + tx * s, d, start + t, v)
    }),
  )
  for (let r = 1; r < rows.length; r++)
    for (let i = 0; i < n; i++) o.f(ids[r - 1][i], ids[r - 1][i + 1], ids[r][i + 1], ids[r][i])
  o.f(ids[0][0], ids[1][0], ids[2][0], ids[3][0], ids[4][0], ids[5][0])
  o.f(...[5, 4, 3, 2, 1, 0].map((r) => ids[r][n]))
  o.done()
}

// Walnut frame. The stepped inner mouldings sit behind the ironwork.
{
  slab(-half, half, 0.0, 0.055, -0.1, 0.03, 'stone', 'wood', 1, 0.006)
  const blocks = [
    [-1.575, -1.425],
    [-0.673, -0.5],
    [0.497, 0.668],
    [1.418, 1.57],
  ]
  for (const [a, b] of blocks) slab(a, b, 0.05, plinth, -0.08, 0.004, 'beaten', 'wood', 0.8, 0.004)
  for (let i = 0; i < 3; i++)
    slab(blocks[i][1], blocks[i + 1][0], 0.05, plinth - 0.004, -0.08, -0.006, 'wood', 'wood', 0.3)
  // Outer case with its mitred front, then the sashes.
  for (const s of [-1, 1]) {
    slab(
      ...[s * 1.588, s * 1.548].sort((a, b) => a - b),
      plinth,
      up(2.767),
      -0.09,
      0.022,
      'wood',
      'wood',
    )
    slab(
      ...[s * 1.55, s * 1.52].sort((a, b) => a - b),
      plinth,
      up(2.72),
      -0.09,
      -0.012,
      'wood',
      'wood',
      0.7,
    )
  }
  slab(-1.548, 1.548, up(2.725), up(2.767), -0.09, 0.022, 'wood', 'wood')
  slab(-1.55, 1.55, up(2.697), up(2.727), -0.09, -0.012, 'wood', 'wood', 0.7)
  slab(-1.55, 1.55, plinth, up(0.035), -0.09, -0.012, 'wood', 'wood', 0.9)
  for (const x of uprights) {
    slab(x - 0.021, x + 0.021, plinth, up(2.71), -0.08, -0.011, 'wood', 'wood', 0.8)
    slab(x - 0.028, x + 0.028, plinth, up(2.7), -0.06, -0.024, 'wood', 'wood', 0.62)
  }
  for (const y of rails) {
    slab(-1.53, 1.53, up(y) - 0.02, up(y) + 0.02, -0.08, -0.0115, 'wood', 'wood', 0.8)
    slab(-1.53, 1.53, up(y) - 0.028, up(y) + 0.028, -0.06, -0.0245, 'wood', 'wood', 0.62)
  }
  // The sash of the great panes carries one more step under the lower rail.
  slab(-1.52, 1.52, up(2.028), up(2.052), -0.055, -0.018, 'wood', 'wood', 0.95)
}
for (const y of rails) ribbed([-1.545, up(y)], [1.545, up(y)], { z: 0.004 })
for (const x of uprights) ribbed([x, plinth + 0.004], [x, up(2.715)], { z: 0.008, thick: 0.013 })

// Struts, from the top rail to the plaques and on to the sill.
const struts = [
  [-1.063, 2.055, -1.343, 0.785, -1.33, 0.415, -1.232, 0.022],
  [-1.034, 2.055, -0.755, 0.785, -0.775, 0.415, -0.872, 0.022],
  [-0.133, 2.055, -0.405, 0.785, -0.405, 0.415, -0.29, 0.022],
  [0.126, 2.055, 0.402, 0.785, 0.396, 0.415, 0.293, 0.022],
  [1.024, 2.055, 0.755, 0.785, 0.755, 0.415, 0.872, 0.022],
  [1.049, 2.055, 1.326, 0.785, 1.325, 0.415, 1.224, 0.022],
]
for (const [a, b, c, d, e, f, g, h] of struts) {
  ribbed([a, up(b)], [c, up(d)], { width: 0.027, z: 0.0015, thick: 0.012 })
  ribbed([e, up(f)], [g, up(h)], { width: 0.027, z: 0.0015, thick: 0.012 })
}

// One flower of the smith: a fluted collar, a turned rim, and two cups set out
// of true towards one side, with a bead in the last. a is the lean in radians.
function rosette(x, y, r, a, { petals = 30, lean = 1, star = false, z = 0.004 } = {}) {
  // Each was bent and set by hand, so no two sit alike.
  const own = (k) => 1 + k * (2 * random() - 1)
  a += 0.42 * (2 * random() - 1)
  lean *= own(0.16)
  r *= own(0.045)
  petals = Math.round(petals * own(0.08))
  const f = pose(x, y, z, 0.07 * (2 * random() - 1), 0.07 * (2 * random() - 1))
  const rim = own(0.07)
  const collar = part('goods', 'iron', { frame: f, tint: 0.85 * own(0.14) })
  const n = petals * 2
  const wavy = petals < 20
  const ring = (radius, h, wave = 0, notch = 0) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = (tau * i) / n,
        k = Math.cos(petals * t)
      const q = radius * (1 + notch * k)
      return collar.v(q * Math.cos(t), q * Math.sin(t), h + wave * k, i / 9, radius * 14)
    })
  const flute = wavy ? 0.0011 : 0.0016
  const rows = [
    ring(r * 0.98, -0.005, 0, wavy ? 0.05 : 0.02),
    ring(r, 0.001, flute, wavy ? 0.05 : 0.02),
    ring(r * 0.86, 0.0055, flute, 0),
    ring(r * 0.72, 0.0062, flute * 0.5, 0),
  ]
  for (let k = 1; k < rows.length; k++)
    for (let i = 0; i < n; i++) collar.f(rows[k - 1][i], rows[k - 1][i + 1], rows[k][i + 1], rows[k][i])
  collar.done()
  // Cups: [centre shift, profile]. Lathes turn about y, so tip them forward.
  const face = on(f, 0, 0, 0, Math.PI / 2)
  const c = Math.cos(a) * lean,
    s = Math.sin(a) * lean
  const cup = (d, profile, region, tint, sides = 40) =>
    lathe(
      on(face, c * d * r, 0, -s * d * r),
      profile.map(([q, h]) => [q * r, h]).reverse(),
      region,
      sides,
      'gloss',
      tint,
    )
  cup(
    0,
    [
      [0.0, 0.0035],
      [0.57 * rim, 0.0035],
      [0.6 * rim, 0.007],
      [0.63 * rim, 0.0085],
      [0.665 * rim, 0.0085],
      [0.7 * rim, 0.006],
    ],
    'iron',
    0.7,
  )
  // The floor of the outer cup lies in shade.
  cup(0, [[0, 0.0045], [0.575, 0.0045]], 'dark', 1.1) // prettier-ignore
  cup(
    0.11,
    [
      [0, 0.007],
      [0.36, 0.007],
      [0.41, 0.0095],
      [0.455, 0.0105],
      [0.475, 0.0085],
      [0.47, 0.004],
    ],
    'iron',
    1.05,
  )
  cup(0.17, [[0, 0.008], [0.345, 0.008]], 'dark', 1.3) // prettier-ignore
  // Turned up on the side away from the bead, where they catch the light.
  for (const [d, q, thick, h] of [
    [0, 0.64 * rim, 0.0034, 0.0102],
    [0.11, 0.43, 0.0062, 0.0125],
  ]) {
    const [cx, cy, from] = [c * d * r, s * d * r, Math.atan2(-s, -c) + 0.3 * (random() - 0.5)]
    const span = 2.0 + 0.5 * random()
    tube(
      Array.from({ length: 25 }, (_, i) => {
        const t = from + span * (i / 12 - 1)
        return V(cx + q * r * Math.cos(t), cy + q * r * Math.sin(t), h)
      }),
      (t) => (0.0006 + thick * Math.sin(Math.PI * t) ** 0.8) * Math.min(1, r / 0.05),
      'silver',
      { frame: f, finish: 'glaze', sides: 6, tint: 0.62 * own(0.15) },
    )
  }
  bead(x + c * 0.36 * r, y + s * 0.36 * r, r * 0.29 * own(0.12), z + 0.009, star)
}
// Cast beads with flat facets, or a small six-rayed star on top.
function bead(x, y, r, z = 0.002, star = false) {
  const o = part('glaze', 'silver', { tint: 0.9 + 0.3 * random() })
  // Drop cast: round, a little flat on top, never quite true.
  const sides = r > 0.011 ? 18 : 12
  const turn = random() * tau,
    squash = 0.05 * random()
  const rows = [
    [1, -0.004 / r],
    [1, 0.16],
    [0.93, 0.48],
    [0.74, 0.76],
    [0.42, 0.93],
    [0.12, 0.98],
  ].map(([q, h]) =>
    Array.from({ length: sides }, (_, i) => {
      const t = (tau * i) / sides
      const k = r * q * (1 + squash * Math.cos(2 * (t - turn)))
      const [u, v] = [x + k * Math.cos(t), y + k * Math.sin(t)]
      return o.v(u, v, z + r * h, 0.3 + u * 5, 0.3 + v * 5)
    }),
  )
  for (let k = 1; k < rows.length; k++)
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      o.f(rows[k - 1][i], rows[k - 1][j], rows[k][j], rows[k][i])
    }
  o.f(...rows.at(-1))
  o.done()
  if (star)
    for (let i = 0; i < 3; i++) {
      const t = turn + (i * Math.PI) / 3
      const d = V(Math.cos(t), Math.sin(t), 0).multiplyScalar(r * 0.72)
      const m = V(x, y, z + r * 0.88)
      tube([m.clone().sub(d), m.clone().add(d)], r * 0.13, 'silver', { finish: 'gloss', sides: 5 })
    }
}
// An open leaf with three darts, from the flower at a to the point at b.
function leaf(x, y, sx, sy) {
  const l = 0.098,
    h = 0.0225
  const at = (t, k, z) => {
    const w = k * h * Math.sin(Math.PI * Math.min(1, t * 1.04)) ** 0.8
    return V(x + sx * (t - 0.5) * l, y + sy * (w + 0.006 * Math.sin(Math.PI * t)), z)
  }
  const n = 22
  for (const s of [-1, 1]) {
    const o = part('gloss', 'iron', { tint: 0.85 })
    const flip = s * sx * sy > 0
    const rows = [
      [1.0, 0.001],
      [0.96, 0.0085],
      [0.66, 0.0085],
      [0.62, 0.001],
    ].map(([k, z]) => Array.from({ length: n + 1 }, (_, i) => o.v(...at(i / n, s * k, z), i / 9, k)))
    for (let k = 1; k < 4; k++)
      for (let i = 0; i < n; i++) {
        const q = [rows[k - 1][i], rows[k - 1][i + 1], rows[k][i + 1], rows[k][i]]
        o.f(...(flip ? q.reverse() : q))
      }
    o.done()
  }
  for (const [k, a, b] of [
    [-0.32, 0.3, 0.62],
    [0.02, 0.26, 0.78],
    [0.34, 0.34, 0.68],
  ])
    tube(
      [at(a, k * 1.2, 0.004), at((a + b) / 2, k, 0.006), at(b, k * 0.5, 0.004)],
      (t) => 0.0038 - 0.0026 * t,
      'silver',
      {
        finish: 'gloss',
        sides: 5,
      },
    )
}

// The three signs. Each has the same corner four times, mirrored.
for (const [x0, x1, a, b, words] of [
  [-1.427, -0.659, -1.19, -0.885, iron.pangon],
  [-0.505, 0.502, -0.293, 0.27, iron.batik],
  [0.657, 1.427, 0.9, 1.19, iron.boetie],
]) {
  const [y0, y1] = [2.222, 2.609]
  for (const sx of [1, -1])
    for (const sy of [1, -1]) {
      const X = (u) => (sx > 0 ? x0 + u : x1 - u),
        Y = (v) => up(sy > 0 ? y1 - v : y0 + v)
      // The cups lean towards the words.
      const aim = Math.atan2(-sy * 0.95, sx * 0.3)
      rosette(X(0.069), Y(0.065), 0.0575, aim)
      rosette(X(0.142), Y(0.046), 0.039, aim, { petals: 13, z: 0.002 })
      leaf(X(0.213), Y(0.035), sx, -sy)
      // Small cut petals fill what the flowers leave open, and short rays
      // stand out behind the large one.
      const curl = (u, v, turn, long, wide) => {
        const t = turn + 0.3 * (random() - 0.5)
        tube(
          Array.from({ length: 9 }, (_, i) => {
            const q = i / 8
            const b = t + 0.9 * (q - 0.5)
            return V(
              X(u + long * (q - 0.5) * Math.cos(b)),
              Y(v + long * (q - 0.5) * Math.sin(b)),
              0.0065 + 0.004 * Math.sin(Math.PI * q),
            )
          }),
          (q) => 0.0008 + wide * Math.sin(Math.PI * Math.min(1, q * 1.1)) ** 0.7,
          'silver',
          { finish: 'goods', sides: 6, tint: 0.3 + 0.16 * random() },
        )
      }
      for (const [u, v, turn, long, wide] of [
        [0.037, 0.011, -0.15, 0.03, 0.0048],
        [0.108, 0.026, 1.25, 0.034, 0.0052],
        [0.112, 0.071, 1.7, 0.032, 0.0044],
        [0.15, 0.009, -0.2, 0.034, 0.0034],
        [0.181, 0.022, 0.9, 0.026, 0.0034],
        [0.183, 0.063, 2.2, 0.026, 0.0032],
        [0.092, 0.113, 2.6, 0.036, 0.0036],
        [0.056, 0.128, 0.4, 0.024, 0.003],
        [0.263, 0.03, 1.4, 0.03, 0.0036],
        [0.245, 0.055, 2.7, 0.03, 0.003],
      ])
        curl(u, v, turn, long, wide)
      for (let i = 0; i < 6; i++) {
        const t = 2.75 + i * 0.17
        const at = (q) => V(X(0.069 + q * Math.cos(t)), Y(0.065 + q * Math.sin(t)), 0.0025)
        tube([at(0.054), at(0.0655 + 0.004 * random())], (q) => 0.0019 - 0.001 * q, 'silver', {
          finish: 'goods',
          sides: 5,
          tint: 0.42,
        })
      }
      for (const [u, v, r] of [
        [0.014, 0.012, 0.0135],
        [0.109, 0.008, 0.0095],
        [0.016, 0.127, 0.0155],
        [0.042, 0.133, 0.0095],
        [0.129, 0.102, 0.0085],
        [0.196, 0.055, 0.0088],
        [0.254, 0.012, 0.0098],
      ])
        bead(X(u), Y(v), r)
      // Ties from the frame to the bars.
      const post = sx > 0 ? a + 0.034 : b - 0.034
      ribbed([post, Y(0)], [post, Y(0.078)], { width: 0.021, z: 0.003 })
      const far = sx > 0 ? x0 : x1,
        near = sx > 0 ? x0 + 0.077 : x1 - 0.077
      ribbed([far, Y(0.152)], [near, Y(0.152)], { width: 0.018, z: 0.003 })
    }
  // Six-sided frame of flat bar, open at both ends.
  const [l, r] = [x0 + 0.055, x1 - 0.055]
  for (const s of [1, -1]) {
    const y = (v) => up(s > 0 ? 2.544 - v : 2.287 + v)
    const line = [
      [l - 0.012, y(0.082)],
      [a, y(0)],
      [b, y(0)],
      [r + 0.012, y(0.082)],
    ]
    for (let i = 0; i < 3; i++) {
      const [p, q] = [line[i], line[i + 1]]
      const f = pose(
        (p[0] + q[0]) / 2,
        (p[1] + q[1]) / 2,
        -0.001,
        0,
        0,
        Math.atan2(q[1] - p[1], q[0] - p[0]),
      )
      box(
        on(f, 0, -0.0055, 0),
        Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.004,
        0.011,
        0.012,
        'iron',
        'iron',
        0.0015,
        'gloss',
        1.1,
      )
    }
  }
  for (const x of [x0 + 0.074, x1 - 0.074])
    box(pose(x, up(2.375), -0.001), 0.009, 0.08, 0.012, 'iron', 'iron', 0.0015, 'gloss', 1.1)
  const mm = (q) => q.map(([x, y]) => [x * 1000, y * 1000])
  for (const s of words)
    cut(
      kit,
      { outline: mm(s.outline), holes: s.holes.map(mm) },
      {
        region: 'silver',
        tint: 1.12,
        frame: pose(0, plinth, -0.004),
        z0: 0,
        rise: 0.0085,
        round: 2.2,
      },
    )
}

// Plaques on the uprights: three flowers whose cups lean out, in, out.
for (const [x0, x1, inner] of [
  [-1.427, -1.322, 1],
  [-0.768, -0.659, -1],
  [-0.505, -0.392, 1],
  [0.392, 0.502, -1],
  [0.657, 0.763, 1],
  [1.32, 1.427, -1],
]) {
  const c = (x0 + x1) / 2,
    // Side of the upright, where the odd curls sit.
    side = inner > 0 ? x0 : x1
  const free = inner > 0 ? x1 : x0
  ribbed([free - inner * 0.006, up(0.428)], [free - inner * 0.006, up(0.772)], {
    width: 0.026,
    z: -0.001,
  })
  for (const y of [0.778, 0.423])
    ribbed([x0 - 0.003, up(y)], [x1 + 0.003, up(y)], { width: 0.026, z: 0.006 })
  rosette(c + inner * 0.002, up(0.708), 0.0525, Math.atan2(0.75, -inner * 0.6), { star: random() < 0.3 })
  rosette(c + inner * 0.012, up(0.6), 0.0475, Math.atan2(0.05, inner), {
    petals: 16,
    lean: 1.1,
    z: 0.008,
  })
  rosette(c + inner * 0.002, up(0.493), 0.0525, Math.atan2(-0.8, -inner * 0.35), {
    star: random() < 0.6,
  })
  for (const y of [0.757, 0.655, 0.548, 0.446])
    for (const s of [side + inner * 0.009, free - inner * 0.012])
      if (s === side + inner * 0.009 && (y === 0.655 || y === 0.548)) continue
      else bead(s, up(y), 0.0092, 0.003)
  // A curl with its bead, and below it a scalloped half ring.
  const m = V(side + inner * 0.017, up(0.645), 0.006)
  tube(
    Array.from({ length: 20 }, (_, i) => {
      const t = i * 0.3 + (inner > 0 ? 0 : Math.PI)
      return m.clone().add(V(inner * 0.0165 * Math.cos(t), 0.0165 * Math.sin(t), 0))
    }),
    0.003,
    'silver',
    { finish: 'gloss', sides: 6 },
  )
  bead(m.x, m.y, 0.0098, 0.003)
  const q = V(side + inner * 0.015, up(0.562), 0.005)
  tube(
    Array.from({ length: 25 }, (_, i) => {
      const t = (i / 24) * Math.PI * 1.3 + (inner > 0 ? 1.1 : -1.3 * Math.PI + 2.04)
      const k = 0.0165 * (1 + 0.1 * Math.cos(i * 1.9))
      return q.clone().add(V(k * Math.cos(t), k * Math.sin(t), 0))
    }),
    0.0042,
    'iron',
    { finish: 'gloss', sides: 6, tint: 1.1 },
  )
}

// The flower that hangs between the struts of the middle window.
{
  const z = 0.002
  const line = [
    [-0.0975, 2.034],
    [-0.1255, 1.873],
    [-0.0715, 1.632],
    [0.0755, 1.632],
    [0.129, 1.873],
    [0.096, 2.034],
  ]
  line.forEach((p, i) => {
    const q = line[(i + 1) % line.length]
    const f = pose(
      (p[0] + q[0]) / 2,
      up((p[1] + q[1]) / 2),
      z,
      0,
      0,
      Math.atan2(q[1] - p[1], q[0] - p[0]),
    )
    box(
      on(f, 0, -0.004, 0),
      Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.006,
      0.008,
      0.01,
      'iron',
      'iron',
      0.0015,
      'gloss',
      0.8,
    )
  })
  for (const s of [-1, 1])
    for (const [x, y] of [
      [0.117, 2.009],
      [0.138, 1.916],
    ])
      ribbed([s * (x - 0.032), up(y)], [s * (x + 0.02), up(y)], { width: 0.02, z: 0.009 })
  const mm = (q) => q.map(([x, y]) => [x * 1000, y * 1000])
  for (const s of iron.flower)
    cut(
      kit,
      { outline: mm(s.outline), holes: s.holes.map(mm) },
      {
        region: 'iron',
        tint: 1.0,
        frame: pose(0, plinth, z - 0.003),
        z0: 0,
        rise: 0.0125,
        round: 5,
      },
    )
  for (const [x, y, r] of [
    [0.0135, 1.939, 0.0185],
    [-0.051, 1.866, 0.0185],
    [0.086, 1.867, 0.0105],
    [-0.0765, 1.956, 0.0095],
    [0.0925, 1.95, 0.0095],
    [-0.102, 1.845, 0.0095],
    [-0.0305, 1.841, 0.0085],
    [0.034, 1.842, 0.0085],
    [0.1035, 1.84, 0.0095],
  ])
    bead(x, up(y), r, z + 0.004)
  // The ribbed bud, and the round foot of its stem.
  const bud = pose(0.001, up(1.797), z + 0.004)
  const o = part('gloss', 'iron', { frame: bud, tint: 1.35 })
  grid(
    o,
    54,
    18,
    (u, v) => {
      const a = Math.PI * (u - 0.5) * 1.08,
        t = Math.sin(Math.PI * v) ** 0.72 * (0.9 + 0.22 * v)
      const k = 1 + 0.09 * Math.cos(a * 18)
      return [0.0225 * t * k * Math.sin(a), 0.105 * (1 - v), 0.017 * t * k * Math.cos(a) - 0.002]
    },
    (u, v) => [u * 2, v],
  )
  o.done()
}

// The case of the awning above the window. EALP 0 223 gives it 17 cm more
// than the lintel of this passage leaves, so its three members sit closer.
{
  slab(-half, half, up(2.767), up(2.815), -0.1, -0.002, 'plaster', 'wood', 1.25, 0.004)
  slab(-half, half, up(2.884), up(2.902), -0.1, 0.1, 'plaster', 'wood', 1.2, 0.005)
  const y = up(2.848)
  const roll = []
  for (let i = 0; i <= 40; i++)
    roll.push(V(-1.545 + (3.09 * i) / 40, y - 0.003 * Math.sin((Math.PI * i) / 40), 0.05))
  tube(roll, (t, a) => 0.032 + 0.002 * Math.sin(3 * a + 9 * t), 'canvas', {
    finish: 'wood',
    sides: 18,
    tint: 1.15,
  })
  tube([V(-1.57, y, 0.05), V(1.57, y, 0.05)], 0.009, 'dark', { finish: 'gloss', sides: 8 })
  for (const s of [-1, 1]) {
    slab(
      ...[s * 1.556, s * 1.578].sort((a, b) => a - b),
      up(2.8),
      up(2.89),
      -0.01,
      0.09,
      'dark',
      'gloss',
      1.6,
    )
    // Folded iron arm down the jamb.
    tube([V(s * 1.572, up(2.8), 0.05), V(s * 1.572, up(1.78), 0.05)], 0.008, 'iron', {
      finish: 'gloss',
      sides: 7,
    })
    lathe(pose(s * 1.572, up(1.76), 0.05), [[0.006, 0], [0.013, 0.01], [0.013, 0.05], [0.007, 0.06]], 'iron', 10, 'gloss') // prettier-ignore
  }
}

// Deck boards in front of the shop, as both photographs show them, and the
// doormat of plate XV. The deck falls towards the bank.
{
  const base = on(pose(0, 0.004, 0.07), 0, 0, 0, Math.atan(deckSlope(48.6)))
  const pitch = 0.152
  for (let i = -18; i <= 17; i++) {
    let z = i % 2 ? -0.9 - random() : -random() * 1.8
    while (z < 5.6) {
      const l = 2.1 + 1.5 * random()
      const [a, b] = [Math.max(0, z), Math.min(5.6, z + l)]
      z += l
      if (b - a < 0.1) continue
      const at = on(base, (i + 0.5) * pitch, 0.0016 * random(), a + 0.0015, Math.PI / 2)
      const w = pitch - 0.005 - 0.002 * random()
      box(
        at,
        w,
        b - a - 0.004,
        0.034,
        'deck',
        'deck',
        0.0022,
        'wood',
        0.98 + 0.22 * random(),
        prints.deck,
      )
    }
  }
  const mat = on(base, -0.03, 0.021, 0.1, Math.PI / 2)
  box(mat, 1.17, 0.76, 0.038, 'mat', 'mat', 0.009, 'wood', 0.46, [1.2, 0.8])
  // Bound with a darker braid all round.
  for (const [x, y, w, h] of [
    [-0.565, 0, 0.04, 0.76],
    [0.565, 0, 0.04, 0.76],
  ])
    box(on(mat, x, y, 0.0015), w, h, 0.038, 'mat', 'mat', 0.006, 'wood', 0.3, [0.1, 0.8])
  for (const y of [0, 0.72])
    box(on(mat, 0, y, 0.0015), 1.09, 0.04, 0.038, 'mat', 'mat', 0.006, 'wood', 0.3, [1.1, 0.1])
}

since('The room: board')
// The room: boards, a pleated curtain along the back and plain side walls.
{
  const o = part('goods', 'boards', { tint: 0.95 })
  grid(
    o,
    12,
    6,
    (u, v) => [-half + 2 * half * u, floor, -depth + (depth - 0.05) * v],
    (u, v) => [u * 3, v * 4.6],
  )
  o.done()
}
function pleats(x0, x1, y0, y1, z, region, { n, deep = 0.022, k = 1.6, tint = 1 } = {}) {
  const count = n * 8
  const phase = Array.from({ length: n + 1 }, () => random())
  const fold = (u, v) => {
    const a = u * n,
      i = Math.min(n - 1, Math.floor(a))
    return (
      Math.sin(tau * (a + 0.22 * phase[i] * Math.sin(Math.PI * (a - i)))) *
      (0.75 + 0.5 * phase[i]) *
      (0.7 + 0.3 * v)
    )
  }
  const p = []
  for (let j = 0; j <= 4; j++)
    for (let i = 0; i <= count; i++) {
      const u = i / count,
        v = j / 4
      p.push(
        V(
          x0 + (x1 - x0) * u + 0.008 * Math.sin(u * n * 2 + v * 3),
          y1 + (y0 - y1) * v,
          z + deep * fold(u, v),
        ),
      )
    }
  emit(
    { p, nx: count, ny: 4, w: count + 1, id: (i, j) => j * (count + 1) + i },
    region,
    (u, v) => [u * (x1 - x0) * k, v * (y1 - y0) * 1.1],
    {
      tint,
      fill: 0.06,
    },
  )
}
pleats(-half + 0.01, half - 0.01, floor + 0.01, top - 0.05, -depth + 0.06, 'velvet', {
  n: 46,
  deep: 0.024,
  tint: 1.15,
})

// Spotted silk at both sides, held back at waist height.
for (const s of [-1, 1]) {
  const nx = 46,
    ny = 60
  const y1 = up(2.69),
    y0 = floor + 0.01,
    tie = up(1.02)
  const p = []
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const u = i / nx,
        v = j / ny,
        y = y1 + (y0 - y1) * v
      const t = (y1 - y) / (y1 - tie)
      // The inner edge swings from the middle of the pane to the tie.
      const sweep = t < 1 ? 1 - t ** 2.1 * 0.62 : 0.38 + 0.3 * Math.min(1, (t - 1) * 1.5) ** 0.7
      const w = 0.265 * sweep
      const a = u * 6.5 * tau
      const fold =
        (0.011 + 0.014 * (1 - sweep)) * Math.sin(a + 0.8 * Math.sin(3 * t)) +
        0.006 * Math.sin(a * 0.43 + t * 2)
      p.push(
        V(
          s * (1.53 - w * u),
          y,
          -0.125 + fold * (0.5 + 0.5 * Math.min(1, v * 6)) - 0.03 * (1 - sweep) * Math.sin(u * 3),
        ),
      )
    }
  if (s > 0)
    for (let j = 0; j <= ny; j++)
      p.splice(j * (nx + 1), nx + 1, ...p.slice(j * (nx + 1), (j + 1) * (nx + 1)).reverse())
  emit(
    { p, nx, ny, w: nx + 1, id: (i, j) => j * (nx + 1) + i },
    s > 0 ? 'spots' : 'sparse',
    (u, v) => [u * 1.6, v * 3.6],
    {
      tint: 1.12,
      fill: 0.3,
    },
  )
  tube(
    Array.from({ length: 13 }, (_, i) => {
      const t = i / 12
      return V(
        s * (1.53 - 0.118 * t),
        tie - 0.012 * Math.sin(Math.PI * t),
        -0.122 + 0.038 * Math.sin(Math.PI * t),
      )
    }),
    0.008,
    'ivory',
    { finish: 'cloth', sides: 6 },
  )
}

since('Lengths of bati')
// Lengths of batik over a rail at the left, swept forward over the boards.
{
  const y = up(1.41),
    z = -0.62
  const spread = [
    // left edge, width, print, how far it sweeps forward, layer, print scale, drop
    [-1.55, 0.3, 'sparse', 1.0, 0.0, [1, 1.9], 1],
    [-1.4, 0.21, 'dense', 0.3, 0.02, [0.9, 1], 0.5],
    [-1.25, 0.12, 'honey', 0.35, 0.03, [0.9, 1], 0.52],
    [-1.17, 0.34, 'sparse', 1.0, 0.006, [1.2, 1.7], 1],
    [-0.97, 0.2, 'gauze', 0.72, 0.018, [2, 4], 1],
  ]
  for (const [k, [x, w, region, reach, dz, [a, b], drop]] of spread.entries()) {
    const nx = 34,
      ny = Math.round(60 * drop),
      long = (1.5 + 0.2 * reach) * drop
    const sim = drape({
      nx,
      ny,
      steps: 260,
      bend: 0.08,
      at: (u, v) =>
        V(
          x + w * u * (1 + 0.45 * v) + 0.02 + 0.2 * v ** 1.5 * drop * (1 - 0.6 * Math.max(0, k - 2) * u),
          y -
            1.38 * drop * Math.min(1, v * 1.08) +
            (v > 0.92 && drop === 1 ? 0.004 * Math.sin(40 * u) : 0),
          z +
            dz +
            0.01 * Math.sin(u * 19 + k) +
            0.24 * v ** 1.4 * reach +
            (v > 0.92 && drop === 1 ? (v - 0.92) * 1.4 : 0),
        ),
      rest: (p, q, W) =>
        Math.hypot(
          (((p % W) - (q % W)) * w * 1.75) / nx,
          ((Math.floor(p / W) - Math.floor(q / W)) * long) / ny,
        ),
      pins: Array.from({ length: nx + 1 }, (_, i) => [i, 0]),
      solids: [ground(floor, 0.006 + 0.004 * k), block(V(-1.2, up(0.5), -0.78), V(0.35, 0.86, 0.1))],
    })
    emit(sim, region, (u, v) => [u * a, v * b], { tint: 1.12, fill: 0.2 })
    // Turned over the rail.
    const back = part('cloth', region, { tint: 0.9, fill: 0.2 })
    grid(
      back,
      nx,
      6,
      (u, v) => {
        const q = sim.p[sim.id(Math.round(u * nx), 0)],
          t = Math.PI * v
        return [q.x, q.y + 0.016 * Math.sin(t), q.z - 0.016 * (1 - Math.cos(t)) - 0.004]
      },
      (u, v) => [u * a, v * 0.05],
    )
    back.done()
  }
  tube([V(-1.57, y - 0.004, z - 0.012), V(-0.74, y - 0.004, z - 0.012)], 0.011, 'wood', {
    finish: 'gloss',
    sides: 10,
  })
  for (const x of [-1.55, -0.755])
    tube([V(x, floor, z - 0.02), V(x, y, z - 0.012)], 0.012, 'wood', { finish: 'gloss', sides: 10 })
}

// The handwritten card and a second sheet behind it.
box(pose(-1.075, floor + 0.004, -0.17, -0.24, 0.05), 0.3, 0.25, 0.003, 'paper', 'note', 0.0008)
box(pose(-1.03, floor + 0.02, -0.29, -0.3, -0.06), 0.36, 0.36, 0.003, 'paper', 'paper', 0.0008)
// Folded cloths beside it.
for (const [i, [region, w, h]] of [
  ['border', 0.17, 0.03],
  ['ivory', 0.16, 0.024],
  ['teal', 0.17, 0.028],
  ['honey', 0.155, 0.026],
  ['ivory', 0.165, 0.022],
].entries()) {
  const y = floor + [0, 0.032, 0.057, 0.086, 0.113][i]
  const o = part('cloth', region, { tint: 1.1, fill: 0.15 })
  const f = pose(-0.77, y, -0.36, 0, 0.12 * Math.sin(i * 2.4))
  const n = 14
  grid(
    o,
    20,
    n,
    (u, v) => {
      // Over the top, round the fold and back.
      const t = v * 2 - 1
      const turn = Math.abs(t) < 0.25
      const a = (t / 0.25) * (Math.PI / 2)
      const zz = turn ? 0.1 + (h / 2) * Math.cos(a) : 0.1 - (Math.abs(t) - 0.25) * 0.3
      const yy = turn ? h / 2 - (h / 2) * Math.sin(a) : t < 0 ? h : 0.001
      const q = V(
        (u - 0.5) * w * 2 * 0.62,
        yy + 0.0025 * Math.sin(u * 9 + i),
        zz + 0.003 * Math.sin(u * 13 + i * 2),
      ).applyMatrix4(f)
      return [q.x, q.y, q.z]
    },
    (u, v) => [u * 0.8, v * 0.6],
  )
  o.done()
}

since('Panther cotton')
// Panther cotton thrown over a low stool.
{
  const c = V(-0.62, 0, -0.62),
    h = up(0.5)
  const n = 58
  const sim = drape({
    nx: n,
    ny: n,
    steps: 330,
    bend: 0.05,
    at: (u, v) => {
      const a = 0.42,
        x = (u - 0.47) * 1.02,
        z = (v - 0.42) * 0.98
      return V(
        c.x + x * Math.cos(a) + z * Math.sin(a),
        h + 0.034 + 0.02 * Math.sin(7 * u + 2) * Math.sin(6 * v),
        c.z - x * Math.sin(a) + z * Math.cos(a),
      )
    },
    pins: [-6, 0, 6].flatMap((i) =>
      [-6, 0, 6].map((j) => [Math.round(n * 0.47) + i, Math.round(n * 0.42) + j]),
    ),
    solids: [
      ground(floor, 0.006),
      ellipsoid(V(c.x, h - 0.06, c.z), V(0.2, 0.085, 0.19)),
      block(V(c.x, floor + 0.2, c.z), V(0.13, 0.2, 0.13), 0.3),
      (p) => {
        p.z = Math.min(p.z, pane - 0.05)
      },
    ],
  })
  emit(sim, 'banded', (u, v) => [u * 1.6, v * 1.3], { tint: 1.1, fill: 0.15 })
  lathe(pose(c.x, floor, c.z), [[0.12, 0], [0.12, 0.02], [0.03, 0.05], [0.03, 0.36], [0.16, 0.4]], 'wood', 20, 'gloss') // prettier-ignore
}

// Pale silk laid flat on the boards.
for (const [x0, x1, z0, z1, turn, lift] of [
  [-0.27, 0.36, -0.24, -0.84, 0.03, 0.004],
  [0.43, 0.68, -0.2, -0.62, -0.06, 0.007],
]) {
  const o = part('cloth', 'sparse', { tint: 1.12, fill: 0.2 })
  const f = pose((x0 + x1) / 2, floor + lift, (z0 + z1) / 2, 0, turn)
  const [w, d] = [x1 - x0, z0 - z1]
  grid(
    o,
    40,
    30,
    (u, v) => {
      const edge = Math.min(u, 1 - u, v, 1 - v)
      const ripple =
        0.006 * Math.max(0, Math.sin(u * 11 + 5 * v + x0 * 9)) ** 3 +
        0.005 * Math.max(0, Math.sin(v * 13 - u * 4)) ** 4
      const q = V(
        (u - 0.5) * w + 0.006 * Math.sin(v * 9),
        0.001 + ripple * Math.min(1, edge * 14),
        (v - 0.5) * d + 0.006 * Math.sin(u * 8),
      ).applyMatrix4(f)
      return [q.x, q.y, q.z]
    },
    (u, v) => [v * 0.9, 1.05 + u * 0.8],
  )
  o.done()
}

since('Bolster in the')
// Bolster in the hexagon batik, with its pale lining turned out at one end.
{
  const [a, b] = [V(-0.42, floor + 0.082, -1.06), V(0.24, floor + 0.084, -1.12)]
  const n = 40,
    m = 34,
    p = []
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        q = tau * (j / m) + 0.6
      const r =
        0.078 *
        (1 + 0.035 * Math.sin(t * 23) + 0.03 * Math.sin(3 * q + 7 * t)) *
        (0.86 + 0.14 * Math.min(1, 12 * Math.min(t, 1 - t)))
      const flat = Math.max(-0.92, Math.sin(q))
      p.push(
        a
          .clone()
          .lerp(b, t)
          .add(V(0.004 * Math.sin(q * 2), r * flat, r * Math.cos(q))),
      )
    }
  emit(
    { p, nx: n, ny: m, w: n + 1, id: (i, j) => j * (n + 1) + i },
    'hexagon',
    (u, v) => [u * 1.55, v * 1.35],
    { tint: 1.2, fill: 0.2 },
  )
  // The lining is turned out over the left end, as the plate shows.
  {
    const o = part('cloth', 'ivory', { tint: 1.1, fill: 0.3 })
    grid(
      o,
      m,
      6,
      (u, v) => {
        const j = Math.round(u * m)
        const t = v * 0.115
        const q = p[j * (n + 1)].clone().lerp(p[j * (n + 1) + Math.ceil(t * n)], v)
        const mid = a.clone().lerp(b, t)
        const k =
          1 + 0.07 * Math.sin(Math.PI * Math.min(1, v * 1.15)) + 0.022 * Math.sin(9 * u * tau) * v
        return [q.x, mid.y + (q.y - mid.y) * k, mid.z + (q.z - mid.z) * k]
      },
      (u, v) => [u * 2, v],
    )
    o.done()
  }
  for (const [i, s] of [
    [0, -1],
    [n, 1],
  ]) {
    const o = part('cloth', 'ivory', { tint: 1.05, fill: 0.2 })
    grid(
      o,
      m,
      5,
      (u, v) => {
        const q = p[Math.round(u * m) * (n + 1) + i]
        const c = s < 0 ? a : b
        const k = 1 - v * 0.8
        return [
          c.x + (q.x - c.x) * k + s * (0.035 * Math.sin(v * 2.4) + 0.006 * Math.sin(u * 30)),
          c.y + (q.y - c.y) * k,
          c.z + (q.z - c.z) * k,
        ]
      },
      (u, v) => [u * 2, v],
    )
    o.done()
  }
}

// A garment on its stand: shoulders, a straight body that the solver hangs in
// folds, and sleeves that fall beside it.
function hung({
  x,
  z,
  y,
  length,
  girth,
  region,
  yaw = 0,
  sleeve = 0,
  shoulders = 0.2,
  uv,
  tint = 1.1,
  pole = true,
  sleeveRegion = region,
}) {
  const f = pose(x, 0, z, 0, yaw)
  const nx = 84,
    ny = 40
  const at = (r, a, h, k) => V(r * Math.sin(a), h, k * r * Math.cos(a))
  const sim = drape({
    nx,
    ny,
    closed: true,
    steps: 220,
    bend: 0.08,
    at: (u, v) => {
      const a = tau * u - Math.PI
      const r = 0.06 + (shoulders - 0.06) * Math.min(1, v * 7) ** 0.6 + 0.02 * v
      const slope = 0.055 * Math.abs(Math.sin(a)) * Math.min(1, v * 7)
      return at(r * (1 + 0.05 * v * Math.sin(9 * a)), a, y - length * v - slope, 0.42 + 0.12 * v)
    },
    rest: (a, b, w) => {
      const i = Math.min(Math.abs((a % w) - (b % w)), w - Math.abs((a % w) - (b % w))),
        v = (Math.floor(a / w) + Math.floor(b / w)) / 2 / ny
      return Math.hypot(
        ((0.3 + (girth - 0.3) * Math.min(1, v * 6) ** 0.7) * i) / w,
        ((Math.floor(a / w) - Math.floor(b / w)) * (length + 0.05)) / ny,
      )
    },
    pins: [
      ...Array.from({ length: nx }, (_, i) => [i, 0]),
      ...Array.from({ length: nx }, (_, i) => i)
        .filter((i) => Math.abs(Math.sin((tau * i) / nx)) > 0.72)
        .map((i) => [i, 5]),
    ],
    solids: [ellipsoid(V(0, y - 0.13, 0), V(shoulders * 0.9, 0.11, 0.075)), ground(floor)],
  })
  sim.p.forEach((p) => p.applyMatrix4(f))
  emit(sim, region, uv, { tint, fill: 0.15 })
  if (sleeve)
    for (const s of [-1, 1]) {
      const p = []
      const [m, n] = [20, 18]
      for (let j = 0; j <= m; j++)
        for (let i = 0; i <= n; i++) {
          const v = j / m,
            a = (tau * i) / n
          const r =
            (0.052 + 0.02 * v) *
            Math.sqrt(Math.min(1, 0.02 + 5 * v)) *
            (1 + 0.12 * Math.sin(3 * a + 5 * v))
          p.push(
            V(
              s * (shoulders * (0.8 + 0.13 * Math.min(1, 6 * v)) + 0.05 * Math.sin(v * 1.9)) +
                r * 0.62 * Math.cos(a),
              y - 0.06 - 0.02 * Math.min(1, 6 * v) - sleeve * v,
              0.01 + 0.035 * v + r * Math.sin(a),
            ).applyMatrix4(f),
          )
        }
      emit(
        { p, nx: n, ny: m, w: n + 1, id: (i, j) => j * (n + 1) + i },
        sleeveRegion,
        (u, v) => [u * 0.8, v * 0.9],
        { tint, fill: 0.15 },
      )
    }
  if (pole) {
    lathe(on(f, 0, floor, 0), [[0.12, 0], [0.12, 0.012], [0.02, 0.022], [0.011, 0.05], [0.011, y - floor - 0.02]], 'dark', 20, 'gloss', 1.4) // prettier-ignore
    tube(
      [V(0, y - 0.02, 0), V(0.0, y + 0.05, 0), V(0.022, y + 0.075, 0), V(0.03, y + 0.05, 0)],
      0.003,
      'silver',
      { frame: f, finish: 'gloss', sides: 6 },
    )
  }
  return sim
}
// The dark dress behind, with its rows of beads.
hung({
  x: 0.0,
  z: -1.2,
  y: up(1.12),
  length: 1.0,
  girth: 1.16,
  region: 'beaded',
  shoulders: 0.2,
  uv: (u, v) => [u * 4, v * 1.9],
  tint: 1.3,
})
// A light jacket, low, beside the lady.
hung({
  x: 0.52,
  z: -0.92,
  y: up(0.72),
  length: 0.55,
  girth: 1.02,
  region: 'jacket',
  yaw: 0.18,
  sleeve: 0.5,
  shoulders: 0.2,
  uv: (u, v) => [u * 4, v * 2.2],
  tint: 1.12,
})

// Bag with a beaded face and a fringe, propped on the bolster.
{
  const f = pose(0.13, floor + 0.17, -1.0, -0.3, 0.1)
  const o = part('cloth', 'bag', { frame: f, tint: 1.35, fill: 0.25 })
  grid(
    o,
    14,
    18,
    (u, v) => {
      const [x, y] = [u * 2 - 1, v * 2 - 1]
      const r = Math.min(1, x ** 4 + y ** 4)
      return [x * 0.075 * (1 - 0.1 * y * y), 0.1 - y * 0.1, 0.026 * (1 - r) ** 0.5]
    },
    (u, v) => [u, v],
  )
  o.done()
  const strap = Array.from({ length: 15 }, (_, i) => {
    const t = i / 14
    return V(-0.05 + 0.1 * t, 0.2 + 0.19 * Math.sin(Math.PI * t) ** 0.7, 0.0)
  })
  tube(strap, 0.0035, 'silver', { frame: f, finish: 'goods', sides: 6, tint: 0.8 })
  for (let i = 0; i < 18; i++) {
    const x = -0.066 + (0.132 * i) / 17
    tube(
      [V(x, 0.012, 0.012), V(x + 0.003 * Math.sin(i * 3), -0.05 - 0.01 * Math.sin(i * 1.7), 0.03)],
      0.0022,
      'ivory',
      { frame: f, finish: 'cloth', sides: 4 },
    )
  }
}

// The framed study leans on a small dark roll, with a printed scarf below it.
box(pose(0.775, floor + 0.06, -0.44, -0.42, 0.12, -0.17), 0.2, 0.19, 0.012, 'dark', 'study', 0.002)
{
  const o = [V(0.6, floor + 0.034, -0.36), V(0.74, floor + 0.036, -0.4)]
  tube(
    [o[0], o[0].clone().lerp(o[1], 0.2), o[0].clone().lerp(o[1], 0.8), o[1]],
    (t) => 0.034 * (0.8 + 0.2 * Math.sin(Math.PI * t) ** 0.3),
    'black',
    { finish: 'cloth', sides: 16, tint: 1.3 },
  )
  const n = 46
  const sim = drape({
    nx: n,
    ny: n,
    steps: 260,
    bend: 0.035,
    at: (u, v) => {
      const k = 0.56
      return V(
        0.86 + (u - 0.5) * 0.62 * k + 0.02 * Math.sin(v * 17),
        floor + 0.05 + 0.03 * Math.sin(u * 21 + 3 * v) + 0.025 * Math.sin(v * 25),
        -0.24 + (v - 0.5) * 0.5 * k + 0.02 * Math.sin(u * 15),
      )
    },
    rest: (a, b, W) =>
      Math.hypot((((a % W) - (b % W)) * 0.6) / n, ((Math.floor(a / W) - Math.floor(b / W)) * 0.42) / n),
    solids: [
      ground(floor, 0.005),
      (p) => {
        p.z = Math.min(p.z, pane - 0.05)
      },
    ],
  })
  emit(sim, 'banded', (u, v) => [u * 1.4, v * 0.9], { tint: 1.12, fill: 0.2 })
}

since('The lady in the')
// The lady in the lattice dress. She faces the passage and lifts one hand.
{
  const [x, z] = [1.165, -0.3]
  const f = pose(x, floor + 0.028, z, 0, 0.1)
  lathe(pose(x + 0.01, floor, z), [[0.236, 0], [0.24, 0.006], [0.24, 0.02], [0.226, 0.028], [0, 0.0285]], 'dark', 48, 'gloss', 0.7) // prettier-ignore
  legs(f, [[-0.075, 0.0, -0.12], [0.085, 0.02, 0.22]], { top: 0.4, region: 'hose' }) // prettier-ignore
  // Pale and plain, her hair combed back to a knot. In the plate an ear, a
  // smooth cheek towards the raised hand and the knot behind can be read.
  // Slim, as the plate has her: 36 cm across the shoulders.
  const g = f.clone().multiply(new Matrix4().makeScale(0.86, 1, 0.94))
  const look = on(f, -0.004, 1.632, 0.062, 0.03, -0.88, 0.04)
  head(look, { hair: 'jacket', painted: false, knot: true, crop: -0.128 })
  const at = (r, a, h, k = 0.66) => V(r * Math.sin(a), h, k * r * Math.cos(a))
  // Bust under the low neckline.
  const inward = (y, z) => V(0, y, z).applyMatrix4(look).applyMatrix4(g.clone().invert())
  const nape = inward(-0.112, -0.079),
    throat = inward(-0.132, -0.076)
  const bust = blend(
    0.04,
    egg(V(0, 1.31, 0.0), V(0.165, 0.13, 0.1)),
    capsule(V(-0.1, 1.355, -0.012), V(0.1, 1.355, -0.012), 0.038),
    // The neck first follows the head, then bends to the chest.
    capsule(nape, throat, 0.0395, 0.041),
    capsule(V(0.004, 1.35, -0.014), throat, 0.056, 0.042),
  )
  solid(bust, V(-0.2, 1.2, -0.14), V(0.2, 1.6, 0.14), 'wax', { frame: g, cell: 0.0095, tint: 1.04 })
  const nx = 120,
    ny = 66,
    hem = 0.235
  // Scooped at the front, higher behind.
  const neck = (a) =>
    1.385 -
    0.075 * Math.max(0, Math.cos(a)) ** 1.6 +
    0.02 * Math.abs(Math.sin(a)) +
    0.03 * Math.max(0, -Math.cos(a))
  const body = [
    ellipsoid(V(0, 1.27, 0), V(0.18, 0.17, 0.112)),
    ellipsoid(V(0, 1.03, -0.002), V(0.155, 0.2, 0.11)),
    ellipsoid(V(0, 0.82, -0.005), V(0.172, 0.18, 0.122)),
  ]
  const gown = drape({
    nx,
    ny,
    closed: true,
    steps: 240,
    bend: 0.1,
    at: (u, v) => {
      const a = tau * u - Math.PI
      const r = 0.108 + 0.068 * Math.min(1, v * 6) ** 0.6 + 0.052 * v
      const pleat =
        0.13 * v * Math.sin(8 * a + 1.1 * Math.sin(3 * a)) * (0.45 + 0.55 * Math.abs(Math.sin(a)))
      return at(r * (1 + pleat), a, neck(a) + (hem - neck(a)) * v, 0.6 + 0.12 * v)
    },
    rest: (a, b, w) => {
      const i = Math.min(Math.abs((a % w) - (b % w)), w - Math.abs((a % w) - (b % w))),
        v = (Math.floor(a / w) + Math.floor(b / w)) / 2 / ny
      return Math.hypot(
        ((0.6 + 0.42 * Math.min(1, v * 6) ** 0.7 + 0.46 * v) * i) / w,
        ((Math.floor(a / w) - Math.floor(b / w)) * 1.13) / ny,
      )
    },
    pins: Array.from({ length: nx }, (_, i) => [i, 0]),
    solids: body,
  })
  // It lies a little deeper where the long waistcoat covers it.
  gown.p.forEach((p) => {
    const a = Math.abs(Math.atan2(p.x, p.z)),
      l = Math.hypot(p.x, p.z)
    const under = Math.max(0, Math.min(1, (a - 0.6) / 0.14)) * Math.min(1, Math.max(0, (1.34 - p.y) * 9))
    p.x *= 1 - (0.021 * under) / l
    p.z *= 1 - (0.021 * under) / l
  })
  gown.p.forEach((p) => p.applyMatrix4(g))
  // Printed in one piece: one repeat of the lattice for every tenth of the hem.
  emit(gown, 'dress', (u, v) => [u * 2 + 0.5, v], { tint: 1.16, fill: 0.2 })
  tube(
    Array.from({ length: nx + 1 }, (_, i) => gown.p[gown.id(i % nx, 0)].clone()),
    0.0042,
    'ivory',
    { finish: 'cloth', sides: 6 },
  )
  tube(
    Array.from({ length: nx + 1 }, (_, i) => gown.p[gown.id(i % nx, ny)].clone()),
    0.004,
    'jacket',
    { finish: 'cloth', sides: 5 },
  )

  // One dark seam down the middle of the front.
  tube(
    Array.from({ length: ny - 1 }, (_, j) =>
      gown.p[gown.id(nx / 2, j + 2)].clone().add(V(0, 0, 0.0012)),
    ),
    0.0026,
    'dark',
    { finish: 'cloth', sides: 5 },
  )

  // The cut of the shoulders, open at the front in a low scoop.
  {
    const upper = blend(
      0.04,
      egg(V(0, 1.26, 0), V(0.172, 0.165, 0.116)),
      // The straps slope from the neck. The sleeves start at their ends.
      capsule(V(-0.055, 1.368, -0.012), V(-0.122, 1.335, -0.01), 0.05, 0.05),
      capsule(V(0.055, 1.368, -0.012), V(0.122, 1.335, -0.01), 0.05, 0.05),
    )
    const scoop = blend(
      0.03,
      capsule(V(0.006, 1.44, 0.0), V(0.012, 1.62, 0.02), 0.078, 0.092),
      egg(V(0.004, 1.42, 0.1), V(0.082, 0.115, 0.12)),
    )
    solid(
      (p) =>
        Math.max(
          upper(p) +
            0.0016 * Math.sin(p.x * 70 + p.y * 40) +
            0.0022 *
              Math.sin(p.x * 150 + p.y * 25) *
              Math.min(1, Math.max(0, (Math.abs(p.x) - 0.12) * 14)),
          -scoop(p),
          1.185 - p.y,
        ),
      V(-0.29, 1.17, -0.19),
      V(0.29, 1.52, 0.19),
      'dress',
      {
        frame: g,
        cell: 0.0085,
        finish: 'goods',
        tint: 1.12,
        uv: (p) => [0.3 + p.x * 0.8, 0.015 + 0.09 * (1.47 - p.y)],
      },
    )
  }

  // Long open waistcoat of the same cloth, corded down both edges.
  const wx = 104,
    wy = 60
  const gap = (v) => 0.78 - 0.1 * v
  const vest = drape({
    nx: wx,
    ny: wy,
    steps: 240,
    bend: 0.09,
    at: (u, v) => {
      const a = gap(v) + (tau - 2 * gap(v)) * u
      const side = Math.abs(Math.sin(a))
      const r = 0.124 + 0.062 * Math.min(1, v * 6) ** 0.6 + 0.076 * v
      const y0 = 1.418 - 0.012 * side
      return at(
        r * (1 + 0.14 * v * Math.sin(9 * a + 1 + Math.sin(2 * a))),
        a,
        y0 + (hem + 0.012 - y0) * v,
        0.62 + 0.13 * v,
      )
    },
    rest: (a, b, w) => {
      const i = Math.abs((a % w) - (b % w)),
        v = (Math.floor(a / w) + Math.floor(b / w)) / 2 / wy
      return Math.hypot(
        ((0.58 + 0.34 * Math.min(1, v * 6) ** 0.7 + 0.5 * v) * i) / wx,
        ((Math.floor(a / w) - Math.floor(b / w)) * 1.2) / wy,
      )
    },
    pins: Array.from({ length: wx + 1 }, (_, i) => [i, 0]),
    solids: body
      .map((s) => (p, q) => s(p, q))
      .concat([
        ellipsoid(V(0, 1.27, 0), V(0.19, 0.18, 0.12)),
        ellipsoid(V(0, 0.82, -0.005), V(0.18, 0.2, 0.13)),
      ]),
  })
  vest.p.forEach((p) => p.applyMatrix4(g))
  emit(vest, 'dress', (u, v) => [0.21 + u * 1.7, v], { tint: 1.1, fill: 0.2 })
  for (const i of [0, wx])
    tube(
      Array.from({ length: wy + 1 }, (_, j) => vest.p[vest.id(i, j)].clone()),
      0.0052,
      'ivory',
      { finish: 'cloth', sides: 6 },
    )
  tube(
    Array.from({ length: wx + 1 }, (_, i) => vest.p[vest.id(i, wy)].clone()),
    0.0036,
    'jacket',
    { finish: 'cloth', sides: 5 },
  )

  since('Sleeves of iv')
  // Sleeves of ivory gauze, wide at the elbow and gathered at the wrist.
  const arm = (shoulder, elbow, wrist, tip) => {
    const slack = V(0, -1, 0)
    const lo = V(0, 0, 0).copy(shoulder).min(elbow).min(wrist).addScalar(-0.1),
      hi = V(0, 0, 0).copy(shoulder).max(elbow).max(wrist).addScalar(0.1)
    const sleeve = blend(
      0.035,
      capsule(shoulder, elbow, 0.05, 0.047),
      capsule(
        elbow.clone().addScaledVector(slack, 0.012),
        wrist.clone().lerp(elbow, 0.25),
        0.043,
        0.033,
      ),
      egg(elbow.clone().addScaledVector(slack, 0.022), V(0.042, 0.046, 0.045)),
      capsule(wrist.clone().lerp(elbow, 0.3), wrist, 0.034, 0.028),
    )
    const axis = wrist.clone().sub(elbow).normalize()
    // Satin: a few long soft folds round the elbow, and gathers at the cuff.
    solid(
      (p) =>
        sleeve(p) +
        0.0042 * Math.abs(Math.sin(p.y * 31 + p.x * 52 + 1.8 * Math.sin(p.x * 27 + p.y * 9))) +
        0.0014 * Math.sin(p.y * 74 - p.x * 61 + 2.1 * Math.sin(p.z * 40)) +
        0.0009 * Math.sin(p.y * 130 + p.x * 70),
      lo,
      hi,
      'gauze',
      { frame: f, cell: 0.0075, finish: 'goods', tint: 0.92, uv: (p) => [p.x * 4 + p.z * 3, p.y * 4] },
    )
    hand(f, wrist.clone().addScaledVector(axis, 0.004), tip, { cell: 0.0046, spread: 1.25, stub: 0.03 })
    // Cuff of folded ribbon.
    const u = V(0, 0, 1).cross(axis).normalize(),
      w = axis.clone().cross(u)
    tube(
      Array.from({ length: 17 }, (_, i) => {
        const a = (tau * i) / 16
        return wrist
          .clone()
          .addScaledVector(axis, -0.004)
          .addScaledVector(u, 0.032 * Math.cos(a))
          .addScaledVector(w, 0.032 * Math.sin(a))
      }),
      0.006,
      'ivory',
      { frame: f, finish: 'cloth', sides: 6 },
    )
  }
  arm(V(-0.124, 1.35, -0.008), V(-0.262, 1.08, 0.075), V(-0.318, 1.31, 0.145), V(-0.272, 1.44, 0.185))
  arm(V(0.124, 1.35, -0.008), V(0.186, 1.09, -0.02), V(0.205, 0.87, 0.07), V(0.2, 0.7, 0.12))
}

since('bake(new URL')
bake(new URL('../../src/batik.bin', import.meta.url), {
  finishes: ['gloss', 'glaze', 'wood', 'goods', 'wax', 'cloth'],
  cell: 0.022,
  low: V(-1.7, 0, -1.65),
  dims: [155, 160, 84],
  below: (q, p) => q.y < floor && p.y >= floor,
})
