import * as T from 'three'
import type { Match } from '../matches.ts'
import { groundHeight, rad } from '../../world/model.ts'

export type Point = [number, number]
export type Crop = { width: number; height: number; x: number; y: number; w: number; h: number }

// Pixel coordinates on the original negative. Keep the same principal
// point as world.draw(), including its signed vertical shift.
export function projectMesh(mesh: T.Mesh, m: Match, crop: Crop) {
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.setViewOffset(crop.width, crop.height, crop.x, crop.y - m.shift * crop.height, crop.w, crop.h)
  camera.position.set(m.x, m.eye + groundHeight(m.x, m.z), m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, (m.roll ?? 0) * rad, 'YXZ')
  camera.updateMatrixWorld()
  mesh.updateWorldMatrix(true, false)
  const transform = new T.Matrix4()
    .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    .multiply(mesh.matrixWorld)
  const v = new T.Vector3()
  const pos = mesh.geometry.getAttribute('position')
  const points = Array.from({ length: pos.count }, (_, i): Point => {
    v.fromBufferAttribute(pos, i).applyMatrix4(transform)
    if (v.z <= -1 || v.z >= 1) throw Error('Study mesh crosses clipping plane')
    return [((v.x + 1) * crop.w) / 2, ((1 - v.y) * crop.h) / 2]
  })
  const marks: Record<string, Point> = {}
  for (const [id, [start, count]] of Object.entries(
    mesh.geometry.userData.marks as Record<string, Point>,
  )) {
    const p: Point = [0, 0]
    for (let i = start; i < start + count; i++) {
      p[0] += points[i][0] / count
      p[1] += points[i][1] / count
    }
    marks[id] = p
  }
  return { points, indices: mesh.geometry.index!.array, marks }
}

// Rasterize the union of projected triangles. This evaluates the actual
// external contour regardless of material, reflection, contrast or shadow.
export function silhouette({ points, indices }: ReturnType<typeof projectMesh>, { w, h }: Crop) {
  const pixels = new Uint8Array(w * h)
  for (let i = 0; i < indices.length; i += 3) {
    const [x, y] = points[indices[i]],
      [a, b] = points[indices[i + 1]],
      [c, d] = points[indices[i + 2]]
    const x0 = Math.max(0, Math.floor(Math.min(x, a, c))),
      x1 = Math.min(w, Math.ceil(Math.max(x, a, c)))
    const y0 = Math.max(0, Math.floor(Math.min(y, b, d))),
      y1 = Math.min(h, Math.ceil(Math.max(y, b, d)))
    const sign = Math.sign((a - x) * (d - y) - (b - y) * (c - x))
    if (!sign) continue
    for (let j = y0; j < y1; j++)
      for (let k = x0; k < x1; k++) {
        const u = k + 0.5,
          v = j + 0.5
        if (
          sign * ((a - x) * (v - y) - (b - y) * (u - x)) >= 0 &&
          sign * ((c - a) * (v - b) - (d - b) * (u - a)) >= 0 &&
          sign * ((x - c) * (v - d) - (y - d) * (u - c)) >= 0
        )
          pixels[j * w + k] = 1
      }
  }
  return pixels
}
