import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { comparisonViews } from '../src/archive/matches.ts'
import { register } from '../src/archive/postcard/register.ts'

// Where a point of the world falls, in pixels from the upper left.
function pixel(point, { fov, rise, roll }, m, w, h) {
  const camera = new T.PerspectiveCamera(fov, w / h, 0.1, 1000)
  camera.projectionMatrix.elements[9] = rise
  const rad = Math.PI / 180
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, roll * rad, 'YXZ')
  camera.updateMatrixWorld()
  const p = point.clone().project(camera)
  return [((p.x + 1) / 2) * w, ((1 - p.y) / 2) * h]
}

test('The fair behind a postcard lies exactly under its photograph', () => {
  const room = { w: 1440, h: 900 },
    top = 60,
    high = 700
  for (const m of comparisonViews) {
    const wide = high * m.aspect
    const own = { fov: m.fov, rise: m.shift * 2, roll: m.roll ?? 0 }
    const walk = register(m, top, high, room.h)
    const towards = new T.Vector3(0.1, 0.2, -1).applyEuler(
      new T.Euler((m.pitch * Math.PI) / 180, (-m.yaw * Math.PI) / 180, 0, 'YXZ'),
    )
    const [x, y] = pixel(towards, own, m, wide, high)
    const [left, down] = pixel(towards, walk, m, room.w, room.h)
    assert.ok(Math.abs(left - (room.w - wide) / 2 - x) < 0.01, m.id)
    assert.ok(Math.abs(down - top - y) < 0.01, m.id)
  }
})
