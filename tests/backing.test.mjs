import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {
  registerBacking,
  renderStatic,
  shareBacking,
  staticBatches,
} from '../src/renderer/staticBatches.ts'
import { reflectCamera, waterLevel } from '../src/renderer/riverCamera.ts'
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
  staticBatches(shopOccluders(), scene)(face)
  return function visible(x, y, z, { near = 0.02, mirror = false, shadow = false } = {}) {
    const camera = new T.PerspectiveCamera(70, 1, near, 100)
    if (!mirror) camera.layers.enable(3)
    camera.position.set(x, y, z).applyMatrix4(frame)
    camera.lookAt(new T.Vector3().applyMatrix4(frame))
    let drawn
    const renderer = {
      shadowMap: { needsUpdate: shadow, autoUpdate: false },
      getRenderTarget: () => null,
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

test('river relief rejection needs a complete backing above the reflected near plane', () => {
  for (const height of [5, waterLevel + 1]) {
    const frame = new T.Matrix4().makeTranslation(80, height, 0)
    const wall = new T.Box3(new T.Vector3(-2.85, -1.14, -0.74), new T.Vector3(2.85, 1.14, -0.003))
    const source = new T.InstancedMesh(new T.PlaneGeometry(2, 1.6), new T.MeshBasicMaterial(), 1)
    source.setMatrixAt(0, frame.clone().multiply(new T.Matrix4().makeTranslation(0, 0, 0.06)))
    registerBacking(source, frame, wall)
    const coarse = new T.InstancedMesh(source.geometry, source.material, 1)
    assert.throws(() => shareBacking(source, coarse), /Incompatible/)
    coarse.instanceMatrix = source.instanceMatrix
    shareBacking(source, coarse)
    coarse.layers.set(4)
    const scene = new T.Scene()
    scene.add(coarse)
    scene.updateMatrixWorld()
    staticBatches()(coarse)
    function visible(z, { shadow = false, both = true } = {}) {
      const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
      const mirror = new T.PerspectiveCamera()
      eye.rotation.order = 'YXZ'
      eye.position.set(80, 7, z)
      eye.lookAt(80, 2 * waterLevel - height, 0.06)
      eye.updateMatrixWorld()
      assert.ok(reflectCamera(eye, mirror))
      mirror.layers.enable(4)
      if (both) mirror.layers.enable(5)
      let drawn
      renderStatic(
        {
          shadowMap: { needsUpdate: shadow, autoUpdate: false },
          getRenderTarget: () => null,
          setRenderTarget() {},
          render() {
            drawn = coarse.visible
          },
        },
        scene,
        mirror,
      )
      assert.equal(coarse.visible, true)
      return drawn
    }
    assert.equal(visible(-100), height === waterLevel + 1)
    assert.equal(visible(100), true, 'front')
    assert.equal(visible(-1), true, 'visible under the edge')
    assert.equal(visible(-100, { shadow: true }), true)
    assert.equal(visible(-100, { both: false }), true)
  }
})
