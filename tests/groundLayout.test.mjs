import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import kerbs from '../src/ground/kerbs.json' with { type: 'json' }
import { borderGeometry } from '../src/ground/border.ts'
import { kerbLine, roadway, vergeHeight, verge } from '../src/ground/layout.ts'
import { places, inside } from '../src/world/model.ts'

test('The avenue continues the bridge kerb and stays clear of the plotted buildings', () => {
  assert.ok(Math.abs(roadway(kerbLine, 72)) < 1e-6)
  // North of the river plan VII draws the avenue wider than the bridge.
  for (const x of [-9, 0, 9]) assert.ok(roadway(x, -72) < 0, `pavement at ${x}`)
  const open = ['37', '37a', '37b', '9', 'C', 'H']
  for (let x = -60; x <= 60; x += 1)
    for (let z = 72; z < 500; z += 1)
      if (roadway(x, z) < -0.3)
        for (const p of places)
          assert.ok(
            open.includes(p.ref) || !inside(p, x, z, 0),
            `Road runs under ${p.ref} at ${x}, ${z}`,
          )
})

test('Kerb runs follow the road edge and their stones stay near one metre', () => {
  for (const { line } of kerbs)
    for (let i = 0; i < line.length; i += 3) {
      const [x, z, stone] = line.slice(i, i + 3)
      if (Math.abs(x) < 127 && Math.abs(z) > 70.5 && z > -191 && z < 543)
        assert.ok(Math.abs(roadway(x, z)) < 0.12, `Kerb off the road edge at ${x}, ${z}`)
      if (i) {
        const run = Math.hypot(x - line[i - 3], z - line[i - 2]) / (stone - line[i - 1])
        assert.ok(run > 0.79 && run < 1.1)
      }
    }
})

test('The border faces up, meets the bank and never rises above a kerb', () => {
  const g = borderGeometry()
  g.computeBoundingBox()
  assert.ok(g.boundingBox.min.y >= 0 && g.boundingBox.max.y < 0.12)
  assert.equal(vergeHeight(verge), 0)
  const [a, b, c] = [0, 1, 2].map(() => new T.Vector3())
  const { position } = g.attributes
  let down = 0
  for (let i = 0; i < g.index.count; i += 3) {
    ;[a, b, c].forEach((v, k) => v.fromBufferAttribute(position, g.index.getX(i + k)))
    if (b.sub(a).cross(c.sub(a)).y < -1e-6) down++
  }
  // Tight inside corners may fold the verge. The runs themselves must not flip.
  assert.ok(down < g.index.count / 3 / 50, down + ' faces point down')
})
