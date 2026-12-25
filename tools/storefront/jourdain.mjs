// Francis Jourdain, plot 33, river side. Bakes src/places/bridge/shops/jourdain.bin from the report
// plate XXXI. Positions were read off the plate laid flat on a plane 0.4 m behind
// the glass. `at` moves a reading along its line of sight to the depth where the
// piece really stands.
import { readFileSync } from 'node:fs'
import { ShapeUtils, Vector2 } from 'three'
import { V } from './cloth.mjs'
import { on, pose, stock } from './parts.mjs'
import { curve } from './shoes.mjs'
import { potter } from '../../src/places/bridge/shops/jourdainPlan.ts'

const kit = stock(new URL('./jourdain.json', import.meta.url))
const { part, grid, box, tube, lathe, bake } = kit
const trace = JSON.parse(readFileSync(new URL('./jourdain_trace.json', import.meta.url)))
const { half, head, rails, sill, foot, post, door, shelf, back } = potter
const eye = { x: -1.2158, y: 1.8793, d: 3.3276 },
  read = 0.4
const scale = (d) => (eye.d + d) / (eye.d + read)
const at = (x, d) => eye.x + (x - eye.x) * scale(d)
const high = (y, d) => eye.y + (y - eye.y) * scale(d)
const tau = 2 * Math.PI
let seed = 7
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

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

// ---- Iron front --------------------------------------------------------------
const slab = (x0, x1, y0, y1, z0, z1, region, finish = 'gloss', tint = 1, bevel = region === 'iron' || region === 'lacquer' ? 0.0003 : 0.0015) =>
  box(pose((x0 + x1) / 2, y0, (z0 + z1) / 2), x1 - x0, y1 - y0, z1 - z0, region, region, bevel, finish, tint, [4, 4]) // prettier-ignore
// Two milky panes behind the letters, lit from inside.
slab(-half, half, rails[0] + 0.01, head + 0.02, -0.075, -0.05, 'milk', 'goods', 1.05)
slab(-half, half, rails[1] + 0.012, rails[0] - 0.01, -0.075, -0.05, 'milk', 'goods', 1.05)
slab(-half, half, rails[0] - 0.013, rails[0] + 0.013, -0.052, 0.004, 'iron')
slab(-half, half, rails[1] - 0.019, rails[1] + 0.019, -0.07, 0.008, 'iron')
slab(-half, half, head, 3.66, -0.07, 0.045, 'iron')
slab(-half, -half + 0.012, foot, head, -0.05, 0.002, 'iron')
slab(1.724, half, foot, head, -0.06, 0.004, 'iron')
// Black skirting under the window, one polished sheet, with its thin pale sill.
slab(-half, post.x - 0.01, foot, sill - 0.016, -0.06, -0.012, 'lacquer', 'lustre')
slab(-half, post.x, sill - 0.016, sill, -0.09, 0.004, 'enamel', 'gloss', 0.85)
slab(post.x - post.width / 2, post.x + post.width / 2, foot, rails[1] - 0.015, -0.055, 0.006, 'iron', 'gloss', 1.5) // prettier-ignore
// The door: iron frame, black panel below, glass above.
slab(door.right, 1.728, foot, rails[1] - 0.015, -0.05, -0.002, 'iron')
slab(post.x, door.right, foot + 0.006, door.bottom, -0.045, -0.008, 'lacquer', 'lustre')
slab(door.left - 0.01, door.right + 0.005, door.bottom - 0.004, door.bottom + 0.012, -0.045, 0, 'iron', 'gloss', 1.6) // prettier-ignore
{
  // CERAMIQUE, cut out of one iron sheet.
  const wind = (q, ccw) => {
    const v = q.map((p) => new Vector2(...p))
    return ShapeUtils.area(v) > 0 === ccw ? v : v.reverse()
  }
  const [x0, x1, y0, y1] = [door.left - 0.008, door.right + 0.004, door.top, rails[1] - 0.017]
  const outer = wind([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], true) // prettier-ignore
  const holes = trace.ceramique.map((h) => wind(h, false))
  const faces = ShapeUtils.triangulateShape(outer, holes)
  const all = [...outer, ...holes.flat()]
  for (const [z, turn] of [
    [-0.006, false],
    [-0.016, true],
  ]) {
    const o = part('gloss', 'iron', { tint: 0.9 })
    const ids = all.map((p) => o.v(p.x, p.y, z, p.x * 2, p.y * 2))
    for (const f of faces) o.f(...(turn ? [...f].reverse() : f).map((i) => ids[i]))
    o.done()
  }
  const edge = part('gloss', 'iron', { tint: 1.5 })
  for (const h of holes)
    h.forEach((a, i) => {
      const b = h[(i + 1) % h.length]
      edge.f(
        edge.v(a.x, a.y, -0.0061, 0.1, 0.1),
        edge.v(a.x, a.y, -0.0159, 0.1, 0.2),
        edge.v(b.x, b.y, -0.0159, 0.2, 0.2),
        edge.v(b.x, b.y, -0.0061, 0.2, 0.1),
      )
    })
  edge.done()
}
// The name, bent from round iron rod, just in front of the milky panes.
const rod = (points) =>
  tube(
    points.map(([x, y]) => V(x, y, -0.036)),
    0.0066,
    'iron',
    { finish: 'gloss', sides: 10 },
  )
