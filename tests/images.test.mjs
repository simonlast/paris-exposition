import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'

// The built site leaves out the numbers of whatever is only drawn in pieces. What stands outside the scene has to
// ask for them, or the card refuses the whole picture (water-1, black behind the door).
test('Water that is drawn once more keeps its numbers in the built site', async () => {
  const kept = []
  globalThis.window = { renderProbe: { whole: (g) => kept.push(g) } }
  const { images, stirring, tellImages } = await import('../src/renderer/images.ts')
  const shape = new T.PlaneGeometry()
  tellImages(shape, new T.Matrix4(), stirring)
  assert.deepEqual(kept, [shape])
  assert.equal(images.children.length, 1)
})
