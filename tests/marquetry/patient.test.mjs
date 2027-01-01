import assert from 'node:assert/strict'
import test from 'node:test'
import { patient } from '../../src/marquetry/patient.ts'

globalThis.GPUBufferUsage ??= { MAP_READ: 1 }
globalThis.GPUTextureUsage ??= { COPY_SRC: 1, COPY_DST: 2, RENDER_ATTACHMENT: 16 }
/** A card that only writes down what reaches it. */
function card() {
  const did = []
  const queue = {
    submit: (list) => void did.push(`submit ${[...list].join()}`),
    writeBuffer: (to, at, data, from = 0, size) =>
      void did.push(`write ${to.name} ${at} ${[...data.slice(from, size && from + size)].join()}`),
    writeTexture: (to, data) => void did.push(`picture ${[...data].join()}`),
    copyExternalImageToTexture: (_, { texture }) => void did.push(`image into ${texture.name}`),
    onSubmittedWorkDone: async () => void did.push('asked'),
  }
  const make = ({ name }) => ({
    name,
    destroy: () => void did.push(`gone ${name}`),
    mapAsync: async () => void did.push(`read ${name}`),
  })
  const createTexture = ({ name = 'room', ...about }) => ({ ...make({ name }), ...about })
  const createCommandEncoder = () => {
    let copy
    return {
      copyTextureToTexture: (a, b) => (copy = `${a.texture.name} to ${b.texture.name} ${b.origin}`),
      finish: () => copy,
    }
  }
  return {
    did,
    device: { queue, createBuffer: make, createTexture, createQuerySet: make, createCommandEncoder },
  }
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
test('a picture from outside is read at once, and still comes in its turn', () => {
  const { did, device } = card()
  const way = patient(device)
  const to = { texture: device.createTexture({ name: 'wall', format: 'rgba8unorm' }), origin: [0, 0, 3] }
  device.queue.copyExternalImageToTexture({}, to, [4, 4])
  assert.deepEqual(did, ['image into wall'])
  way.hold()
  device.queue.submit(['a'])
  device.queue.copyExternalImageToTexture({}, to, [4, 4])
  way.part()
  device.queue.submit(['b'])
  assert.deepEqual(did.slice(1), ['image into room'], 'nothing else goes for it')
  way.release(1)
  assert.deepEqual(did.slice(2), ['submit a', 'submit room to wall 0,0,3', 'gone room'])
  assert.equal(way.parts(), 1)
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

test('what only the end needs goes behind what is asked first, and before all else', async () => {
  const { did, device } = card()
  const way = patient(device),
    { queue } = device
  const b = device.createBuffer({ name: 'b', usage: 1 })
  way.behind(() => {
    way.first(() => queue.submit(['choice of the mirror']))
    queue.writeBuffer(b, 0, new Uint8Array([1]))
    queue.submit(['mirror'])
  })
  assert.equal(way.overtakes(), true)
  // What the mirror still reads stays, and nobody hears that it is done.
  const read = b.mapAsync(1)
  const done = queue.onSubmittedWorkDone()
  b.destroy()
  way.first(() => queue.submit(['what shows']))
  await Promise.resolve()
  assert.deepEqual(did.splice(0), ['submit choice of the mirror', 'write b 0 1', 'submit what shows'])
  queue.submit(['colours'])
  await Promise.all([read, done])
  assert.deepEqual(did.splice(0), ['submit mirror', 'read b', 'asked', 'gone b', 'submit colours'])
  assert.equal(way.overtakes(), false)
})

test('whatever else is written or handed over first lets go what is behind', () => {
  const { did, device } = card()
  const way = patient(device),
    { queue } = device
  const b = device.createBuffer({ name: 'b', usage: 0 })
  const mirror = () => way.behind(() => queue.submit(['mirror']))
  for (const go of [
    () => queue.writeBuffer(b, 0, new Uint8Array([1])),
    () => queue.writeTexture({}, new Uint8Array([1]), {}, []),
    () => queue.copyExternalImageToTexture({}, { texture: b }, []),
    () => way.settle(),
    () => way.hold(),
  ]) {
    mirror()
    assert.deepEqual(did.splice(0), [])
    go()
    assert.equal(did.splice(0)[0], 'submit mirror')
  }
  // A way that is held keeps its order.
  mirror()
  way.first(() => queue.submit(['what shows']))
  way.release()
  assert.deepEqual(did, ['submit mirror', 'submit what shows'])
})