const arc = (cx, cy, rx, ry, a, b, n = 28) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = ((a + ((b - a) * i) / n) * Math.PI) / 180
    return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]
  })
{
  const [b, t] = [rails[0] + 0.008, 3.524]
  rod([[-1.72, b], [-1.72, t]]) // prettier-ignore
  rod([[-1.72, 3.37], [-1.42, 3.37]]) // prettier-ignore
  rod([[-1.72, t - 0.015], [-1.4, t - 0.015]]) // prettier-ignore
  rod([[-1.166, b], [-1.166, t]]) // prettier-ignore
  rod([[-1.166, 3.373], ...arc(-0.86, 3.44, 0.076, 0.067, -90, 90), [-1.166, 3.507]])
  rod([[-0.872, 3.373], [-0.77, b]]) // prettier-ignore
  rod([[-0.608, b], [-0.482, t]]) // prettier-ignore
  rod([[-0.19, b], [-0.322, t]]) // prettier-ignore
  rod([[-0.515, 3.365], [-0.277, 3.365]]) // prettier-ignore
  rod([[-0.045, b], [-0.045, t]]) // prettier-ignore
  rod([[0.309, b], [0.309, t]]) // prettier-ignore
  rod([[-0.04, 3.505], [0.304, b]]) // prettier-ignore
  rod(arc(0.656, 3.298, 0.188, 0.208, 43, 326, 44))
  rod([[1.058, b], [1.058, t]]) // prettier-ignore
  rod(
    spline(
      [[1.578, 3.463], [1.51, 3.502], [1.41, 3.502], [1.342, 3.468], [1.323, 3.42], [1.358, 3.377], [1.44, 3.36], [1.53, 3.342], [1.598, 3.288], [1.62, 3.218], [1.586, 3.142], [1.51, 3.098], [1.42, 3.094], [1.332, 3.12], [1.265, 3.168]], // prettier-ignore
      5,
    ),
  )
}
{
  const [b, t] = [rails[1] + 0.012, rails[0] - 0.008]
  const m = (b + t) / 2,
    r = (t - b) / 2
  rod([[-1.404, t], [-1.404, 2.85], ...arc(-1.582, 2.84, 0.178, 0.18, 0, -139)]) // prettier-ignore
  rod(arc(-1.073, m, 0.2, r - 0.004, 0, 360, 60))
  rod([[-0.782, t], [-0.782, 2.84], ...arc(-0.604, 2.834, 0.178, 0.176, -180, 0), [-0.426, t]]) // prettier-ignore
  rod([[-0.281, b], [-0.281, t]]) // prettier-ignore
  rod([[-0.281, 2.924], ...arc(0.03, 2.986, 0.07, 0.062, -90, 90), [-0.281, 3.048]])
  rod([[0.008, 2.924], [0.121, b]]) // prettier-ignore
  rod([[0.217, b], [0.217, t]]) // prettier-ignore
  rod([[0.217, 3.053], ...arc(0.376, m, 0.198, r - 0.005, 90, -90, 36), [0.217, 2.657]])
  rod([[0.634, b], [0.765, t]]) // prettier-ignore
  rod([[1.042, b], [0.914, t]]) // prettier-ignore
  rod([[0.728, 2.937], [0.95, 2.937]]) // prettier-ignore
  rod([[1.178, b], [1.178, t]]) // prettier-ignore
  rod([[1.334, b], [1.334, t]]) // prettier-ignore
  rod([[1.69, b], [1.69, t]]) // prettier-ignore
  rod([[1.338, t], [1.686, b]]) // prettier-ignore
}

// ---- Shelves -----------------------------------------------------------------
const [front, rear] = [-shelf.front, -shelf.back]
const w = 0.0145
{
  const { uprights: u, levels } = shelf
  // Each level reaches as far as the plate shows. The lowest runs on to the wall.
  const reach = [[-1, 6], [0, 5], [1, 4], [2, 3]] // prettier-ignore
  const x = (i) => (i < 0 ? -half + 0.02 : u[i])
  reach.forEach(([a, b], j) => {
    for (const z of [front, rear])
      slab(x(a) - w / 2, x(b) + w / 2, levels[j] - w, levels[j], z - w / 2, z + w / 2, 'enamel', 'gloss', 1.05) // prettier-ignore
    slab(x(a), x(b), levels[j] - 0.0075, levels[j] + 0.0002, rear + w / 2, front - w / 2, 'glass', 'glaze', 1, 0.001) // prettier-ignore
    for (let i = Math.max(a, 0); i <= b; i++)
      for (const z of [front, rear])
        slab(u[i] - w / 2, u[i] + w / 2, j ? levels[j - 1] : sill, levels[j] - w + 0.001, z - w / 2, z + w / 2, 'enamel', 'gloss', 1) // prettier-ignore
  })
}
// The table under it, black, as deep as the shelves and a little more.
slab(-half, post.x - 0.03, sill - 0.05, sill - 0.0002, -0.74, -0.06, 'black', 'lustre', 1.2)
slab(-half, post.x - 0.03, 0.234, sill - 0.05, -0.74, -0.7, 'walnut', 'wood', 0.7)

// ---- Pots --------------------------------------------------------------------
// A turned piece. Heights and radii in centimetres as read in the plate, foot
// first, bent into a smooth curve. A break in the list starts a sharp edge.
function pot(
  x,
  y,
  d,
  rows,
  region,
  { finish = 'glaze', tint = 1, sides, turn = 0, tilt = [0, 0], size = 1 } = {},
) {
  // prettier-ignore
  if (finish === 'glaze' && region === 'black') finish = 'lustre'
  const k = (scale(d) * size) / 100
  const m = pose(at(x, d), y, -d, tilt[0], turn, tilt[1])
  // Small pieces need fewer sides to look round.
  sides ??= Math.max(18, Math.min(36, Math.round(13 + 2 * Math.max(...rows.map((r) => (r ? r[0] : 0))))))
  const runs = [[]]
  for (const r of rows) r ? runs.at(-1).push(r) : runs.push([runs.at(-1).at(-1)])
  for (const [i, run] of runs.entries()) {
    const line = run.length > 2 ? spline(run, 3) : run
    lathe(
      m,
      line.map(([r, h]) => [Math.max(0, r * k), h * k + i * 1e-5]),
      region,
      sides,
      finish,
      tint,
    )
  }
  return { m, k }
}
const cut = null
const [A, B, C, D] = shelf.levels
const T = sill
// A bent handle or spout, in the pot's own frame.
const bend = (
  { m, k },
  points,
  radius,
  region,
  finish = region === 'black' ? 'lustre' : 'glaze',
  tint = 1,
) =>
  tube(
    spline(points, 6).map((p) => V(p[0] * k, p[1] * k, (p[2] ?? 0) * k)),
    typeof radius === 'function' ? (t) => radius(t) * k : radius * k,
    region,
    { finish, sides: 10, frame: m, tint },
  )

