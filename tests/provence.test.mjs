import test from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/model.ts'
import { provence } from '../src/cours/provencePlan.ts'

// Points in the pavilion's own frame, x along the front and z to the avenue.
const a = (5.71 * Math.PI) / 180
const place = ([x, z]) => [
  provence.site.x + x * Math.cos(a) + z * Math.sin(a),
  provence.site.z - x * Math.sin(a) + z * Math.cos(a),
]
const free = (p) => walkable(...place(p))
function walk(line) {
  let y = groundHeight(...place(line[0]))
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]]
    const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.1)
    for (let k = 0; k <= n; k++) {
      const at = [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]
      const label = at.map((v) => v.toFixed(1)).join()
      assert.ok(free(at), 'blocked at ' + label)
      const next = groundHeight(...place(at))
      assert.ok(Math.abs(next - y) < 0.2, 'a step at ' + label)
      y = next
    }
  }
  return y
}

test('Provence · through the gate to the fireplace, then up to the gallery and out', () => {
  const y = walk([
    [-12.45, 5],
    [-12.45, -4],
    [-12.1, -6.6],
    [-10, -3.6],
    [-3, -3.6],
    [12, -3.6],
    [27.8, -3.6],
    [27.8, 3],
  ])
  assert.ok(Math.abs(y) < 0.1)
})

test('Provence · into the porch of the house', () => {
  walk([
    [47.5, -6.55],
    [43.4, -6.55],
    [43.4, -3.3],
    [43.4, -13],
  ])
})

test('Provence · walls, jars, statue place and well stop a visitor', () => {
  for (const p of [
    [-15.7, -0.2],
    [-17.4, -3.9],
    [5, 0.7],
    [2.5, -8],
    [45, -2.5],
    [37, -5],
    [-14.2, -8.6],
  ])
    assert.ok(!free(p), p.join())
})

test('Library of Reims · up the steps to its shut door', () => {
  const l = provence.library
  const at = (u, v) => {
    const [x, z] = [(u + l.half) * l.scale, v * l.scale]
    return [
      l.x + x * Math.cos(l.turn) - z * Math.sin(l.turn),
      l.z + x * Math.sin(l.turn) + z * Math.cos(l.turn),
    ]
  }
  const y = walk([at(0, 4), at(0, 0.5), at(0, -1)])
  assert.ok(Math.abs(y - l.floor * l.scale) < 0.02)
  for (const [u, v] of [
    [0, -3],
    [1.41, -0.3],
    [3.3, -1],
    [3.6, 1.2],
  ])
    assert.ok(!free(at(u, v)), 'open at ' + [u, v])
})
