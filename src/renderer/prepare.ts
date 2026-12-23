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
    // Its shape comes after opening.
    if (o.userData.late) return far.push(o)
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
// be drawn, with a function that compiles the others and sends the pictures. Call that after the first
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
    return async () => {}
  }
  // A program also depends on the kind of target it draws to.
  const target = renderer.getRenderTarget()
  const { near, far } = sort(scene, opening)
  await compile(renderer, scene, camera, near)
  return async () => {
    const bound = renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    const rest = compile(renderer, scene, camera, far)
    renderer.setRenderTarget(bound)
    await rest
    await settle(renderer)
    await sendPictures(renderer, scene)
  }
}

// Something that joins the scene later. `target` is of the kind it will be drawn to.
export async function prepareLate(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.Camera,
  target: T.WebGLRenderTarget,
  object: T.Object3D,
) {
  const bound = renderer.getRenderTarget()
  renderer.setRenderTarget(target)
  const ready = compile(renderer, scene, camera, [object])
  renderer.setRenderTarget(bound)
  await ready
  finishReady(renderer)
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

// The opening view sends the pictures it shows. Send the others one per frame, so
// that a visitor who turns round does not wait for a wall of them at once.
export function waitingPictures(renderer: T.WebGLRenderer, scene: T.Scene) {
  const known = renderer.properties as unknown as { get(o: object): Record<string, unknown> }
  const waiting = new Set<T.Texture>()
  const look = (value: unknown) => {
    if (Array.isArray(value)) return value.forEach(look)
    if (!(value instanceof T.Texture) || value.isRenderTargetTexture || !value.version) return
    if (value.image && known.get(value).__version !== value.version) waiting.add(value)
  }
  const seen = new Set<T.Material>()
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    for (const material of [o.material].flat() as T.Material[]) {
      if (seen.has(material)) continue
      seen.add(material)
      // Finishes of joined shapes inherit their pictures.
      for (const key in material) look(material[key as keyof T.Material])
      const uniforms = known.get(material).uniforms as Record<string, T.IUniform> | undefined
      for (const uniform of Object.values(uniforms ?? {})) look(uniform?.value)
    }
  })
  return waiting
}
async function sendPictures(renderer: T.WebGLRenderer, scene: T.Scene) {
  for (const picture of waitingPictures(renderer, scene)) {
    await new Promise((resolve) => requestAnimationFrame(resolve))
    renderer.initTexture(picture)
  }
}
