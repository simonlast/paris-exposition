import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/renderer/water.ts'
import { addWater, aroundUniforms, poolPictures } from '../src/renderer/around.ts'

// Everything but the card: what is asked of it, not what it draws.
const renderer = {
  autoClear: true,
  coordinateSystem: T.WebGLCoordinateSystem,
  shadowMap: { needsUpdate: false, autoUpdate: false },
  domElement: { width: 1280, height: 800 },
  properties: { get: () => ({}) },
  info: { render: { frame: 0 } },
  getContext: () => ({ clearBufferfv() {}, getExtension: () => null }),
  getRenderTarget: () => null,
  setRenderTarget() {},
  render() {},
  clear() {},
}

test('Who stands by a pool has its picture at the first step, also once something new stands in the fair', () => {
  const water = new T.PlaneGeometry(6, 20).rotateX(-Math.PI / 2)
  addWater(water, new T.Matrix4())
  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(60, 1.6, 0.1, 1000),
    frustum = new T.Frustum(),
    pools = poolPictures(scene)
  eye.position.set(6, 1.6, 6)
  eye.lookAt(0, 0, 0)
  const look = (full, step = 0) => {
    eye.position.x += step
    eye.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
    )
    return pools.step({
      renderer,
      scene,
      eye,
      frustum,
      light: 'day',
      still: false,
      busy: false,
      full,
      hidden: () => false,
      plant() {},
    })
  }
  // The strength of the picture that a walker sees in the water.
  const shown = () => aroundUniforms.aroundFrom.value[0].w
  let pictures = 0
  // Shapes are sent all the time, and still it does not take long.
  while ((look(true) || shown() < 1) && pictures < 1000) pictures++
  assert.equal(shown(), 1)
  assert.ok(pictures < 150, `${pictures} pictures`)
  assert.equal(pools.waiting(), false)
  pools.renew()
  for (let i = 0; i < 300; i++) {
    look(true, i > 5 ? 0.01 : 0)
    assert.equal(shown(), 1, `${i} pictures after something new came`)
  }
})
