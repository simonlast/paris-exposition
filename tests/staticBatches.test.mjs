import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { renderStatic, seenThrough, standsStill, tooSmall } from '../src/renderer/staticBatches.ts'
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

test('A mirror leaves out what is smaller than a share of its distance, and water seen from below', () => {
  const mesh = new T.Mesh(),
    bounds = new T.Box3(new T.Vector3(-1, 0, -1), new T.Vector3(1, 1, 1))
  const from = (z, y = 0.5) => tooSmall({ mesh, bounds }, new T.Vector3(0, y, z), 0.01)
  // It is 3 m from corner to corner, so the limit is 300 m from its side.
  assert.equal(from(300), false)
  assert.equal(from(302), true)
  assert.equal(from(-302), true)
  assert.equal(from(0), false, 'Whoever stands in it sees it')
  mesh.userData.facesUp = true
  assert.equal(from(10, -5), true)
  assert.equal(from(10, 5), false)
  assert.equal(tooSmall({ mesh, bounds: new T.Box3() }, new T.Vector3(), 0.01), false, 'Of unknown size')
})

test('It leaves out panes, but never the sky', () => {
  const pane = new T.Mesh(new T.PlaneGeometry(), new T.MeshBasicMaterial({ transparent: true }))
  assert.equal(seenThrough(pane), true)
  assert.equal(seenThrough(new T.Mesh(pane.geometry, [new T.MeshBasicMaterial(), pane.material])), true)
  assert.equal(seenThrough(new T.Mesh()), false)
  pane.renderOrder = 100
  assert.equal(seenThrough(pane), false)
})
