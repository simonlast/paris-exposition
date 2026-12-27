import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shopViews } from '../tools/shopViews.mjs'
import { walkable, walkingEye } from '../src/world/model.ts'
import { returnFlutes } from '../src/places/bridge/shops/jamb.ts'

test('Shop survey · all 72 openings have a separate walking view outside the glass', () => {
  const views = shopViews()
  assert.equal(new Set(Object.values(views)).size, 72)
  for (const quadrant of ['WN', 'WS', 'EN', 'ES']) {
    for (const face of ['Street', 'River', 'End']) {
      const n = face === 'End' ? 4 : 7
      for (let i = 1; i <= n; i++) {
        const key = quadrant + face + i
        const [, x, z, y, yaw] = views[key].split(',').map(Number)
        assert.equal(y, walkingEye)
        assert.ok(walkable(x, z), key)
        // One normal step forward and back. The glass should be well ahead.
        for (const step of [0.6, -0.6])
          assert.ok(
            walkable(
              x + step * Math.sin((yaw * Math.PI) / 180),
              z - step * Math.cos((yaw * Math.PI) / 180),
            ),
            key,
          )
      }
    }
  }
})
test('Shop survey · carved end returns reach the backing and mirror their handedness', () => {
  for (const sign of [-1, 1]) {
    const g = returnFlutes(sign)
    g.computeBoundingBox()
    assert.ok(g.boundingBox.min.z < -0.022 && g.boundingBox.max.z < 0.091)
    assert.ok(Math.abs(g.boundingBox.getSize(g.boundingBox.min.clone()).x - 0.72) < 1e-5)
    const n = g.attributes.normal
    for (let i = 0; i < n.count; i++) assert(n.getZ(i) > -1e-6)
  }
})
