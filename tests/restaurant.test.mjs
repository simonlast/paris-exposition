import test from 'node:test'
import assert from 'node:assert/strict'
import { villageRestaurant } from '../src/places/albert/restaurant.ts'
import { restaurant, restaurantHit } from '../src/places/albert/restaurantPlan.ts'
import { bankHeight, bankHit } from '../src/places/albert/quayPlan.ts'
import { levels } from '../src/places/albert/quayLevels.ts'
import { toSite } from '../src/places/albert/plan.ts'

const at = (u, v) => toSite('IX', u, v)
const stopped = (u, v) => restaurantHit(...at(u, v), 0.35) || bankHit(...at(u, v), 0.35)

test('Village restaurant · the quay runs through below it', () => {
  for (let u = 24; u < 62; u += 0.25) {
    assert.ok(!stopped(u, 39.5), `blocked at ${u}`)
    assert.equal(bankHeight(...at(u, 39.5)), levels.quay)
  }
  assert.ok(stopped(restaurant.piers[2], 43.8))
  assert.ok(stopped(45, 33))
})
test('Village restaurant · steps from the avenue end before a closed door', () => {
  let last = 0
  for (let v = 24; v < 27.3; v += 0.05) {
    assert.ok(!stopped(45.2, v), `blocked at ${v}`)
    const y = bankHeight(...at(45.2, v)) ?? 0
    assert.ok(last - y < 0.12 && y <= last + 1e-9, `step of ${last - y} at ${v}`)
    last = y
  }
  assert.ok(Math.abs(last - levels.strip) < 0.2)
  assert.ok(stopped(45.2, 27.9))
})
test('Village restaurant · no broken point', () => {
  for (const [name, part] of villageRestaurant().parts)
    for (let i = 0; i < part.count * 3; i++)
      assert.ok(Number.isFinite(part.p[i]) && Number.isFinite(part.n[i]), name)
})
