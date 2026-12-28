import assert from 'node:assert/strict'
import test from 'node:test'
import { byFacing } from '../../src/marquetry/facing.ts'
import { twoByTwo } from '../../src/marquetry/pairs.ts'

// A sheet in folds, as one piece: every second strip faces the other way.
const n = 14
const places = [],
  corner = []
for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) places.push(i, 3 * (j % 2), j)
for (let i = 0; i < n; i++)
  for (let j = 0; j < n; j++) {
    const at = (x, y) => x * (n + 1) + y
    corner.push(at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1))
  }
const triangles = (list) =>
  Array.from({ length: list.length / 3 }, (_, t) => list.subarray(3 * t, 3 * t + 3).join()).sort()
/** How many rows of sixteen triangles turn away from this side altogether. */
function away(list, to) {
  let rows = 0
  for (let r = 0; r < list.length; r += 48) {
    const all = []
    for (let t = r; t < Math.min(list.length, r + 48); t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => places.slice(3 * list[t + k], 3 * list[t + k] + 3))
      const [u, v] = [b, c].map((p) => p.map((x, k) => x - a[k]))
      all.push(
        [1, 2, 0].reduce((sum, k, i) => {
          const l = (k + 1) % 3
          return sum + (u[k] * v[l] - u[l] * v[k]) * to[i]
        }, 0),
      )
    }
    if (all.every((d) => d >= 0)) rows++
  }
  return rows
}

test('the triangles of a piece come by the side they face, and none gets lost', () => {
  const list = twoByTwo(Uint16Array.from(corner)),
    before = list.slice()
  const rows = new Uint8Array(Float32Array.from(places).buffer)
  byFacing({ corner: list, rows }, { stride: 12, grains: [] })
  assert.deepEqual(triangles(list), triangles(before))
  const sides = [
    [0, 0, 1],
    [0, 0, -1],
    [0.1, 0.2, 0.9],
  ]
  const [was, is] = [before, list].map((l) => sides.reduce((sum, to) => sum + away(l, to), 0))
  assert.equal(was, 0)
  assert.ok(is > 12, `${is} rows turn away`)
  const once = list.slice()
  byFacing({ corner: list, rows }, { stride: 12, grains: [] })
  assert.deepEqual(list, once)
})

test('leaves keep their order', () => {
  // Each has four corners of its own for two triangles.
  const leaves = Uint16Array.from({ length: 20 }, (_, i) => i).reduce(
    (all, i) => [...all, ...[0, 1, 2, 2, 3, 0].map((k) => 4 * i + k)],
    [],
  )
  const list = Uint16Array.from(leaves)
  const rows = new Uint8Array(Float32Array.from({ length: 240 }, (_, i) => Math.sin(i * i)).buffer)
  byFacing({ corner: list, rows }, { stride: 12, grains: [] })
  assert.deepEqual([...list], leaves)
})
