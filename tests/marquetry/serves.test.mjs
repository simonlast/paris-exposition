import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { servesOf } from '../../src/marquetry/serves.ts'

const eyeAt = (x, z, yaw, pitch = 0) => {
  const eye = new T.PerspectiveCamera(55, 1.54, 0.12, 4000)
  eye.position.set(x, 1.6, z)
  eye.rotation.set(pitch, yaw, 0, 'YXZ')
  eye.updateMatrixWorld()
  return eye
}
const sightOf = (eye) => ({
  view: eye.matrixWorldInverse.elements,
  projection: eye.projectionMatrix.elements,
})
const sidesOf = (eye) => {
  const clip = new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
  return new T.Frustum()
    .setFromProjectionMatrix(clip)
    .planes.flatMap(({ normal, constant }) => [...normal.toArray(), constant])
}
// Points all over what an eye sees, also right at its edges.
const seenBy = (eye) =>
  [-1, -0.5, 0, 0.5, 1].flatMap((x) =>
    [-1, 0, 1].flatMap((y) =>
      [0.2, 2, 30, 3000].map((far) =>
        new T.Vector3(
          (x * far) / eye.projectionMatrix.elements[0],
          (y * far) / eye.projectionMatrix.elements[5],
          -far,
        ).applyMatrix4(eye.matrixWorld),
      ),
    ),
  )
const lacks = (sides, eye) =>
  seenBy(eye).filter((p) =>
    [0, 1, 2, 3, 4, 5].some(
      (i) =>
        sides[4 * i] * p.x + sides[4 * i + 1] * p.y + sides[4 * i + 2] * p.z + sides[4 * i + 3] <
        -1e-4 * p.length(),
    ),
  ).length

test('a choice for a view in motion holds all of the next picture too', () => {
  for (const [dx, dz, turn, lift] of [
    [0, 0, 0.02, 0],
    [0, 0, -0.02, 0.01],
    [0.03, -0.08, 0, 0],
    [0.3, 0.2, 0.01, -0.02],
    [0, 0, 0.08, 0],
  ]) {
    const at = (n) => eyeAt(5 + n * dx, -7 + n * dz, 0.7 + n * turn, 0.1 + n * lift)
    const serves = servesOf()
    assert.equal(serves.widened(sightOf(at(0)), sidesOf(at(0))), undefined, 'one picture tells no way')
    serves.goes(sightOf(at(0)))
    const sides = serves.widened(sightOf(at(1)), sidesOf(at(1)))
    assert.equal(lacks(sides, at(1)), 0)
    assert.equal(lacks(sides, at(2)), 0)
    assert.equal(serves.holds(sightOf(at(2))), true)
    assert.ok(lacks(sidesOf(at(1)), at(2)) > 0 || dz, 'without it the next would lack something')
  }
})
test('one choice can be made for more pictures', () => {
  const at = (n) => eyeAt(0.05 * n, -0.05 * n, 0.03 * n, 0.005 * n)
  const serves = servesOf()
  serves.goes(sightOf(at(0)))
  const sides = serves.widened(sightOf(at(1)), sidesOf(at(1)), 2)
  for (const n of [1, 2, 3]) {
    assert.equal(serves.holds(sightOf(at(n))), true)
    assert.equal(lacks(sides, at(n)), 0)
  }
  assert.equal(serves.widened(sightOf(at(2)), sidesOf(at(2)), 0), undefined)
})
test('what is said to hold does, however the eye goes on', () => {
  let held = 0
  for (let i = 0; i < 400; i++) {
    const by = (n) => Math.sin(12.9898 * i + 78.233 * n) * 0.5
    const serves = servesOf()
    serves.goes(sightOf(eyeAt(0, 0, 0)))
    const eye = eyeAt(0.1 * by(1), 0.1 * by(2), 0.1 * by(3), 0.05 * by(4))
    const sides = serves.widened(sightOf(eye), sidesOf(eye))
    const next = eyeAt(0.2 * by(1) + 0.05 * by(5), 0.2 * by(2), 0.2 * by(3) + 0.03 * by(6), 0.1 * by(4))
    if (!serves.holds(sightOf(next))) continue
    held++
    assert.equal(lacks(sides, next), 0)
  }
  assert.ok(held > 100, `${held} of 400`)
})
test('nothing holds after a leap, a very quick turn or with another lens', () => {
  const serves = servesOf()
  serves.goes(sightOf(eyeAt(0, 0, 0)))
  serves.widened(sightOf(eyeAt(0, 0, 0.01)), sidesOf(eyeAt(0, 0, 0.01)))
  assert.equal(serves.holds(sightOf(eyeAt(20, 0, 0.02))), false)
  assert.equal(serves.holds(sightOf(eyeAt(0, 0, -0.02))), false, 'turned back')
  const near = eyeAt(0, 0, 0.02)
  near.fov = 60
  near.updateProjectionMatrix()
  assert.equal(serves.holds(sightOf(near)), false)
  assert.equal(serves.widened(sightOf(eyeAt(0, 0, 0.6)), sidesOf(eyeAt(0, 0, 0.6))), undefined)
})
test('a scene of another size is served alike, once told how long a metre is there', () => {
  // Rests, then sets out: how far the choice holds is a small step of whoever looks.
  const holds = (size, metre) => {
    const serves = servesOf(metre)
    serves.goes(sightOf(eyeAt(0, 0, 0)))
    serves.widened(sightOf(eyeAt(0, 0, 0)), sidesOf(eyeAt(0, 0, 0)))
    return [0.005, 0.015, 0.025, 0.3].map((far) => serves.holds(sightOf(eyeAt(far * size, 0, 0))))
  }
  assert.deepEqual(holds(1), [true, true, false, false])
  assert.deepEqual(holds(1024, 1024), holds(1))
  assert.notDeepEqual(holds(1024), holds(1))
})
