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

// Compile the surfaces of the opening view. The promise settles when they can
// be drawn, with a function that compiles the others. Call that after the first
// frame: the driver works through its queue in order, and the first frame would
// wait for programs it does not draw. A visitor who turns at once may wait for
// one of them, but nobody waits for them all.
export async function prepareSurfaces(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.Camera,
  opening?: View,
) {
  if (!opening) {
    await renderer.compileAsync(scene, camera)
    return () => {}
  }
  // A program also depends on the kind of target it draws to.
  const target = renderer.getRenderTarget()
  const { near, far } = sort(scene, opening)
  await compile(renderer, scene, camera, near)
  return () => {
    const bound = renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    const rest = compile(renderer, scene, camera, far)
    renderer.setRenderTarget(bound)
    void rest.then(() => settle(renderer))
  }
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
