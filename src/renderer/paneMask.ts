import * as T from 'three'

// The pane shader reads only these subregions of a full-resolution mirror.
// Keep its actual projection, framebuffer and render order unchanged.
export const mirrorRipple = 0.0014
export const paneMasks = new WeakMap<T.Camera, (box: T.Box3) => boolean>()

export function paneMask(camera: T.PerspectiveCamera, glass: T.Material) {
  const panes: T.Box3[] = [],
    regions: T.Frustum[] = []
  const matrix = new T.Matrix4(),
    primary = new T.Frustum(),
    point = new T.Vector4()
  let count = 0
  function visible(box: T.Box3) {
    for (let i = 0; i < count; i++) if (regions[i].intersectsBox(box)) return true
    return false
  }
  return (
    scene: T.Scene,
    eye: T.PerspectiveCamera,
    projection: T.Matrix4,
    width: number,
    height: number,
  ) => {
    // Mirrors serve immutable instances, including the recessed short bays.
    if (!panes.length) {
      for (const mesh of scene.children) {
        if (!(mesh instanceof T.InstancedMesh) || mesh.material !== glass) continue
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, matrix)
          panes.push(
            mesh.geometry
              .boundingBox!.clone()
              .applyMatrix4(matrix)
              .applyMatrix4(mesh.matrixWorld)
              .expandByScalar(0.001),
          )
          regions.push(new T.Frustum())
        }
      }
    }
    paneMasks.delete(camera)
    if (!panes.length) return
    count = 0
    primary.setFromProjectionMatrix(
      matrix.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
    )
    // UV ripple plus three texels for filtering, sample coverage and rounding.
    const dx = 2 * mirrorRipple + 6 / width,
      dy = 2 * mirrorRipple + 6 / height
    for (const box of panes) {
      if (!primary.intersectsBox(box)) continue
      let left = Infinity,
        right = -Infinity,
        bottom = Infinity,
        top = -Infinity
      for (let i = 0; i < 8; i++) {
        point
          .set(
            (i & 1 ? box.min : box.max).x,
            (i & 2 ? box.min : box.max).y,
            (i & 4 ? box.min : box.max).z,
            1,
          )
          .applyMatrix4(projection)
        // Projected extrema are at the corners only for positive w.
        // Never narrow a mirror when a pane crosses its camera.
        if (point.w < 0.06) return
        const x = point.x / point.w,
          y = point.y / point.w
        left = Math.min(left, x)
        right = Math.max(right, x)
        bottom = Math.min(bottom, y)
        top = Math.max(top, y)
      }
      // Texture sampling clamps at the target boundaries.
      left = T.MathUtils.clamp(left, -1, 1) - dx
      right = T.MathUtils.clamp(right, -1, 1) + dx
      bottom = T.MathUtils.clamp(bottom, -1, 1) - dy
      top = T.MathUtils.clamp(top, -1, 1) + dy
      const x = 1 / (right - left),
        y = 1 / (top - bottom)
      matrix.makeScale(2 * x, 2 * y, 1).setPosition(-(right + left) * x, -(top + bottom) * y, 0)
      regions[count++].setFromProjectionMatrix(matrix.multiply(projection))
    }
    paneMasks.set(camera, visible)
  }
}
