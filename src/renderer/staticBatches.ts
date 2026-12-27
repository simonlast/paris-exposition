import { castShadows } from './cast.ts'
import * as T from 'three'
import { deckHidesBox, riverMirrors } from './riverCamera.ts'
import { eyeCover, type Cover } from './cover.ts'
import { onLayers } from './onLayers.ts'
import { paneMasks } from './paneMask.ts'
import { shutAway } from './rooms.ts'
import type { shopOccluders } from './occluders.ts'
import { isWatched, joinedIn, trimsOnly, type Hidden } from './joined.ts'

// The eight corners of an affine instance box repeat each endpoint four
// times. Each row reaches its lower bound at the corner chosen by the
// signs of its three coefficients. Swap endpoints for the upper bound.
function endpoint(m: T.TypedArray, row: number, lo: T.Vector3, hi: T.Vector3) {
  const x = m[row],
    y = m[row + 4],
    z = m[row + 8]
  return x * (x < 0 ? hi.x : lo.x) + y * (y < 0 ? hi.y : lo.y) + z * (z < 0 ? hi.z : lo.z) + m[row + 12]
}

function includeInstance(target: T.Box3, shape: T.Box3, m: T.TypedArray, row: number) {
  const { min, max } = shape
  const a = target.min,
    b = target.max
  a.x = Math.min(a.x, endpoint(m, row, min, max))
  a.y = Math.min(a.y, endpoint(m, row + 1, min, max))
  a.z = Math.min(a.z, endpoint(m, row + 2, min, max))
  b.x = Math.max(b.x, endpoint(m, row, max, min))
  b.y = Math.max(b.y, endpoint(m, row + 1, max, min))
  b.z = Math.max(b.z, endpoint(m, row + 2, max, min))
}

// A sphere enclosing a long row is a poor fit for narrow shop mirrors.
// Keep conservative boxes for runs of adjacent, immutable instances.
// Test in mesh space so crop, shifted and reflected projections work unchanged.
export function staticBatches(walls?: ReturnType<typeof shopOccluders>, scene?: T.Scene) {
  if (walls && scene) shopWalls.set(scene, walls)
  let last: T.Camera | undefined
  let useWalls = false
  const frustum = new T.Frustum()
  const clip = new T.Matrix4(),
    previous = new T.Matrix4().multiplyScalar(0)
  return (mesh: T.InstancedMesh, variant?: T.BufferGeometry) => {
    // Fixed instance transforms, one material, no pre-existing draw hooks.
    const g = mesh.geometry
    const vertices = g.index?.count ?? g.attributes.position.count
    const count = mesh.count
    const small = vertices * count < 3000
    const fixedShape = !g.hasAttribute('bend') && !g.hasAttribute('wire')
    if (!count || (small && (!fixedShape || variant))) return
    // Small batches get one whole box, without a per-draw suffix hook.
    const stride = vertices >= 720 ? 1 : 8
    if (!g.boundingBox) g.computeBoundingBox()
    const shape = g.boundingBox!.clone()
    // Include both densities. Tiny bulbs can extend beyond the fine mesh.
    if (variant && variant.attributes.position !== g.attributes.position) {
      if (!variant.boundingBox) variant.computeBoundingBox()
      shape.union(variant.boundingBox!)
    }
    if (shape.isEmpty()) return
    if (small) {
      const box = new T.Box3()
      for (let i = 0; i < count; i++) includeInstance(box, shape, mesh.instanceMatrix.array, i * 16)
      fixed.set(mesh, box.expandByScalar(0.005))
      return
    }
    // A repeated part can cross the avenue or switch banks between two
    // consecutive instances. Split at jumps wider than four shop bays.
    // Retain the original block boundaries and all original instance IDs.
    const boxes: T.Box3[] = [],
      starts: number[] = [],
      m = mesh.instanceMatrix.array
    for (let i = 0; i < count; i++) {
      const k = i * 16
      if (
        i % stride === 0 ||
        Math.abs(m[k + 12] - m[k - 4]) > 24 ||
        Math.abs(m[k + 14] - m[k - 2]) > 24
      ) {
        boxes.push(new T.Box3())
        starts.push(i)
      }
      includeInstance(boxes[boxes.length - 1], shape, m, k)
    }
    starts.push(count)
    const all = new T.Box3()
    for (const bounds of boxes) all.union(bounds.expandByScalar(0.001))
    if (fixedShape) fixed.set(mesh, all)

    // Test a single submission. A caster behind the eye or a shop wall
    // can still light the scene, so only the light frustum trims its depth draw.
    function trim(camera: T.Camera, shadow: boolean) {
      clip
        .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
        .multiply(mesh.matrixWorld)
      if (camera !== last || !clip.equals(previous)) {
        last = camera
        frustum.setFromProjectionMatrix(clip, camera.coordinateSystem, camera.reversedDepth)
        previous.copy(clip)
        useWalls = !!walls && mesh.matrixWorld.equals(identity)
        if (useWalls) walls!.prepare(camera, frustum)
      }
      // Trim an invisible suffix only. Never reindex a surviving instance:
      // gl_InstanceID also indexes the baked daylight attributes.
      const world = !shadow && mesh.matrixWorld.equals(identity)
      const river = world && riverMirrors.has(camera)
      const visible = world && paneMasks.get(camera)
      let end = boxes.length
      while (
        end &&
        (!frustum.intersectsBox(boxes[end - 1]) ||
          (river && deckHidesBox(camera.position, boxes[end - 1])) ||
          (world && useWalls && walls!.hidden(boxes[end - 1])) ||
          (visible && !visible(boxes[end - 1])))
      )
        end--
      mesh.count = starts[end]
    }
    mesh.onBeforeRender = (_renderer, _scene, camera) => trim(camera, false)
    mesh.onBeforeShadow = (_renderer, _scene, _eye, camera) => trim(camera, true)
    mesh.onAfterRender = mesh.onAfterShadow = () => {
      mesh.count = count
    }
    for (const hook of [mesh.onBeforeRender, mesh.onBeforeShadow, mesh.onAfterRender]) trimsOnly(hook)
  }
}