// Top: the tall jar with two rings of dots, on a stepped foot.
pot(-0.565, D, 0.43, [[0, 0], [4.6, 0], cut, [4.6, 0.8], [4.2, 1], cut, [4.6, 1.3], [4.5, 2], [4.1, 2.2], cut, [4.5, 2.6], [4.4, 3.3], [4.2, 3.6]], 'ivory') // prettier-ignore
pot(-0.565, D + 0.034, 0.43, [[4.2, 0], [6.1, 1.2], [6.7, 6], [6.8, 11], [6.6, 14.5]], 'ringed', { turn: -0.62 }) // prettier-ignore
pot(-0.565, D + 0.177, 0.43, [[6.6, 0], [6.8, 0.2], cut, [6.7, 0.7], [6, 3], [4.2, 5], [1.9, 5.8], [0, 5.9]], 'ivory') // prettier-ignore

// Third shelf: cone-shaped flask with a cup before it, flared vase, tumbler.
pot(-0.955, C, 0.5, [[0, 0], [7.8, 0], [8.4, 0.8], [8, 2.6], [5.6, 11], [3.4, 19], [3, 21], cut, [3.7, 21.4], [3.7, 22.6], [3, 23], cut, [2.4, 23.2], [2.8, 25], [1.8, 27.5], [0, 28.2]], 'celadon', { tint: 1.1 }) // prettier-ignore
pot(-0.95, C, 0.395, [[0, 0.3], [4.5, 0.3], [5, 0], [5.4, 0.5], [9.2, 2.6], cut, [9, 2.8], [5, 1.2], [0, 1]], 'white') // prettier-ignore
bend(pot(-0.937, C + 0.012, 0.395, [[0, 0], [1.6, 0], [2.6, 0.8], [3.1, 2.6], [2.9, 4.6], cut, [2.7, 4.6], [2.7, 2.6], [1.5, 1], [0, 0.8]], 'white'), [[-2.8, 3.8], [-4.5, 3.8], [-4.4, 1.8], [-2.7, 1.4]], 0.3, 'white') // prettier-ignore
{
  // Fine ribs run round the flared vase.
  const rows = []
  for (let i = 0; i <= 44; i++) {
    const t = i / 44
    rows.push([4.4 + 4.3 * t ** 1.7 + 0.13 * Math.sin(i * 1.7), 21 * t])
  }
  pot(-0.565, C, 0.45, [[0, 0], [4.2, 0], cut, ...rows, cut, [8.3, 21], [4.4, 4], [0, 2]], 'grey', { tint: 1.25 }) // prettier-ignore
}
pot(-0.155, C, 0.45, [[0, 0], [3, 0], [3.2, 0.6], [3.2, 5], [3.9, 14], [4.9, 21], cut, [4.6, 21], [3.6, 14], [2.8, 3], [0, 2]], 'ivory') // prettier-ignore

// Second shelf. The lamp: a dark bowl under a pleated paper shade.
pot(-1.365, B, 0.45, [[0, 0], [5.2, 0], [5.6, 0.7], [5.2, 1.2], cut, [8.4, 4], [9.4, 7.5], [8.4, 11], [5, 13], [2, 14], [1.4, 17], [0, 17]], 'black') // prettier-ignore
{
  const d = 0.45,
    m = pose(at(-1.365, d), B + 0.148 * scale(d), -d)
  for (const inside of [0, 1]) {
    const o = part('goods', 'linen', { frame: m, tint: inside ? 0.75 : 1.08, fill: 0.25 })
    // Sixteen flat pleats, folded in turn out and in.
    const n = 32
    for (let i = 0; i < n; i++) {
      const p = (q, v) => {
        const a = (tau * q) / n,
          r = (0.012 + 0.154 * v) * (q % 2 ? 0.955 : 1) - inside * 0.0012
        return [
          r * Math.cos(a),
          0.108 * (1 - v) + 0.004 * v * (q % 2) - inside * 0.0015,
          r * Math.sin(a),
        ]
      }
      const q = [p(i, 0), p(i, 1), p(i + 1, 1), p(i + 1, 0)].map((c, j) => o.v(...c, j > 1 ? 0.6 : 0.4, j % 3 ? 1 : 0)) // prettier-ignore
      inside ? o.f(...q) : o.f(...q.reverse())
    }
    o.done()
  }
  lathe(
    on(m, 0, 0.106, 0),
    [
      [0.013, 0],
      [0.013, 0.004],
      [0.006, 0.01],
      [0, 0.011],
    ],
    'black',
    14,
    'gloss',
  )
}
// Caged globe with a lid.
pot(-0.93, B, 0.43, [[0, 0], [4.8, 0], [6.4, 1.6], [7.8, 5.6], [7.4, 9.4], [6, 11.8], [5.2, 12.2]], 'caged', { turn: 0.2 }) // prettier-ignore
pot(-0.93, B + 0.12, 0.43, [[5.3, 0], [5.7, 0.2], cut, [5.5, 0.6], [4.2, 2.2], [1.6, 3.1], [0, 3.2]], 'ivory') // prettier-ignore
// The big globe, plain and dull, with a seam at its widest.
pot(-0.565, B, 0.46, [[0, 0], [5, 0], [5.2, 0.6], cut, [8.4, 2.4], [11, 6.5], [11.6, 9.6]], 'grey', { tint: 0.85 }) // prettier-ignore
pot(-0.565, B + 0.094, 0.46, [[11.6, 0], [11.9, 0.3], cut, [11.7, 0.7], [10.4, 4.6], [7, 8], [3, 9.4], [0, 9.6]], 'grey', { tint: 1.05 }) // prettier-ignore
// Squat jar under a wide cap.
for (const [h, r, tone] of [[0, 4.8, 'rust'], [3.1, 5.4, 'ivory'], [6.4, 5.4, 'rust']]) // prettier-ignore
  pot(-0.14, B + (h * scale(0.43)) / 100, 0.43, [[r - 0.8, 0], [r, 0.5], [r + 0.2, 1.6], [r, 2.7], [r - 0.6, 3.2]], tone) // prettier-ignore
