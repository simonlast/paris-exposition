import type { Form, XYZ } from './form.ts'

// Dark brecciated marble, painted on a fine mesh, so it needs no texture and no
// material of its own. Brown-grey fragments lie in a darker ground, crossed by
// a few pale veins (the block under Rhythm, A45678S).
function hash(x: number, y: number, z: number) {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return n - Math.floor(n)
}
function noise(x: number, y: number, z: number) {
  const [i, j, k] = [x, y, z].map(Math.floor)
  const ease = (t: number) => t * t * (3 - 2 * t)
  const [u, v, w] = [ease(x - i), ease(y - j), ease(z - k)]
  let sum = 0
  for (let c = 0; c < 8; c++) {
    const [a, b, d] = [c & 1, (c >> 1) & 1, c >> 2]
    sum += hash(i + a, j + b, k + d) * (a ? u : 1 - u) * (b ? v : 1 - v) * (d ? w : 1 - w)
  }
  return sum
}
// Nearest fragment: its own tone and how close its edge is.
function fragment(x: number, y: number, z: number) {
  const [i, j, k] = [x, y, z].map(Math.floor)
  let first = 9,
    second = 9,
    tone = 0
  for (let a = -1; a < 2; a++)
    for (let b = -1; b < 2; b++)
      for (let c = -1; c < 2; c++) {
        const [p, q, r] = [i + a, j + b, k + c]
        const d = Math.hypot(
          p + hash(p, q, r) - x,
          q + hash(q, r, p + 7) - y,
          r + hash(r, p, q + 13) - z,
        )
        if (d < first) [second, first, tone] = [first, d, hash(p + 3, q, r)]
        else if (d < second) second = d
      }
  return { tone, edge: second - first }
}
const mix = (a: XYZ, b: XYZ, t: number) =>
  [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as unknown as XYZ
export function marble([x, y, z]: XYZ): XYZ {
  const bend = noise(x * 5, y * 5, z * 5) * 0.12
  const { tone, edge } = fragment((x + bend) * 15, (y - bend) * 15, (z + bend) * 15)
  let c = mix([0.078, 0.058, 0.048], [0.155, 0.12, 0.1], tone ** 2)
  c = mix([0.055, 0.042, 0.036], c, Math.min(1, edge * 7))
  c = mix(c, [0.22, 0.19, 0.17], 0.35 * Math.max(0, noise(x * 40, y * 40, z * 40) - 0.6) * 2.5)
  const run = Math.abs(noise(x * 2.6 + 4, y * 1.5, z * 2.6) - 0.5)
  const vein = Math.max(0, 1 - run / 0.008) * Math.max(0, noise(x * 4, y * 4 + 9, z * 4) * 2 - 0.95)
  return mix(c, [0.62, 0.57, 0.51], Math.min(0.9, vein * 1.6))
}

// A flat four-sided face, corners anticlockwise from outside, on a mesh of `step`.
export function marbleFace(f: Form, a: XYZ, b: XYZ, c: XYZ, d: XYZ, step = 0.018) {
  const size = (p: XYZ, q: XYZ) => Math.hypot(...p.map((v, i) => v - q[i]))
  const n = Math.max(1, Math.round(Math.max(size(a, b), size(d, c)) / step)),
    m = Math.max(1, Math.round(Math.max(size(a, d), size(b, c)) / step))
  const at = (i: number, j: number) => mix(mix(a, b, i / n), mix(d, c, i / n), j / m)
  const grid = Array.from({ length: m + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => at(i, j)))
  const tone = grid.map((row) => row.map(marble))
  f.use('stone', 0xffffff)
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const [p, q, r, s] = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]]
      const [P, Q, R, S] = [tone[j][i], tone[j][i + 1], tone[j + 1][i + 1], tone[j + 1][i]]
      f.tri(p, q, r, undefined, undefined, [P, Q, R])
      f.tri(p, r, s, undefined, undefined, [P, R, S])
    }
}
