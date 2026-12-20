import * as T from 'three'

export const waterLevel = -8
// Leave a guard band for ripples sampling beyond the visible frustum.
export const mirrorScale = 0.92
const surface = new T.Plane(new T.Vector3(0, 1, 0), -waterLevel)
const plane = new T.Plane(),
  clip = new T.Vector4(),
  corner = new T.Vector4()

// The walking and plate cameras have no roll. Mirroring their pitch also
// mirrors the vertical principal point, including any plate crop.
export function reflectCamera(eye: T.PerspectiveCamera, mirror: T.PerspectiveCamera) {
  mirror.copy(eye)
  mirror.position.y = 2 * waterLevel - eye.position.y
  mirror.rotation.x *= -1
  mirror.updateMatrixWorld()
  const proj = mirror.projectionMatrix
  const m = proj.elements
  m[0] *= mirrorScale
  m[5] *= mirrorScale
  m[8] *= mirrorScale
  m[9] *= -mirrorScale
  const inv = mirror.projectionMatrixInverse.copy(proj).invert()
  // Put the near plane on the Seine, retaining the opposite frustum
  // corner. Otherwise underwater foundations obscure their own reflections.
  plane.copy(surface).applyMatrix4(mirror.matrixWorldInverse)
  const n = plane.normal
  clip.set(n.x, n.y, n.z, plane.constant)
  corner.set(Math.sign(n.x), Math.sign(n.y), 1, 1).applyMatrix4(inv)
  const span = clip.dot(corner)
  if (span <= 0) return false
  clip.multiplyScalar(2 / span)
  m[2] = clip.x
  m[6] = clip.y
  m[10] = clip.z + 1
  m[14] = clip.w
  inv.copy(proj).invert()
  return true
}
