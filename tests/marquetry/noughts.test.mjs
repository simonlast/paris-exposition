import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { noughted } from '../../src/marquetry/noughts.ts'

const bitsOf = (list) => [...new Int32Array(Float32Array.from(list, noughted).buffer)].join()

test('The way a surface faces is the same bit by bit, whichever way the eye came to look there', () => {
  const faces = (yaw, pitch) =>
    new T.Matrix3().getNormalMatrix(
      new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, 0, 'YXZ')).invert(),
    ).elements
  const known = bitsOf(faces(-Math.PI, 0))
  for (const [yaw, pitch] of [
    [Math.PI, 0],
    [-Math.PI, -0],
    [-Math.PI, 1e-9],
    [3 * Math.PI, 1e-17],
  ])
    assert.equal(bitsOf(faces(yaw, pitch)), known)
  assert.notEqual(bitsOf(faces(-Math.PI, 1e-3)), known)
})

test('Whole numbers and small steps stay as they are', () => {
  for (const v of [1, -1, 7, 1e-6, -1e-6, 4.5e-5]) assert.equal(noughted(v), v)
  assert.ok(Object.is(noughted(-0), 0))
})
