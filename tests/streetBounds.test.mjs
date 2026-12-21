import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { detailSet, eyeDetail, folding, reflectedRow } from '../src/renderer/detail.ts'
import { paneMasks } from '../src/renderer/paneMask.ts'

function draw(scene, camera, mesh) {
  camera.updateMatrixWorld()
  mesh.updateMatrixWorld()
  const count = mesh.count
  const matrices = mesh.instanceMatrix,
    layers = mesh.layers.mask
  mesh.onBeforeRender(null, scene, camera)
  const drawn = mesh.count
  mesh.onAfterRender(null, scene, camera)
  assert.equal(mesh.count, count, 'later cameras and shadow casters need the full batch')
  assert.equal(mesh.instanceMatrix, matrices)
  assert.equal(mesh.layers.mask, layers)
  assert.equal(mesh.visible, true)
  return drawn
}

test('An eye, shifted mirror and shadow camera can trim a static suffix without reordering', () => {
  const scene = new T.Scene(),
    levels = detailSet(scene)
  const g = new T.PlaneGeometry(1, 1, 64, 60)
  g.attributes.position.setZ(66, 0.1)
  const mesh = new T.InstancedMesh(g, new T.MeshStandardMaterial(), 3)
  mesh.layers.set(1)
  for (let i = 0; i < 3; i++) mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(i * 10, 0, -10))
  const before = mesh.instanceMatrix.array.slice()
  scene.add(mesh)
  levels.register(mesh, 1, false)
  const mirror = scene.children[1]
  const eye = new T.PerspectiveCamera(45, 1, 0.12, 2500)
  assert.equal(draw(scene, eye, mesh), 1)
  eye.position.x = 20
  assert.equal(draw(scene, eye, mesh), 3)
  eye.position.x = 5
  eye.setViewOffset(3000, 1000, 1000, 0, 1000, 1000)
  assert.ok(
    new T.Frustum()
      .setFromProjectionMatrix(
        new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
      )
      .intersectsObject(mesh),
  )
  assert.equal(draw(scene, eye, mesh), 0)
  eye.setViewOffset(3000, 1000, 1600, 0, 1000, 1000)
  assert.equal(draw(scene, eye, mirror), 2)
  assert.ok(mirror.layers.isEnabled(reflectedRow(1)))
  assert.equal(draw(scene, new T.OrthographicCamera(-25, 25, 2, -2, 0.12, 25), mesh), 3)
  assert.deepEqual(mesh.instanceMatrix.array, before)
})

test('A moving sun keeps offscreen casters and restores every shadow draw before the next pass', () => {
  const scene = new T.Scene()
  const mesh = new T.InstancedMesh(new T.SphereGeometry(1, 24, 12), new T.MeshStandardMaterial(), 5)
  for (let i = 0; i < mesh.count; i++)
    mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(i * 10, 0, -10))
  mesh.castShadow = true
  scene.add(mesh)
  detailSet(scene).register(mesh, 1, false)
  const before = mesh.instanceMatrix.array.slice()
  const mirror = new T.PerspectiveCamera(45, 1, 0.12, 2500)
  paneMasks.set(mirror, () => false)
  assert.equal(draw(scene, mirror, mesh), 0)
  const sun = new T.DirectionalLight()
  Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 })
  sun.shadow.camera.updateProjectionMatrix()
  for (const [x, expected] of [
    [0, 1],
    [40, 5],
    [15, 0],
    [20, 3],
    [32.999, 4],
    [10, 2],
  ]) {
    sun.position.set(x, 0, 5)
    sun.target.position.set(x, 0, -10)
    sun.updateMatrixWorld()
    sun.target.updateMatrixWorld()
    sun.shadow.updateMatrices(sun)
    mesh.onBeforeShadow(null, mesh, mirror, sun.shadow.camera)
    assert.equal(mesh.count, expected, 'caster prefix at ' + x)
    mesh.onAfterShadow(null, mesh, mirror, sun.shadow.camera)
    assert.equal(mesh.count, 5)
    assert.equal(draw(scene, mirror, mesh), 0)
  }
  mirror.position.x = 40
  paneMasks.delete(mirror)
  assert.equal(draw(scene, mirror, mesh), 5)
  assert.deepEqual(mesh.instanceMatrix.array, before)
})

