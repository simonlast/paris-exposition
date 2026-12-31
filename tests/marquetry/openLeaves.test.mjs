import test from 'node:test'
import assert from 'node:assert/strict'
import { around, howFrom, openLeaves } from '../../src/marquetry/openLeaves.ts'
import { wayOf } from '../../src/marquetry/storedViews.ts'

// A ball 4 m wide of 8,000 leaves, as dense as a tree, each a fan of four triangles.
const leaves = 8000
const each = 4
let seed = 7
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const [position, normal, colour, sky, index] = [[], [], [], [], []]
for (let l = 0; l < leaves; l++) {
  const some = () => {
    for (;;) {
      const v = [0, 0, 0].map(() => 2 * random() - 1)
      if (Math.hypot(...v) < 1) return v
    }
  }
  const middle = some().map((v) => 2 * v)
  const { r, u, d } = wayOf(some())
  const first = position.length / 3
  for (const [x, y] of [
    [-1, 0],
    [-0.4, 0.4],
    [0.5, 0.5],
    [1, 0],
    [0.5, -0.5],
    [-0.4, -0.4],
  ]) {
    position.push(...middle.map((v, k) => v + 0.11 * (x * r[k] + y * u[k])))
    normal.push(...d)
    colour.push(0.1, 0.1 + (0.3 * l) / leaves, 0.05)
    sky.push(0.5)
  }
  for (let t = 1; t <= each; t++) index.push(first, first + t, first + t + 1)
}
const shape = { position, normal, colour, sky, index }
const open = openLeaves(shape, { side: 8, dots: 500 })

// Which dots of a picture 200 wide are covered, and by which leaf in front.
function picture(triangles, way) {
  const { r, u, d } = wayOf(way)
  const front = new Float32Array(40000).fill(-Infinity)
  const who = new Int32Array(40000).fill(-1)
  for (const [leaf, ...q] of triangles) {
    const [x, y, z] = [r, u, d].map((v) =>
      [0, 3, 6].map((k) => q[k] * v[0] + q[k + 1] * v[1] + q[k + 2] * v[2]),
    )
    for (let k = 0; k < 3; k++) {
      x[k] = x[k] * 46 + 100
      y[k] = y[k] * 46 + 100
    }
    const area = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0])
    for (let j = Math.ceil(Math.min(...y) - 0.5); j + 0.5 <= Math.max(...y); j++)
      for (let i = Math.ceil(Math.min(...x) - 0.5); i + 0.5 <= Math.max(...x); i++) {
        const a = ((x[1] - i - 0.5) * (y[2] - j - 0.5) - (x[2] - i - 0.5) * (y[1] - j - 0.5)) / area
        const b = ((x[2] - i - 0.5) * (y[0] - j - 0.5) - (x[0] - i - 0.5) * (y[2] - j - 0.5)) / area
        const near = a * z[0] + b * z[1] + (1 - a - b) * z[2]
        if (!(a >= 0 && b >= 0 && a + b <= 1) || near <= front[200 * j + i]) continue
        front[200 * j + i] = near
        who[200 * j + i] = leaf
      }
  }
  return who
}
const whole = (l) =>
  Array.from(open.order.subarray(open.first[l], open.first[l + 1]), (t) => [
    l,
    ...[0, 1, 2].flatMap((k) => position.slice(3 * index[3 * t + k], 3 * index[3 * t + k] + 3)),
  ])
const simple = (l) => [l, ...open.position.subarray(9 * l, 9 * l + 9)]
// None of them a stored direction.
const ways = [
  [0.3, 0.15, 0.9],
  [-0.8, 0.4, 0.2],
  [0.35, 0.9, -0.3],
  [0.62, 0.05, -0.75],
]

test('Triangles that share corners are one leaf, and one triangle is as large as its leaf', () => {
  assert.equal(open.leaves, leaves)
  const area = ([, ...q]) => {
    const [a, b] = [
      [3, 4, 5],
      [6, 7, 8],
    ].map((k) => k.map((i) => q[i] - q[i - k[0]]))
    return (
      Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]) / 2
    )
  }
  for (let l = 0; l < leaves; l += 97) {
    const real = whole(l).reduce((s, t) => s + area(t), 0)
    assert.ok(Math.abs(area(simple(l)) / real - 1) < 0.001)
  }
})
test('Far fewer triangles cover the same dots from any side, with no new holes', () => {
  for (const way of ways) {
    const near = around(way, open.side)
    const some = []
    for (let l = 0; l < leaves; l++) {
      const how = howFrom(open, near, l)
      if (how === 2) some.push(...whole(l))
      else if (how) some.push(simple(l))
    }
    const all = picture(Array.from({ length: leaves }, (_, l) => whole(l)).flat(), way)
    const few = picture(some, way)
    let [full, holes, same] = [0, 0, 0]
    all.forEach((l, i) => {
      if (l < 0) return
      full++
      if (few[i] < 0) holes++
      if (few[i] === l) same++
    })
    assert.ok(some.length < 0.6 * leaves * each, `${some.length} triangles`)
    assert.ok(holes < 0.01 * full, `${holes} holes in ${full} dots`)
    assert.ok(same > 0.85 * full, `the same leaf in ${same} of ${full} dots`)
  }
})
