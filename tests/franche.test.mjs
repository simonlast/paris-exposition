import test from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/model.ts'
import { francheHouse } from '../src/cours/franche.ts'
import { franche } from '../src/cours/franchePlan.ts'

// Points in the house's own frame, x along the avenue and z towards it.
const a = (franche.turn * Math.PI) / 180
const place = ([x, z]) => [
  franche.site.x + x * Math.cos(a) + z * Math.sin(a),
  franche.site.z - x * Math.sin(a) + z * Math.cos(a),
]

test('Franche-Comté · from the avenue through the hall to a table on the terrace', () => {
  const line = [
    [0, 8],
    [0, 3.4],
    [1.35, 1.6],
    [1.35, -1.6],
    [0, -3.4],
    [0, -6.2],
    [0.6, -11.3],
    [11, -11.3],
  ]
  let y = groundHeight(...place(line[0]))
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]]
    const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.1)
    for (let k = 0; k <= n; k++) {
      const at = [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]
      assert.ok(walkable(...place(at)), 'blocked at ' + at.map((v) => v.toFixed(1)))
      const next = groundHeight(...place(at))
      assert.ok(Math.abs(next - y) < 0.2, 'a step at ' + at)
      y = next
    }
  }
})

test('Franche-Comté · walls, posts, bench, hedges and tables stop a visitor', () => {
  for (const p of [
    [8, 0],
    [-13, 3],
    [9, 5.2],
    [1.95, 4.4],
    [0, 0],
    [14.6, -10],
    [6, -14.6],
    [3.3, -9.55],
  ])
    assert.ok(!walkable(...place(p)), p.join())
})

test('Franche-Comté · nothing is drawn beyond the eaves or above the finial', () => {
  for (const [finish, part] of francheHouse().parts) {
    for (let i = 0; i < part.count; i++) {
      const [x, y, z] = part.p.slice(3 * i, 3 * i + 3)
      assert.ok(Number.isFinite(x + y + z), finish)
      assert.ok(Math.abs(x) < 17.4 && y < 13.1 && z < 6.4 && z > -15.4, `${finish} at ${[x, y, z]}`)
    }
  }
})
