import assert from 'node:assert/strict'
import test from 'node:test'
import { beyond, edge, gates, inFair, outline, sections } from '../src/world/fair.ts'
import { fenceRuns, runs } from '../src/places/gates/fencePlan.ts'

test('The outline is one simple ring', () => {
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  const n = outline.length
  for (let i = 0; i < n; i++)
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue
      const [a, b, c, d] = [outline[i], outline[i + 1], outline[j], outline[(j + 1) % n]]
      const meet =
        cross(a, b, c) > 0 !== cross(a, b, d) > 0 && cross(c, d, a) > 0 !== cross(c, d, b) > 0
      assert.ok(!meet, `sides ${i} and ${j} cross`)
    }
})
test('Every gate and every length of fence lies on or near the outline', () => {
  for (const g of gates) assert.ok(inFair(g.x, g.z) || edge(g.x, g.z).away < 8, g.name)
  for (const s of sections)
    for (const [x, z] of s.line) assert.ok(beyond(x, z) < 8, `${s.name} at ${x}, ${z}`)
})
test('The fence that is built follows the shared outline', () => {
  for (const k of fenceRuns)
    for (const [x, z] of runs[k]) assert.ok(beyond(x, z) < 2.5, `${k} at ${x}, ${z}`)
})
