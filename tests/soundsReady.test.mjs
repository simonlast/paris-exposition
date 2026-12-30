import assert from 'node:assert/strict'
import test from 'node:test'

/** Any part of the browser's sound: it takes every call, and hands on what it is connected to. */
const part = () =>
  new Proxy(() => {}, {
    get: (_, key) => (key === 'then' ? undefined : key === 'connect' ? (next) => next : part()),
    set: () => true,
    apply: () => part(),
  })
const did = []
let hidden = false,
  seen
globalThis.document = {
  get hidden() {
    return hidden
  },
  addEventListener: (_, call) => (seen = call),
}
globalThis.AudioContext = class {
  // As a browser that lets sound begin without a press.
  state = 'running'
  currentTime = 0
  destination = part()
  constructor() {
    did.push('made')
  }
  suspend = async () => void did.push((this.state = 'suspended'))
  resume = async () => void did.push((this.state = 'running'))
  createGain = part
  createBiquadFilter = part
  createStereoPanner = part
}

test('Sound is made ready before anybody enters, and is silent until they do', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  let asked = 0
  const { sounds } = await import('../src/app/sounds.ts')
  const view = { x: 0, z: 300, y: 1.62, yaw: 0, pitch: 0 }
  const heard = sounds(() => (asked++, { view, share: 0 }))
  assert.deepEqual(did, ['made', 'suspended'])
  // Leaving the tab and coming back is no press.
  for (hidden of [true, false]) seen()
  t.mock.timers.tick(1000)
  assert.deepEqual(did, ['made', 'suspended', 'suspended'])
  assert.equal(asked, 0)
  heard.play()
  await Promise.resolve()
  assert.equal(did.at(-1), 'running')
  assert.equal(did.filter((d) => d === 'made').length, 1, 'the press makes nothing')
  t.mock.timers.tick(1000)
  assert(asked > 1)
})
