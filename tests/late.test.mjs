import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { lateShapes, unseen } from '../src/renderer/late.ts'

const at = (x, z, more = {}) => ({
  ball: new T.Sphere(new T.Vector3(x, 0, z), 1),
  reach: 50,
  ready: async () => {},
  show() {},
  ...more,
})
const camera = () => {
  const eye = new T.PerspectiveCamera(60, 1.5, 0.1, 1000)
  eye.updateMatrixWorld()
  return eye
}

test('A late shape changes only where nobody sees it, or before someone who may wait', () => {
  const statue = at(0, 0, { patience: 2 })
  assert.ok(unseen(60, statue, true, 0, 0))
  assert.ok(unseen(5, statue, false, 0, 0))
  assert.ok(unseen(5, statue, true, 3, 0))
  assert.ok(!unseen(5, statue, true, 0, 1))
  assert.ok(unseen(5, statue, true, 0, 3))
  assert.ok(!unseen(5, at(0, 0), true, 0, 1000))
})
test('Late shapes come in the order in which they would be missed', async () => {
  const got = []
  const named = (name, x, z, more) => at(x, z, { ready: async () => got.push(name), ...more })
  const late = lateShapes(camera(), 1)
  // The visitor looks along -z.
  late.add(
    named('far', 0, -200),
    named('behind', 0, 12),
    named('small', 0, -10, { reach: 5 }),
    named('near', 0, -10),
  )
  await late.start()
  assert.deepEqual(got, ['near', 'behind', 'small', 'far'])
})
test('Copies of one shape are fetched once, and a failure keeps only its own light', async (t) => {
  t.mock.method(console, 'warn', () => {})
  let fetched = 0,
    shown = 0
  const ready = async () => fetched++
  const show = () => shown++
  const eye = camera()
  const late = lateShapes(eye)
  late.add(
    at(0, -10, { ready, show }),
    at(0, -200, { ready, show }),
    at(0, 200, {
      ready: async () => {
        throw Error('gone')
      },
      show,
    }),
  )
  late.step()
  await late.start()
  late.step()
  // One stands in view, close by.
  assert.deepEqual([fetched, shown, late.left()], [1, 1, 1])
  eye.position.x = 5
  eye.updateMatrixWorld()
  late.step()
  assert.deepEqual([shown, late.left()], [2, 0])
})
