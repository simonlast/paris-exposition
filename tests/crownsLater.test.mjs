import assert from 'node:assert/strict'
import test from 'node:test'
import { gzipSync } from 'node:zlib'

// It asks the address for the light of the walk, so there has to be one before it is read.
Object.assign(globalThis, {
  location: new URL('http://localhost/?air=some'),
  window: new EventTarget(),
})
const { crownLight, litBlock, loadCrownLight, whenCrownsLit } = await import('../src/light/crowns.ts')

// One cell a tree, at x metres, with its own light.
const file = (...at) => {
  const head = Int32Array.from([at.length, 1, 1, 1, 1, 7])
  const places = Int32Array.from(at.flatMap((x) => [100 * x, 0]))
  const cells = Uint8Array.from([0, 1, 2, 3].flatMap((k) => at.map((x) => 10 * x + k)))
  const all = [head, new Float32Array(6), places, cells].map(({ buffer }) => Buffer.from(buffer))
  const url = 'data:;base64,' + gzipSync(Buffer.concat(all)).toString('base64')
  return { url, trees: at.length }
}
const lightOf = (x) => {
  const at = 4 * (litBlock(x, 0) - 1)
  return [...crownLight.crownBlocks.value.image.data.subarray(at, at + 4)]
}

test('trees out of view get their light later, and nobody waits for it', async () => {
  let told = 0
  whenCrownsLit(() => told++)
  let open
  const inside = new Promise((done) => (open = done))
  await loadCrownLight([file(1, 2), file(3)], inside)
  assert.equal(told, 1)
  assert.deepEqual(lightOf(2), [20, 21, 22, 23])
  // Without a number a leaf has the live light.
  assert.equal(litBlock(3, 0), 0)
  // A tree that is planted meanwhile hears of both.
  let late = 0
  whenCrownsLit(() => late++)
  assert.equal(late, 1)
  const { version } = crownLight.crownBlocks.value
  const again = new Promise((done) => window.addEventListener('picture', done, { once: true }))
  open()
  await again
  assert.deepEqual([told, late], [2, 2])
  assert.ok(crownLight.crownBlocks.value.version > version)
  for (const x of [1, 2, 3])
    assert.deepEqual(
      lightOf(x),
      [0, 1, 2, 3].map((k) => 10 * x + k),
    )
})
