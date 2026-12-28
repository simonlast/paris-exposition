// A build brings the wood of all trees ready-made and leaves it out of the file of the trees. A page to
// which nobody brings it has to find it in the whole file, or the crowns would hang in the air.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { growLimbs, limbs } from '../src/plants/limbs.ts'
import { readTrees, woodGeometry } from '../src/plants/treeMesh.ts'
import { leavesOfTrees } from '../tools/packedFiles.mjs'

test('trees whose wood nobody brings take it from the whole file', async () => {
  const packed = readFileSync(new URL('../src/plants/trees.bin', import.meta.url))
  const plain = new Uint8Array(gunzipSync(packed))
  const whole = readTrees(plain.buffer)
  const trees = readTrees(new Uint8Array(leavesOfTrees(plain, whole)).buffer)
  // The workers fail, so the page makes the limbs itself.
  globalThis.Worker = class {
    terminate() {}
    postMessage() {
      queueMicrotask(() => this.onerror())
    }
  }
  const thick = [0.1, true, 4]
  await growLimbs(trees, () => [thick], `data:application/gzip;base64,${packed.toString('base64')}`)
  for (const form of [0, 21, 29]) {
    const [is, should] = [limbs(trees[form], thick), woodGeometry(whole[form], ...thick)]
    assert.ok(is.index.count > 100)
    assert.deepEqual(is.attributes.position.array, should.attributes.position.array)
  }
})