pot(-0.14, B + 0.094, 0.43, [[0, 0], [6.8, 0.2], [7.3, 0.8], cut, [7.2, 1.3], [5.8, 3.6], [3, 5.2], [1.1, 5.7], [0, 5.8]], 'ivory') // prettier-ignore
// The dark bowl heaped with something pale and curled, such as coral or shavings.
{
  const d = 0.45
  pot(0.27, B, d, [[0, 0], [4.6, 0], [5, 0.7], cut, [8.6, 4], [10.2, 8], [10, 12], [9, 14.4], cut, [8.6, 14.4], [9, 10], [0, 9]], 'black') // prettier-ignore
  const c = V(at(0.27, d), B + 0.142 * scale(d), -d)
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4,
      r = 0.128 * Math.sqrt((i + 0.4) / 46),
      up = 0.082 * (1 - (r / 0.142) ** 2)
    const p = V(r * Math.cos(a), up, r * Math.sin(a)).add(c)
    const s = 0.011 + 0.007 * rand(),
      f = rand() * tau,
      lean = rand() * 1.4
    tube(
      Array.from({ length: 11 }, (_, j) => {
        const t = f + (j / 10) * 5.1
        return p.clone().add(V(s * Math.cos(t), s * Math.sin(t) * Math.cos(lean), s * Math.sin(t) * Math.sin(lean) + 0.004 * Math.sin(3 * t))) // prettier-ignore
      }),
      (t) => 0.0034 * (0.55 + 0.9 * Math.sin(Math.PI * t) ** 0.6),
      'coral',
      { finish: 'gloss', sides: 6 },
    )
  }
}

// First shelf, far left: the banded vase on a dark stand with a pierced tray.
pot(-1.705, A + 0.034, 0.42, [[0, 0], [5.4, 0], [6.6, 2], [6.7, 8], [5.8, 16], [4.2, 22], [3.2, 24.2], cut, [2.8, 24.2], [2.6, 20], [0, 19]], 'panels', { turn: 0.55 }) // prettier-ignore
pot(
  -1.705,
  A,
  0.42,
  [
    [0, 0],
    [7.2, 0],
    [7.6, 1.4],
    [6, 3.2],
    [5.6, 3.5],
    [0, 3.5],
  ],
  'black',
)
for (const s of [-1, 1])
  for (let i = 0; i < 3; i++) {
    const x = at(-1.705, 0.4) + s * (0.084 + 0.013 * i)
    if (x < -half + 0.012) continue
    tube(
      Array.from({ length: 9 }, (_, j) => V(x + 0.009 * Math.cos(j * 0.8), A + 0.013 + 0.011 * Math.sin(j * 0.8) - 0.002 * i, -0.4 + 0.012 * i)), // prettier-ignore
      0.003,
      'ivory',
      { sides: 6 },
    )
  }
// Six covered cups in a row at the back, then two more past the coffee pot.
const covered = [[0, 0], [3.1, 0], [3.3, 0.5], [1.5, 1.6], [1.3, 3], [2.4, 5], [3.8, 9], [4.3, 13], [3.9, 16], [3.5, 16.6], cut, [3.8, 16.8], [3.4, 17.6], [1.7, 19], [0.7, 19.6], [0.65, 21], [1, 21.8], [0.5, 22.8], [0, 23]] // prettier-ignore
for (const [x, tone, size] of [
  [-1.455, 'grey', 0.97],
  [-1.325, 'ivory', 1.06],
  [-1.185, 'celadon', 1],
  [-1.045, 'grey', 1],
  [-0.91, 'celadon', 1.01],
  [-0.775, 'grey', 1],
])
  // prettier-ignore
  pot(x, A, 0.53, covered, tone, { size, tint: 1.05 })
const goblet = [[0, 0], [2.8, 0], [3, 0.6], [1.3, 2], [1.2, 4], [2.9, 7], [3.9, 12], [4.1, 17.4], cut, [3.8, 17.4], [3.4, 11], [0, 6]] // prettier-ignore
pot(-0.36, A, 0.5, goblet, 'grey')
// Small curled cups before the second and third.
for (const [x, y, r] of [[-1.352, 0, 3.4], [-1.285, 0, 3.1], [-1.318, 0.052, 3.3], [-1.226, 0, 2.6], [-1.165, 0, 2.7]]) // prettier-ignore
  pot(x, A + y, 0.38 + 0.03 * (y > 0), [[0, 0], [r * 0.5, 0], [r * 0.55, 0.6], [r * 0.9, 2.2], [r, 5], cut, [r - 0.25, 5], [r * 0.8, 2.4], [0, 1.2]], 'curls', { turn: x * 9 }) // prettier-ignore
