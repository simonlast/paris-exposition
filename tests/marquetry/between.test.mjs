import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { fromTo } from '../../src/marquetry/between.ts'

test('a place of the kept picture is found again for another eye, near by and far off', () => {
  const eye = new T.PerspectiveCamera(55, 1.6, 0.05, 6000)
  const seen = (x, yaw) => {
    eye.position.set(x, 1.6, 420)
    eye.rotation.set(-0.05, yaw, 0, 'YXZ')
    eye.updateMatrixWorld()
    return new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
  }
  const [a, b] = [seen(-3, 0.4), seen(-2.95, 0.42)]
  const to = new T.Matrix4().fromArray(fromTo(a.elements, b.elements))
  for (const far of [0.3, 4, 900]) {
    const place = new T.Vector3(-3 - 0.4 * far, 1.6, 420 - far)
    const p = place.clone().applyMatrix4(a).applyMatrix4(to),
      q = place.clone().applyMatrix4(b)
    // A tenth of a dot, on a screen of 4,000.
    assert.ok(p.distanceTo(q) < 5e-5, `${far} m: ${p.distanceTo(q)}`)
  }
})
