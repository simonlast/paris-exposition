import * as T from 'three'

// A stable high-resolution shadow frustum for static detail. The street-wide
// map has ~22 mm texels, wider than the lettering and the door grille.
export function sunlight(centre: T.Vector3, extent: number, layer: number) {
  const camera = new T.OrthographicCamera(-extent, extent, extent, -extent, 0.1, 48)
  camera.layers.set(layer)
  const size = 2048
  const depth = new T.DepthTexture(size, size)
  depth.minFilter = depth.magFilter = T.LinearFilter
  depth.compareFunction = T.LessEqualCompare
  const target = new T.WebGLRenderTarget(size, size, { depthTexture: depth, format: T.RedFormat })
  const material = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })
  const matrix = new T.Matrix4()
  const previous = new T.Vector3()
  function update(renderer: T.WebGLRenderer, scene: T.Scene, sun: T.DirectionalLight) {
    const direction = sun.position.clone().sub(sun.target.position).normalize()
    if (previous.equals(direction)) return
    camera.position.copy(centre).addScaledVector(direction, 23)
    camera.lookAt(centre)
    const oldMaterial = scene.overrideMaterial,
      oldTarget = renderer.getRenderTarget()
    try {
      scene.overrideMaterial = material
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      previous.copy(direction)
    } finally {
      renderer.setRenderTarget(oldTarget)
      scene.overrideMaterial = oldMaterial
    }
  }
  return { depth, matrix, update }
}
