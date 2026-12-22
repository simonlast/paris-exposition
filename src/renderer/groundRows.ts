import * as T from 'three'
import { trimsOnly } from './joined.ts'

// PlaneGeometry's index buffer is ordered by rows. Narrow a single draw to
// the interval intersecting this camera. The bounds include both shared
// edges and every displaced vertex, even on the cambered pavements.
export function clipGroundRows(mesh: T.Mesh<T.PlaneGeometry>) {
  const g = mesh.geometry
  const { widthSegments: width, heightSegments: height } = g.parameters
  const step = 16
  const strips: T.Box3[] = []
  const p = new T.Vector3()
  for (let y = 0; y < height; y += step) {
    const box = new T.Box3()
    const end = (Math.min(height, y + step) + 1) * (width + 1)
    for (let i = y * (width + 1); i < end; i++)
      box.expandByPoint(p.fromBufferAttribute(g.attributes.position, i))
    strips.push(box.expandByScalar(0.001))
  }
  const clip = new T.Matrix4()
  const frustum = new T.Frustum()
  const row = width * 6
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld)
    frustum.setFromProjectionMatrix(clip, camera.coordinateSystem, camera.reversedDepth)
    let first = 0,
      end = strips.length
    while (first < end && !frustum.intersectsBox(strips[first])) first++
    while (end > first && !frustum.intersectsBox(strips[end - 1])) end--
    const start = Math.min(first * step, height)
    g.setDrawRange(start * row, (Math.min(end * step, height) - start) * row)
  }
  mesh.onAfterRender = () => g.setDrawRange(0, Infinity)
  trimsOnly(mesh.onBeforeRender)
  trimsOnly(mesh.onAfterRender)
}
