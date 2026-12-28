// Trees that stand close share their room (src/plants/neighbours.ts).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { crownWork, siteLong } from '../src/plants/crownWork.ts'
import { bunch, clusters, leafArea } from '../src/plants/crownNumbers.ts'
import { coverOf, growth, leafGrowth, woodGrowth } from '../src/plants/neighbours.ts'
import { crowded } from '../src/plants/crowding.ts'
import { crowdingBeside } from '../src/plants/crowdingBeside.ts'
import { atOnce } from '../src/marquetry/turns.ts'
import { grown } from './plants.mjs'

const [tree] = grown
const form = { ...tree, cover: coverOf(tree, leafArea[0]) }
const stand = (x, z) => ({
  matrix: new T.Matrix4().makeScale(0.8, 0.8, 0.8).setPosition(x, 0, z),
  tree: form,
})
const place = (i) => [0, 2, 4].map((o) => tree.leaves.getInt16(20 * i + o, true) / 2000)
/** The share of its leaves that a tree keeps, of all or of some. */
function kept({ blocks, of }, i, some = () => true) {
  let all = 0,
    left = 0
  for (let k = 0; k < 6000; k++) {
    const at = place(k)
    if (!some(...at)) continue
    all++
    left += leafGrowth(blocks, of[i], tree.radius, ...at) ** 2
  }
  return left / all
}
const wood = Array.from({ length: 49 }, (_, i) => stand(5 * (i % 7), 5 * Math.floor(i / 7)))

test('A tree that stands alone keeps every leaf', () => {
  const left = atOnce(growth([stand(0, 0), stand(60, 0)]))
  assert.deepEqual([...left.of], [0, 0])
  assert.equal(kept(left, 0), 1)
  assert.equal(woodGrowth(0.001, left.blocks, 0, tree.radius, 1, 6, 1), 1)
})

test('A wood hangs about five square metres of leaf over each of the ground', () => {
  const left = atOnce(growth(wood))
  // What the middle tree keeps, over the ground that is its own.
  const wide = 0.8 * tree.radius
  const cover = (kept(left, 24) * form.cover * Math.PI * wide ** 2) / 25
  assert.ok(cover > 3.5 && cover < 6.5, `${cover}`)
  // Its boughs stay, and the trees on the rim keep more.
  assert.equal(woodGrowth(0.05, left.blocks, left.of[24], tree.radius, 1, 5, 1), 1)
  assert.ok(kept(left, 0) > 1.3 * kept(left, 24))
  // The same trees give the same leaves.
  assert.deepEqual(atOnce(growth(wood)).blocks, left.blocks)
})

test('Workers find the same, each for some of the trees', async () => {
  const stands = [...wood, stand(200, 0)]
  const { Worker } = globalThis
  let ended = 0
  globalThis.Worker = class {
    async postMessage(ask) {
      this.onmessage({ data: crowded(await structuredClone(ask)) })
    }
    terminate() {
      ended++
    }
  }
  try {
    const beside = crowdingBeside(stands)
    assert.ok(beside.waits())
    assert.equal(beside.told(), undefined)
    await new Promise((done) => setTimeout(done))
    assert.equal(beside.waits(), false)
    assert.deepEqual(beside.told(), atOnce(growth(stands)))
    assert.equal(ended, 3)
  } finally {
    globalThis.Worker = Worker
  }
  assert.equal(Worker, undefined)
  assert.equal(crowdingBeside(stands), undefined)
})

test('Of two trees each gives way on the side of the other', () => {
  const left = atOnce(growth([stand(0, 0), stand(6, 0)]))
  const towards = kept(left, 0, (x) => x > 2),
    away = kept(left, 0, (x) => x < -2)
  assert.ok(away > 1.5 * towards, `${away} away, ${towards} towards`)
})

test('What a walk lists leaves out the clusters that are gone, and no others', () => {
  const { blocks, of } = atOnce(growth(wood))
  const { order, balls, many } = clusters(tree)
  const { matrix } = wood[24]
  const work = crownWork([
    {
      ...{ ...tree, order, far: order, balls, many, blocks, swells: [[many, 1]] },
      ...{ thick: 0.18, levels: [10, Infinity], widest: 1 },
      sites: Float64Array.from([...matrix.elements, 0, 1, 5, 0, 0, 0, 40, 20, 40, of[24]]),
    },
  ])
  assert.equal(matrix.elements.length + 10, siteLong)
  const { bunches } = work.sort(0, 0, new T.Vector3(15, 2, 9), 1)
  const listed = new Set([...bunches].map((v) => v - 2048))
  const fitted = work.fit({ form: 0, row: 0, far: false, begin: 0, end: many })
  let gone = 0
  for (let b = 0; b < many; b++) {
    const grows = Array.from(order.subarray(b * bunch, (b + 1) * bunch), (i) =>
      leafGrowth(blocks, of[24], tree.radius, ...place(i)),
    ).some((v) => v > 0)
    assert.equal(listed.has(b), grows)
    assert.equal(fitted[4 * b + 3] > 0, grows)
    gone += Number(!grows)
  }
  assert.ok(gone > 0.4 * many)
  const { leaves } = work.pick(0, new T.Vector3(15, 6, 15))
  assert.ok(leaves.length > 50)
  for (const v of leaves) assert.ok(leafGrowth(blocks, of[24], tree.radius, ...place(v & 32767)) > 0)
})
