import test from 'node:test'
import assert from 'node:assert/strict'

const { Form } = await import('../src/places/cours/form.ts')
const forms = (await import('../src/places/cours/index.ts')).coursForms

const area = (line) =>
  Math.abs(
    line.reduce((sum, [x, y], i) => {
      const [a, b] = line[(i + 1) % line.length]
      return sum + x * b - a * y
    }, 0),
  ) / 2

// A hole that crosses the outline of its wall isn't cut, and nobody is told. A door of the
// Halte-relais and four windows of the village church were walled up that way.
test('every opening of a wall is cut', () => {
  const slab = Form.prototype.slab
  let name = ''
  const shut = []
  Form.prototype.slab = function (line, z, deep, holes, ...rest) {
    if (holes?.length) {
      const f = new Form(1)
      f.use('stone', 0xffffff)
      slab.call(f, line, z, deep, holes, ...rest)
      const { p, n, count } = f.parts.get('stone')
      let front = 0
      for (let i = 0; i < count; i += 3)
        if (n[3 * i + 2] > 0.9) front += area([0, 1, 2].map((k) => [p[3 * (i + k)], p[3 * (i + k) + 1]]))
      const want = area(line) - holes.reduce((sum, hole) => sum + area(hole), 0)
      if (Math.abs(front - want) > Math.max(0.05, 0.02 * area(line)))
        shut.push(`${name}: ${front.toFixed(2)} of ${want.toFixed(2)} m2`)
    }
    return slab.call(this, line, z, deep, holes, ...rest)
  }
  try {
    for (const [key, build] of Object.entries(forms)) {
      name = key
      build()
    }
  } finally {
    Form.prototype.slab = slab
  }
  assert.deepEqual(shut, [])
})
