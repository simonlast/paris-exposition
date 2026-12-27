// The clipped box on Poiret's boat came out as black and white noise in release 21,
// because its half floats were read back as whole numbers.
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { Packer, unpack } from '../src/loading/workshop/pack.ts'
import { open } from '../src/loading/workshop/stored.ts'
import { pack } from '../tools/shapes.mjs'

test('Half floats keep their meaning in a ready-made shape', async () => {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3))
  const tones = [0.25, 0.5, 0.75]
  g.setAttribute('color', new T.Float16BufferAttribute(tones.map(T.DataUtils.toHalfFloat), 1))
  const packer = new Packer()
  packer.add(g)
  const [stored] = await open(await pack({ kind: 'monuments', pack: packer.pack }))
  for (const sent of [packer.pack, stored.pack]) {
    const [back] = unpack(sent)
    assert.deepEqual(
      tones.map((_, i) => back.attributes.color.getX(i)),
      tones,
    )
    assert.ok(back.attributes.position.array instanceof Float32Array)
  }
})
