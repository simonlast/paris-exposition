import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { refine } from '../src/renderer/surfaces.ts'
import { reduceGrid, detailSet, reflectedRow, folding } from '../src/renderer/detail.ts'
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

test('Reduced indices span the last partial cell, preserve winding and measure a lost peak', () => {
  const g = new T.PlaneGeometry(5, 7, 5, 7)
  const { coarse, delta } = reduceGrid(g, 3)
  assert.ok(delta.length() < 1e-6)
  assert.equal(coarse.attributes.position, g.attributes.position)
  assert.equal(coarse.index.count, 36)
  const tri = new T.Triangle()
  let area = 0
  for (let i = 0; i < coarse.index.count; i += 3) {
    const [a, b, c] = coarse.index.array.slice(i, i + 3)
    tri.setFromAttributeAndIndices(g.attributes.position, a, b, c)
    assert.ok(tri.getNormal(new T.Vector3()).z > 0.999)
    area += tri.getArea()
  }
  assert.equal(area, 35)
  g.attributes.position.setZ(7, 0.25)
  assert.equal(reduceGrid(g, 3).delta.z, 0.25)
})

test('Detail follows projected error, retains hysteresis and respects a shifted photo crop', () => {
  const scene = new T.Scene(),
    levels = detailSet(scene)
  const g = new T.PlaneGeometry(1, 1, 64, 60)
  g.attributes.position.setZ(66, 0.05)
  const mesh = new T.InstancedMesh(g, new T.MeshStandardMaterial(), 1)
  mesh.layers.set(1)
  scene.add(mesh)
  levels.register(mesh, 1, false)
  const mirror = scene.children[1]
  assert.equal(mirror.instanceMatrix, mesh.instanceMatrix)
  assert.ok(mirror.layers.isEnabled(reflectedRow(1)) && !mirror.layers.isEnabled(1))
  const eye = new T.PerspectiveCamera(60, 1, 0.1, 2000)
  const at = (pixels) => {
    eye.position.z =
      mesh.boundingSphere.center.z +
      mesh.boundingSphere.radius +
      (eye.projectionMatrix.elements[5] * 450 * 0.05) / pixels
    eye.updateMatrixWorld()
    levels.select(eye, 900)
    return mesh.geometry
  }
  assert.equal(at(0.9), g)
  assert.equal(at(0.7), mirror.geometry)
  assert.equal(at(0.9), mirror.geometry)
  assert.equal(at(1.1), g)
  assert.equal(at(0.65), mirror.geometry)
  eye.setViewOffset(2560, 1900, 635, 913, 200, 180)
  levels.select(eye, 900)
  assert.equal(mesh.geometry, g)
  assert.notEqual(mirror.geometry, g)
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

test('Packed visibility has two bytes per vertex per instance and isolates the lit materials', () => {
  const source = new T.MeshStandardMaterial()
  const sun = sunlight(new T.Vector3(), 4, 1)
  const make = () => [2, 1].map((n) => new T.InstancedMesh(new T.PlaneGeometry(), source, n))
  const [a, b] = make()
  const finish = (m) => m.clone()
  daylight([a, b], new Uint8Array(24), sun, finish)
  assert.deepEqual(Array.from(a.geometry.attributes.lightOffset.array), [0, 4])
  assert.equal(b.geometry.attributes.lightOffset.getX(0), 8)
  assert.equal(a.material, b.material)
  assert.notEqual(a.material, source)
  assert.throws(() => daylight(make(), new Uint8Array(23), sun, finish), /length/)
})

test('Equal carving topology shares indices, never the estimated displacement', () => {
  const a = new T.PlaneGeometry(1, 1, 5, 7)
  const b = new T.PlaneGeometry(1, 1, 5, 7)
  b.setIndex(a.index)
  b.attributes.position.setZ(7, 0.25)
  const flat = reduceGrid(a, 3)
  const relief = reduceGrid(b, 3)
  assert.equal(flat.coarse.index, relief.coarse.index)
  assert.notEqual(flat.coarse.attributes.normal, relief.coarse.attributes.normal)
  assert.ok(flat.delta.length() < 1e-6)
  assert.equal(relief.delta.z, 0.25)
  const closer = reduceGrid(b, 2)
  assert.notEqual(closer.coarse.index, relief.coarse.index)
  assert.equal(closer.coarse.index.count, 3 * 4 * 6)
  assert.equal(relief.coarse.index.count, 2 * 3 * 6)
})

test('Cast response stays continuous through both index thresholds and leaves reflections fixed', () => {
  const scene = new T.Scene(),
    levels = detailSet(scene)
  const g = folding(new T.PlaneGeometry(1, 1, 64, 60))
  g.attributes.position.setZ(66, 0.05)
  g.setAttribute(
    'color',
    new T.BufferAttribute(new Uint8Array(3 * g.attributes.position.count).fill(255), 3, true),
  )
  const mesh = new T.InstancedMesh(g, new T.MeshStandardMaterial(), 1)
  scene.add(mesh)
  levels.register(mesh, 1, false)
  const fine = mesh.geometry,
    mirror = scene.children[1].geometry
  const weight = fine.attributes.handoff
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  function at(px) {
    eye.position.z =
      mesh.boundingSphere.center.z +
      mesh.boundingSphere.radius +
      (eye.projectionMatrix.elements[5] * 300 * 0.05) / px
    eye.updateMatrixWorld()
    levels.select(eye, 600)
    assert.equal(mirror.attributes.handoff.getX(0), 0)
    return mesh.geometry
  }
  assert.equal(at(1.04), fine)
  assert.equal(weight.getX(0), 0)
  assert.equal(at(0.94), fine)
  assert.ok(weight.getX(0) > 0.4 && weight.getX(0) < 0.6)
  assert.equal(at(0.83), fine)
  assert.equal(weight.getX(0), 1)
  const version = weight.version
  assert.equal(at(0.79), mirror)
  assert.equal(at(0.83), mirror)
  assert.equal(weight.version, version)
  assert.equal(at(0.87), fine)
  assert.ok(weight.getX(0) > 0.98)
})
