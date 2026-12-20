import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { measure, trackGeometry } from '../tools/geometryMemory.mjs'

test('Shared views, distinct uploads and discarded buffers are measured separately', () => {
  const install = T.BufferGeometry.prototype.setAttribute
  const trace = trackGeometry()
  try {
    const scene = new T.Scene()
    const g = new T.BufferGeometry()
    const storage = new Float32Array(32)
    const first = storage.subarray(0, 9)
    const tmp = new T.BufferAttribute(new Float32Array(8), 2)
    g.setAttribute('position', new T.BufferAttribute(first, 3))
    g.setAttribute('normal', new T.BufferAttribute(first, 3))
    g.setAttribute('uv', tmp)
    g.setAttribute('uv', new T.BufferAttribute(storage.subarray(9, 15), 2))
    g.setIndex([0, 1, 2])
    const a = new T.InstancedMesh(g, undefined, 2)
    const b = new T.InstancedMesh(g, undefined, 2)
    b.instanceMatrix = a.instanceMatrix
    b.count = 0
    scene.add(a, b)
    const stats = measure(scene, trace)
    const total = trace.stop()
    assert.deepEqual(stats, {
      objects: 2,
      shapes: 1,
      bytes: 36 + 24 + 6 + 128,
      allocated: 128 + 6 + 128,
      upload: 36 + 36 + 24 + 6 + 128,
    })
    assert.equal(total - stats.allocated, 32 + 128)
    assert.equal(T.BufferGeometry.prototype.setAttribute, install)
  } finally {
    trace.stop()
  }
})
test('The assembled bound check rejects a retained stale box', () => {
  const g = new T.BoxGeometry()
  g.computeBoundingBox()
  g.attributes.position.setY(0, 0.62)
  assert.throws(() => measure(new T.Mesh(g)), /Invalid bounds/)
})