// The usual instance test runs in onBeforeRender. By that point, Three
// has already added the draw and sorted it. Test whole boxes first, so
// even batches below the threshold can leave the render list entirely.
const shopWalls = new WeakMap<T.Scene, ReturnType<typeof shopOccluders>>()
// Active only for one synchronous pass. The eye can reject a dynamic
// instance before packing it, using the same solid faces as fixed batches.
export function eyeOccluders(scene: T.Scene, camera: T.Camera, frustum: T.Frustum) {
  const walls = camera.layers.isEnabled(3) ? shopWalls.get(scene) : undefined
  walls?.prepare(camera, frustum)
  return walls
}
const fixed = new WeakMap<T.Object3D, T.Box3>()
const identity = new T.Matrix4()
const restore: T.Object3D[] = []
// Long, rigid castings and passages have large bounding spheres. Only
// register immutable opaque meshes with no vertex displacement.
const rigid = new WeakSet<T.Mesh>()
export function registerRigid(mesh: T.Mesh) {
  rigid.add(mesh)
}
// A relief is invisible from behind when every ray to its bounding box
// enters a solid support. Work in the support frame (+Z out of the wall).
// The box is inscribed in the opaque material, including at curved edges.
type Backing = { inverse: T.Matrix4; wall: T.Box3; face: T.Box3; bounds: T.Box3; footprint: T.Box3 }
const supports = new WeakMap<T.Object3D, Backing>()
export function registerBacking(
  mesh: T.InstancedMesh,
  frame: T.Matrix4,
  wall: T.Box3,
  localBounds?: T.Box3,
) {
  const inverse = frame.clone().invert()
  const matrix = new T.Matrix4()
  mesh.getMatrixAt(0, matrix)
  const g = mesh.geometry
  if (!g.boundingBox) g.computeBoundingBox()
  const face = (localBounds ?? g.boundingBox!).clone().applyMatrix4(matrix.premultiply(inverse))
  if (mesh.count !== 1 || face.min.z < wall.max.z || !containsXY(wall, face))
    throw Error('Relief outside its support')
  // A trimmed panel can occupy much less than its shared vertex array.
  const footprint = face.clone().applyMatrix4(frame)
  supports.set(mesh, { inverse, wall, face, bounds: wall.clone().applyMatrix4(frame), footprint })
}
// The reduced grid reuses the same folded vertices and the same row cuts.
// Both cuts are enclosed by the full relief's support-space bounds.
export function shareBacking(source: T.InstancedMesh, mirror: T.InstancedMesh) {
  const backing = supports.get(source)
  if (!backing) return
  if (
    mirror.count !== 1 ||
    source.instanceMatrix !== mirror.instanceMatrix ||
    source.geometry.attributes.position !== mirror.geometry.attributes.position
  )
    throw Error('Incompatible reflected relief')
  supports.set(mirror, backing)
}
function containsXY(wall: T.Box3, face: T.Box3, eye = face.min, t = 0) {
  const { lerp } = T.MathUtils
  return (
    lerp(face.min.x, eye.x, t) > wall.min.x &&
    lerp(face.max.x, eye.x, t) < wall.max.x &&
    lerp(face.min.y, eye.y, t) > wall.min.y &&
    lerp(face.max.y, eye.y, t) < wall.max.y
  )
}
const localEye = new T.Vector3()
function covered({ inverse, wall, face, bounds }: Backing, camera: T.Camera, near: T.Plane) {
  if (!(camera instanceof T.PerspectiveCamera)) return false
  const eye = localEye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse)
  if (eye.z >= wall.min.z) return false
  // The footprint at the front of the wall is a convex combination
  // of the face and the eye. Check its largest shift, at maximum depth.
  const t = (face.max.z - wall.max.z) / (face.max.z - eye.z)
  if (!containsXY(wall, face, eye, t)) return false
  // A near clip cutting the backing could reveal the relief.
  return (
    near.distanceToPoint(
      localEye.set(
        near.normal.x > 0 ? bounds.min.x : bounds.max.x,
        near.normal.y > 0 ? bounds.min.y : bounds.max.y,
        near.normal.z > 0 ? bounds.min.z : bounds.max.z,
      ),
    ) > 0.02
  )
}
type Batch = {
  backing?: Backing
  mesh: T.Mesh
  bounds: T.Box3
  pose?: T.Matrix4
  geometry?: T.BufferGeometry
}
const scenes = new WeakMap<T.Scene, Batch[]>()

