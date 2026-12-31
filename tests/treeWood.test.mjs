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
  const [fine, thick] = [
    [0.055, true, 3],
    [0.1, true, 4],
  ]
  await growLimbs(
    trees,
    () => [fine, thick],
    `data:application/gzip;base64,${packed.toString('base64')}`,
  )
  for (const form of [0, 21, 29]) {
    const is = limbs(trees[form], [fine, thick], [0, 0.05])
    const [first, second] = [fine, thick].map((how) => woodGeometry(whole[form], ...how))
    assert.ok(first.index.count > 100)
    // Drawn as it stands it is the finest. The plainer one lies behind it and says how far off it is.
    assert.deepEqual([is.drawRange.start, is.drawRange.count], [0, first.index.count])
    assert.deepEqual(is.userData.massed.layers, [
      [0, first.index.count, 0],
      [first.index.count, second.index.count, 0.05],
    ])
    const each = (g) => [...g.attributes.position.array]
    assert.deepEqual(each(is), [...each(first), ...each(second)])
  }
})
