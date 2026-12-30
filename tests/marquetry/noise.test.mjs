import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { writeMatrix } from '../../src/marquetry/noise.ts'

const bits = (from, size) => {
  const to = new Float32Array(4 * size)
  writeMatrix(to, 0, from, 0, size)
  return new Int32Array(to.buffer)
}

/** Two things that stand the same way, one as it is and one turned round twice by half. */
function pair() {
  const plain = new T.Object3D()
  const outer = new T.Object3D(),
    inner = new T.Object3D()
  outer.rotation.y = inner.rotation.y = Math.PI
  outer.add(inner)
  for (const one of [plain, outer]) one.updateMatrixWorld(true)
  return [plain, inner]
}
/** The matrix for directions as three.js works it out, in one view after the other. */
function* views(many) {
  const eye = new T.PerspectiveCamera()
  eye.rotation.order = 'YXZ'
  for (let i = 0; i < many; i++) {
    eye.position.set(i % 97, 1.7, i % 89)
    eye.rotation.set(i % 3 ? -((i * 0.618) % 1) : 0, (i * 2.4) % 6.28, 0)
    eye.updateMatrixWorld()
    yield (thing) =>
      new T.Matrix3().getNormalMatrix(
        new T.Matrix4().multiplyMatrices(eye.matrixWorldInverse, thing.matrixWorld),
      ).elements
  }
}

test('Things that stand the same way have the same bits in every view, however they were turned', () => {
  const [plain, twice] = pair()
  let apart = 0,
    raw = 0
  for (const directions of views(5000)) {
    const [a, b] = [directions(plain), directions(twice)]
    if (Float32Array.from(a).some((x, i) => !Object.is(x, Math.fround(b[i])))) raw++
    if (bits(a, 3).some((x, i) => x !== bits(b, 3)[i])) apart++
  }
  assert.ok(raw > 1000, `the scene is one where it matters: ${raw}`)
  assert.equal(apart, 0)
})

test('A matrix is written as it is but for what rounding left over', () => {
  const of = (...from) => [...new Float32Array(bits(from, 2).buffer)]
  assert.deepEqual(of(1, 6e-17, -0, 2), [1, 0, 0, 0, 0, 2, 0, 0])
  // A small number beside a large one, and a thing that is tiny as a whole, stay.
  assert.deepEqual(of(1, 2 ** -30, 2 ** -90, 2 ** -91), [1, 2 ** -30, 0, 0, 2 ** -90, 2 ** -91, 0, 0])
})
