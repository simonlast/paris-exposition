import assert from 'node:assert/strict'
import test from 'node:test'
import { boats } from '../src/places/quays/boats/decks.ts'
import { standHeight, walkable } from '../src/world/model.ts'

const site = (b, u, v) => [b.x + u * b.cos - v * b.sin, b.z + u * b.sin + v * b.cos]

test('every piece of deck is reached on foot from the low quay', () => {
  for (const [i, b] of boats.entries()) {
    const ramps = b.pieces.filter((p) => p[5] !== undefined)
    const seen = new Set()
    const open = []
    const step = 0.1
    const key = (m, n) => m + ',' + n
    // Start two metres inland of each gangway.
    for (const [x0, x1, z0] of ramps)
      open.push([Math.round((x0 + x1) / 2 / step), Math.round((z0 - 0.8) / step)])
    for (const [m, n] of open) {
      const [x, z] = site(b, m * step, n * step)
      assert.ok(walkable(x, z), 'Boat ' + i + ' has no quay before its gangway')
      assert.ok(Math.abs(standHeight(x, z) + 5.62) < 0.05, 'Quay level ' + standHeight(x, z))
      seen.add(key(m, n))
    }
    while (open.length) {
      const [m, n] = open.pop()
      const here = standHeight(...site(b, m * step, n * step))
      for (const [p, q] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const next = [m + p, n + q]
        if (seen.has(key(...next)) || next[1] * step < -12) continue
        const [x, z] = site(b, next[0] * step, next[1] * step)
        if (!walkable(x, z) || Math.abs(standHeight(x, z) - here) > 0.35) continue
        seen.add(key(...next))
        open.push(next)
      }
    }
    for (const [x0, x1, z0, z1] of b.pieces) {
      const at = key(Math.round((x0 + x1) / 2 / step), Math.round((z0 + z1) / 2 / step))
      assert.ok(seen.has(at), 'Boat ' + i + ' piece ' + [x0, x1, z0, z1])
    }
  }
})

test('the river beside the boats stays closed', () => {
  for (const b of boats)
    for (const v of [-4.6, 4.6])
      assert.equal(walkable(...site(b, -9.3, v)) && standHeight(...site(b, -9.3, v)) < -6, false)
})
