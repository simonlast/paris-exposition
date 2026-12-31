import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { between, cutsOf } from '../src/renderer/windows.ts'

const eye = new T.PerspectiveCamera(60, 1, 0.1, 100)
eye.updateMatrixWorld()
/** A part of the view, from -1 to 1 each way. */
const part = (x0, x1, y0, y1) => {
  const cut = new T.Matrix4()
    .makeScale(2 / (x1 - x0), 2 / (y1 - y0), 1)
    .setPosition(-(x0 + x1) / (x1 - x0), -(y0 + y1) / (y1 - y0), 0)
  return new T.Frustum().setFromProjectionMatrix(
    cut.multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse),
  )
}
const box = (x, y, z, r) =>
  new T.Box3(new T.Vector3(x - r, y - r, z - r), new T.Vector3(x + r, y + r, z + r))

test('What stands whole in a window is not cut, and what stands in none is left out', () => {
  assert.deepEqual(cutsOf(box(0, 0, -20, 1), [part(-1, 1, -1, 1)]), [])
  assert.equal(cutsOf(box(0, 9, -20, 1), [part(-1, 1, -0.2, 0.2)]), undefined)
  assert.deepEqual(cutsOf(box(0, 0, -20, 1), [part(0.5, 1, -1, 1), part(-1, 1, -1, 1)]), [])
})

test('Of a tree in a narrow strip only what may show there stays, and nothing that shows is lost', () => {
  const windows = [part(-1, 1, -0.05, 0.05), part(0.6, 0.8, -1, 1)]
  const cuts = cutsOf(box(5, 0, -20, 8), windows)
  assert.equal(cuts.length, 2)
  let kept = 0,
    all = 0
  const at = new T.Vector3()
  for (let x = -3; x <= 13; x++)
    for (let y = -8; y <= 8; y++)
      for (let z = -28; z <= -12; z += 4) {
        const ball = new T.Sphere(at.set(x, y, z), 0.5)
        const stays = between([x, y, z, 0.5], 0, cuts)
        assert.equal(
          stays,
          windows.some((w) => w.intersectsSphere(ball)),
          [x, y, z].join(),
        )
        kept += stays
        all++
      }
  assert.ok(kept < 0.4 * all, `${kept} of ${all}`)
})
