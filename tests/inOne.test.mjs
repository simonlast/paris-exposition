import assert from 'node:assert/strict'
import test from 'node:test'

// What a card would hear, in order.
const heard = []
globalThis.GPUComputePassEncoder = class {
  dispatchWorkgroups(n) {
    heard.push(n)
  }
  end() {
    heard.push('end')
  }
}
class Encoder {
  beginComputePass() {
    heard.push('begin')
    return new GPUComputePassEncoder()
  }
  beginRenderPass() {
    heard.push('draw')
  }
  finish() {
    heard.push('finish')
    return 'done'
  }
}
for (const name of [
  'clearBuffer',
  'copyBufferToBuffer',
  'copyBufferToTexture',
  'copyTextureToBuffer',
  'copyTextureToTexture',
  'resolveQuerySet',
])
  Encoder.prototype[name] = (...all) => heard.push([name, ...all].join(' '))
const { inOne } = await import('../src/marquetry/inOne.ts')
const step = (encoder, n, how) => {
  const pass = encoder.beginComputePass(how)
  pass.dispatchWorkgroups(n)
  pass.end()
}

test('Computing steps that follow each other become one', () => {
  heard.length = 0
  const encoder = inOne(new Encoder())
  step(encoder, 1)
  step(encoder, 2)
  encoder.clearBuffer('a', 0, 4)
  step(encoder, 3)
  encoder.beginRenderPass()
  step(encoder, 4)
  assert.equal(encoder.finish(), 'done')
  assert.deepEqual(heard, [
    ...['begin', 1, 2, 'end', 'clearBuffer a 0 4'],
    ...['begin', 3, 'end', 'draw', 'begin', 4, 'end', 'finish'],
  ])
})

test('A step that is timed stays by itself', () => {
  heard.length = 0
  const encoder = inOne(new Encoder())
  step(encoder, 1)
  step(encoder, 2, { timestampWrites: {} })
  step(encoder, 3)
  encoder.finish()
  assert.deepEqual(heard, ['begin', 1, 'end', 'begin', 2, 'end', 'begin', 3, 'end', 'finish'])
})
