import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { renderStatic, standsStill } from '../src/renderer/staticBatches.ts'
import { paneMasks } from '../src/renderer/paneMask.ts'

test('The box of a set that stands still holds every corner of its copies, with half a centimetre to spare', () => {
  const g = new T.BoxGeometry(2, 3, 4).translate(0.8, -0.7, 1.1)
  const mesh = new T.InstancedMesh(g, new T.MeshBasicMaterial(), 10)
  g.computeBoundingBox()
  const expected = new T.Box3()
  for (let i = 0; i < mesh.count; i++) {
    const m = new T.Matrix4()
      .makeShear(-0.24, 0.33, 0.17, -0.42, 0.2, -0.3)
      .scale(new T.Vector3(i % 2 ? -2 : 3, 0.25, 1.5))
      .setPosition(i - 5, Math.sin(i), -20)
    mesh.setMatrixAt(i, m)
    // Compare the actual float32 instances.
    mesh.getMatrixAt(i, m)
    expected.union(g.boundingBox.clone().applyMatrix4(m))
  }
  standsStill(mesh)
  const scene = new T.Scene().add(mesh)
  const camera = new T.OrthographicCamera(-50, 50, 50, -50, 1, 80)
  let seen
  paneMasks.set(camera, (box) => {
    seen = box.clone()
    return false
  })
  renderStatic(
    { shadowMap: {}, getCurrentViewport() {}, render: () => assert.ok(!mesh.visible) },
    scene,
    camera,
  )
  assert.deepEqual(seen, expected.expandByScalar(0.005))
  assert.ok(mesh.visible)
})
