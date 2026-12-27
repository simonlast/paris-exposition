import assert from 'node:assert/strict'
import test from 'node:test'
import { Form, uvSpan } from '../src/places/cours/form.ts'

test('A wall far along its plan keeps its scan at one scale', () => {
  const f = new Form(8)
  f.use('limewash', 0xffffff)
  f.quad([60, 0, 0], [110, 0, 0], [110, 6, 0], [60, 6, 0])
  const { geometry, matrix } = f.geometry('limewash')
  const { position, uv } = geometry.attributes
  const metres = matrix.elements[0]
  for (let i = 1; i < position.count; i++) {
    const across = (position.getX(i) - position.getX(0)) * metres
    const scan = (uv.getX(i) - uv.getX(0)) * uvSpan
    assert.ok(Math.abs(across - scan) < 0.01, `${across} m of wall, ${scan} m of scan`)
  }
})

test('A finish that runs too far for one slide still squeezes no face', () => {
  const f = new Form(8)
  f.use('marble', 0xffffff)
  for (const x of [-90, 0, 90]) f.quad([x, 0, 0], [x + 2, 0, 0], [x + 2, 2, 0], [x, 2, 0])
  const { geometry } = f.geometry('marble')
  const { index } = geometry
  const { uv } = geometry.attributes
  for (let i = 0; i < index.count; i += 3) {
    const u = [0, 1, 2].map((k) => uv.getX(index.getX(i + k)) * uvSpan)
    assert.ok(Math.abs(Math.max(...u) - Math.min(...u) - 2) < 0.01)
  }
})