// Only fixed top-level leaves. Recheck visibility, layers and the sampled
// pane regions for each pass. The assembled scene graph remains immutable.
function candidates(scene: T.Scene) {
  let list = scenes.get(scene)
  if (!list) {
    list = []
    for (const mesh of scene.children) {
      const bounds = fixed.get(mesh)
      if (mesh instanceof T.Mesh && bounds && !mesh.children.length && mesh.matrixWorld.equals(identity))
        list.push({ mesh, bounds, backing: supports.get(mesh) })
      else if (mesh instanceof T.Mesh && rigid.has(mesh) && !mesh.children.length) {
        const geometry = mesh.geometry
        if (!geometry.boundingBox) geometry.computeBoundingBox()
        const pose = mesh.matrixWorld.clone()
        const box = geometry.boundingBox!.clone().applyMatrix4(pose).expandByScalar(0.015)
        list.push({ mesh, bounds: box, pose, geometry })
      }
    }
    scenes.set(scene, list)
  }
  return list
}

// Everything else that stays where it is, for the walls before the eye to hide.
type Standing = { mesh: T.Mesh; bounds: T.Box3; placed: number }
const standing = new WeakMap<T.Scene, Standing[]>()
const part = new T.Box3(),
  place = new T.Matrix4()
function enclose({ mesh, bounds }: Standing) {
  const shape = mesh.geometry.boundingBox!
  if (mesh instanceof T.InstancedMesh) {
    bounds.makeEmpty()
    for (let i = 0; i < mesh.instanceMatrix.count; i++) {
      mesh.getMatrixAt(i, place)
      if (place.elements[15]) bounds.union(part.copy(shape).applyMatrix4(place))
    }
  } else bounds.copy(shape)
  // Room for what sways in the wind.
  if (!bounds.isEmpty()) bounds.applyMatrix4(mesh.matrixWorld).expandByScalar(0.3)
}
function still(scene: T.Scene) {
  let list = standing.get(scene)
  if (list) return list
  list = []
  const known = new Set(
    candidates(scene)
      .filter((c) => !c.pose)
      .map((c) => c.mesh),
  )
  scene.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh) || known.has(mesh) || mesh.children.length) return
    const { geometry } = mesh
    // A shader may place these anywhere.
    if (!mesh.frustumCulled || geometry instanceof T.InstancedBufferGeometry) return
    if (!geometry.hasAttribute('position')) return
    if (mesh instanceof T.InstancedMesh && mesh.instanceMatrix.usage === T.DynamicDrawUsage) return
    // Joined shapes live on the card alone, so there is nothing left to measure.
    if (!geometry.boundingBox && !geometry.attributes.position.array?.length) return
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    list!.push({ mesh, bounds: new T.Box3(), placed: -1 })
  })
  standing.set(scene, list)
  return list
}
// Whether nothing of it can show. Something placed again is measured again.
function unseen(item: Standing, frustum: T.Frustum, cover: Cover, eye: T.Vector3) {
  const { mesh, bounds } = item
  const version = mesh instanceof T.InstancedMesh ? mesh.instanceMatrix.version : 0
  if (item.placed !== version) {
    enclose(item)
    item.placed = version
  }
  return (
    !bounds.isEmpty() &&
    (!frustum.intersectsBox(bounds) || shutAway(mesh, eye, bounds) || cover.hidden(bounds))
  )
}

