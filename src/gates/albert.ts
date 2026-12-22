import { Form } from '../cours/form.ts'
import { albert } from './albertPlan.ts'
import { leaves } from './fence.ts'
import { both, turnstile } from './parts.ts'

// Porte Albert Ier. Plan XI draws four small pavilions with a pointed front,
// two on either side of the road, with two turnstiles in each pair. No
// photograph is known. The walls, roofs and windows are inferred and plain.
const wall = 0xe3dccd,
  trim = 0xb9ab8c

function kiosk(f: Form) {
  const w = 1.05,
    back = -1,
    front = 0.35,
    prow = 1.15
  const ring = (o: number): [number, number][] => [
    [-w - o, back - o],
    [w + o, back - o],
    [w + o, front + o * 0.5],
    [0, prow + o * 1.3],
    [-w - o, front + o * 0.5],
  ]
  // Upright faces between two heights, with a lid and a floor.
  const drum = (o: number, y0: number, y1: number) => {
    const p = ring(o)
    p.forEach(([x, z], i) => {
      const [X, Z] = p[(i + 1) % p.length]
      f.quad([X, y0, Z], [x, y0, z], [x, y1, z], [X, y1, Z])
    })
    for (let i = 1; i < p.length - 1; i++) {
      const [a, b, c] = [p[0], p[i], p[i + 1]]
      f.tri([a[0], y1, a[1]], [c[0], y1, c[1]], [b[0], y1, b[1]])
      f.tri([a[0], y0, a[1]], [b[0], y0, b[1]], [c[0], y0, c[1]])
    }
  }
  f.use('stone', trim)
  drum(0.06, 0, 0.32)
  f.use('plaster', wall)
  drum(0, 0.3, 3.05)
  f.use('stone', trim)
  drum(0.2, 3.02, 3.14)
  f.use('plaster', wall)
  drum(0.14, 3.14, 3.42)
  drum(-0.16, 3.42, 3.72)
  // A pay window and counter towards the turnstiles on each side.
  for (const e of both)
    f.at(e * w, 0, -0.32, e * -90, () => {
      f.use('wood', 0x5a4632)
      f.box(0, 1.08, 0.1, 1, 0.05, 0.28, 0.008)
      for (const x of both) f.box(x * 0.44, 1.12, 0.015, 0.06, 1.12, 0.05, 0.006)
      for (const y of [1.12, 1.62, 2.2]) f.box(0, y, 0.015, 0.9, 0.05, 0.045, 0.005)
      f.use('plaster', 0x23262a)
      f.box(0, 1.14, 0.004, 0.84, 1.08, 0.008)
    })
  f.use('wood', 0x5a4632)
  f.box(0, 0.05, back - 0.015, 0.82, 2.1, 0.05, 0.01)
}

export function porteAlbert() {
  const f = new Form(95)
  for (const x of albert.kiosks) f.at(x, 0, 0, 0, () => kiosk(f))
  for (const s of both) {
    const m = (albert.kiosks[s < 0 ? 0 : 2] + albert.kiosks[s < 0 ? 1 : 3]) / 2
    // Two turnstiles and a post close the way between a pair.
    for (const e of both) turnstile(f, m + e * 0.62, 0, 0, 0)
    f.use('wood', 0x8d8474)
    f.box(m, 0, 0, 0.12, 1.25, 0.12, 0.01)
  }
  // Plank leaves across the road.
  leaves(f, albert.kiosks[1] + 1.1, albert.kiosks[2] - 1.1)
  return f
}
