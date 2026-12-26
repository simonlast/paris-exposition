// What a view needs is found by what the card tells of it, and only comes back in the same place.
import assert from 'node:assert/strict'
import test from 'node:test'
import { needed, recall, remember } from '../../src/marquetry/lately.ts'
import { atOnce } from '../../src/marquetry/turns.ts'

const shape = (where, under) => ({ under, source: where === undefined ? {} : { where: [where, 9] } })

test('a step comes with all that it stands on, and what nobody misses stays away', () => {
  const near = shape(40, [[], [0], [1], []]),
    own = shape(undefined, [[]])
  const present = [
    { shape: near, steps: [0, 1, 2, 3] },
    { shape: own, steps: [0] },
    { shape: shape(80, [[]]), steps: [0] },
  ]
  const steps = atOnce(needed(present, (_, s) => ({ seen: _ === near && s === 2 ? 99 : 0, around: 0 })))
  assert.deepEqual([...steps], [[40, [0, 1, 2]]])
})

test('it comes back where it was kept, for the same files, and nowhere else', async () => {
  const kept = new Map()
  globalThis.caches = {
    open: async () => ({
      put: async (name, answer) => void kept.set(name, await answer.text()),
      match: async (name) => (kept.has(name) ? new Response(kept.get(name)) : undefined),
    }),
  }
  const here = { x: 0, y: 1.6, z: 150, yaw: 175 }
  assert.equal(await recall('a.bin', here), undefined)
  await remember('a.bin', here, new Map([[40, [0, 1]]]))
  assert.deepEqual([...(await recall('a.bin', { ...here, x: 1, yaw: -178 }))], [[40, [0, 1]]])
  assert.equal(await recall('b.bin', here), undefined)
  assert.equal(await recall('a.bin', { ...here, z: 160 }), undefined)
  assert.equal(await recall('a.bin', { ...here, yaw: 90 }), undefined)
})
