import { test } from 'node:test'
import assert from 'node:assert/strict'
import { reconstruct } from '../tools/reconstruct.mjs'
import { projectPoint } from '../src/archive/scoring/camera.ts'
import bronze from '../research/measurements/ronde.json' with { type: 'json' }
import gilding from '../research/measurements/renommee.json' with { type: 'json' }

test('Two cameras recover metric depth. Check cameras cannot affect the solution', () => {
  const point = [0.26, 1.41, 6.75]
  const cameras = [-1, 1, 2].map((x, i) => {
    const matrix = [
      [600, 0, 400, -600 * x],
      [0, 600, 310, 0],
      [0, 0, 1, 0],
    ]
    return { id: String(i), fit: i < 2, matrix, marks: { joint: projectPoint(matrix, point) } }
  })
  cameras[2].marks.joint[0] += 98
  const { joint } = reconstruct({ cameras })
  assert.ok(Math.hypot(...point.map((x, i) => x - joint.point[i])) < 1e-9)
  assert.ok(Math.abs(joint.errors[2].pixels - 98) < 1e-9)
  assert.ok(joint.sensitivity > 0)
  cameras[1].matrix = cameras[0].matrix
  cameras[1].marks = cameras[0].marks
  assert.throws(() => reconstruct({ cameras }), /parallax/)
  assert.throws(() => projectPoint(cameras[0].matrix, [0, 0, -1]), /behind-camera/)
})
test('Use real photographs of both southwest groups and preserve weak evidence', () => {
  const all = reconstruct(bronze)
  assert.equal(Object.keys(all).length, 35)
  assert.equal(bronze.guides.length, 24)
  for (const id of bronze.guides) assert.ok(all[id].errors[2].pixels < 4.5)
  assert.ok(all['trim.crab_pincer'].errors[2].pixels > 6)
  const horse = reconstruct(gilding)
  assert.equal(Object.keys(horse).length, 25)
  for (const v of Object.values(horse)) assert.ok(v.errors.length >= 3 && v.sensitivity > 0)
})
