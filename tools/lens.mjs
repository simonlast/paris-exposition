import * as T from 'three'
import { groundHeight, rad } from '../src/world/model.ts'
import { matches } from '../src/archive/matches.ts'

export function lens(id) {
  const m = typeof id === 'string' ? matches.find((v) => v.id === id) : id
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, m.eye + groundHeight(m.x, m.z), m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, (m.roll ?? 0) * rad, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * m.shift
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
  return camera
}
