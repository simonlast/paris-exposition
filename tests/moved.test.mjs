import assert from 'node:assert/strict'
import test from 'node:test'
import { round, way, within } from '../src/app/moved.ts'

const view = (more) => ({ x: 0, y: 1.62, z: 0, yaw: 0, pitch: 0, ...more })

test('where one goes and turns is foreseen, also through north', () => {
  const goes = way()
  for (const k of [0, 1, 2, 3]) goes.was(view({ x: 0.1 * k, yaw: (356 + 2 * k) % 360 }))
  const v = goes.ahead(2.5)
  assert.ok(Math.abs(v.x - 0.55) < 1e-9)
  assert.ok(Math.abs(round(7, v.yaw)) < 1e-9)
  // Whoever stands is foreseen to stand.
  for (let k = 0; k < 4; k++) goes.was(view({ x: 5 }))
  assert.equal(goes.ahead(2.5).x, 5)
})
test('a leap is no way that goes on', () => {
  const goes = way()
  goes.was(view())
  goes.was(view({ x: 300 }))
  assert.equal(goes.ahead(2.5).x, 300)
})
test('a picture follows the eye only as far as something was drawn', () => {
  const kept = view({ yaw: 359 })
  assert.equal(within(view({ yaw: 1, x: 0.2 }), kept).yaw, 361)
  assert.equal(within(view({ yaw: 30 }), kept).yaw, 363)
  assert.equal(within(view({ x: 0.2 }), kept).x, 0.2)
  assert.equal(within(view({ x: 200 }), kept).x, 0)
})
