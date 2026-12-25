import { Vector3 as Vector } from 'three'
import type { Form } from '../cours/form.ts'
import { facing } from './pantiles.ts'

// Capital of the porch of Algeria (A48006S): a drum cut in upright leaves with
// rounded tops, and on it a square block that rounds in to the drum, with a heart
// cut in outline on each face and a leaf that opens over each corner.
type Line = readonly (readonly [number, number])[]
const curve = (p: Line, n = 7) => {
  const out: [number, number][] = []
  for (let i = 0; i < p.length - 1; i++) {
    const at = (k: number) => p[Math.min(p.length - 1, Math.max(0, i + k))]
    for (let k = 0; k < n; k++) {
      const t = k / n
      out.push(
        [0, 1].map((c) => {
          const [a, b, d, e] = [at(-1)[c], at(0)[c], at(1)[c], at(2)[c]]
          return (
            0.5 *
            (2 * b +
              (d - a) * t +
              (2 * a - 5 * b + 4 * d - e) * t * t +
              (3 * b - a - 3 * d + e) * t ** 3)
          )
        }) as [number, number],
      )
    }
  }
  out.push([...p[p.length - 1]] as [number, number])
  return out
}
// Cut lines of half a face: u from its middle, v from the foot of the block, in
// halves and wholes of its size.
const cuts = [
  // Heart, its point at the top.
  curve([
    [0, 0.93],
    [0.16, 0.72],
    [0.36, 0.52],
    [0.43, 0.32],
    [0.3, 0.2],
    [0.13, 0.25],
    [0, 0.16],
  ]),
  // Small leaf inside it.
  curve([
    [0, 0.72],
    [0.09, 0.55],
    [0.12, 0.44],
    [0, 0.36],
  ]),
  curve([
    [0.12, 0.42],
    [0.22, 0.42],
    [0.27, 0.34],
  ]),
  // Leaf at the corner, one side of it on each face.
  curve([
    [0.99, 0.12],
    [0.72, 0.3],
    [0.62, 0.5],
    [0.72, 0.72],
    [0.58, 0.88],
    [0.5, 0.95],
  ]),
  curve([
    [0.99, 0.4],
    [0.84, 0.52],
    [0.86, 0.68],
    [0.78, 0.84],
    [0.84, 0.95],
  ]),
]
const near = (u: number, v: number, wide: number, high: number) => {
  let best = 1
  for (const line of cuts)
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]]
      const [dx, dy, px, py] = [
        (b[0] - a[0]) * wide,
        (b[1] - a[1]) * high,
        (u - a[0]) * wide,
        (v - a[1]) * high,
      ]
      const t = Math.min(1, Math.max(0, (px * dx + py * dy) / (dx * dx + dy * dy || 1)))
      best = Math.min(best, Math.hypot(px - t * dx, py - t * dy))
    }
  return best
}
const smooth = (a: number, b: number, t: number) => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return k * k * (3 - 2 * k)
}

export function capital(f: Form, x: number, z: number, foot: number, top: number) {
  const joint = foot + 0.135
  // A round skin whose radius depends on the angle and the height.
  const skin = (heights: number[], sides: number, radius: (a: number, y: number) => number) => {
    const r = heights.map((y) =>
      Array.from({ length: sides }, (_, i) => radius((i * 2 * Math.PI) / sides, y)),
    )
    const p = heights.map((y, j) =>
      r[j].map(
        (q, i) =>
          new Vector(
            x + q * Math.sin((i * 2 * Math.PI) / sides),
            y,
            z + q * Math.cos((i * 2 * Math.PI) / sides),
          ),
      ),
    )
    const n = p.map((ring, j) =>
      ring.map((_, i) => {
        const [a, b] = [ring[(i + 1) % sides], ring[(i + sides - 1) % sides]],
          [c, d] = [p[Math.min(p.length - 1, j + 1)][i], p[Math.max(0, j - 1)][i]]
        return a.clone().sub(b).cross(c.clone().sub(d)).normalize().negate()
      }),
    )
    // Whichever way it came out, it must look away from the middle.
    for (const [j, ring] of n.entries())
      for (const [i, v] of ring.entries())
        if (v.x * (p[j][i].x - x) + v.z * (p[j][i].z - z) < 0) v.negate()
    for (let j = 1; j < p.length; j++)
      for (let i = 0; i < sides; i++) {
        const k = (i + 1) % sides
        facing(f, [p[j - 1][i], p[j - 1][k], p[j][k]], [n[j - 1][i], n[j - 1][k], n[j][k]])
        facing(f, [p[j - 1][i], p[j][k], p[j][i]], [n[j - 1][i], n[j][k], n[j][i]])
      }
  }
  const steps = (a: number, b: number, n: number) =>
    Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)
  f.use('stone', 0xe6e1d4)
  // Twelve leaves on the drum. A groove runs between them, and their tops curl out.
  skin(steps(foot - 0.004, joint + 0.01, 12), 96, (a, y) => {
    const t = (y - foot) / (joint - foot),
      half = Math.PI / 12,
      u = (((a % (2 * half)) + 2 * half) % (2 * half)) / half - 1
    const hood = t - 0.72 - 0.2 * Math.sqrt(Math.max(0, 1 - u * u))
    const gap = Math.min(
      (1 - Math.abs(u)) * 0.03,
      Math.abs(hood) * 0.13,
      Math.abs(u) * 0.03 + (t > 0.6 ? 1 : 0.004),
    )
    const groove = 0.011 * (1 - smooth(0.002, 0.008, gap))
    // Round across, and rolled over at the tip.
    const curl = 0.034 * smooth(0.5, 0.88, t) * Math.sqrt(Math.max(0, 1 - 0.9 * u * u))
    return 0.148 + curl + 0.006 * (1 - u * u) - groove
  })
  // The block, round at the foot and square above.
  const size = 0.236,
    high = top - joint
  skin(
    [...steps(joint - 0.012, joint + 0.055, 7), ...steps(joint + 0.063, top - 0.002, 20)],
    176,
    (a, y) => {
      const t = (y - joint) / high
      const swell = Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, Math.max(0, t + 0.06) / 0.36)) ** 2))
      const [s, c] = [Math.sin(a), Math.cos(a)],
        power = 2.4 + 9 * smooth(0, 0.42, t)
      const square = (Math.abs(s) ** power + Math.abs(c) ** power) ** (-1 / power)
      const r = (0.163 + (size - 0.163) * swell) * square
      // Where on its face this lies.
      const [u, w] = [r * s, r * c].map(Math.abs)
      const across = Math.min(u, w) / (Math.max(u, w) || 1)
      return r - 0.013 * (1 - smooth(0.0035, 0.0105, near(across, t, size, high)))
    },
  )
}
