import assert from 'node:assert/strict'
import test from 'node:test'
import { costs, parts } from '../tools/audit/kinds.mjs'

const picture = (...passes) => ({ passes })
test('each step on the card is told by the part of the work it does', () => {
  const one = picture(
    ['shows: bare', 0, 2],
    ['shows: gather', 2, 3],
    ['1799x1168 rg11b10ufloat x4', 3, 9],
    ['143x118 rg11b10ufloat x4', 9, 10],
    ['depth 1024x1024 depth32float', 10, 10.5],
    ['3024x1964 rgb10a2unorm', 11, 13],
  )
  assert.deepEqual(parts([one, one, one]), {
    pictures: 3,
    all: 12.5,
    main: 6,
    bare: 2,
    finding: 1,
    mirrors: 1,
    shadows: 0.5,
    finishing: 2,
  })
  // A step whose time never came back is left out, and a picture without any too.
  assert.equal(parts([picture(['shows: bare', 7])]).pictures, 0)
})
test('a kind costs what the whole is dearer than the place without it', () => {
  const run = (kind, all, triangles) => ({ kind, walk: { all, triangles }, rest: { all, triangles } })
  const runs = [
    run('whole', 20, 900),
    run('trees', 15, 400),
    run('trees', 15.4, 400),
    run('whole', 21, 900),
  ]
  const { trees } = costs(runs)
  assert.equal(trees.walk.all, 5.3)
  assert.equal(trees.walk.triangles, 500)
  assert.equal(trees.walk.swing, 1)
  // Alone, it is what it adds to a place with nothing in it.
  assert.equal(costs([run('nothing', 4, 0), run('trees', 9, 400)], true).trees.rest.all, 5)
})
test('waiting for the step before is no work', () => {
  // The card begins the two small steps while the picture is still being drawn.
  const one = picture(
    ['1799x1168 rg11b10ufloat x4', 0, 10],
    ['3024x1964 rgb10a2unorm', 1, 11],
    ['3024x1964 bgra8unorm', 2, 11.5],
  )
  const { all, main, finishing } = parts([one])
  assert.deepEqual([all, main, finishing], [11.5, 10, 1.5])
  // One that ends within it takes nothing from it.
  const within = parts([picture(['1799x1168 rg11b10ufloat x4', 0, 10], ['3024x1964 rgb10a2unorm', 4, 5])])
  assert.deepEqual([within.all, within.main], [10, 10])
})