// A picture that several frames share: which part of the things this one draws. What is
// seen through, and the sky, come last, because they need the rest behind them.
export type Turn = { part: number; of: number }
const partOf = (mesh: T.Mesh, of: number) =>
  [mesh.material].flat().some((m) => m.transparent) || mesh.renderOrder >= 100
    ? of - 1
    : Math.floor((((mesh.id * 0x9e3779b1) >>> 0) / 2 ** 32) * of)
const away: { layers: T.Layers; mask: number }[] = []

const view = new T.Frustum()
const projection = new T.Matrix4()
const stood = new T.Vector3()
export function renderStatic(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera, turn?: Turn) {
  const joined = joinedIn(scene)
  const { children } = scene
  // Shadows first, so that the picture can leave out what is out of view.
  if (renderer.shadowMap.needsUpdate) castShadows(renderer, scene, camera)
  const casting = renderer.shadowMap.needsUpdate || renderer.shadowMap.autoUpdate
  let hidden: Hidden = () => false
  // Scene renders are sequential. A shadow update needs off-camera casters.
  try {
    if (!camera.parent && camera.matrixWorldAutoUpdate) camera.updateMatrixWorld()
    if (!casting) {
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      view.setFromProjectionMatrix(projection, camera.coordinateSystem, camera.reversedDepth)
      const visible = paneMasks.get(camera)
      const water = riverMirrors.has(camera)
      // The same opaque linings that trim shop interiors can hide a
      // complete fixed batch. Mirrors do not share the eye's blockers.
      const walls = eyeOccluders(scene, camera, view)
      const cover =
        camera.layers.isEnabled(3) && camera instanceof T.PerspectiveCamera
          ? eyeCover(scene, camera)
          : undefined
      if (cover) {
        stood.setFromMatrixPosition(camera.matrixWorld)
        for (const item of still(scene)) {
          const { mesh } = item
          if (!mesh.visible || !mesh.layers.test(camera.layers) || !unseen(item, view, cover, stood))
            continue
          if (isWatched(mesh)) continue
          restore.push(mesh)
          mesh.visible = false
        }
      }
      // Both rows render their opaque supports in the river. Use the
      // reflected near plane on the water, never the eye's clipping plane.
      const backings = walls || (water && camera.layers.isEnabled(4) && camera.layers.isEnabled(5))
      hidden = (box, mesh) => {
        // Mirrors ask this of every group of things, so look up only what is used.
        const backing = backings || walls ? supports.get(mesh) : undefined
        return (
          (backings && backing && covered(backing, camera, view.planes[5])) ||
          (walls && backing && walls.hiddenCast(backing.footprint)) ||
          (walls && walls.hidden(box)) ||
          cover?.hidden(box) ||
          (water && deckHidesBox(camera.position, box)) ||
          (visible && !visible(box))
        )
      }
      for (const { mesh, bounds, pose, geometry, backing } of candidates(scene)) {
        if (!mesh.visible || !mesh.layers.test(camera.layers)) continue
        if (isWatched(mesh)) continue
        if (mesh.children.length || !mesh.matrixWorld.equals(pose ?? identity)) continue
        if (pose) {
          if (mesh.geometry !== geometry || view.intersectsBox(bounds)) continue
          restore.push(mesh)
          mesh.visible = false
          continue
        }
        if (!view.intersectsBox(bounds) || hidden(bounds, mesh)) {
          restore.push(mesh)
          mesh.visible = false
        }
      }
    }
    if (turn && !casting) {
      const { part, of } = turn,
        all = hidden
      hidden = (box, mesh) => partOf(mesh, of) !== part || all(box, mesh)
      scene.traverse((mesh) => {
        if (!(mesh instanceof T.Mesh) || joined?.draws(mesh) || partOf(mesh, of) === part) return
        away.push({ layers: mesh.layers, mask: mesh.layers.mask })
        mesh.layers.mask = 0
      })
    }
    joined?.prepare(camera, hidden, casting)
    // What casts may be on any layer.
    if (!casting && !scene.matrixWorldAutoUpdate) scene.children = onLayers(scene, camera.layers)
    renderer.render(scene, camera)
  } finally {
    scene.children = children
    joined?.done()
    for (const { layers, mask } of away) layers.mask = mask
    away.length = 0
    for (const mesh of restore) mesh.visible = true
    restore.length = 0
  }
}
