// Place objects from a photograph. Given a fitted comparison camera, a pixel
// and one known plane (a floor height or a depth behind the glass), return the
// point in metres. Usage:
//   import { frame } from './camera.mjs'
//   const at = frame('CH-Simultane', { x: -14, z: -14.96, width: 475, height: 593 })
//   at.height(160, 484, 0.47)  -> [right, up, depth] where the foot meets y 0.47
//   at.depth(160, 484, 0.2)    -> the same pixel 0.2 m behind the glass
//   at.project(-0.7, 0.47, 0.1) -> pixel, to check a finished model
import { PerspectiveCamera, Vector3 } from 'three'
import { comparisonViews } from '../../src/archive/matches.ts'
import { deck, groundHeight } from '../../src/world/model.ts'

export function frame(id, { x, z, width, height }) {
  const m = comparisonViews.find((v) => v.id === id)
  if (!m) throw Error('No fitted camera for ' + id)
  const rad = Math.PI / 180,
    camera = new PerspectiveCamera(m.fov, m.aspect, 0.1, 200)
  camera.projectionMatrix.elements[9] = m.shift * 2
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  // The walk measures the eye from the ground, not from the bridge deck.
  camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, (m.roll ?? 0) * rad, 'YXZ')
  camera.updateMatrixWorld()
  const base = deck(0, z),
    // Which way the glass faces: into the shop is away from the camera.
    inward = Math.sign(x - m.x)
  function ray(px, py) {
    const d = new Vector3((px / width) * 2 - 1, 1 - (py / height) * 2, 0.5)
      .unproject(camera)
      .sub(camera.position)
    return {
      o: [inward * (m.z - z), camera.position.y - base, inward * (m.x - x)],
      d: [inward * d.z, d.y, inward * d.x],
    }
  }
  const meet =
    (axis, value) =>
    (px, py, limit = value) => {
      const { o, d } = ray(px, py),
        t = (limit - o[axis]) / d[axis]
      return o.map((v, i) => +(v + t * d[i]).toFixed(3))
    }
  return {
    ray,
    height: meet(1),
    depth: meet(2),
    project(right, up, depth) {
      const p = new Vector3(x + inward * depth, base + up, z + inward * right).project(camera)
      return [((p.x + 1) / 2) * width, ((1 - p.y) / 2) * height]
    },
  }
}
