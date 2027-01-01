import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { arrivalsOf, lasts, missed, partsOf, tiles } from '../../src/marquetry/arrivals.ts'

const eye = new T.PerspectiveCamera(50, 1.6, 0.1, 500)
eye.updateMatrixWorld()
const lens = [eye.projectionMatrix.elements[0], eye.projectionMatrix.elements[5]]
const clip = new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse).elements
/** The tile that a point of the scene shows in. */
function tileOf(x, y, z) {
  const at = new T.Vector3(x, y, z).project(eye)
  return Math.floor((at.y / 2 + 0.5) * tiles[1]) * tiles[0] + Math.floor((at.x / 2 + 0.5) * tiles[0])
}

/** Of each tile how much time is left, and how far off it may show. */
const times = (shown) => shown?.filter((_, k) => !(k % 2))
const fars = (shown) => shown?.filter((_, k) => k % 2)
const farOf = (code) => (code === 255 ? 1e9 : 2 ** (code / 16) / 8)

test('What has come is told where it shows, and nowhere else', () => {
  const arrivals = arrivalsOf()
  assert.equal(arrivals.show(clip, lens, 0), undefined)
  arrivals.mark(3, 1, -20, 0.5, 1000)
  const now = times(arrivals.show(clip, lens, 1000))
  // The whole ball, and its upper left is where the lowest row comes first.
  for (const [x, y] of [
    [3, 1],
    [2.55, 1],
    [3.45, 1],
    [3, 1.45],
  ])
    assert.equal(now[tileOf(x, y, -20)], 255, `${x}, ${y}`)
  assert.equal(now[tileOf(-3, 1, -20)], 0)
  assert.equal(now[tileOf(3, -1, -20)], 0)
  assert.ok(now.filter(Boolean).length < 25)
})

test('It is over in its time, and what comes later has its own', () => {
  const arrivals = arrivalsOf()
  arrivals.mark(3, 1, -20, 0.5, 1000)
  const share = (at, now) => (times(arrivals.show(clip, lens, now))?.[at] ?? 0) / 255
  const [first, second] = [tileOf(3, 1, -20), tileOf(-3, 1, -20)]
  assert.ok(Math.abs(share(first, 1000 + lasts / 2) - 0.5) < 0.01)
  arrivals.mark(-3, 1, -20, 0.5, 1000 + lasts / 2)
  assert.equal(share(second, 1000 + lasts / 2), 1)
  assert.equal(share(first, 1000 + lasts), 0)
  assert.equal(arrivals.show(clip, lens, 1000 + 2 * lasts), undefined)
})

test('What is behind the eye shows nowhere, and whoever stands in it has it all round', () => {
  const arrivals = arrivalsOf()
  arrivals.mark(0, 0, 20, 0.5, 0)
  assert.ok(!times(arrivals.show(clip, lens, 0)).some(Boolean))
  arrivals.mark(0, 0, 1, 3, 0)
  assert.ok(times(arrivals.show(clip, lens, 0)).every((v) => v === 255))
})

test('Light that comes may pass over anywhere, but only for an eye at rest', () => {
  const arrivals = arrivalsOf()
  arrivals.markAll(0)
  assert.equal(arrivals.show(clip, lens, 10), undefined)
  assert.ok(times(arrivals.show(clip, lens, 0, true)).every((v) => v === 255))
})

test('How far off it may show is told too, in the tiles beside it as well, and never too near', () => {
  const arrivals = arrivalsOf()
  arrivals.mark(3, 1, -20, 0.5, 0)
  const far = fars(arrivals.show(clip, lens, 0)),
    left = times(arrivals.show(clip, lens, 0))
  const at = tileOf(3, 1, -20)
  assert.ok(farOf(far[at]) >= 20.5 && farOf(far[at]) < 20.5 * 1.05, `${farOf(far[at])}`)
  left.forEach((v, k) => {
    const [i, j] = [k % tiles[0], Math.floor(k / tiles[0])]
    let near = false
    for (let y = -1; y <= 1; y++)
      for (let x = -1; x <= 1; x++)
        near ||= !!(i + x >= 0 && i + x < tiles[0] && left[(j + y) * tiles[0] + i + x])
    assert.equal(!!far[k], near, `${i}, ${j}`)
  })
  // What ends before a hill leaves the hill alone, though it is all round the eye.
  arrivals.mark(0, 0, 0, 5, 0)
  assert.ok(farOf(fars(arrivals.show(clip, lens, 0))[0]) < 5.3)
  arrivals.markAll(0)
  assert.ok(fars(arrivals.show(clip, lens, 0, true)).every((v) => v === 255))
})

