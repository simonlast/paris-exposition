import { Vector3 as Vector } from 'three'
import type { Form, XYZ } from '../cours/form.ts'

// The jasmine that hangs over the shelves of Tunisia and Morocco (A45444S in
// June, A47100 in September). Long shoots leave the tubs behind the sill, run
// along the shelf, bend over its edge and hang in curtains of different length.
// Each carries side twigs, and each twig small leaves in pairs with one at its tip.
export interface Curtain {
  // Where the shoots rise, where they hang, and by how much that varies.
  from: number
  to: number
  spread: number
  shoots: number
  // Longest fall below the sill, in metres.
  drop: number
}
const greens = [0x6f7d47, 0x7f8c55, 0x5c6b3b, 0x93996a, 0x68763f, 0xa39c72]

function leaflet(f: Form, p: Vector, along: Vector, out: Vector, size: number) {
  f.use('leaf', greens[Math.floor(f.random() * greens.length)], f.vary(0.24))
  const side = new Vector().crossVectors(along, out).normalize(),
    up = new Vector().crossVectors(side, along).normalize()
  const at = (t: number, w: number, h: number): XYZ => [
    p.x + size * (along.x * t + side.x * w + up.x * h),
    p.y + size * (along.y * t + side.y * w + up.y * h),
    p.z + size * (along.z * t + side.z * w + up.z * h),
  ]
  // Pointed at both ends, folded along the middle, its tip bent down.
  const base = at(0, 0, 0),
    mid = at(0.5, 0, 0.02),
    tip = at(1, 0, -0.14)
  const n = out.clone().multiplyScalar(0.7).add(up).normalize()
  for (const e of [1, -1]) {
    const a = at(0.42, 0.23 * e, 0.07)
    const m = n
      .clone()
      .addScaledVector(side, -0.35 * e)
      .normalize()
    const face = (x: XYZ, y: XYZ, z: XYZ) =>
      e > 0 ? f.tri(x, z, y, [m, m, m]) : f.tri(x, y, z, [m, m, m])
    face(base, mid, a)
    face(mid, tip, a)
  }
}

// `sill` and `shelf` are heights, `wall` the face of the wall and `edge` how far the
// shelf stands out at a place along it.
export function creeper(
  f: Form,
  curtains: readonly Curtain[],
  sill: number,
  shelf: number,
  wall: number,
  edge: (x: number) => number,
) {
  const bell = () => (f.random() + f.random() + f.random()) / 1.5 - 1
  for (const { from, to, spread, shoots, drop } of curtains)
    for (let i = 0; i < shoots; i++) {
      const x0 = from + 0.55 * bell(),
        x1 = to + spread * bell(),
        out = edge(x1) + 0.05 + 0.16 * f.random(),
        fall =
          drop * (0.22 + 0.78 * f.random() ** 0.8) * (1 - 0.45 * Math.abs((x1 - to) / spread) ** 1.5),
        lift = 0.07 + 0.2 * f.random(),
        phase = 6.3 * f.random()
      const line: Vector[] = []
      const over = 7,
        down = Math.max(4, Math.round(fall / 0.09))
      // Along the shelf, a little above it.
      for (let k = 0; k <= over; k++) {
        const t = k / over
        line.push(
          new Vector(
            x0 + (x1 - x0) * t ** 0.85 + 0.03 * Math.sin(6 * t + phase),
            sill + (shelf - sill + 0.05) * t ** 1.6 + lift * Math.sin(Math.PI * Math.min(1, t * 1.08)),
            wall - 0.22 + (0.22 + out) * t ** 0.9,
          ),
        )
      }
      const sway = 0.22 * bell()
      for (let k = 1; k <= down; k++) {
        const t = k / down
        line.push(
          new Vector(
            x1 + sway * t + 0.035 * Math.sin(8 * t + phase),
            shelf + 0.05 - fall * t,
            Math.max(
              wall + 0.03,
              wall +
                out +
                0.07 * Math.sin(Math.PI * Math.min(1, 2.2 * t)) -
                0.12 * t +
                0.03 * Math.sin(9 * t + 2 * phase),
            ),
          ),
        )
      }
      f.use('leaf', 0x7b6a4b, f.vary(0.2))
      f.tube(
        line.map((p) => p.toArray() as XYZ),
        (t) => 0.0045 * (1.25 - t),
        4,
      )
      const last = line.length - 1
      const point = (s: number) => {
        const k = Math.min(last - 1, Math.floor(s))
        return line[k].clone().lerp(line[k + 1], s - k)
      }
      // Side twigs stand off all round, closer together where it hangs.
      const length = Math.hypot(x1 - x0, out) + fall
      const twigs = Math.round(length * 10)
      for (let j = 0; j < twigs; j++) {
        const s = last * (0.1 + 0.9 * f.random() ** 0.95) * 0.999,
          p = point(s)
        const hangs = s > over
        const turn = 6.3 * f.random(),
          long = (0.09 + 0.13 * f.random()) * (1 - 0.35 * (s / last))
        const way = new Vector(
          Math.cos(turn),
          hangs ? -0.55 - 0.5 * f.random() : 0.15 - 0.5 * f.random(),
          0.75 * Math.sin(turn) + 0.25,
        ).normalize()
        const end = p.clone().addScaledVector(way, long)
        end.y -= 0.03
        if (end.z < wall + 0.02 && s > over - 2) end.z = wall + 0.02
        f.use('leaf', 0x7b7350, f.vary(0.2))
        const half = p.clone().lerp(end, 0.5)
        half.y += 0.012
        f.tube(
          [p, half, end].map((v) => v.toArray() as XYZ),
          0.0016,
          3,
        )
        const outward = new Vector(0.35 * way.x + 0.3 * bell(), 0.45, 0.9).normalize()
        const pairs = 2 + Math.floor(2.4 * f.random())
        const across = new Vector().crossVectors(way, outward).normalize()
        for (let q = 1; q <= pairs; q++) {
          const at = p.clone().lerp(end, 0.25 + (0.62 * q) / pairs)
          for (const e of [-1, 1]) {
            const dir = way
              .clone()
              .multiplyScalar(0.55)
              .addScaledVector(across, e * 0.8)
            dir.y -= 0.22 * f.random()
            leaflet(f, at, dir.normalize(), outward, 0.044 * f.vary(0.3))
          }
        }
        leaflet(f, end, way, outward, 0.055 * f.vary(0.25))
      }
    }
}