pot(
  -1.318,
  A + 0.104,
  0.41,
  [
    [0, 0],
    [2, 0],
    [3.4, 0.8],
    [3.6, 3],
    [2.6, 5],
    [0.9, 5.8],
    [0, 5.9],
  ],
  'white',
)
// A pile of banded plates on two low bowls.
for (const x of [-1.03, -0.915]) pot(x, A, 0.42, [[0, 0], [2.4, 0], [2.4, 1], [4.4, 2.2], [5, 4.2], cut, [4.7, 4.2], [2, 1.8], [0, 1.6]], x < -1 ? 'ivory' : 'grey') // prettier-ignore
for (let i = 0; i < 6; i++)
  pot(-0.972, A + 0.042 + i * 0.0118, 0.43, [[0, 0], [7, 0], [8.6, 0.35], [11, 1.05], cut, [10.9, 1.16], [8.4, 0.6], [0, 0.5]], i % 2 ? 'black' : 'white', { sides: 36 }) // prettier-ignore
pot(
  -0.8,
  A,
  0.38,
  [[0, 0], [2.6, 0], [2.7, 0.4], [5.4, 2.4], cut, [5.2, 2.5], [2.5, 0.8], [0, 0.7]],
  'white',
)
// Tall open jug, half hidden by an upright.
bend(pot(-0.668, A, 0.42, [[0, 0], [2.9, 0], [3.4, 1.2], [3.9, 6], [3.8, 12], [3.2, 17], [3.4, 18.4], cut, [3.1, 18.4], [2.9, 16], [0, 12]], 'white'), [[-3.2, 16], [-5.6, 15.4], [-5.8, 9], [-3.7, 5]], 0.45, 'white') // prettier-ignore
// Coffee service: cup, creamer and pot with a long spout.
bend(pot(-0.588, A, 0.44, [[0, 0], [2.7, 0], [2.8, 0.7], [3.7, 5], [4, 12], cut, [3.7, 12], [3.3, 5], [0, 2]], 'white'), [[3.7, 10.4], [5.8, 10], [5.6, 6], [3.4, 5]], 0.42, 'white') // prettier-ignore
bend(pot(-0.523, A, 0.375, [[0, 0], [2.4, 0], [3.4, 1.2], [3.8, 4], [3.7, 6.6], cut, [3.45, 6.6], [3.4, 3.4], [0, 1.4]], 'white'), [[-3.6, 5.6], [-5.8, 5.6], [-5.6, 2.8], [-3.5, 2.2]], 0.36, 'white') // prettier-ignore
{
  const p = pot(-0.475, A, 0.44, [[0, 0], [4, 0], [4.3, 0.8], [4.8, 6], [4.7, 12], [4, 17], [3.8, 17.8], cut, [4.1, 18.1], [3.7, 18.8], [2.4, 19.8], [0.8, 20.2], [0.9, 21.4], [0, 21.8]], 'white') // prettier-ignore
  bend(
    p,
    [
      [4.4, 5],
      [6.2, 7.4],
      [6.7, 12],
      [7.6, 16],
      [9.4, 18.4],
    ],
    (t) => 1.15 - 0.6 * t,
    'white',
  )
  bend(
    p,
    [
      [-4, 16],
      [-7, 16],
      [-7.3, 9],
      [-4.7, 4.6],
    ],
    0.5,
    'white',
  )
}
// Straight jar on a stack of saucers.
for (let i = 0; i < 4; i++) pot(-0.235, A + i * 0.0105, 0.42, [[0, 0], [3.4, 0], [5, 0.9], cut, [4.9, 1], [3.3, 0.4], [0, 0.4]], i % 2 ? 'grey' : 'white') // prettier-ignore
pot(-0.25, A + 0.045, 0.42, [[0, 0], [4, 0], [4.4, 0.8], [4.5, 7], [4.4, 13], cut, [4.1, 13], [4, 6], [0, 4]], 'ivory') // prettier-ignore
pot(-0.2, A, 0.52, goblet, 'ochre', { size: 1.03 })
// Butter dish shaped like a hive, in three rounds.
for (const [h, r, t, tone] of [[0, 8.6, 3.7, 'ivory'], [3.8, 7.7, 3.4, 'white'], [7.3, 5.7, 3, 'ivory']]) // prettier-ignore
  pot(-0.075, A + (h * scale(0.43)) / 100, 0.43, [[0, 0], [r - 1, 0], [r, t * 0.3], [r, t * 0.6], [r - 1.4, t], [0, t]], tone) // prettier-ignore
