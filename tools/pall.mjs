// The stone pall of the tomb with a canopy in the village graveyard (A45615S), laid by gravity
// over its four posts instead of modelled by hand.
//
//   node tools/pall.mjs   writes src/places/albert/pall.json: the grid and its points in millimetres
//
// The sheet is cut as in the plate: short between the posts, long at the corners. Posts,
// height and drop are measured there (research/atlas/cimetiere.md).
import { writeFileSync } from 'node:fs'
const [nu, nv] = [61, 73]
const [a, b] = [0.62, 0.79] // middle of the frame to the outside of a post, across and along
const post = 0.115
const head = 2.38
const at = (i, j) => (j * nu + i) * 3
const flat = new Float64Array(nu * nv * 3)
for (let j = 0; j < nv; j++)
  for (let i = 0; i < nu; i++) {
    const u = (i / (nu - 1)) * 2 - 1,
      v = (j / (nv - 1)) * 2 - 1
    // Beyond the frame the sheet hangs. Its edge swings out at the corners.
    const inner = 0.62
    const out = (t) => Math.max(0, (Math.abs(t) - inner) / (1 - inner))
    const corner = Math.min(1, Math.max(0, (Math.min(Math.abs(u), Math.abs(v)) - 0.42) / 0.58))
    const drop = 0.24 + 0.7 * corner ** 0.8
    const x = Math.sign(u) * (Math.min(1, Math.abs(u) / inner) * a + out(u) * drop)
    const z = Math.sign(v) * (Math.min(1, Math.abs(v) / inner) * b + out(v) * drop)
    flat.set([x, head + 0.16, z], at(i, j))
  }
const p = flat.slice(),
  q = flat.slice()
const links = []
const link = (m, n, stiff) => {
  links.push([m, n, Math.hypot(flat[m] - flat[n], flat[m + 2] - flat[n + 2]), stiff])
}
for (let j = 0; j < nv; j++)
  for (let i = 0; i < nu; i++) {
    if (i + 1 < nu) link(at(i, j), at(i + 1, j), 1)
    if (j + 1 < nv) link(at(i, j), at(i, j + 1), 1)
    if (i + 1 < nu && j + 1 < nv) {
      link(at(i, j), at(i + 1, j + 1), 0.1)
      link(at(i + 1, j), at(i, j + 1), 0.1)
    }
    // Thick cloth: it bends in broad folds.
    if (i + 3 < nu) link(at(i, j), at(i + 3, j), 0.02)
    if (j + 3 < nv) link(at(i, j), at(i, j + 3), 0.02)
  }
const posts = [-1, 1].flatMap((s) => [-1, 1].map((t) => [s * (a - post), t * (b - post)]))
// The sheet is held where it lies on the heads of the posts.
const held = []
for (let k = 0; k < p.length; k += 3)
  if (posts.some(([x, z]) => Math.hypot(p[k] - x, p[k + 2] - z) < 0.06)) held.push(k)
const hold = () => {
  for (const k of held) {
    p[k] = q[k] = flat[k]
    p[k + 1] = q[k + 1] = head + post + 0.012
    p[k + 2] = q[k + 2] = flat[k + 2]
  }
}
for (let step = 0; step < 1300; step++) {
  const calm = step > 900 ? 0.9 : 0.985
  for (let k = 0; k < p.length; k += 3)
    for (let c = 0; c < 3; c++) {
      const now = p[k + c]
      p[k + c] += (now - q[k + c]) * calm - (c === 1 ? 0.00016 : 0)
      q[k + c] = now
    }
  for (let round = 0; round < 14; round++) {
    for (const [m, n, rest, stiff] of links) {
      const dx = p[n] - p[m],
        dy = p[n + 1] - p[m + 1],
        dz = p[n + 2] - p[m + 2]
      const l = Math.hypot(dx, dy, dz) || 1e-9
      const e = (stiff * 0.5 * (l - rest)) / l
      p[m] += dx * e
      p[m + 1] += dy * e
      p[m + 2] += dz * e
      p[n] -= dx * e
      p[n + 1] -= dy * e
      p[n + 2] -= dz * e
    }
    hold()
    for (let k = 0; k < p.length; k += 3)
      for (const [x, z] of posts) {
        // A round post with a domed head.
        const y = Math.min(p[k + 1], head)
        const [dx, dy, dz] = [p[k] - x, p[k + 1] - y, p[k + 2] - z]
        const l = Math.hypot(dx, dy, dz)
        if (l < post + 0.012) {
          const out = (post + 0.012) / (l || 1e-9)
          p[k] = x + dx * out
          p[k + 1] = y + dy * out
          p[k + 2] = z + dz * out
          q[k] += (p[k] - q[k]) * 0.6
          q[k + 1] += (p[k + 1] - q[k + 1]) * 0.6
          q[k + 2] += (p[k + 2] - q[k + 2]) * 0.6
        }
      }
  }
}
let low = 9,
  high = 0
for (let k = 1; k < p.length; k += 3) {
  low = Math.min(low, p[k])
  high = Math.max(high, p[k])
}
console.log(
  'from',
  low.toFixed(2),
  'to',
  high.toFixed(2),
  'middle',
  p[at(30, 36) + 1].toFixed(2),
  'edge',
  p[at(0, 36) + 1].toFixed(2),
  p[at(30, 0) + 1].toFixed(2),
)
writeFileSync(
  new URL('../src/places/albert/pall.json', import.meta.url),
  JSON.stringify({ across: nu, along: nv, points: Array.from(p, (v) => Math.round(v * 1000)) }),
)
