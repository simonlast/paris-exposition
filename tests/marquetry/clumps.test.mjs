import test from 'node:test'
import assert from 'node:assert/strict'
import { clumps, corners } from '../../src/marquetry/clumps.ts'

// A ball full of small leaves, as a crown is, some of them of a second part.
function ball(many = 20000) {
  let seed = 7
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const position = []
  const normal = []
  const colour = []
  const sky = []
  const index = []
  const part = []
  for (let t = 0; t < many; t++) {
    const out = [roll() - 0.5, roll() - 0.5, roll() - 0.5]
    const long = Math.hypot(...out)
    const mid = out.map((v) => (v / long) * Math.cbrt(roll()))
    const face = [roll() - 0.5, roll() - 0.5, roll() - 0.5]
    const n = face.map((v) => v / Math.hypot(...face))
    const side = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]
    const cross = (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ]
    const a = cross(n, side)
    const b = cross(n, a)
    part.push(t % 5 ? 0 : 1)
    for (let k = 0; k < 3; k++) {
      const [x, y] = [0.03 * Math.cos(2.0944 * k), 0.03 * Math.sin(2.0944 * k)]
      position.push(...mid.map((v, j) => v + x * a[j] + y * b[j]))
      normal.push(...n)
      colour.push(...(t % 5 ? [0.1, 0.3, 0.05] : [0.8, 0.3, 0.1]))
      sky.push(0.5)
      index.push(3 * t + k)
    }
  }
  return { position, normal, colour, sky, index, part }
}
const eye = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
]
// Share of a square round the ball that is covered.
function cover(triangles, dots = 300) {
  const full = new Uint8Array(dots * dots)
  for (const [a, b, c] of triangles) {
    const at = [a, b, c].map((p) => [((p[0] + 1.2) / 2.4) * dots, ((p[1] + 1.2) / 2.4) * dots])
    const area =
      (at[1][0] - at[0][0]) * (at[2][1] - at[0][1]) - (at[2][0] - at[0][0]) * (at[1][1] - at[0][1])
    const span = (k) => at.map((p) => p[k])
    for (let y = Math.floor(Math.min(...span(1))); y <= Math.max(...span(1)); y++)
      for (let x = Math.floor(Math.min(...span(0))); x <= Math.max(...span(0)); x++) {
        const [h, v] = [x + 0.5, y + 0.5]
        const s = ((at[1][0] - h) * (at[2][1] - v) - (at[2][0] - h) * (at[1][1] - v)) / area
        const t = ((at[2][0] - h) * (at[0][1] - v) - (at[0][0] - h) * (at[2][1] - v)) / area
        if (s >= 0 && t >= 0 && s + t <= 1) full[y * dots + x] = 1
      }
  }
  return full.reduce((n, v) => n + v, 0) / dots ** 2
}
const leaves = ball()
const steps = clumps(leaves, 0.05)

test('Every clump goes into one clump of the next step, down to one of each part', () => {
  for (const [i, step] of steps.entries()) {
    const next = steps[i + 1]
    if (!next) continue
    assert.ok(next.count <= step.count && next.error > step.error)
    const met = new Set(step.parent)
    assert.equal(met.size, next.count)
    for (const p of step.parent) assert.ok(p >= 0 && p < next.count)
  }
  assert.ok(steps.at(-1).count <= 2)
})
test('Clumps cover what their leaves cover to within a twentieth, while they are small', () => {
  const real = cover(
    Array.from({ length: leaves.index.length / 3 }, (_, t) =>
      [0, 1, 2].map((k) => leaves.position.slice(9 * t + 3 * k, 9 * t + 3 * k + 3)),
    ),
  )
  for (const step of steps.filter((s) => s.cell < 0.3)) {
    const now = cover(Array.from({ length: step.count }, (_, i) => corners(step, i, ...eye)))
    assert.ok(Math.abs(now / real - 1) < 1 / 20, `${step.count} clumps cover ${now} for ${real}`)
  }
})
test('Parts keep their own colours', () => {
  for (const step of steps)
    for (let i = 0; i < step.count; i++) {
      const red = step.colour[3 * i]
      assert.ok(Math.abs(red - 0.1) < 1e-3 || Math.abs(red - 0.8) < 1e-3)
    }
})
test('No direction shows the rows the cells stand in', () => {
  // A full ball looked at along the rows: their gaps must not line up.
  const step = steps.find((s) => s.cell > 0.12)
  const r = [0.7549, 0.4823, 0.4445]
  const u = [-0.6293, 0.7043, 0.3286]
  const d = [-0.1546, -0.5278, 0.8352]
  const flat = (p) => [r, u].map((v) => p[0] * v[0] + p[1] * v[1] + p[2] * v[2])
  const real = cover(
    Array.from({ length: leaves.index.length / 3 }, (_, t) =>
      [0, 1, 2].map((k) => flat(leaves.position.slice(9 * t + 3 * k, 9 * t + 3 * k + 3))),
    ),
  )
  const now = cover(Array.from({ length: step.count }, (_, i) => corners(step, i, r, u, d).map(flat)))
  assert.ok(now / real > 0.95, `clumps cover ${now} for ${real}`)
})
