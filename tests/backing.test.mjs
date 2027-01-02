import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { registerBacking, renderStatic, standsStill, wallsOf } from '../src/renderer/staticBatches.ts'
import { shopOccluders } from '../src/renderer/occluders.ts'

function fixture(angle = 0) {
  const scene = new T.Scene()
  const frame = new T.Matrix4().makeRotationY(angle).setPosition(12, 5, -3)
  const wall = new T.Box3(new T.Vector3(-2.85, -1.14, -0.74), new T.Vector3(2.85, 1.14, -0.003))
  const face = new T.InstancedMesh(new T.PlaneGeometry(2.754, 1.73), new T.MeshBasicMaterial(), 1)
  face.setMatrixAt(0, frame.clone().multiply(new T.Matrix4().makeTranslation(0, 0, 0.06)))
  scene.add(face)
  scene.updateMatrixWorld()
  registerBacking(face, frame, wall)
  wallsOf(scene, shopOccluders())
  standsStill(face)
  return function visible(x, y, z, { near = 0.02, mirror = false, shadow = false } = {}) {
    const camera = new T.PerspectiveCamera(70, 1, near, 100)
    if (!mirror) camera.layers.enable(3)
    camera.position.set(x, y, z).applyMatrix4(frame)
    camera.lookAt(new T.Vector3().applyMatrix4(frame))
    let drawn
    const renderer = {
      shadowMap: { needsUpdate: shadow, autoUpdate: false },
      getRenderTarget: () => null,
      getCurrentViewport() {},
      setRenderTarget() {},
      render() {
        drawn = face.visible
      },
    }
    renderStatic(renderer, scene, camera)
    assert.equal(face.visible, true, 'visibility must be restored before the next pass')
    return drawn
  }
}

test('only a complete projection inside the backing can hide a fixed relief', () => {
  for (const angle of [0, 0.59, -Math.PI / 2]) {
    const visible = fixture(angle)
    assert.equal(visible(0, 0, -7), false)
    assert.equal(visible(4, 2, -8), false)
    assert.equal(visible(0, 0, 3), true)
    assert.equal(visible(0, 0, -0.6), true)
    assert.equal(visible(0, 0, -1, { near: 0.8 }), true)
    for (const side of [-1, 1]) {
      assert.equal(visible(32 * side, 0, -1), true)
      assert.equal(visible(0, 8 * side, -1), true)
    }
    assert.equal(visible(0, 0, -7, { mirror: true }), true)
    assert.equal(visible(0, 0, -7, { shadow: true }), true)
  }
})
