import assert from 'node:assert/strict'
import test from 'node:test'
import { clusters, cut, ready } from '../src/renderer/clusters.ts'

await ready
// A bumpy closed ring, so that every edge must have a triangle on both sides.
function ring(n, m) {
  const position = [],
    normal = [],
    index = []
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = (2 * Math.PI * i) / n,
        b = (2 * Math.PI * j) / m
      const r = 1 + 0.05 * Math.sin(13 * a) * Math.sin(5 * b)
      position.push(
        (4 + r * Math.cos(b)) * Math.cos(a),
        r * Math.sin(b),
        (4 + r * Math.cos(b)) * Math.sin(a),
      )
      normal.push(Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a))
      const at = (x, y) => (x % n) * m + (y % m)
      index.push(at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1))
    }
  return [new Float32Array(position), new Uint32Array(index), new Float32Array(normal)]
}
const [position, index, normal] = ring(400, 100)
const shape = clusters(position, index, normal, [0.02, 0.02, 0.02])
const drawn = (eye, slope) => {
  const corners = []
  cut(shape, ...eye, slope, (i) =>
    corners.push(...shape.index.subarray(shape.first[i], shape.first[i] + shape.count[i])),
  )
  return corners
}

test('Close up, a shape cut in pieces is the whole shape', () => {
  assert.equal(drawn([4, 0, 0], 1e-12).length, index.length)
})

test('Any mix of steps closes without a gap', () => {
  for (const [eye, slope] of [
    [[5.2, 0, 0], 0.0005],
    [[5.2, 0, 0], 0.003],
    [[9, 3, 2], 0.002],
    [[30, 5, 0], 0.001],
  ]) {
    const edges = new Map()
    const corners = drawn(eye, slope)
    for (let t = 0; t < corners.length; t += 3)
      for (let k = 0; k < 3; k++) {
        const a = corners[t + k],
          b = corners[t + ((k + 1) % 3)]
        const e = `${Math.min(a, b)},${Math.max(a, b)}`
        edges.set(e, (edges.get(e) ?? 0) + (a < b ? 1 : -1))
      }
    assert.equal([...edges.values()].filter((n) => n).length, 0)
  }
})

test('Triangles follow the distance', () => {
  const near = drawn([5.2, 0, 0], 0.0004).length,
    far = drawn([60, 0, 0], 0.0004).length
  assert.ok(far < near / 4, `${near / 3} near, ${far / 3} far`)
  assert.ok(far > 0)
})
