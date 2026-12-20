import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { matches } from '../src/matches.ts'
import { reflectCamera, waterLevel, mirrorScale } from '../src/renderer/riverCamera.ts'
import { rad } from '../src/model.ts'

test('Seine · shifted plates and walking cameras meet their reflections at the waterline', () => {
  for (const m of [
    ...matches.filter((m) => ['751', 'A73764X'].includes(m.id)),
    { x: -125, z: 10, eye: 7, yaw: 92, pitch: -8, fov: 55, aspect: 1.6, shift: 0 },
    { x: 18, z: 0, eye: 2, yaw: 91, pitch: -36, fov: 70, aspect: 0.5, shift: 0 },
  ]) {
    const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
    camera.position.set(m.x, m.eye, m.z)
    camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
    camera.projectionMatrix.elements[9] = 2 * m.shift
    camera.updateMatrixWorld()
    const mirror = new T.PerspectiveCamera()
    const original = camera.projectionMatrix.clone()
    assert.ok(reflectCamera(camera, mirror))
    assert.ok(original.equals(camera.projectionMatrix))
    for (const r of [13, 38, 118]) {
      const p = new T.Vector3(
        m.x + r * Math.sin(m.yaw * rad),
        waterLevel,
        m.z - r * Math.cos(m.yaw * rad),
      )
      const a = p.clone().project(camera),
        b = p.clone().project(mirror)
      assert.ok(Math.abs(b.x - a.x * mirrorScale) < 1e-8)
      assert.ok(Math.abs(b.y + a.y * mirrorScale) < 1e-8)
      assert.ok(Math.abs(b.z + 1) < 1e-8)
      assert.ok(
        p
          .clone()
          .setY(waterLevel - 0.2)
          .project(mirror).z < -1,
      )
      assert.ok(
        p
          .clone()
          .setY(waterLevel + 0.2)
          .project(mirror).z > -1,
      )
      assert.ok(b.unproject(mirror).distanceTo(p) < 1e-8)
    }
  }
})
