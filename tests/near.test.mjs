import assert from 'node:assert/strict'
import test from 'node:test'
import { nearFrom } from '../src/app/near.ts'

test('The near side of the view keeps its place while one rises, but for a few steps', () => {
  const seen = new Set()
  for (let y = 1.6; y < 120; y += 0.1) {
    const near = nearFrom(y),
      whole = Math.max(0.12, y * 0.01, (y - 50) * 0.1)
    assert.ok(near <= whole * 1.0001 && near > whole / 1.27, `at ${y} m`)
    seen.add(near)
  }
  assert.equal(nearFrom(1.6), 0.12)
  assert.ok(seen.size < 20, `${seen.size} lenses`)
})
