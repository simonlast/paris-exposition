import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { drawAlike } from '../src/renderer/alike.ts'

// cover.ts hides what stands behind plain boxes, and knows them by their class.
test('Walls are still boxes after finishes have been given one layout', () => {
  const scene = new T.Scene()
  const painted = new T.BoxGeometry(1, 1, 1)
  const white = new Float32Array(3 * painted.attributes.position.count).fill(1)
  painted.setAttribute('color', new T.BufferAttribute(white, 3))
  const plain = new T.InstancedMesh(painted, new T.MeshStandardMaterial(), 1)
  const coloured = new T.InstancedMesh(painted.clone(), new T.MeshStandardMaterial({ vertexColors: true }), 1)
  scene.add(plain, coloured)
  drawAlike(scene)
  assert.notEqual(plain.geometry, painted)
  for (const { geometry } of [plain, coloured]) {
    assert.ok(geometry instanceof T.BoxGeometry)
    assert.equal(geometry.parameters.height, 1)
    assert.equal(geometry.index.count, 36)
  }
})
