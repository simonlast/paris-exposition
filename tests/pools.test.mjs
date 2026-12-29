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
  const look = (full, step = 0, still = false) => {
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
      still,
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
  // Whoever walks has the true mirror as well, and it neither leaves when they stop nor when they go on.
  const { mirrorShown, mirrorMoved, mirrorPart } = aroundUniforms
  assert.equal(mirrorShown.value, 1)
  assert.equal(mirrorMoved.value, 1)
  for (let i = 0; i < 60; i++) {
    look(false)
    assert.equal(mirrorShown.value, 1, `${i} pictures after a stop`)
    assert.ok(mirrorPart.value[0].z > 0)
  }
  // That of somebody at rest is seen from their own place, and no ray has to be followed in it.
  assert.equal(mirrorMoved.value, 0)
  look(false, 0.01)
  assert.equal(mirrorShown.value, 1)
  assert.equal(mirrorMoved.value, 1)
  // A photograph has its own, at once, and gives the walk back what it had.
  look(false, 0, true)
  assert.equal(mirrorShown.value, 1)
  assert.equal(mirrorMoved.value, 0)
  look(false, 0.01)
  // A leap leaves it behind.
  for (let i = 0; i < 6; i++) look(false, i ? 0.01 : 3)
  assert.ok(mirrorShown.value < 1)
})

test('A pool that comes into view while somebody stands still gets its true mirror', () => {
  addWater(new T.PlaneGeometry(6, 20).rotateX(-Math.PI / 2), new T.Matrix4().makeTranslation(0, 0, -300))
  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(60, 1.6, 0.1, 1000),
    pools = poolPictures(scene)
  eye.position.set(6, 1.6, -294)
  eye.lookAt(0, 0, -300)
  eye.updateMatrixWorld()
  const frustum = new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
  )
  const { mirrorShown } = aroundUniforms
  // As the page does: it asks on only as long as something is left to do, or what is hidden has changed.
  let hides = true,
    drawn = 0
  const look = () =>
    pools.step({
      renderer: { ...renderer, render: () => void drawn++ },
      scene,
      eye,
      frustum,
      light: 'day',
      still: false,
      busy: false,
      full: false,
      hidden: () => hides,
      plant() {},
    })
  for (let i = 0; i < 400 && look(); i++);
  assert.equal(mirrorShown.value, 0)
  hides = false
  for (let i = 0; i < 400 && look(); i++);
  assert.equal(mirrorShown.value, 1)
  // It is drawn once, and then nothing more.
  drawn = 0
  for (let i = 0; i < 40; i++) assert.equal(look(), false)
  assert.equal(drawn, 0)
})

test('Sheets that touch share a picture, unless one asks for its own', () => {
  const canal = new T.PlaneGeometry(10, 1).rotateX(-Math.PI / 2),
    basin = new T.PlaneGeometry(3, 3).rotateX(-Math.PI / 2)
  const at = (x) => new T.Matrix4().makeTranslation(x, 0, 100)
  addWater(canal, at(0))
  addWater(basin, at(-7))
  addWater(basin, at(7), false, false, 0, [0, 0], true)
  const seats = poolPictures(new T.Scene())
    .pools.filter(({ spot }) => spot.z > 90)
    .map(({ box }) => [box.min.x, box.max.x])
  assert.deepEqual(seats, [
    [-8.5, 5],
    [5.5, 8.5],
  ])
})
