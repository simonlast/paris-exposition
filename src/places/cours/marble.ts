import type { Form, XYZ } from './form.ts'

// Dark brecciated marble, painted on a fine mesh, so it needs no texture and no
// material of its own. Brown-grey fragments lie in a darker ground, crossed by
// one pale vein (the block under Rhythm, A45678S).
function hash(x: number, y: number, z: number) {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return n - Math.floor(n)
}
export function noise(x: number, y: number, z: number) {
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
// One pale vein climbs the block, jagged, with side branches that fade out.
function vein(x: number, y: number, z: number) {
  const jag = (h: number, k: number) => (noise(h, 3.7 * k, 1.3) - 0.5) * 2
  const path = -0.27 + 0.05 * jag(y * 7, 1) + 0.022 * jag(y * 26, 2) + 0.05 * (y - 0.5)
  const own = Math.abs(x - path) / (0.0035 + 0.007 * noise(y * 14, 5, 2))
  let line = Math.max(0, 1 - own)
  for (const [from, slope] of [
    [0.42, 0.9],
    [0.66, -0.7],
    [0.55, 1.6],
  ]) {
    const run = Math.abs(x - path),
      off = Math.abs(y - from - slope * run - 0.02 * jag(x * 30, from))
    line = Math.max(line, Math.max(0, 1 - off / 0.003) * Math.max(0, 1 - run / 0.11))
  }
  return z > 0 ? line : 0
}
export function marble([x, y, z]: XYZ): XYZ {
  const bend = noise(x * 9, y * 9, z * 9) * 0.07
  const { tone, edge } = fragment((x + bend) * 34, (y - bend) * 34, (z + bend) * 34)
  let c = mix([0.052, 0.036, 0.029], [0.135, 0.099, 0.077], tone ** 1.6)
  c = mix([0.04, 0.028, 0.023], c, Math.min(1, edge * 5))
  // Fine pale specks, then a few shells as large as a thumb.
  const speck = fragment(x * 62 + 5, y * 62, z * 62)
  if (speck.tone > 0.965) c = mix(c, [0.24, 0.2, 0.16], Math.min(1, speck.edge * 3))
  const shell = fragment(x * 11 + 2.3, y * 11, z * 11 + 7)
  if (shell.tone > 0.9) c = mix(c, [0.27, 0.23, 0.195], ease(0.25, 0.4, shell.edge) * 0.85)
  return mix(c, [0.52, 0.46, 0.38], 0.9 * Math.max(0, Math.min(1, 1.6 * vein(x, y, z))))
}
const ease = (a: number, b: number, t: number) => Math.min(1, Math.max(0, (t - a) / (b - a)))

// A flat four-sided face, corners anticlockwise from outside, on a mesh of `step`.
export function marbleFace(f: Form, a: XYZ, b: XYZ, c: XYZ, d: XYZ, step = 0.011) {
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
