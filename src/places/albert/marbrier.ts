import { Form } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { balcony, corners, levels, openings, type Opening } from './marbrierPlan.ts'
import { punched } from './sanitaire.ts'
import { deck } from './tousShell.ts'

// The house of the marble mason: white stucco on two floors under a flat roof, show windows to the
// street and to the graves, a half-round balcony (notice 00159200, A-144_0024). Nothing shows the
// rooms, so the glass is dark.
const white = 0xd2ccbe
const stone = 0xbdb7aa

// The outline moved outwards.
function grown(out: number): P[] {
  const n = corners.length
  return corners.map((c, i) => {
    const [a, b] = [corners[(i + n - 1) % n], corners[(i + 1) % n]]
    const u = [c[0] - a[0], c[1] - a[1]],
      v = [b[0] - c[0], b[1] - c[1]]
    const [p, q] = [Math.hypot(u[0], u[1]), Math.hypot(v[0], v[1])]
    const [m, k] = [
      [-u[1] / p, u[0] / p],
      [-v[1] / q, v[0] / q],
    ]
    const s = out / (1 + m[0] * k[0] + m[1] * k[1])
    return [c[0] + (m[0] + k[0]) * s, c[1] + (m[1] + k[1]) * s]
  })
}
export function marbrier() {
  const f = new Form(1237)
  const n = corners.length
  const { base, band, floor, eave, top } = levels
  for (let i = 0; i < n; i++) {
    const [a, b] = [corners[i], corners[(i + 1) % n]]
    const bearing = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
    f.at(a[0], 0, a[1], bearing, () => {
      const list = openings.filter((o) => o.edge === i)
      f.use('stucco', white)
      punched(f, Math.hypot(b[0] - a[0], b[1] - a[1]), 0, eave[0], list)
      for (const o of list) window(f, o)
    })
  }
  f.use('stone', stone)
  deck(f, grown(0.05), 0, base)
  f.use('stucco', white, 1.03)
  deck(f, grown(0.05), band[0], band[1])
  deck(f, grown(0.04), floor[0], floor[1])
  // A thin cornice, and the parapet round the roof.
  deck(f, grown(0.2), eave[0], eave[1])
  f.use('stucco', white)
  deck(f, grown(-0.02), eave[1] - 0.01, top - 0.05)
  f.use('stone', stone)
  deck(f, grown(0.03), top - 0.05, top)
  bowl(f)
  return f
}
function window(f: Form, { l, r, y0, y1, bars }: Opening) {
  const deep = 0.18
  f.use('stucco', white, 0.95)
  f.quad([l, y0, 0], [l, y0, -deep], [l, y1, -deep], [l, y1, 0])
  f.quad([r, y0, -deep], [r, y0, 0], [r, y1, 0], [r, y1, -deep])
  f.quad([l, y1, -deep], [r, y1, -deep], [r, y1, 0], [l, y1, 0])
  f.quad([l, y0, 0], [r, y0, 0], [r, y0, -deep], [l, y0, -deep])
  f.use('plaster', 0x1f1e1c)
  f.quad([l, y0, -deep - 0.04], [r, y0, -deep - 0.04], [r, y1, -deep - 0.04], [l, y1, -deep - 0.04])
  f.use('glass', 0x2b2d2c)
  f.quad([l, y0, -deep], [r, y0, -deep], [r, y1, -deep], [l, y1, -deep])
  f.use('wood', 0x3f3a33)
  const [m, w] = [(l + r) / 2, r - l]
  for (const x of [l + 0.03, r - 0.03]) f.box(x, y0, -deep + 0.03, 0.06, y1 - y0, 0.06, 0.006)
  for (const y of [y0, y1 - 0.06]) f.box(m, y, -deep + 0.03, w, 0.06, 0.06, 0.006)
  for (let i = 1; i < bars[0]; i++)
    f.box(l + (w * i) / bars[0], y0, -deep + 0.025, 0.05, y1 - y0, 0.05, 0.005)
  for (let j = 1; j < bars[1]; j++)
    f.box(m, y0 + ((y1 - y0) * j) / bars[1] - 0.015, -deep + 0.02, w, 0.03, 0.035, 0.004)
  f.use('stone', stone)
  f.box(m, y0 - 0.08, 0.02, w + 0.14, 0.08, 0.14, 0.01)
}
// Half a drum on a round foot, with a rim. Its other half is inside the wall.
function bowl(f: Form) {
  const { x, r, y } = balcony
  f.use('stucco', white, 1.02)
  f.lathe(
    x,
    2.2,
    [
      [y[0], 0],
      [y[0] + 0.01, r * 0.62],
      [y[0] + 0.08, r * 0.78],
      [y[0] + 0.17, r * 0.9],
      [y[1], r],
      [y[2] - 0.1, r],
      [y[2] - 0.095, r + 0.05],
      [y[2], r + 0.05],
      [y[2], r - 0.1],
      [y[1] + 0.1, r - 0.1],
      [y[1] + 0.1, 0],
    ],
    48,
  )
}
