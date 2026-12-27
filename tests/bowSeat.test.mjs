import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { ExtendedTriangle } from 'three-mesh-bvh'
import { bowSeat } from '../src/places/quays/bowSeat.ts'

test('Rol 751 · upholstery turns without folding and meets the cushion and uprights', () => {
  const g = bowSeat()
  const p = g.attributes.position
  // Thirteen sections of eight points on the wrap, five of six on the pad.
  const end = 13 * 8
  const wrap = [],
    pad = [],
    uprights = []
  for (let j = 0; j < g.index.count; j += 3) {
    const ids = g.index.array.slice(j, j + 3)
    const t = new ExtendedTriangle()
    t.setFromAttributeAndIndices(p, ...ids)
    assert.ok(t.getArea() > 1e-8)
    if (ids[0] < end) wrap.push({ t, ids })
    else if (ids[0] < end + 5 * 6) pad.push(t)
    else if (ids[0] < end + 30 + 28) {
      const uv = g.attributes.uv
      const [a, b, c] = Array.from(ids, (i) => new T.Vector2().fromBufferAttribute(uv, i))
      assert.ok(Math.abs(b.sub(a).cross(c.sub(a))) > 1e-7, 'collapsed textile coordinates')
    } else if (ids.some((i) => p.getY(i) > 0.6)) uprights.push(t)
  }
  for (const [i, a] of wrap.entries())
    for (const b of wrap.slice(i + 1))
      if (!a.ids.some((v) => b.ids.includes(v)))
        assert.ok(!a.t.intersectsTriangle(b.t), 'fold across the inner upholstery')
  // Locate real contacts, omitting the shared boundary at the inner corner.
  const touches = (pieces, x, z) => {
    const line = new T.Line3()
    return wrap.some(({ t }) =>
      pieces.some((other) => t.intersectsTriangle(other, line) && x(line.start.x) && z(line.start.z)),
    )
  }
  for (const sign of [-1, 1]) {
    assert.ok(
      touches(
        pad,
        (x) => x * sign > 0.19,
        (z) => Math.abs(z) < 0.18,
      ),
    )
    for (const side of [-1, 1])
      assert.ok(
        touches(
          uprights,
          (x) => x * sign > 0.28,
          (z) => z * side > 0.28,
        ),
      )
  }
  assert.ok(
    touches(
      pad,
      (x) => Math.abs(x) < 0.19,
      (z) => z > 0.2,
    ),
  )
  // Each arm top reaches ~.70 m at the end. The pad still has its rolled crown.
  for (const i of [0, end - 8]) assert.ok(Math.abs(p.getY(i + 3) - 0.705) < 0.02)
  assert.ok(Math.abs(p.getY(end + 16) - 0.399) < 0.003)
})

test('Arm ends fit the two cut strips and leave the developed textile alone', () => {
  const { position, uv } = bowSeat().attributes
  const start = 13 * 8 + 5 * 6
  for (let i = 0; i < start; i++)
    assert.ok(uv.getX(i) > 0.075 && uv.getX(i) < 0.935, 'wrap or pad in facing')
  for (let i = start; i < start + 16; i++) {
    const x = position.getX(i)
    const u = uv.getX(i) * 1024
    const v = (1 - uv.getY(i)) * 640
    const cut = x < 0 ? u : 1024 - u
    assert.ok(cut > 9 && cut < 62 && v > 288 && v < 528)
    const delta = u - 1024 * (0.5 + 0.47 * x)
    assert.ok(Math.abs(delta - 352 * Math.sign(x)) < 0.0001, 'shift altered yarn phase')
  }
})