test('Static bounds retain every visible instance across transformed and off-axis views', () => {
  const scene = new T.Scene(),
    levels = detailSet(scene)
  const mesh = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshStandardMaterial(), 39)
  const o = new T.Object3D()
  for (let i = 0; i < mesh.count; i++) {
    o.position.set(i - 19, Math.sin(i), -5 - Math.cos(i))
    o.scale.set(0.23, 0.6, 0.5)
    o.rotation.set(0.03 * i, 0.12 * i, -0.07 * i)
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
  }
  mesh.rotation.y = 0.14
  mesh.position.z = -3
  scene.add(mesh)
  levels.register(mesh, 2, true)
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  const matrix = new T.Matrix4(),
    clip = new T.Matrix4()
  let trimmed = 0
  for (let i = 0; i < 40; i++) {
    eye.position.set(i - 19, 0.2, 1)
    eye.rotation.y = 0.4 * Math.sin(i * 0.42)
    eye.setViewOffset(2560, 1900, 630 + i * 6, 627, 750, 675)
    eye.updateMatrixWorld()
    levels.select(eye, 675)
    const f = new T.Frustum().setFromProjectionMatrix(
      clip.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
    )
    for (const object of scene.children) {
      const n = draw(scene, eye, object)
      trimmed += object.count - n
      const shape = object.geometry
      if (!shape.boundingBox) shape.computeBoundingBox()
      for (let k = n; k < object.count; k++) {
        object.getMatrixAt(k, matrix)
        const b = shape.boundingBox.clone().applyMatrix4(matrix).applyMatrix4(object.matrixWorld)
        // World AABBs can overlap even when the transformed box does not.
        const v = new T.Vector3()
        if (f.intersectsBox(b))
          for (let j = 0; j < shape.attributes.position.count; j++) {
            v.fromBufferAttribute(shape.attributes.position, j)
              .applyMatrix4(matrix)
              .applyMatrix4(object.matrixWorld)
            assert.ok(!f.containsPoint(v), 'trimmed a visible vertex')
          }
      }
    }
  }
  assert.ok(trimmed > 500)
})

test('Repeated carvings share the reduced grid but keep independent projected-error choices', () => {
  const scene = new T.Scene(),
    levels = detailSet(scene)
  const g = new T.PlaneGeometry(1, 1, 64, 60)
  g.attributes.position.setZ(66, 0.12)
  for (const [row, z] of [
    [1, -4],
    [2, -300],
  ]) {
    const mesh = new T.InstancedMesh(g, new T.MeshStandardMaterial(), 1)
    mesh.setMatrixAt(0, new T.Matrix4().makeTranslation(0, 0, z))
    scene.add(mesh)
    levels.register(mesh, row, false)
  }
  const [near, mirrorA, far, mirrorB] = scene.children
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  levels.select(eye, 900)
  assert.equal(near.geometry, g)
  assert.equal(far.geometry, mirrorB.geometry)
  assert.equal(mirrorA.geometry, mirrorB.geometry)
  assert.equal(mirrorA.geometry.attributes.position, g.attributes.position)
  assert.notEqual(near.instanceMatrix, far.instanceMatrix)
  assert.notEqual(mirrorA.instanceMatrix, mirrorB.instanceMatrix)
})

test('Archive views choose fresh detail independently and preserve the walk transition', () => {
  for (const folded of [true, false]) {
    const scene = new T.Scene()
    const detail = detailSet(scene)
    const g = new T.PlaneGeometry(1, 1, 64, 60)
    g.attributes.position.setZ(66, 0.12)
    if (folded) {
      g.setAttribute(
        'color',
        new T.BufferAttribute(new Uint8Array(3 * g.attributes.position.count), 3, true),
      )
      folding(g)
    }
    const mesh = new T.InstancedMesh(g, new T.MeshStandardMaterial(), 1)
    scene.add(mesh)
    detail.register(mesh, 2, false)
    const coarse = scene.children[1].geometry
    const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
    function show(z, fixed) {
      eye.position.z = z
      detail.select(eye, 900, fixed)
      return mesh.geometry === coarse
    }
    // At 125 m the projected error lies between 0.8 and 0.86 px.
    for (const [z, low] of [
      [200, true],
      [60, false],
    ]) {
      assert.equal(show(z), low)
      assert.equal(show(125), low)
      assert.equal(show(125, true), false)
      assert.equal(show(low ? 60 : 200, true), !low)
      assert.equal(show(125, true), false)
      assert.equal(show(125), low)
    }
  }
})

test('Eye detail is ready for the first shadow pass and isolated from plate visits', () => {
  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera()
  const lod = new T.LOD()
  lod.layers.set(3)
  lod.addLevel(new T.Object3D(), 0).addLevel(new T.Object3D(), 10, 0.1)
  const mirror = lod.clone()
  mirror.layers.set(4)
  scene.add(lod, mirror)
  scene.updateMatrixWorld()
  const select = eyeDetail(scene, 3)
  assert.equal(lod.autoUpdate, false)
  assert.equal(mirror.autoUpdate, true)
  function check(z, fixed, expected) {
    eye.position.z = z
    eye.updateMatrixWorld()
    select(eye, fixed)
    assert.equal(lod.getCurrentLevel(), expected)
    assert.deepEqual(
      lod.levels.map((l) => l.object.visible),
      [!expected, !!expected],
    )
  }
  check(9.5, false, 0)
  check(11, false, 1)
  check(9.5, false, 1)
  check(9.5, true, 0)
  check(11, true, 1)
  check(9.5, true, 0)
  check(9.5, false, 1)
  check(8, false, 0)
  check(11, true, 1)
  check(9.5, false, 0)
})
