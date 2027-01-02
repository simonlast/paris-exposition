import assert from 'node:assert/strict'
import test from 'node:test'
import { layered } from '../../src/marquetry/layered.ts'
import { limbs } from '../../src/plants/limbs.ts'
import { limbsOf, woodOff } from '../../src/plants/treeCrown.ts'
import { grown } from '../plants.mjs'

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
const levelOf = (i) =>
  layers.findIndex(([from, count]) => shape.index[shape.first[i]] < (2 * (from + count)) / 3)
/** What an eye there would be given of a shape. */
function picked({ first, step, steps, begin, from }, eye, slope) {
  const taker = new Int32Array(first.length).fill(-1)
  for (let s = 0; s + 1 < begin.length; s++)
    for (let k = begin[s]; k < begin[s + 1]; k++) taker[from[k]] = s
  const rough = Array.from({ length: begin.length - 1 }, (_, s) => {
    const [x, y, z, r, error] = steps.subarray(5 * s, 5 * s + 5)
    return error > slope * Math.max(0, Math.hypot(x - eye[0], y - eye[1], z - eye[2]) - r)
  })
  return [...first.keys()].filter(
    (i) => (taker[i] < 0 || rough[taker[i]]) && !(step[i] >= 0 && rough[step[i]]),
  )
}
const chosen = (eye, slope) => picked(shape, eye, slope)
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

test('A trunk and each bough is drawn whole and once, from wherever one looks', () => {
  for (const form of grown.keys()) {
    const g = limbs(grown[form], limbsOf(form), woodOff)
    const list = g.index.array,
      { layers } = g.userData.massed
    const wood = layered(g.attributes.position.array, list, layers)
    // What hangs together has one number, on each level its own.
    const up = Int32Array.from({ length: g.attributes.position.count }, (_, i) => i)
    const head = (v) => {
      while (up[v] !== v) v = up[v] = up[up[v]]
      return v
    }
    for (let i = 0; i < list.length; i += 3)
      for (const k of [1, 2]) up[head(list[i + k])] = head(list[i])
    const all = new Map()
    for (let i = 0; i < list.length; i += 3) {
      const one = head(list[i])
      all.set(one, (all.get(one) ?? 0) + 1)
    }
    // The bole is the one that begins each level.
    const boles = new Set(layers.map(([from]) => head(list[from])))
    for (const away of [1, 2, 3, 4, 5, 6, 8, 10, 13, 17, 22, 30, 45, 70, 120, 400]) {
      const shown = new Map()
      for (const i of picked(wood, [away, 1.6, 0], 0.5 / 1354))
        for (let t = wood.first[i]; t < wood.first[i] + wood.count[i]; t += 3) {
          const one = head(wood.index[t])
          shown.set(one, (shown.get(one) ?? 0) + 1)
        }
      for (const [one, many] of shown) assert.equal(many, all.get(one), `tree ${form}, ${away} m`)
      assert.equal([...boles].filter((one) => shown.has(one)).length, 1, `tree ${form}, ${away} m`)
    }
  }
})
