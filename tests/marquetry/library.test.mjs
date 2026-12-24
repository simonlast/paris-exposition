import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { markOf, openLibrary, writeLibrary } from '../../src/marquetry/library.ts'
import { prepare } from '../../src/marquetry/ready.ts'
import { cutShape } from '../../src/marquetry/shape.ts'

const ball = (radius) => prepare(new T.IcosahedronGeometry(radius, 40)).job
const jobs = [ball(1), ball(9), prepare(new T.PlaneGeometry(1, 1)).job]
const cuts = [await cutShape(jobs[0]), await cutShape(jobs[1]), undefined]
const files = writeLibrary(
  jobs.map((job, i) => ({ mark: markOf(job), cut: cuts[i], at: [40 * i, 0, -7], scale: 1 })),
  60000,
).map((parts) => new Uint8Array(Buffer.concat(parts)))

test('A library gives back every byte, whatever is asked for', async () => {
  assert.ok(files.length > 3)
  const library = await openLibrary(async (i) => files[i], 100000)
  for (const i of [0, 1]) {
    const { head, source } = library.find(markOf(jobs[i]))
    const { body } = cuts[i]
    assert.deepEqual(head, cuts[i].head)
    for (const [a, b] of [
      [0, 100],
      [body.length >> 1, body.length],
      [0, body.length],
    ])
      assert.ok(Buffer.from(await source(a, b)).equals(body.subarray(a, b)))
  }
  assert.ok(library.has(markOf(jobs[2])))
  assert.equal(library.find(markOf(jobs[2])), undefined)
  assert.ok(!library.has(markOf(ball(2))))
})

test('The first file is enough for the simplest pieces', async () => {
  const asked = new Set()
  const library = await openLibrary(async (i) => (asked.add(i), files[i]))
  const { head, source } = library.find(markOf(jobs[1]))
  // Where the simplest pieces end.
  await source(0, head[5 + 4 * head[4] + head[2]])
  assert.deepEqual([...asked], [0])
})

test('A shape is known again if its numbers differ in their last bits, and others are not', async () => {
  const library = await openLibrary(async (i) => files[i])
  const near = ball(1)
  for (const { array } of near.numbers)
    for (let i = 0; i < array.length; i++) array[i] += (i % 2 ? 1 : -1) * 1e-7
  assert.deepEqual(library.find(markOf(near))?.head, cuts[0].head)
  const other = ball(1)
  for (let i = 0; i < other.numbers[0].array.length; i++) other.numbers[0].array[i] *= 1.001
  assert.ok(!library.has(markOf(other)))
  assert.ok(!library.has(markOf({ ...jobs[0], massed: true })))
})
