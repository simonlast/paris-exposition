import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { acropoleStock } from '../tools/storefront/stock.mjs'
import { strokes, twists, tulips } from '../tools/storefront/acropole_iron.mjs'

const xs = [-1.76, -1.229, -0.509, 0, 0.538, 1.269, 1.766],
  zs = [0.085, -0.319, -0.319, 0.085, -0.319, -0.319, 0.085]
const glass = (x) => {
  const i = Math.min(5, Math.max(0, xs.findIndex((v) => v > x) - 1))
  return zs[i] + ((zs[i + 1] - zs[i]) * (x - xs[i])) / (xs[i + 1] - xs[i])
}
const points = acropoleStock.flatMap(({ geometry }) => {
  const p = geometry.attributes.position,
    finish = geometry.name.split(' · ')[1]
  return Array.from({ length: p.count }, (_, i) => ({
    finish,
    at: new T.Vector3().fromBufferAttribute(p, i).multiplyScalar(6),
  }))
})
const iron = (f) => f === 'steel' || f === 'iron' || f === 'forge'

test('L’Acropole’s goods stand behind the folded glass, on the bed or higher', () => {
  for (const { finish, at } of points) {
    if (iron(finish) || finish === 'goods') continue
    assert.ok(at.z < glass(at.x) - 0.008, `${finish} touches the glass at ${at.toArray()}`)
    assert.ok(Math.abs(at.x) < 1.76, 'Goods in the side wall')
    if (at.z > -0.8) assert.ok(at.y > 0.83, `${finish} sinks into the bed at ${at.toArray()}`)
  }
})

test('Both iron birds hang in front of the door lights and inside their frames', () => {
  const seen = [0, 0]
  for (const { finish, at } of points) {
    if (!iron(finish)) continue
    const side = at.x < 0 ? 0 : 1
    const [a, b] = side ? [xs[4], xs[5]] : [xs[1], xs[2]]
    seen[side]++
    assert.ok(at.x > a + 0.02 && at.x < b - 0.02, 'Iron under a stile at ' + at.toArray())
    assert.ok(at.y > 2.36 && at.y < 3.28 && at.z > -0.314 && at.z < -0.262, 'Iron leaves its light')
  }
  assert.ok(Math.min(...seen) > 9000 && Math.abs(seen[0] - seen[1]) < 60)
  // The bird, its rain of twisted bars and its two tulips are all read.
  assert.ok(strokes.length > 50 && twists.length === 4 && tulips.length === 2)
})
