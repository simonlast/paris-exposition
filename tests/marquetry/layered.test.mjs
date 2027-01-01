import assert from 'node:assert/strict'
import test from 'node:test'
import { layered } from '../../src/marquetry/layered.ts'

// A field of small tents, three times over: all of them, a quarter, and one that is as wide as the field.
const position = [],
  index = [],
  layers = []
function field(many, wide, error) {
  const from = index.length
  for (let x = 0; x < many; x++)
    for (let z = 0; z < many; z++) {
      const at = position.length / 3,
        [a, b] = [(20 * (x + 0.5)) / many, (20 * (z + 0.5)) / many]
      position.push(a - wide, 0, b, a + wide, 0, b, a, wide, b - wide, a, wide, b + wide)
      index.push(at, at + 1, at + 2, at, at + 3, at + 1)
    }
  layers.push([from, index.length - from, error])
}
field(80, 0.1, 0)
field(40, 0.2, 0.05)
field(20, 0.4, 0.2)
field(1, 10, 2)
const shape = layered(Float32Array.from(position), index, layers)
const levelOf = (i) => layers.findIndex(([from, count]) => shape.index[shape.first[i]] < 2 * (from + count) / 3)
const taker = new Int32Array(shape.first.length).fill(-1)
for (let s = 0; s + 1 < shape.begin.length; s++)
  for (let k = shape.begin[s]; k < shape.begin[s + 1]; k++) taker[shape.from[k]] = s
/** What an eye there would be given. */
function chosen(eye, slope) {
  const rough = Array.from({ length: shape.begin.length - 1 }, (_, s) => {
    const [x, y, z, r, error] = shape.steps.subarray(5 * s, 5 * s + 5)
    return error > slope * Math.max(0, Math.hypot(x - eye[0], y - eye[1], z - eye[2]) - r)
  })
  return [...shape.first.keys()].filter(
    (i) => (taker[i] < 0 || rough[taker[i]]) && !(shape.step[i] >= 0 && rough[shape.step[i]]),
  )
}
const triangles = (some) => some.reduce((n, i) => n + shape.count[i] / 3, 0)

test('Close by it is the finest layer and far off the plainest, each of them whole', () => {
  assert.equal(triangles(chosen([10, 1, 10], 1e-9)), 2 * 80 * 80)
  assert.equal(triangles(chosen([10, 1, 1e6], 1)), 2)
  layers.forEach(([, count], k) =>
    assert.equal(triangles([...shape.first.keys()].filter((i) => levelOf(i) === k)), count / 3),
  )
})
test('Pieces are small, and every step takes some in and makes some', () => {
  assert.ok(shape.count.every((n) => n <= 3 * 256))
  const made = new Set(shape.step)
  for (let s = 0; s + 1 < shape.begin.length; s++) {
    assert.ok(shape.begin[s + 1] > shape.begin[s], `${s} takes nothing in`)
    assert.ok(made.has(s), `${s} makes nothing`)
  }
})
test('From one end each stretch is covered by one layer, finer near by', () => {
  const some = chosen([0, 1, 10], 0.01)
  const levels = new Set(some.map(levelOf))
  assert.ok(levels.size > 1, 'several at once')
  // Each tent stands for the ground it covers, so together they cover all of it once.
  const covers = layers.map(([, count]) => 400 / (count / 3))
  const all = some.reduce((sum, i) => sum + covers[levelOf(i)] * (shape.count[i] / 3), 0)
  assert.ok(Math.abs(all - 400) < 40, `${all} of 400 square metres`)
})
test('Layers that get no further off are refused', () => {
  assert.throws(() => layered(Float32Array.from(position), index, [layers[0], layers[1], layers[1]]))
})
