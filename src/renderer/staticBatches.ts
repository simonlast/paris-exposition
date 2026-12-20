import * as T from 'three'
import { deckHidesBox, riverMirrors } from './riverCamera.ts'
import { paneMasks } from './paneMask.ts'
import type { shopOccluders } from './occluders.ts'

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
export function staticBatches(walls?: ReturnType<typeof shopOccluders>) {
  const identity = new T.Matrix4()
  let last: T.Camera | undefined
  let useWalls = false
  const frustum = new T.Frustum()
  const clip = new T.Matrix4(),
    previous = new T.Matrix4().multiplyScalar(0)
  return (mesh: T.InstancedMesh, variant?: T.BufferGeometry) => {
    // Fixed instance transforms, one material, no pre-existing draw hooks.
    const g = mesh.geometry
    const vertices = g.index?.count ?? g.attributes.position.count
    if (vertices * mesh.count < 3000) return
    const stride = vertices >= 720 ? 1 : 8
    if (!g.boundingBox) g.computeBoundingBox()
    const shape = g.boundingBox!.clone()
    // Include both densities. Tiny bulbs can extend beyond the fine mesh.
    if (variant && variant.attributes.position !== g.attributes.position) {
      if (!variant.boundingBox) variant.computeBoundingBox()
      shape.union(variant.boundingBox!)
    }
    if (shape.isEmpty()) return
    const boxes: T.Box3[] = []
    const count = mesh.count
    for (let i = 0; i < count; i++) {
      if (i % stride === 0) boxes.push(new T.Box3())
      includeInstance(boxes[boxes.length - 1], shape, mesh.instanceMatrix.array, i * 16)
    }
    for (const bounds of boxes) bounds.expandByScalar(0.001)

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
      mesh.count = Math.min(count, end * stride)
    }
    mesh.onBeforeRender = (_renderer, _scene, camera) => trim(camera, false)
    mesh.onBeforeShadow = (_renderer, _scene, _eye, camera) => trim(camera, true)
    mesh.onAfterRender = mesh.onAfterShadow = () => {
      mesh.count = count
    }
  }
}
