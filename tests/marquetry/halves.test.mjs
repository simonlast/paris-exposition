import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { begun, halved, isHalf } from '../../src/marquetry/halves.ts'
import { layOut, markOf, opened, openLibrary } from '../../src/marquetry/library.ts'
import { prepare } from '../../src/marquetry/ready.ts'
import { cutShape } from '../../src/marquetry/shape.ts'

const jobs = [1, 2, 9].map((r) => prepare(new T.IcosahedronGeometry(r, 24)).job)
const cuts = await Promise.all(jobs.map((job) => cutShape(job)))
const marks = jobs.map(markOf)
const laid = layOut(
  jobs.map((_, i) => ({ mark: marks[i], cut: cuts[i], at: [40 * i, 0, 0], scale: 1 })),
  60000,
)
const first = new Uint8Array(Buffer.concat(laid.files[0]))
const whole = opened(first)

test('Two halves of a first file make the whole one again, and each shape lies where it lay', async () => {
  const { early, late } = halved(first, new Set([laid.where(marks[1])[0]]))
  assert.ok(isHalf(early) && !isHalf(first))
  assert.ok(early.length < first.length)
  const { all, late: gaps, fill } = begun(early)
  const library = await openLibrary(async () => all)
  // What is early can be drawn, and of the other one it is known where it will lie.
  for (const i of [0, 2]) {
    const { head, source } = library.find(marks[i])
    assert.ok(!gaps.includes(source.where[0]))
    const there = (await openLibrary(async () => whole)).find(marks[i])
    assert.deepEqual(head, there.head)
    const rough = source.where[2]
    assert.deepEqual(await source(0, rough), await there.source(0, rough))
  }
  assert.deepEqual(gaps, [library.where(marks[1])[0]])
  assert.ok(library.find(marks[1]).head.every((v) => !v))
  fill(late)
  assert.ok(Buffer.from(all).equals(Buffer.from(whole)))
  assert.deepEqual(
    library.find(marks[1]).head,
    (await openLibrary(async () => whole)).find(marks[1]).head,
  )
})

test('A half of another library is refused, and a whole file has no gaps', () => {
  const { early } = halved(first, new Set([laid.where(marks[1])[0]]))
  const { late } = halved(first, new Set([laid.where(marks[2])[0]]))
  assert.throws(() => begun(early).fill(late))
  const { all, late: gaps } = begun(first)
  assert.deepEqual(gaps, [])
  assert.ok(Buffer.from(all).equals(Buffer.from(whole)))
})
