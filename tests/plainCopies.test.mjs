import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { plainly } from '../src/marquetry/plain.ts'

// Pages without WebGPU draw copies of each level. Beds once stood there without sun, as their shade was
// taken for a number up to 255.
test('What a list of bytes stands for is the same in the copies of every level', () => {
  const shape = new T.BoxGeometry()
  shape.setAttribute('dim', new T.InstancedBufferAttribute(Uint8Array.of(51, 0, 0, 255), 4, true))
  shape.setAttribute('kind', new T.InstancedBufferAttribute(Uint8Array.of(7), 1))
  const scene = new T.Scene(),
    mesh = new T.InstancedMesh(shape, new T.MeshStandardMaterial(), 1)
  mesh.setMatrixAt(0, new T.Matrix4())
  mesh.computeBoundingSphere()
  scene.add(mesh)
  const all = new T.Frustum()
  for (const plane of all.planes) plane.constant = 1e6
  plainly(scene, mesh, [{ error: 0, shape: () => shape }])(new T.Vector3(0, 0, 5), all, () => 1)
  const drawn = scene.children.filter((one) => one !== mesh)
  assert.ok(drawn.length)
  for (const { geometry } of drawn) {
    assert.ok(Math.abs(geometry.attributes.dim.getX(0) - 0.2) < 1e-6)
    assert.equal(geometry.attributes.kind.getX(0), 7)
  }
})
