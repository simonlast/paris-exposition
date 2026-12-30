import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { tiles } from '../src/marquetry/arrivals.ts'
import { comers, steadyPass } from '../src/renderer/steady.ts'

test('What passes over into the picture costs nothing in pictures where nothing comes', () => {
  const pass = steadyPass({})
  const used = []
  const renderer = {
    setRenderTarget() {},
    render(quad) {
      const passing = quad.children.find(({ material }) => 'COMES' in material.defines)
      assert.ok(!('COMES' in quad.material.defines))
      used.push(passing.visible)
    },
  }
  const eye = new T.PerspectiveCamera()
  let coming
  comers.ask = () => coming
  let time = 1e6
  const draw = () => pass.render(renderer, eye, 64, 40, (time += 16))
  // Made with the first picture, while nobody looks.
  draw()
  draw()
  draw()
  coming = new Uint8Array(tiles[0] * tiles[1]).fill(200)
  draw()
  coming = undefined
  draw()
  comers.ask = undefined
  assert.deepEqual(used, [true, false, false, true, false])
})

test('The tiles of the picture cover it once, each beside the next', () => {
  let squares
  steadyPass({}).render(
    { setRenderTarget() {}, render: (quad) => (squares = quad.geometry) },
    new T.PerspectiveCamera(),
    64,
    40,
    1e6,
  )
  const { position, uv, tile } = squares.attributes,
    [wide, high] = tiles
  assert.equal(squares.index.count, 6 * wide * high)
  let area = 0
  for (let k = 0; k < squares.index.count; k += 3) {
    const [a, b, c] = [0, 1, 2].map((i) => squares.index.getX(k + i))
    const x = (i) => position.getX(i),
      y = (i) => position.getY(i)
    const one = ((x(b) - x(a)) * (y(c) - y(a)) - (x(c) - x(a)) * (y(b) - y(a))) / 2
    assert.ok(one > 0, 'seen from the front')
    area += one
    for (const i of [a, b, c]) {
      assert.ok(
        Math.abs(uv.getX(i) - (x(i) + 1) / 2) < 1e-6 && Math.abs(uv.getY(i) - (y(i) + 1) / 2) < 1e-6,
      )
      // Every corner knows the tile that it belongs to.
      for (const [at, size, own] of [
        [uv.getX(i), wide, tile.getX(i)],
        [uv.getY(i), high, tile.getY(i)],
      ])
        assert.ok(at * size > own - 1e-3 && at * size < own + 1 + 1e-3)
    }
  }
  assert.ok(Math.abs(area - 4) < 1e-4)
})
