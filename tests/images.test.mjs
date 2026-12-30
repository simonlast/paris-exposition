import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/renderer/water.ts'
import { addWater } from '../src/renderer/around.ts'
import { images, stirring, tellImages } from '../src/renderer/images.ts'

// The scene lets go of the numbers of its shapes once they are joined, and the built site leaves out lists that nobody
// reads. Whatever is drawn beside the scene must not hang on them, or the card refuses the whole picture
// (water-1, black behind the door). tests/opens.mjs sees the same in the built site.
for (const [name, shape] of [
  ['with corners', new T.PlaneGeometry()],
  ['without', new T.PlaneGeometry().toNonIndexed()],
])
  test(`Water that is drawn once more keeps its numbers, ${name}`, () => {
    const { position, normal } = shape.attributes
    const was = [...position.array]
    // The way tools/libraryPage.js finds out which lists the site needs.
    const read = new Set()
    const watched = { position, normal, ...(shape.index && { index: shape.index }) }
    for (const [key, list] of Object.entries(watched)) {
      let array = list.array
      Object.defineProperty(list, 'array', {
        configurable: true,
        get: () => (read.add(key), array),
        set: (to) => (array = to),
      })
    }
    const mesh = tellImages(shape, new T.Matrix4(), stirring)
    assert.deepEqual([...read].sort(), shape.index ? ['index', 'position'] : ['position'])
    for (const list of Object.values(watched)) list.array = new list.array.constructor(0)
    assert.deepEqual(Object.keys(mesh.geometry.attributes), ['position'])
    assert.deepEqual([...mesh.geometry.attributes.position.array], was)
    assert.equal(mesh.geometry.index?.array.length, shape.index ? 6 : undefined)
    assert.ok(images.children.includes(mesh))
  })

test('A basin that jets fall into is steadied like everything else', () => {
  const told = () => images.children.length
  const add = (stirred) =>
    addWater(
      new T.PlaneGeometry(4, 4).rotateX(-Math.PI / 2),
      new T.Matrix4(),
      ...[false, false, 0, undefined, false, false],
      stirred,
    )
  const before = told()
  add(true)
  assert.equal(told(), before)
  add(false)
  assert.equal(told(), before + 1)
})
