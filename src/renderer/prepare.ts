import * as T from 'three'
import { groundHeight, rad, type View } from '../model.ts'
import { reflectedGround } from '../ground.ts'
import { reflectedCity } from '../kit.ts'
import { viewTarget } from './viewTarget.ts'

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
    // Ironwork still on its way from its worker. Measuring it now would leave
    // it with empty bounds for good.
    if (!o.geometry.hasAttribute('position')) return far.push(o)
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

// Finish the materials for as long as fn runs. Later builders derive others
// from them, and must find them as they were made.
function dressed<A>(scene: T.Scene, dress: () => void, fn: () => A) {
  const plain = new Map<T.Material, [T.Material['onBeforeCompile'], (() => string) | undefined]>()
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    for (const m of [o.material].flat() as T.Material[])
      plain.set(m, [
        m.onBeforeCompile,
        Object.hasOwn(m, 'customProgramCacheKey') ? m.customProgramCacheKey : undefined,
      ])
  })
  dress()
  try {
    return fn()
  } finally {
    for (const [m, [compile, key]] of plain) {
      m.onBeforeCompile = compile
      if (key) m.customProgramCacheKey = key
      else delete (m as Partial<T.Material>).customProgramCacheKey
    }
  }
}

// Linking leaves the slowest step to the first draw, where the driver builds
// the pipeline. Draw what stands so far into a few pixels, so that the
// graphics card works through its pipelines while the city is still growing.
// Call the result before finishing the materials for good.
export function warmPipelines(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.Camera,
  opening: View,
  dress: () => void,
) {
  scene.updateMatrixWorld(true)
  const near = new Set(sort(scene, opening).near)
  const standing = scene.children.slice()
  const compiled = dressed(scene, dress, () => compile(renderer, scene, camera, [...near]))
  let late = false
  void compiled.then(() => {
    if (late) return
    // From high above nothing falls outside the view, so no batch is trimmed.
    const above = new T.OrthographicCamera(-2000, 2000, 2000, -2000, 1, 9000)
    above.position.y = 4000
    above.rotation.x = -Math.PI / 2
    above.layers.mask = camera.layers.mask
    for (const layer of [4, 5, reflectedGround, reflectedCity]) above.layers.enable(layer)
    const target = new T.WebGLRenderTarget(8, 8, viewTarget)
    const hidden: T.Object3D[] = [],
      culled: T.Object3D[] = []
    const children = scene.children,
      bound = renderer.getRenderTarget(),
      { background } = scene
    try {
      scene.children = standing
      scene.background = null
      scene.traverse((o) => {
        if (o instanceof T.Mesh && !near.has(o) && o.visible) {
          o.visible = false
          hidden.push(o)
        }
        if (o.frustumCulled) {
          o.frustumCulled = false
          culled.push(o)
        }
      })
      renderer.setRenderTarget(target)
      // The renderer looks each program up again by its finished material.
      dressed(scene, dress, () => renderer.render(scene, above))
    } finally {
      for (const o of hidden) o.visible = true
      for (const o of culled) o.frustumCulled = true
      scene.background = background
      scene.children = children
      renderer.setRenderTarget(bound)
      target.dispose()
    }
  })
  return () => {
    late = true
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
