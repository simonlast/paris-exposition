import * as T from 'three'
import { deckHidesBox, riverMirrors } from './riverCamera.ts'
import { paneMasks } from './paneMask.ts'
import type { shopOccluders } from './occluders.ts'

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
  const matrix = new T.Matrix4(),
    box = new T.Box3()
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
    const boxes: T.Box3[] = []
    const count = mesh.count
    for (let i = 0; i < count; i++) {
      if (i % stride === 0) boxes.push(new T.Box3())
      mesh.getMatrixAt(i, matrix)
      boxes[boxes.length - 1].union(box.copy(shape).applyMatrix4(matrix))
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
