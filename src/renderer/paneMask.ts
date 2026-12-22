import * as T from 'three'
import { trimsOnly } from './joined.ts'

// The pane shader reads only these subregions of a full-resolution mirror.
// Keep its actual projection, framebuffer and render order unchanged.
export const mirrorRipple = 0.0014
export const paneMasks = new WeakMap<T.Camera, (box: T.Box3) => boolean>()

// Upper bound in drawing-buffer pixels, including a shifted or cropped lens.
// Across the near plane the projected corners no longer bound the opening.
const corner = new T.Vector4()
export function paneSpan(eye: T.PerspectiveCamera, pane: T.Box3, width: number, height: number) {
  let left = Infinity,
    right = -Infinity,
    top = -Infinity,
    bottom = Infinity
  for (let i = 0; i < 4; i++) {
    corner
      .set(i & 1 ? pane.min.x : pane.max.x, i & 2 ? pane.min.y : pane.max.y, pane.min.z, 1)
      .applyMatrix4(eye.matrixWorldInverse)
      .applyMatrix4(eye.projectionMatrix)
    if (corner.w <= eye.near) return Infinity
    const x = corner.x / corner.w,
      y = corner.y / corner.w
    left = Math.min(x, left)
    right = Math.max(x, right)
    bottom = Math.min(y, bottom)
    top = Math.max(y, top)
  }
  return 0.5 * Math.hypot((right - left) * width, (top - bottom) * height)
}

export function paneMask(camera: T.PerspectiveCamera, glass: T.Material) {
  const aperture = new T.Vector4()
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
    paneProjection = projection,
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
    aperture.set(1, -1, 1, -1)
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
          .applyMatrix4(paneProjection)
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
      aperture.x = Math.max(-1, Math.min(aperture.x, left))
      aperture.y = Math.min(1, Math.max(aperture.y, right))
      aperture.z = Math.max(-1, Math.min(aperture.z, bottom))
      aperture.w = Math.min(1, Math.max(aperture.w, top))
      const x = 1 / (right - left),
        y = 1 / (top - bottom)
      matrix.makeScale(2 * x, 2 * y, 1).setPosition(-(right + left) * x, -(top + bottom) * y, 0)
      regions[count++].setFromProjectionMatrix(matrix.multiply(projection))
    }
    // Only a complete scan of known panes can rule out this pass.
    // Undefined above keeps the full view when projection is uncertain.
    if (!count) return null
    paneMasks.set(camera, visible)
    return aperture
  }
}

// Large static district meshes have no instance bounds to trim. Test
// each one against the same glass footprints as the adjacent batches.
// Keep scene visibility intact because a pane can trigger a shadow update.
function castBounds(scene: T.Scene) {
  const box = new T.Box3(),
    plain = T.Object3D.prototype
  scene.traverse((mesh) => {
    if (
      !(mesh instanceof T.Mesh) ||
      mesh.constructor !== T.Mesh ||
      !mesh.layers.isEnabled(0) ||
      !(mesh.material instanceof T.MeshStandardMaterial) ||
      mesh.material.transparent ||
      mesh.material.displacementMap ||
      mesh.morphTargetInfluences ||
      mesh.onBeforeRender !== plain.onBeforeRender ||
      mesh.onAfterRender !== plain.onAfterRender
    )
      return
    const g = mesh.geometry
    if (
      (g.index?.count ?? g.attributes.position?.count ?? 0) < 18000 ||
      g.hasAttribute('bend') ||
      g.drawRange.count !== Infinity ||
      g.drawRange.start !== 0
    )
      return
    let clipped = false
    mesh.onBeforeRender = (_renderer, _scene, camera) => {
      const mask = paneMasks.get(camera)
      if (!mask || mesh.geometry !== g) return
      if (!g.boundingBox) g.computeBoundingBox()
      box.copy(g.boundingBox!).applyMatrix4(mesh.matrixWorld).expandByScalar(0.003)
      if (mask(box)) return
      g.setDrawRange(0, 0)
      clipped = true
    }
    mesh.onAfterRender = () => {
      if (clipped) g.setDrawRange(0, Infinity)
      clipped = false
    }
    trimsOnly(mesh.onBeforeRender)
    trimsOnly(mesh.onAfterRender)
  })
}

// Four strips cover only pixels that the glass cannot sample. A single
// near-depth draw lets early fragment tests reject work on the mirror.
// The main and shadow cameras never see this layer.
export function mirrorFrame(scene: T.Scene) {
  castBounds(scene)
  const layer = 12
  const shape = new T.PlaneGeometry(2, 2, 3, 3)
  const index = Array.from(shape.index!.array)
  index.splice(4 * 6, 6) // Leave the centre of the 3 × 3 grid open.
  shape.setIndex(index)
  const bounds = new T.Vector4()
  const frame = new T.Mesh(
    shape,
    new T.ShaderMaterial({
      uniforms: { bounds: { value: bounds } },
      colorWrite: false,
      vertexShader: `uniform vec4 bounds;
    void main(){
      vec2 p=position.xy;
      if(abs(p.x)<.9)p.x=p.x<0.?bounds.x:bounds.y;
      if(abs(p.y)<.9)p.y=p.y<0.?bounds.z:bounds.w;
      gl_Position=vec4(p,-1.,1.);
    }`,
      fragmentShader: 'void main(){ gl_FragColor=vec4(0.); }',
    }),
  )
  frame.layers.set(layer)
  frame.renderOrder = -100
  frame.frustumCulled = false
  scene.add(frame)
  return (camera: T.Camera, rect?: T.Vector4) => {
    camera.layers.disable(layer)
    if (rect) {
      bounds.copy(rect)
      camera.layers.enable(layer)
    }
  }
}
