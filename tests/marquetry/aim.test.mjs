import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { boxMoved } from '../../src/marquetry/aim.ts'

test('A box is moved as three moves it, to the last bit', () => {
  let seed = 1
  const some = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2
  const to = new T.Box3()
  for (let i = 0; i < 2000; i++) {
    const place = new T.Matrix4().compose(
      new T.Vector3(some(), some(), some()).multiplyScalar(300),
      new T.Quaternion(some(), some(), some(), some()).normalize(),
      new T.Vector3(some(), some(), some()).multiplyScalar(3),
    )
    // As the numbers come back from the card, and without a turn.
    if (i % 2) place.elements = [...Float32Array.from(place.elements)]
    if (i % 5 === 0) place.makeTranslation(some(), some(), some())
    const at = [some(), some(), some()].map((v) => 40 * v)
    const box = new T.Box3(new T.Vector3(...at), new T.Vector3(...at.map((v) => v + 5 + 5 * some())))
    assert.ok(boxMoved(box, place, to).equals(box.clone().applyMatrix4(place)))
  }
  // One without corners stays as it is.
  const none = new T.Box3(new T.Vector3().addScalar(Infinity), new T.Vector3())
  assert.ok(boxMoved(none, new T.Matrix4().makeTranslation(1, 2, 3), to).equals(none))
})
