import { Color, Vector3 } from 'three'
import type { Form, XYZ } from '../cours/form.ts'
import { noise } from '../cours/marble.ts'

// Rough stones for the corners and feet of the regional houses.
const limestone = [0xd6cebd, 0xcdc4b1, 0xdcd5c5, 0xc7beab, 0xd1c8b6]
// Crowds the points of a line towards its two ends.
const ease = (t: number) => Math.sin((t * Math.PI) / 2) * 0.75 + t * 0.25
// Light and dark on old stone, by the hand and by the thumb, each about nought.
export const grain = (x: number, y: number, seed: number) => [
  noise(x * 6 + seed, y * 7, seed) - 0.5,
  0.6 * noise(x * 19, y * 23 + seed, seed) + 0.4 * noise(x * 31 + seed, y * 27, seed) - 0.5,
]
// A stone left rough from the hammer: a few broad facets, blunt at the edges, with no
// two alike. The front lies on z = 0 of the current frame and bulges out of it. `mottle` paints
// the grain of an old block on it, light and dark by the thumb and by the hand, on a finer net.
// `dressed` cuts it flat with straight edges, as a mason squares granite, yet worn.
export function rubble(
  f: Form,
  x: number,
  y: number,
  w: number,
  h: number,
  out = 0.018,
  back = 0.12,
  colours = limestone,
  mottle = 0,
  dressed = false,
) {
  const cell = mottle ? 0.035 : 0.075
  const nx = Math.max(dressed ? 4 : 3, Math.round(w / cell)),
    ny = Math.max(dressed ? 4 : 3, Math.round(h / cell))
  // Across the stone from -1 to 1. A dressed one keeps its first and last strip narrow, for a sharp edge.
  const arris = 0.014
  const across = (i: number, n: number, long: number) => {
    if (!dressed) return ease((i / n) * 2 - 1)
    if (i === 0 || i === n) return i ? 1 : -1
    return (1 - (2 * arris) / long) * (((i - 1) / (n - 2)) * 2 - 1)
  }
  const [a, b, c] = [f.random() * 9, f.random() * 9, f.random() * 9]
  const round = (0.012 + 0.02 * f.random()) * (dressed ? 0.4 : 1)
  const [wave, bulge] = dressed ? [0.0045, 0.26] : [0.007, 0.42]
  const at = (i: number, j: number): XYZ => {
    const [s, t] = [across(i, nx, w), across(j, ny, h)]
    // Corners drawn in, so that the outline is no rectangle.
    const px = (w / 2) * s * (1 - round * t * t) + wave * Math.sin(a + 7 * t),
      py = (h / 2) * t * (1 - round * s * s) + wave * Math.sin(b + 7 * s)
    const edge = Math.min(
      1,
      Math.min(w * (1 - Math.abs(s)), h * (1 - Math.abs(t))) / (dressed ? 2 * arris : 0.028),
    )
    const swell = Math.sqrt(Math.max(0, 1 - (1 - edge) ** 2))
    const chip =
      0.3 * Math.sin(a + 8 * px + 5 * py) +
      0.24 * Math.sin(b - 13 * px + 17 * py) +
      0.16 * Math.sin(c + 31 * px - 23 * py)
    return [x + px, y + h / 2 + py, out * swell * (0.8 + bulge * chip)]
  }
  const normal = (i: number, j: number) => {
    const [l, r, d, u] = [
      at(Math.max(0, i - 1), j),
      at(Math.min(nx, i + 1), j),
      at(i, Math.max(0, j - 1)),
      at(i, Math.min(ny, j + 1)),
    ]
    return new Vector3(r[0] - l[0], r[1] - l[1], r[2] - l[2])
      .cross(new Vector3(u[0] - d[0], u[1] - d[1], u[2] - d[2]))
      .normalize()
  }
  const [colour, light] = [colours[Math.floor(f.random() * colours.length)], f.vary(0.06)]
  f.use('stone', colour, light)
  const paint = new Color(colour).multiplyScalar(light)
  const tone = ([px, py, pz]: XYZ): XYZ => {
    const [hand, thumb] = grain(px, py, a + b + c)
    // Dirt stays where the face falls back to the joint.
    const rim = 1 - Math.min(1, pz / (0.7 * out))
    const k = Math.max(0.3, 1 + mottle * (0.6 * hand + 1.1 * thumb - 0.4 * rim))
    return [paint.r * k, paint.g * k, paint.b * k]
  }
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const [p, q, r, s] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
      const [np, nq, nr, ns] = [normal(i, j), normal(i + 1, j), normal(i + 1, j + 1), normal(i, j + 1)]
      if (mottle) {
        const [tp, tq, tr, ts] = [p, q, r, s].map(tone)
        f.tri(p, q, r, [np, nq, nr], undefined, [tp, tq, tr])
        f.tri(p, r, s, [np, nr, ns], undefined, [tp, tr, ts])
      } else {
        f.tri(p, q, r, [np, nq, nr])
        f.tri(p, r, s, [np, nr, ns])
      }
    }
  // Sides back into the wall.
  const ring: XYZ[] = []
  for (let i = 0; i < nx; i++) ring.push(at(i, 0))
  for (let j = 0; j < ny; j++) ring.push(at(nx, j))
  for (let i = nx; i > 0; i--) ring.push(at(i, ny))
  for (let j = ny; j > 0; j--) ring.push(at(0, j))
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length]
    f.quad([p[0], p[1], -back], [q[0], q[1], -back], q, p)
  })
}
// A smooth wall whose colour changes from place to place: rain runs, damp and patches. The
// front lies on z of the current frame. `tone` gives the share of light left at a point.
export function weathered(
  f: Form,
  [l, b, r, t]: readonly number[],
  z: number,
  colour: number,
  holes: readonly (readonly number[])[],
  tone: (x: number, y: number) => number,
  cell = 0.16,
) {
  const lines = (from: number, to: number, stops: number[]) => {
    const all = [from, ...stops.filter((s) => s > from && s < to), to].sort((p, q) => p - q)
    return all.slice(1).flatMap((q, i) => {
      const p = all[i],
        n = Math.max(1, Math.round((q - p) / cell))
      return Array.from({ length: n }, (_, k) => p + ((q - p) * (k + 1)) / n)
    })
  }
  const xs = [
      l,
      ...lines(
        l,
        r,
        holes.flatMap((h) => [h[0], h[2]]),
      ),
    ],
    ys = [
      b,
      ...lines(
        b,
        t,
        holes.flatMap((h) => [h[1], h[3]]),
      ),
    ]
  const base = new Color(colour)
  const shade = xs.map((x) =>
    ys.map((y): XYZ => {
      const k = tone(x, y)
      // Dirt takes a little more of the blue than of the red.
      return [base.r * k ** 0.92, base.g * k, base.b * k ** 1.1]
    }),
  )
  for (let i = 1; i < xs.length; i++)
    for (let j = 1; j < ys.length; j++) {
      const [x, y] = [(xs[i] + xs[i - 1]) / 2, (ys[j] + ys[j - 1]) / 2]
      if (holes.some((h) => x > h[0] && x < h[2] && y > h[1] && y < h[3])) continue
      const at = (p: number, q: number): XYZ => [xs[p], ys[q], z]
      const c = [
        [i - 1, j - 1],
        [i, j - 1],
        [i, j],
        [i - 1, j],
      ] as const
      for (const [p, q, s] of [
        [0, 1, 2],
        [0, 2, 3],
      ])
        f.tri(
          at(...c[p]),
          at(...c[q]),
          at(...c[s]),
          undefined,
          undefined,
          [p, q, s].map((n) => shade[c[n][0]][c[n][1]]),
        )
    }
}
