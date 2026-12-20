import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { paneMask, paneMasks, mirrorRipple, mirrorFrame } from '../src/renderer/paneMask.ts'
import { staticBatches } from '../src/renderer/staticBatches.ts'

function setup(side) {
  const scene = new T.Scene()
  const panes = new T.InstancedMesh(new T.PlaneGeometry(3.61, 3.354), new T.MeshBasicMaterial(), 3)
  // Two ordinary bays and one short recessed bay.
  const positions = [
    [8.49, 3, -12.63],
    [8.49, 2.55, -37.63],
    [8.524, 2.5, -57],
  ]
  positions.forEach(([x, y, z], i) =>
    panes.setMatrixAt(
      i,
      new T.Matrix4().makeRotationY((-side * Math.PI) / 2).setPosition(side * x, y, z),
    ),
  )
  scene.add(panes)
  scene.updateMatrixWorld()
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  const mirror = new T.PerspectiveCamera()
  const prepare = paneMask(mirror, panes.material)
  const frame = mirrorFrame(scene)
  function project(width = 960, height = 600) {
    eye.updateMatrixWorld()
    mirror.copy(eye)
    mirror.position.x = 2 * side * 8.49 - eye.position.x
    mirror.rotation.y *= -1
    mirror.projectionMatrix.elements[8] *= -1
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
    mirror.updateMatrixWorld()
    const projection = new T.Matrix4().multiplyMatrices(
      mirror.projectionMatrix,
      mirror.matrixWorldInverse,
    )
    const before = projection.clone()
    frame(mirror, prepare(scene, eye, projection, width, height))
    assert.ok(before.equals(projection))
    return paneMasks.get(mirror)
  }
  return { scene, eye, mirror, panes, project, border: scene.children.at(-1) }
}

test('Each visible pane retains the full ripple and filter footprint, including shifted crops', () => {
  for (const side of [-1, 1]) {
    const { eye, mirror, panes, project, border } = setup(side)
    const m = new T.Matrix4()
    let checks = 0
    for (let i = 0; i < 25; i++) {
      eye.position.set(side * (i % 5) * 1.65, 3.12, i * 1.32 - 9)
      eye.rotation.set(0.14 * Math.sin(i), -0.42 * side * Math.cos(i), 0, 'YXZ')
      const width = i % 2 ? 540 : 960,
        height = i % 2 ? 618 : 600
      if (i % 2) eye.setViewOffset(2140, 1400, 420 + i * 28, 275, 940, 810)
      else eye.clearViewOffset()
      const visible = project(width, height)
      if (!visible) continue
      for (let j = 0; j < panes.count; j++) {
        panes.getMatrixAt(j, m)
        for (let u = -2; u <= 2; u++)
          for (let v = -2; v <= 2; v++) {
            const point = new T.Vector3((u * 3.61) / 4, (v * 3.354) / 4, 0).applyMatrix4(m)
            const p = point.clone().project(eye)
            if (Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) >= 1) continue
            const q = point.project(mirror)
            for (const a of [-1, 1])
              for (const b of [-1, 1])
                for (const depth of [-0.75, 0.985, 0.9995]) {
                  const sample = new T.Vector3(
                    T.MathUtils.clamp(q.x + a * (2 * mirrorRipple + 2 / width), -1, 1),
                    T.MathUtils.clamp(q.y + b * (2 * mirrorRipple + 2 / height), -1, 1),
                    depth,
                  ).unproject(mirror)
                  assert.ok(visible(new T.Box3(sample, sample)))
                  const rect = border.material.uniforms.bounds.value
                  const probe = sample.project(mirror)
                  assert.ok(mirror.layers.test(border.layers))
                  assert.ok(probe.x >= rect.x - 1e-8 && probe.x <= rect.y + 1e-8)
                  assert.ok(probe.y >= rect.z - 1e-8 && probe.y <= rect.w + 1e-8)
                  checks++
                }
          }
      }
    }
    assert.ok(checks > 3000)
  }
})

test('The pane mask trims only the reflecting camera and clears on a near crossing', () => {
  const { scene, eye, mirror, project, border } = setup(1)
  eye.position.set(0, 3, 10)
  assert.ok(project())
  assert.ok(mirror.layers.test(border.layers))
  assert.ok(!eye.layers.test(border.layers))
  assert.ok(!border.material.colorWrite && border.material.depthWrite && !border.castShadow)
  assert.equal(border.geometry.index.count, 48)
  const mesh = new T.InstancedMesh(new T.SphereGeometry(0.15, 32, 20), new T.MeshBasicMaterial(), 2)
  mesh.setMatrixAt(0, new T.Matrix4().makeTranslation(0, 3, -35.26))
  mesh.setMatrixAt(1, new T.Matrix4().makeTranslation(16.98, 3, -35.26))
  staticBatches()(mesh)
  const count = (camera) => {
    mesh.onBeforeRender(null, scene, camera)
    const n = mesh.count
    mesh.onAfterRender(null, scene, camera)
    assert.equal(mesh.count, 2)
    return n
  }
  assert.equal(count(mirror), 1)
  assert.equal(count(eye), 2)
  assert.equal(count(mirror.clone()), 2)
  eye.position.set(8.44, 3, -12.63)
  assert.equal(project(), undefined)
  assert.equal(paneMasks.has(mirror), false)
  assert.ok(!mirror.layers.test(border.layers))
})
