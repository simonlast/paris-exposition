import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import { castsInto, sharpestTwo } from '../../src/marquetry/shadeSides.ts'

const eye = (yaw) => {
  const camera = new T.PerspectiveCamera(56, 1.5, 0.12, 20000)
  camera.position.set(3, 1.6, -20)
  camera.rotation.set(0.05, yaw, 0, 'YXZ')
  camera.updateMatrixWorld()
  return camera
}
const suns = [
  [-0.6, 0.6, 0.5],
  [0.2, 0.5, -0.8],
  [0, 1, 0.01],
].map((at) => new T.Vector3(...at).normalize())
const mapOf = (sun, camera) => {
  const map = new T.OrthographicCamera(-48, 48, 48, -48, 1, 600)
  map.position.copy(camera.position).addScaledVector(sun, 270)
  map.lookAt(camera.position)
  map.updateMatrixWorld()
  return map
}

test('nothing whose shadow is seen is left out', () => {
  for (const sun of suns)
    for (let yaw = 0; yaw < 6.3; yaw += 0.7) {
      const camera = eye(yaw)
      const sides = castsInto(camera, sun)
      for (let i = 0; i < 400; i++) {
        const [x, y, far, up] = [1, 2, 3, 4].map((n) => (Math.sin(i * n * 12.9898) * 43758.5453) % 1)
        const ray = new T.Vector3(x, y, 0.5).unproject(camera).sub(camera.position).normalize()
        // Seen there, and somewhere on its way to the sun.
        const spot = ray.multiplyScalar(0.2 + 60 * Math.abs(far)).add(camera.position)
        spot.addScaledVector(sun, 40 * Math.abs(up))
        for (const side of sides) assert.ok(side.distanceToPoint(spot) > -1e-3)
      }
    }
})

test('two of them leave out about half of the map or more', () => {
  for (const sun of suns.slice(0, 2))
    for (let yaw = 0; yaw < 6.3; yaw += 0.7) {
      const camera = eye(yaw)
      const two = sharpestTwo(castsInto(camera, sun), mapOf(sun, camera), 0)
      let out = 0
      for (let i = 0; i < 400; i++) {
        const spot = new T.Vector3(3 + 4.8 * ((i % 20) - 9.5), 0, -20 + 4.8 * (Math.floor(i / 20) - 9.5))
        if (two.some((side) => side.distanceToPoint(spot) < 0)) out++
      }
      assert.ok(out > 180, `${out} of 400`)
    }
})
