import assert from 'node:assert/strict'
import test from 'node:test'
import { round, way, within } from '../src/app/moved.ts'

const view = (more) => ({ x: 0, y: 1.62, z: 0, yaw: 0, pitch: 0, ...more })

test('where one goes and turns is foreseen, also through north', () => {
  const goes = way()
  for (const k of [0, 1, 2, 3]) goes.was(view({ x: 0.1 * k, yaw: (356 + 2 * k) % 360 }), 10 * k)
  const v = goes.ahead(25)
  assert.ok(Math.abs(v.x - 0.55) < 1e-9)
  assert.ok(Math.abs(round(7, v.yaw)) < 1e-9)
  // Whoever stands is foreseen to stand.
  for (let k = 4; k < 8; k++) goes.was(view({ x: 5 }), 10 * k)
  assert.equal(goes.ahead(25).x, 5)
})
test('a leap is no way that goes on', () => {
  const goes = way()
  goes.was(view(), 0)
  goes.was(view({ x: 300 }), 10)
  assert.equal(goes.ahead(25).x, 300)
})
test('between two pictures all can be shown, and beyond only a little', () => {
  const before = view({ yaw: 350, x: 1 }),
    kept = view({ yaw: 10, x: 2 })
  const near = (a, b, most = 1e-9) => assert.ok(Math.abs(a - b) <= most, `${a} is not ${b}`)
  const between = within(view({ yaw: 0, x: 1.5 }), kept, before)
  near(round(0, between.yaw), 0)
  near(between.x, 1.5)
  // With one picture alone, or past the newest, hardly any more than was drawn beyond the edges.
  near(within(view({ yaw: 20, x: 2 }), kept, before).yaw, 10 + (0.02 * 180) / Math.PI)
  near(within(view({ yaw: 0, x: 2 }), kept).yaw, 10 - (0.02 * 180) / Math.PI)
  near(within(view({ yaw: 10, x: 2.03 }), kept).x, 2.03)
  near(within(view({ yaw: 10, x: 2.6 }), kept).x, 2.0648)
  assert.equal(within(view({ x: 200 }), kept).x, 2)
})