test('What is told comes in few rectangles that cover the picture once', () => {
  const arrivals = arrivalsOf()
  for (const at of [
    [3, 1, -20, 0.5],
    [-4, 2, -30, 2],
    [-3, 1.5, -25, 1],
  ])
    arrivals.mark(...at, 0)
  const shown = arrivals.show(clip, lens, 0),
    parts = partsOf(shown)
  const met = new Uint8Array(tiles[0] * tiles[1])
  parts.forEach((all, comes) => {
    for (const [x0, y0, x1, y1] of all)
      for (let j = y0; j < y1; j++)
        for (let i = x0; i < x1; i++) {
          met[j * tiles[0] + i]++
          assert.equal(+!!shown[2 * (j * tiles[0] + i) + 1], comes)
        }
  })
  assert.ok(met.every((n) => n === 1))
  assert.ok(parts[1].length <= 6 && parts[0].length < 20, `${parts.map((p) => p.length)}`)
})

test('A small change all round the eye is none, as nothing stands that close', () => {
  const table = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]
  const told = (error, closest) => {
    let n = 0
    missed(
      [0, 0, 0, 5, error],
      table,
      { from: 0, step: 12, many: 1, most: 1 },
      [0, 0, 1],
      0.001,
      () => n++,
      closest,
    )
    return n
  }
  assert.deepEqual([told(0.0004, 0), told(0.0004, 0.5), told(0.0006, 0.5)], [1, 0, 1])
})

test('Of thousands of copies those are told that somebody would have seen change, and the others cost next to nothing', () => {
  const many = 5000,
    step = 20,
    from = 8
  const table = new Float32Array(from + many * step)
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const place = new T.Matrix4()
  let most = 0
  for (let i = 0; i < many; i++) {
    const size = 0.5 + 2 * random()
    most = Math.max(most, size)
    place.compose(
      new T.Vector3(400 * random() - 200, 20 * random(), 400 * random() - 200),
      new T.Quaternion().setFromEuler(new T.Euler(random(), 6 * random(), random())),
      new T.Vector3(size, 0.7 * size, 0.4 * size),
    )
    const { elements } = place.transpose()
    table.set(elements.slice(0, 12), from + i * step)
  }
  // Its middle, how far it reaches, and by how much the shape is off without it.
  const ball = [0.4, 1.2, -0.3, 0.8, 0.05],
    slope = 0.002,
    at = [3, 1.6, -5]
  let looks = 0
  const counted = new Proxy(table, { get: (all, k) => (looks++, all[k]) })
  const told = []
  missed(ball, counted, { from, step, many, most }, at, slope, (...one) => told.push(one))
  // The same without leaving anyone out.
  const truth = []
  for (let i = 0; i < many; i++) {
    const m = table.subarray(from + i * step, from + i * step + 12)
    const [x, y, z] = [0, 4, 8].map(
      (k) => m[k] * ball[0] + m[k + 1] * ball[1] + m[k + 2] * ball[2] + m[k + 3],
    )
    const size = Math.max(...[0, 1, 2].map((c) => Math.sqrt(m[c] ** 2 + m[c + 4] ** 2 + m[c + 8] ** 2)))
    const away = Math.hypot(x - at[0], y - at[1], z - at[2]) - ball[3] * size
    if (ball[4] * size > slope * Math.max(0, away)) truth.push([x, y, z, ball[3] * size])
  }
  assert.ok(truth.length > 50 && truth.length < many / 10, `${truth.length}`)
  assert.deepEqual(told, truth)
  assert.ok(looks < 6 * many, `${looks / many} numbers read for a copy`)
  // One that is not there is not told, whatever its place says.
  const sized = new Float32Array(16)
  sized.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0])
  const tells = (size) => {
    sized[12] = size
    const all = []
    const one = { from: 0, step: 16, many: 1, most: 1, sized: true }
    missed([0, 0, 0, 1, 1], sized, one, [0, 0, 5], slope, (...one) => all.push(one))
    return all.length
  }
  assert.deepEqual([tells(1), tells(0)], [1, 0])
})