pot(
  -0.075,
  A + 0.099,
  0.43,
  [
    [1.4, 0],
    [0.7, 0.8],
    [1.1, 1.8],
    [0.7, 2.6],
    [0, 2.8],
  ],
  'rust',
)
pot(0.04, A, 0.53, [[0, 0], [3.6, 0], [4, 1], [4.2, 10], [3.8, 18], [4.1, 20.4], cut, [3.8, 20.4], [3.4, 16], [0, 12]], 'blue') // prettier-ignore
// A row of fluted dark glasses.
for (const [i, x] of [0.135, 0.213, 0.29, 0.355].entries()) {
  const d = 0.47,
    k = scale(d) / 100,
    m = pose(at(x, d), A, -d - 0.02 * (i % 2), 0, i)
  const o = part('glaze', i % 2 ? 'blue' : 'glass', { frame: m, tint: i % 2 ? 0.8 : 1.6 })
  const n = 12 * 4
  grid(
    o,
    n,
    12,
    (u, v) => {
      const a = tau * u,
        y = 14.6 * (1 - v),
        r = (2.5 + 0.95 * (1 - v)) * (1 - 0.055 * Math.abs(Math.cos(6 * a)) * Math.min(1, v * 3))
      return [r * k * Math.sin(a), y * k, r * k * Math.cos(a)]
    },
    (u, v) => [u * 2, v],
  )
  o.done()
  lathe(m, [[3.3, 14.6], [3, 12], [2.3, 3], [0, 2.6]].map((p) => p.map((q) => q * k)), 'black', 24, 'lustre') // prettier-ignore
}
// Round black pot under the striped cloths. The plate shows only its lights.
pot(0.7, A, 0.47, [[0, 0], [6, 0], [6.4, 0.8], [10.6, 4], [12.4, 8.4], [11.2, 13], [7.4, 16], [5.4, 16.8], cut, [5.9, 17.4], [3, 18.8], [0, 19.2]], 'black') // prettier-ignore

