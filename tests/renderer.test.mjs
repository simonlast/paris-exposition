import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { refine } from '../src/renderer/surfaces.ts'
import { daylight } from '../src/renderer/daylight.ts'
import { sunlight } from '../src/renderer/sunlight.ts'

test('Tessellation preserves metre-scale castings, unit envelopes and normals', () => {
  for (const part of [
    new T.CylinderGeometry(0.696, 0.696, 0.012, 128, 1, true),
    new T.CylinderGeometry(0.006, 0.015, 0.048),
    new T.BoxGeometry(0.3, 0.2, 0.1),
  ]) {
    assert.equal(refine(part, 1, 1, 1), part)
  }
  const box = new T.BoxGeometry()
  const refined = refine(box, 1.15, 0.72, 0.021)
  assert.equal(refine(box, 1.15, 0.72, 0.021), refined)
  refined.computeBoundingBox()
  assert.deepEqual(refined.boundingBox.getSize(new T.Vector3()).toArray(), [1, 1, 1])
  assert.ok(refined.attributes.position.count > box.attributes.position.count)
  const n = new T.Vector3()
  for (let i = 0; i < refined.attributes.normal.count; i++) {
    assert.ok(Math.abs(n.fromBufferAttribute(refined.attributes.normal, i).length() - 1) < 1e-5)
  }
  const tube = refine(new T.CylinderGeometry(1, 1, 1, 12), 0.02, 0.71, 0.02)
  assert.equal(tube.parameters.radialSegments, 12)
  assert.ok(tube.parameters.heightSegments > 1)
})

test('The local shadow pass follows sun direction, restores state and retries interrupted draws', () => {
  const field = sunlight(new T.Vector3(), 4, 1)
  const scene = new T.Scene(),
    sun = new T.DirectionalLight()
  const previous = (scene.overrideMaterial = new T.MeshBasicMaterial())
  let draws = 0,
    target = 'previous'
  const renderer = {
    getRenderTarget: () => target,
    setRenderTarget: (t) => {
      target = t
    },
    render: (s, eye) => {
      assert.notEqual(s.overrideMaterial, previous)
      assert.equal(target.depthTexture, field.depth)
      eye.updateMatrixWorld()
      if (++draws === 2) throw Error('interrupted')
    },
  }
  sun.position.set(2, 3, 4)
  field.update(renderer, scene, sun)
  const matrix = field.matrix.clone()
  sun.position.z += 12
  sun.target.position.z += 12
  field.update(renderer, scene, sun)
  assert.equal(draws, 1)
  sun.position.x = -2
  assert.throws(() => field.update(renderer, scene, sun), /interrupted/)
  assert.equal(target, 'previous')
  assert.equal(scene.overrideMaterial, previous)
  field.update(renderer, scene, sun)
  assert.equal(draws, 3)
  assert.ok(!field.matrix.equals(matrix))
})

test('Packed visibility has two bytes per vertex and isolates the lit materials', () => {
  const source = new T.MeshStandardMaterial()
  const sun = sunlight(new T.Vector3(), 4, 1)
  const make = () => [1, 1].map((n) => new T.InstancedMesh(new T.PlaneGeometry(), source, n))
  const [a, b] = make()
  const finish = (m) => m.clone()
  daylight(
    [a, b],
    Uint8Array.from({ length: 16 }, (_, i) => i),
    sun,
    finish,
  )
  assert.deepEqual(Array.from(a.geometry.attributes.data.array), [0, 1, 2, 3, 4, 5, 6, 7])
  assert.deepEqual(Array.from(b.geometry.attributes.data.array), [8, 9, 10, 11, 12, 13, 14, 15])
  // Nothing that a shape in pieces can't keep: no list by copy, no corner asked for by its number.
  assert.ok(Object.values(a.geometry.attributes).every((one) => !one.isInstancedBufferAttribute))
  const shader = { vertexShader: T.ShaderLib.standard.vertexShader, fragmentShader: '', uniforms: {} }
  a.material.onBeforeCompile(shader)
  assert.ok(!shader.vertexShader.includes('gl_VertexID'))
  assert.equal(a.material, b.material)
  assert.notEqual(a.material, source)
  assert.throws(() => daylight(make(), new Uint8Array(15), sun, finish), /length/)
})
