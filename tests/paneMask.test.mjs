import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { paneMask, paneMasks, mirrorRipple, mirrorFrame, paneSpan } from '../src/renderer/paneMask.ts'
import { staticBatches } from '../src/renderer/staticBatches.ts'

test('The projected transom bound includes every edge under roll, crop and near clipping', () => {
  const box = new T.Box3(new T.Vector3(9.66, 3.35, -7.095), new T.Vector3(12.84, 4.95, -7.095))
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  eye.position.set(-103, 7, 10.77)
  eye.rotation.set(-0.14, -1.6057, 0.055, 'YXZ')
  eye.updateMatrixWorld()
  for (const zoom of [1, 2, 6]) {
    eye.setViewOffset(1440 * zoom, 900 * zoom, 720 * (zoom - 1), 450 * (zoom - 1), 1440, 900)
    const span = paneSpan(eye, box, 1440, 900)
    assert.equal(span < 20, zoom === 1)
    const start = box.min.clone().project(eye)
    for (let i = 0; i <= 20; i++)
      for (let j = 0; j <= 20; j++) {
        const p = new T.Vector3()
        p.set(9.66 + (3.18 * i) / 20, 3.35 + (1.6 * j) / 20, -7.095)
          .project(eye)
          .sub(start)
        assert.ok(Math.hypot(p.x * 720, p.y * 450) <= span + 1e-6)
      }
  }
  eye.position.set(11, 4, -7.095)
  eye.updateMatrixWorld()
  assert.equal(paneSpan(eye, box, 1440, 900), Infinity)
})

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
    const rect = prepare(scene, eye, projection, width, height)
    if (rect === null) return null
    frame(mirror, rect)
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

test('A gap skips only that row pass and reentry restores the mask', () => {
  for (const side of [-1, 1]) {
    const { eye, mirror, panes, project } = setup(side)
    eye.rotation.y = (-side * Math.PI) / 2
    eye.position.set(0, 3, -12.63)
    assert.ok(project())
    eye.position.z = -25
    assert.equal(project(), null)
    assert.equal(paneMasks.has(mirror), false)
    eye.position.z = -37.63
    assert.ok(project())

    // Missing instances and near crossings still need a full reflection.
    const unknown = paneMask(mirror, panes.material)
    assert.equal(unknown(new T.Scene(), eye, new T.Matrix4(), 960, 600), undefined)
    eye.position.set(side * 8.44, 3, -12.63)
    eye.rotation.y = 0
    assert.equal(project(), undefined)
  }
})
