// Trees that stand close share their room (src/plants/neighbours.ts).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { reacher } from '../src/plants/armReach.ts'
import { crownPieces, leafArea } from '../src/plants/crownNumbers.ts'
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

test('Within reach the leaves that neighbours left are listed, and no others', () => {
  const { blocks, of } = atOnce(growth(wood))
  const { matrix } = wood[24]
  const box = new T.Box3(new T.Vector3(10, 0, 10), new T.Vector3(20, 11, 20))
  const site = { matrix, box, habit: 0, block: of[24], size: 1 }
  const eye = new T.Vector3(15, 6, 15)
  const { leaves, balls } = reacher(tree, crownPieces(tree, 0), [site], blocks, 1)(eye)
  assert.ok(leaves.length > 50)
  const listed = new Set(leaves)
  assert.equal(listed.size, leaves.length)
  leaves.forEach((leaf, i) => {
    assert.ok(leafGrowth(blocks, of[24], tree.radius, ...place(leaf)) > 0)
    const at = new T.Vector3(...place(leaf)).applyMatrix4(matrix)
    assert.ok(at.distanceTo(new T.Vector3().fromArray(balls, 4 * i)) < balls[4 * i + 3])
  })
})