// ---- On the table ------------------------------------------------------------
// The price card leans at the left.
{
  const d = 0.24,
    x0 = at(-1.828, d) + 0.012,
    x1 = at(-1.505, d)
  const f = pose((x0 + x1) / 2, T, -d + 0.02, -0.16)
  box(f, x1 - x0, high(1.057, d) - T, 0.003, 'white', 'card', 0.0004, 'goods', 1)
}
// Black jug with a pale lid.
bend(pot(-1.722, T, 0.15, [[0, 0], [5, 0], [5.4, 0.8], [5.2, 8], [4.6, 16], [4.9, 18.2], cut, [4.6, 18.2], [4.2, 14], [0, 12]], 'black'), [[-4.6, 16], [-7.6, 15.6], [-7.8, 9], [-5.2, 4.6]], 0.6, 'black') // prettier-ignore
pot(
  -1.722,
  T + 0.1695,
  0.15,
  [
    [0, 0],
    [4.6, 0.1],
    [4.8, 0.5],
    [3.2, 1.5],
    [0, 1.9],
  ],
  'white',
)
// Conical dish, dark over a pale foot.
pot(-1.47, T, 0.16, [[0, 0], [6.6, 0], [7, 0.7], [6.9, 1.4], cut, [6.6, 1.5], [4.4, 5], [2, 8.4], [1.2, 9.4], cut, [1.7, 9.8], [1.5, 11], [0, 11.6]], 'rust') // prettier-ignore
// Oval dish on its edge, and a round one with a pale rim.
{
  const d = 0.2,
    k = scale(d)
  const plate = (x, r, tall, turn, lean, side, tone) => {
    const m = pose(at(x, d), T + tall * k, -d, 0, turn).multiply(pose(0, 0, 0, Math.PI / 2 + lean))
    const flat = m.clone().scale(V(r / tall, 1, 1))
    const p = [[0, 0], [0.62, 0], [0.66, -0.03], [0.8, 0.05], [1, 0.12]].map(([q, y]) => [q * tall * k, y * tall * k]) // prettier-ignore
    lathe(flat, [...spline(p.slice(1), 4)], side, 56, 'glaze')
    lathe(flat, [p.at(-1), [p.at(-1)[0] * 0.995, p.at(-1)[1] + 0.003], ...spline(p.slice(1).reverse().map(([q, y]) => [q * 0.985, y + 0.0045]), 4).filter(([q]) => q > 0.66 * tall * k)], 'white', 56, 'glaze') // prettier-ignore
    lathe(flat, [[0.66 * tall * k, 0.0044 - 0.02 * tall * k], [0.6 * tall * k, 0.005], [0, 0.005]], tone, 40, 'glaze') // prettier-ignore
  }
  plate(-1.43, 0.1, 0.152, -1.12, -0.16, 'white', 'white')
  plate(-1.185, 0.108, 0.115, 0.72, -0.2, 'white', 'grey')
}
// Low plaited basket with a pale roll in it.
pot(
  -1.32,
  T,
  0.15,
  [
    [5.2, 0],
    [5.8, 2],
    [6, 5],
    [5.9, 7.8],
  ],
  'basket',
  { finish: 'goods' },
)
pot(-1.32, T, 0.15, [[5.9, 7.8], [6.3, 8.1], [5.8, 8.5], [5.5, 7.6], [5.2, 1], [0, 0.8]], 'walnut', { finish: 'goods' }) // prettier-ignore
pot(-1.32, T + 0.055, 0.15, [[0, 0], [3.2, 0.6], [3, 3.6], [1.6, 4.6], [0, 4.8]], 'linen', { finish: 'goods' }) // prettier-ignore
// Three straight white beakers, each on a banded foot.
for (const [x, r, h, d] of [
  [-1.142, 4.5, 14.6, 0.075],
  [-1.015, 6.4, 25.4, 0.085],
  [-0.893, 4.4, 15, 0.075],
]) {
  // prettier-ignore
  const y = (q) => T + (q * scale(d)) / 100
  pot(
    x,
    y(0),
    d,
    [
      [0, 0],
      [r * 0.86, 0],
      [r * 0.94, 0.5],
      [r * 0.94, 2.4],
    ],
    'white',
  )
  pot(
    x,
    y(2.4),
    d,
    [
      [r * 0.94, 0],
      [r * 0.9, 0.2],
      [r * 0.9, 1.2],
    ],
    'black',
  )
  pot(
    x,
    y(3.6),
    d,
    [
      [r * 0.92, 0],
      [r * 0.95, 0.4],
      [r * 0.95, 1],
    ],
    'white',
  )
  pot(
    x,
    y(4.6),
    d,
    [
      [r * 0.93, 0],
      [r * 0.86, 0.3],
      [r * 0.86, 1.5],
    ],
    'black',
  )
  pot(x, y(6), d, [[r * 0.8, 0], [r * 0.98, 0.3], [r, 1], [r, h * 0.6], [r, h - 6], cut, [r - 0.4, h - 6], [r - 0.5, 2], [0, 1.5]], 'white') // prettier-ignore
}
// Black lustred pot, sphere, and a carafe with wide shoulders.
pot(-0.6, T, 0.17, [[0, 0], [5, 0], [5.4, 0.7], [8.6, 4], [9.4, 8], [7.6, 12.6], [4.2, 15.2], [3.4, 17], [4.4, 18.8], cut, [4, 18.8], [3, 17], [0, 14]], 'black') // prettier-ignore
pot(-0.33, T + 0.004, 0.13, [[0, 0], [4, 0], [7.4, 3], [8.9, 7.2], [7.8, 11], [4.6, 13.8], [2, 14.5], cut, [1.7, 14.2], [0, 13]], 'grey', { tint: 1.1 }) // prettier-ignore
pot(-0.13, T, 0.17, [[0, 0], [7, 0], [8.4, 1.2], [8, 3.4], [5.4, 7], [3.8, 9.6], [3.3, 12], [4.4, 15], cut, [4.1, 15], [2.9, 12], [0, 9]], 'blue', { tint: 1.1 }) // prettier-ignore
// Lidded box, dark with pale end and lid.
{
  const d = 0.17,
    x0 = at(0.045, d),
    x1 = at(0.238, d)
  const f = pose((x0 + x1) / 2, T, -d, 0, 0.16)
  box(f, x1 - x0, 0.107, 0.11, 'white', 'blue', 0.004, 'glaze', 1)
  box(on(f, -0.006, 0.107, 0), x1 - x0 - 0.002, 0.017, 0.118, 'white', 'white', 0.004, 'glaze', 1)
}
pot(
  0.322,
  T,
  0.17,
  [
    [0, 0],
    [3.8, 0],
    [4.4, 1],
    [5.6, 6],
    [6.4, 10.4],
  ],
  'blue',
)
pot(
  0.322,
  T + 0.0972,
  0.17,
  [
    [6.2, 0],
    [6.7, 0.4],
    [6.6, 1.1],
    [6.1, 0.9],
    [4, -6],
    [0, -7],
  ],
  'white',
)
bend(pot(0.42, T, 0.07, [[0, 0], [3.4, 0], [4.4, 1.2], [4.7, 4], [4.6, 6.6], cut, [4.3, 6.6], [4.1, 3], [0, 1.2]], 'white'), [[4.4, 5.4], [6.6, 5.2], [6.4, 2.6], [4.2, 2]], 0.38, 'white') // prettier-ignore
// Onion-shaped covered bowl, a jar with a turned-in lip and a bowl between them.
pot(
  0.567,
  T,
  0.14,
  [
    [0, 0],
    [4.6, 0],
    [5, 0.7],
    [8, 2.6],
    [10.2, 6.2],
    [9.6, 8],
  ],
  'ivory',
)
pot(0.567, T + 0.0742, 0.14, [[9.6, 0], [9.9, 0.3], cut, [9.6, 0.7], [7, 3.4], [3.6, 5.6], [2, 7], cut, [2.6, 7.4], [2.5, 8.4], [0, 9]], 'ivory') // prettier-ignore
pot(
  0.695,
  T,
  0.46,
  [[0, 0], [4, 0], [4.4, 1.2], [6.8, 6], [8, 9.6], cut, [7.7, 9.6], [6, 5], [0, 2.4]],
  'white',
)
pot(0.83, T, 0.2, [[0, 0], [7.4, 0], [8.3, 1], [8.6, 5], [8.5, 10.6], [8, 11.4], cut, [7.7, 11.4], [7.8, 5], [0, 2]], 'white') // prettier-ignore
pot(0.728, T, 0.075, [[0, 0], [4.4, 0], [6.2, 1.4], [7.4, 4.4], [7.6, 7], cut, [7.3, 7], [6.6, 3.6], [0, 1.6]], 'white') // prettier-ignore
// Oval tray under them.
{
  const m = pose(at(0.76, 0.1), T, -0.105).scale(V(1.9, 1, 1))
  lathe(m, spline([[0.02, 0.0008], [0.09, 0.0008], [0.108, 0.004], [0.122, 0.011]], 4), 'white', 56, 'glaze') // prettier-ignore
  lathe(m, [[0.122, 0.011], [0.12, 0.0122], [0.106, 0.0052], [0.09, 0.0022], [0, 0.0022]], 'white', 56, 'glaze') // prettier-ignore
}

// Cloths lie crumpled under two groups, and hang a little over the sill.
function napkin(x0, x1, d0, d1, seedling, lift) {
  const o = part('cloth', 'linen', { tint: 1.08, fill: 0.1 })
  const wave = (u, v) =>
    0.5 * Math.sin(u * 9 + seedling + 3 * v) * Math.sin(v * 7 + seedling * 2) +
    0.32 * Math.sin(u * 19 + v * 13 + seedling * 3) +
    0.22 * Math.sin(u * 31 - v * 23)
  grid(
    o,
    56,
    30,
    (u, v) => {
      const edge = 0.012 * Math.sin(u * 14 + seedling) + 0.006 * Math.sin(u * 37)
      const d = d1 + (d0 + edge - d1) * v
      const x = x0 + (x1 - x0) * u + 0.01 * Math.sin(v * 11 + seedling)
      const near = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 7)
      return [x, T + 0.0018 + lift * (0.35 + 0.65 * near) * (0.55 + 0.45 * wave(u, v)), -d]
    },
    (u, v) => [u * 2, v],
  )
  o.done()
}
napkin(at(-1.8, 0.1) + 0.03, at(-1.37, 0.1), 0.045, 0.27, 1.3, 0.021)
napkin(at(-0.42, 0.08), at(-0.17, 0.08), 0.045, 0.21, 4.1, 0.016)

