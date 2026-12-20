import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { staticBatches } from '../src/renderer/staticBatches.ts'
import { paneMasks } from '../src/renderer/paneMask.ts'

test('Static bounds match all eight transformed corners with a 1 mm margin', () => {
  for (const [segments, stride] of [
    [4, 8],
    [5, 1],
  ]) {
    const g = new T.BoxGeometry(2, 3, 4, segments, segments, segments).translate(0.8, -0.7, 1.1)
    const variant = new T.BoxGeometry().translate(-1.4, 0.5, 0)
    const mesh = new T.InstancedMesh(g, new T.MeshBasicMaterial(), 10)
    g.computeBoundingBox()
    variant.computeBoundingBox()
    const shape = g.boundingBox.clone().union(variant.boundingBox)
    const expected = [],
      seen = []
    for (let i = 0; i < mesh.count; i++) {
      const m = new T.Matrix4()
        .makeShear(-0.24, 0.33, 0.17, -0.42, 0.2, -0.3)
        .scale(new T.Vector3(i % 2 ? -2 : 3, 0.25, 1.5))
        .setPosition(i - 5, Math.sin(i), -20)
      mesh.setMatrixAt(i, m)
      // Compare the actual float32 instances, including the short last run.
      mesh.getMatrixAt(i, m)
      if (i % stride === 0) expected.push(new T.Box3())
      expected.at(-1).union(shape.clone().applyMatrix4(m))
    }
    const camera = new T.OrthographicCamera(-50, 50, 50, -50, 1, 80)
    // Reject every batch to inspect all boxes in reverse submission order.
    paneMasks.set(camera, (box) => {
      seen.push(box.clone())
      return false
    })
    staticBatches()(mesh, variant)
    mesh.onBeforeRender(null, null, camera)
    assert.deepEqual(
      seen.reverse(),
      expected.map((box) => box.expandByScalar(0.001)),
    )
    mesh.onAfterRender()
  }
})
