import assert from 'node:assert/strict'
import test from 'node:test'
import { along, squares, viewsAlong, wayThrough } from '../tools/proof/roam.mjs'
import { walkable } from '../src/world/model.ts'

test('Walk through the fair · stays on open ground and passes every quarter', () => {
  const way = wayThrough()
  assert.ok(way.every(([x, z]) => walkable(x, z)))
  for (let k = 1; k < way.length; k++)
    assert.ok(Math.hypot(way[k][0] - way[k - 1][0], way[k][1] - way[k - 1][1]) <= 2)
  // The bridge, Moser's garden, the esplanade and the west end of the Cours.
  for (const [x, z] of [
    [0, 0],
    [183.6, -182.9],
    [0, 300],
    [-600, -20],
  ])
    assert.ok(
      way.some(([a, b]) => Math.hypot(a - x, b - z) < 32),
      `nowhere near ${x}, ${z}`,
    )
  const { length } = along(way)
  assert.ok(length < 15000, `${length} m`)
  // Whoever looks round while walking doesn't jerk.
  const views = viewsAlong(way.slice(0, 400), 1)
  for (let k = 1; k < views.length; k++) assert.ok(Math.abs(views[k].yaw - views[k - 1].yaw) < 46)
})

test('Walk through the fair · names the slowest square first, with a usual frame of it', () => {
  const at = (x, ms) => ({ x, z: 0, yaw: 0, ms, own: 1, triangles: 1 })
  const [slow, fast] = squares([at(1, 10), at(2, 12), at(3, 11), at(50, 40), at(51, 44), at(52, 300)])
  assert.equal(slow.middle, 44)
  assert.equal(slow.long, 1)
  assert.equal(fast.middle, 11)
})