// ---- Behind the shelves ------------------------------------------------------
{
  // Wallpaper with pointed leaves as far as the dark curtain.
  const o = part('goods', 'leaves', { tint: 0.95, fill: 0.2 })
  const edge = -0.42
  grid(o, 6, 9, (u, v) => [-half + 0.01 + (edge + half) * u, 3.45 - 3.2 * v, -back], (u, v) => [u, v * 3]) // prettier-ignore
  o.done()
  const dark = part('goods', 'walnut', { tint: 0.7 })
  grid(
    dark,
    4,
    10,
    (u, v) => [0.55 + (half - 0.56) * u, 3.45 - 3.2 * v, -back],
    (u, v) => [v * 5, u * 2],
  )
  dark.done()
  // Curtain with loose spots, in soft folds.
  const c = part('cloth', 'spots', { tint: 1, fill: 0.15 })
  grid(
    c,
    120,
    18,
    (u, v) => {
      const s = u * 11
      const fold =
        0.028 * Math.sin(tau * s + 0.7 * Math.sin(v * 3)) + 0.012 * Math.sin(tau * 2.3 * u + 1)
      return [-0.47 + 1.05 * u + 0.008 * Math.sin(v * 4 + s), 3.4 - 3.14 * v, -back + 0.075 + fold * (0.6 + 0.4 * v)] // prettier-ignore
    },
    (u, v) => [u * 3, v * 6],
  )
  c.done()
  // A dark chest at the right carries a pile of striped cloths. One hangs over
  // a rail behind it, and a second lies beside.
  const d = 0.98
  const y0 = high(1.392, d)
  slab(at(0.5, d), at(1.2, d), 0.234, y0, -1.24, -0.82, 'walnut', 'wood', 0.8, 0.004)
  slab(at(0.47, d), at(1.23, d), y0 - 0.02, y0, -1.26, -0.8, 'walnut', 'wood', 1, 0.004)
  for (let i = 0; i < 6; i++) {
    const h = 0.0205,
      y = y0 + i * h
    const [a, b] = [
      at(0.505, d) + 0.012 * Math.sin(i * 2.1),
      at(0.885, d) + 0.014 * Math.sin(i * 1.7 + 1),
    ]
    const f = part('cloth', i % 3 === 2 ? 'figured' : 'stripes', { tint: 1.05 })
    // Each folded cloth: a round front edge and a soft top.
    grid(
      f,
      24,
      16,
      (u, v) => {
        const t = v * 1.5,
          sag = 0.004 * Math.sin(u * 7 + i) * Math.min(1, t)
        const round = Math.min(1, t * 2) * Math.PI
        const z = t < 0.5 ? 0.0105 * Math.sin(round) : -(t - 0.5) * 0.33
        return [a + (b - a) * u, y + h * (0.5 - 0.5 * Math.cos(round)) * 0.98 + sag, -0.86 + 0.006 * Math.sin(i * 3) + z] // prettier-ignore
      },
      (u, v) => [u * 1.3 + i * 0.27, 0.06 + i * 0.13 + v * 0.42],
    )
    f.done()
  }
  const rail = high(1.7, 1.08)
  tube([V(at(0.74, 1.08), rail - 0.012, -1.08), V(at(1.2, 1.08), rail - 0.012, -1.08)], 0.011, 'walnut', { finish: 'wood', sides: 12 }) // prettier-ignore
  for (const x of [0.75, 1.19]) tube([V(at(x, 1.08), y0, -1.08), V(at(x, 1.08), rail - 0.01, -1.08)], 0.009, 'walnut', { finish: 'wood', sides: 10 }) // prettier-ignore
  const hang = (a, b, drop, region, shear, uv) => {
    const o = part('cloth', region, { tint: 1.1 })
    grid(
      o,
      28,
      30,
      (u, v) => {
        // Over the rail and down in front of it.
        const s = v * (drop + 0.12) - 0.12
        const r = 0.0135
        const x = at(a + (b - a) * u, 1.08) - shear * Math.max(0, s) + 0.003 * Math.sin(v * 9)
        const ripple = 0.006 * Math.sin(u * 13 + 1) * Math.min(1, Math.abs(s) * 9)
        if (Math.abs(s) < r * 1.57) return [x, rail - 0.012 + r * Math.cos(s / r), -1.08 + r * Math.sin(s / r)] // prettier-ignore
        return [x, rail - 0.012 - Math.abs(s) + r * 1.57, -1.08 + Math.sign(s) * r + ripple]
      },
      uv,
    )
    o.done()
  }
  hang(0.8, 0.975, high(1.7, 1.08) - high(1.43, 1.0), 'stripes', 0.2, (u, v) => [v * 0.98 + 0.01, 0.05 + u * 0.62]) // prettier-ignore
  hang(0.985, 1.185, high(1.7, 1.08) - high(1.52, 1.0), 'figured', 0, (u, v) => [u * 1.1, v * 1.2])
}

bake(new URL('../../src/places/bridge/shops/jourdain.bin', import.meta.url), {
  finishes: ['glaze', 'lustre', 'gloss', 'goods', 'wood', 'cloth'],
  cell: 0.02,
  low: V(-1.9, 0.15, -1.62),
  dims: [190, 178, 84],
  below: (q, p) => q.y < 0.22 && p.y >= 0.22,
})
