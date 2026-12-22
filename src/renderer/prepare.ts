import * as T from 'three'
import { groundHeight, rad, type View } from '../model.ts'

// Mirrors beside the visitor look back at things outside the opening view.
// 20 m leaves 28 of 151 programs for later, one of which the bridge view needs.
const around = 20

// Split the scene into what the opening view needs and what can wait.
function sort(scene: T.Scene, opening: View) {
  const eye = new T.PerspectiveCamera(80, 2.4, 0.1, 5000)
  eye.position.set(opening.x, opening.y + groundHeight(opening.x, opening.z), opening.z)
  eye.rotation.set(opening.pitch * rad, -opening.yaw * rad, 0, 'YXZ')
  eye.updateMatrixWorld()
  const frustum = new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
  )
  const bounds = new T.Sphere()
  const near: T.Object3D[] = [],
    far: T.Object3D[] = []
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh)) return near.push(o)
    if (o instanceof T.InstancedMesh) {
      // An empty pool is a level of detail the opening view may not need.
      if (!o.count) return far.push(o)
      if (!o.frustumCulled) return near.push(o)
      const known = o.boundingSphere
      if (!known) o.computeBoundingSphere()
      bounds.copy(o.boundingSphere!)
      // The first draw may still move instances. Leave the bounds to it.
      o.boundingSphere = known
    } else {
      if (!o.frustumCulled) return near.push(o)
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere()
      bounds.copy(o.geometry.boundingSphere!)
    }
    bounds.applyMatrix4(o.matrixWorld)
    const seen = frustum.intersectsSphere(bounds) || bounds.distanceToPoint(eye.position) < around
    ;(seen ? near : far).push(o)
  })
  return { near, far }
}

// The renderer only walks what it is given. Lights still come from the scene.
function compile(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.Camera,
  objects: readonly T.Object3D[],
) {
  const group = new T.Group()
  group.traverse = (visit) => objects.forEach(visit)
  group.traverseVisible = () => {}
  return renderer.compileAsync(group, camera, scene)
}

// Compile every surface, those of the opening view first. The promise settles
// when they can be drawn. The others finish behind the first frames, so a
// visitor who turns at once may wait for one, but nobody waits for them all.
export function prepareSurfaces(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.Camera,
  opening?: View,
) {
  if (!opening) return renderer.compileAsync(scene, camera)
  const { near, far } = sort(scene, opening)
  const ready = compile(renderer, scene, camera, near)
  void compile(renderer, scene, camera, far).then(() => settle(renderer))
  return ready
}

// Linking is not the end. The first uniform lookup checks the driver's log and
// resolves locations. Finish that for every linked program before it is needed.
type Program = T.WebGLProgram & { isReady(): boolean }
export function finishReady(renderer: T.WebGLRenderer) {
  for (const program of renderer.info.programs as Program[]) if (program.isReady()) program.getUniforms()
}
// The same for the late ones, a program at a time between frames.
async function settle(renderer: T.WebGLRenderer) {
  for (const program of [...renderer.info.programs!]) {
    await new Promise((resolve) => setTimeout(resolve))
    program.getUniforms()
  }
}
