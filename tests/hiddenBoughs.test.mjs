import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { between, hiddenBelow, hides, openness, showing, sides } from '../src/plants/hiddenBoughs.ts'
import { clusters, crownGeometry, layered, leafShape, speciesOf } from '../src/plants/crownNumbers.ts'
import { readTrees } from '../src/plants/treeMesh.ts'

const packed = gunzipSync(readFileSync('src/plants/trees.bin'))
const tree = readTrees(packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.byteLength))[0]
const { order, many, balls } = clusters(tree)
const { far, layers } = layered(tree)
const look = openness(0, tree, order, far)
let step = look.next(),
  turns = 0
while (!step.done) {
  step = look.next()
  turns++
}
const table = step.value

test('A crown is looked at from one side at a time, so answers can go in between', () => {
  assert.equal(turns, 64)
  assert.equal(table.many, many + layers.at(-1))
})

test('Bunches behind the crown hide, those in front show', () => {
  const ways = between(1, 0, 0)
  const [front, rear] = [1, -1].map((side) => {
    const own = Array.from({ length: many }, (_, b) => b).filter(
      (b) => side * balls[4 * b] > 0.6 * tree.radius && Math.abs(balls[4 * b + 2]) < 0.4 * tree.radius,
    )
    assert.ok(own.length > 20)
    return own.reduce((sum, b) => sum + showing(table, ways, b), 0) / own.length
  })
  assert.ok(front > 3 * rear, `${front} ${rear}`)
})

test('Near by every bunch keeps its leaves, and farther off up to two of three may hide', () => {
  assert.equal(hiddenBelow(30), 0)
  const share = (distance) => {
    const ways = between(0.6, 0.1, 0.8)
    let n = 0
    for (let b = 0; b < many; b++) n += showing(table, ways, b) < hiddenBelow(distance)
    return n / many
  }
  assert.ok(share(45) > 0.2 && share(45) < share(55) && share(55) < share(75) && share(75) < 0.8)
})

test('Of a tree far off each bunch is in one of two lists, and the same side gives the same lists', () => {
  const pick = sides(table, many)
  const [shows, hidden] = pick(0.6, 0.1, 0.8, 60)
  assert.deepEqual(
    [...shows, ...hidden].sort((a, b) => a - b),
    Array.from({ length: layers.at(-1) }, (_, b) => b),
  )
  for (const list of [shows, hidden]) assert.ok(list.every((b, k) => !k || b > list[k - 1]))
  assert.ok(hidden.length > 0.3 * layers.at(-1))
  assert.equal(pick(0.605, 0.1, 0.8, 60.1), pick(0.6, 0.1, 0.8, 60))
})

test('A leaf of one triangle covers as much as the full one, in the same place and plane', () => {
  for (const form of [0, 2, 15]) {
    assert.ok(hides(form))
    const [one, chip] = ['one', 'chip'].map((kind) => {
      const { attributes: a, index } = crownGeometry(tree, 1, leafShape(kind, speciesOf(form)))
      const middle = new T.Vector3(),
        faces = new T.Vector3()
      let area = 0
      const [p, q, r] = [0, 1, 2].map(() => new T.Vector3())
      for (let i = 0; i < index.count; i += 3) {
        ;[p, q, r].forEach((v, k) => v.fromBufferAttribute(a.position, index.getX(i + k)))
        const face = q.clone().sub(p).cross(r.clone().sub(p)).multiplyScalar(0.5)
        area += face.length()
        faces.add(face)
        middle.addScaledVector(p.add(q).add(r), face.length() / 3)
      }
      return { area, middle: middle.divideScalar(area), faces: faces.normalize(), index }
    })
    assert.equal(one.index.count, 3)
    assert.ok(Math.abs(one.area / chip.area - 1) < 0.1)
    assert.ok(one.middle.distanceTo(chip.middle) < 0.12 * Math.sqrt(chip.area))
    assert.ok(one.faces.dot(chip.faces) > 0.85, `${form} ${one.faces.dot(chip.faces)}`)
  }
})
