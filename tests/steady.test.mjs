import assert from 'node:assert/strict'
import { test } from 'node:test'
import { habit, needled, nursery, raisePlants } from '../src/plants/bedding.ts'
import { needles } from '../src/plants/sprigs.ts'

// Conifers up close, as they are drawn once their needles have grown.
const drawn = ({ kind, level }, g) => (needled.has(kind) && level.fine ? needles(g) : g)

// Every leaf that shows at a distance, by its root, with its area. This follows
// the vertex shader in bedding.ts.
function leaves(g, level, fall, distance) {
  const { position, seat } = g.attributes
  const left = (level.from / distance) ** fall
  const step = (t) => ((x) => x * x * (3 - 2 * x))(Math.min(1, Math.max(0, t)))
  const out = new Map()
  const at = (i) => [0, 1, 2].map((k) => position.array[3 * i + k])
  for (let i = 0; i < g.index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => g.index.array[i + k])
    const rank = seat.getW(a)
    if (rank <= 0) continue
    const size = Math.min(1, left) ** -0.46 * (1 - step((rank - 0.85 * left) / (0.15 * left)))
    if (size < 0.02) continue
    const [p, q, r] = [at(a), at(b), at(c)]
    const u = q.map((v, k) => v - p[k]),
      v = r.map((w, k) => w - p[k])
    const area =
      0.5 *
      size *
      size *
      Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])
    const root = seat.array.slice(4 * a, 4 * a + 3).join()
    out.set(root, (out.get(root) ?? 0) + area)
  }
  return out
}
const sum = (m) => [...m.values()].reduce((s, v) => s + v, 0)

test('A shrub or hedge shows the same leaves on both sides of every change of mesh', () => {
  const plants = raisePlants()
  const steady = nursery
    .map((n, i) => ({ ...n, g: drawn(n, plants[i]) }))
    .filter(({ kind }) => habit(kind))
  assert.ok(new Set(steady.map(({ kind }) => kind)).size >= 14)
  for (let i = 1; i < steady.length; i++) {
    const [near, far] = [steady[i - 1], steady[i]]
    if (near.kind !== far.kind || near.form !== far.form) continue
    const { fall } = habit(near.kind)
    const at = { ' · fine': near.level.until, '': near.level.until, ' · middle': 24, ' · distant': 50 }[
      near.level.name
    ]
    const a = leaves(near.g, near.level, fall, at),
      b = leaves(far.g, far.level, fall, at)
    const what = `${near.kind} at ${at} m`
    const other =
      [...a.keys()].filter((k) => !b.has(k)).length + [...b.keys()].filter((k) => !a.has(k)).length
    assert.ok(other <= 0.02 * b.size + 1, `${what}: ${other} of ${b.size} leaves differ`)
    assert.ok(Math.abs(sum(a) / sum(b) - 1) < 0.06, `${what}: cover ${(sum(a) / sum(b)).toFixed(3)}`)
  }
})

test('A lighter plant is a shorter run of the same leaves', () => {
  const plants = raisePlants()
  nursery.forEach(({ kind, level }, i) => {
    if (!habit(kind)) return
    const { index, attributes } = drawn({ kind, level }, plants[i])
    for (let k = 3; k < index.count; k += 3)
      assert.ok(attributes.seat.getW(index.array[k]) >= attributes.seat.getW(index.array[k - 3]), kind)
  })
})
