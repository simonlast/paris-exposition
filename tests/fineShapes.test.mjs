// What the calm fair keeps finer than walls. See `fine` in src/renderer/calm.ts.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'

globalThis.location = { search: '?calm', pathname: '/' }
const { fineRough } = await import('../src/renderer/calm.ts')
const { Packer, portable, unpack } = await import('../src/loading/workshop/pack.ts')
const { doorway } = await import('../src/places/honour/door.ts')
const { frame } = await import('../src/places/honour/screen.ts')
const { leaf } = await import('../src/places/south/laliqueHall.ts')

test('rows of slots and of glass petals stay as fine as plants, also when the build made them', () => {
  assert.ok(fineRough < 1)
  // The build knows nothing of the calm fair, so the number it sees is 1.
  for (const shape of [doorway(), doorway(undefined, true), frame(), leaf(1, 1, 2, 2)]) {
    assert.equal(shape.userData.rough, fineRough)
    shape.userData.rough = 1
    assert.ok(portable(shape))
    const packer = new Packer()
    packer.add(shape.clone())
    const [arrived] = unpack(structuredClone(packer.pack))
    assert.equal(arrived.userData.rough, fineRough)
  }
})
test('a plain shape stays plain on the way, and one with more to tell is not packed', () => {
  const plain = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(9, 3))
  const packer = new Packer()
  packer.add(plain)
  assert.deepEqual(unpack(structuredClone(packer.pack))[0].userData, {})
  plain.userData.unit = 1
  assert.equal(portable(plain), false)
})
