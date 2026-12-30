import assert from 'node:assert/strict'
import test from 'node:test'
import { patient } from '../../src/marquetry/patient.ts'

globalThis.GPUBufferUsage ??= { MAP_READ: 1 }
/** A card that only writes down what reaches it. */
function card() {
  const did = []
  const queue = {
    submit: (list) => void did.push(`submit ${[...list].join()}`),
    writeBuffer: (to, at, data, from = 0, size) =>
      void did.push(`write ${to.name} ${at} ${[...data.slice(from, size && from + size)].join()}`),
    writeTexture: (to, data) => void did.push(`picture ${[...data].join()}`),
    copyExternalImageToTexture: () => void did.push('image'),
    onSubmittedWorkDone: async () => void did.push('asked'),
  }
  const make = ({ name }) => ({
    name,
    destroy: () => void did.push(`gone ${name}`),
    mapAsync: async () => void did.push(`read ${name}`),
  })
  return { did, device: { queue, createBuffer: make, createTexture: make, createQuerySet: make } }
}

test('what waits goes in its order, as it was when it was handed over', async () => {
  const { did, device } = card()
  const way = patient(device)
  const b = device.createBuffer({ name: 'b', usage: 1 })
  device.queue.submit(['first'])
  way.hold()
  const numbers = new Uint8Array([1, 2, 3, 4])
  device.queue.writeBuffer(b, 8, numbers, 1, 2)
  device.queue.writeTexture({}, numbers, {}, [])
  numbers.fill(9)
  device.queue.submit(['second'])
  let heard = false
  const read = b.mapAsync(1).then(() => (heard = true))
  const done = device.queue.onSubmittedWorkDone()
  b.destroy()
  // What must not wait goes past it.
  way.now.submit(['between'])
  await Promise.resolve()
  assert.deepEqual(did, ['submit first', 'submit between'])
  assert.equal(heard, false)
  way.release()
  await Promise.all([read, done])
  assert.deepEqual(did.slice(2), [
    'write b 8 2,3',
    'picture 1,2,3,4',
    'submit second',
    'read b',
    'asked',
    'gone b',
  ])
  assert.equal(way.held(), false)
  device.queue.submit(['third'])
  assert.equal(did.at(-1), 'submit third')
})
test('a picture from outside waits for nobody, and nothing goes behind it that came before', () => {
  const { did, device } = card()
  const way = patient(device)
  way.hold()
  device.queue.submit(['a'])
  device.queue.copyExternalImageToTexture({}, {}, [])
  assert.deepEqual(did, ['submit a', 'image'])
  assert.equal(way.held(), false)
})
test('it goes in parts, and what is handed over between two of them waits for the last', () => {
  const { did, device } = card()
  const way = patient(device)
  way.part()
  assert.equal(way.parts(), 0)
  way.hold()
  device.queue.submit(['a'])
  way.part()
  device.queue.submit(['b'])
  way.part()
  device.queue.submit(['c'])
  assert.equal(way.parts(), 3)
  way.release(2)
  assert.deepEqual(did, ['submit a'])
  device.queue.submit(['late'])
  way.then(() => did.push('told'))
  way.release(1)
  assert.deepEqual(did, ['submit a', 'submit b'])
  way.release()
  assert.deepEqual(did.slice(2), ['submit c', 'submit late', 'told'])
  assert.equal(way.parts(), 0)
})
